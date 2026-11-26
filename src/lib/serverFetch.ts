import http from "node:http";
import https from "node:https";
import tls from "node:tls";

export interface ServerFetchResponse {
  ok: boolean;
  status: number;
  headers: Record<string, string>;
  text: () => Promise<string>;
  json: <T = unknown>() => Promise<T>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

/**
 * Proxy-aware server fetch for Node.js 20:
 * Automatically honors HTTPS_PROXY / https_proxy (standard HTTP CONNECT tunnel)
 * because Node 20's built-in undici fetch ignores HTTPS_PROXY by default.
 */
export async function serverFetch(
  urlStr: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    timeoutMs?: number;
  } = {}
): Promise<ServerFetchResponse> {
  const { method = "GET", headers = {}, body, timeoutMs = 22000 } = options;
  const target = new URL(urlStr);

  const proxyUrlStr =
    process.env.GEMINI_PROXY_URL?.trim() ||
    process.env.HTTPS_PROXY?.trim() ||
    process.env.https_proxy?.trim() ||
    "";

  const isLocalTarget =
    target.hostname === "localhost" || target.hostname === "127.0.0.1";

  // Direct native fetch when no proxy is configured or hitting localhost
  if (!proxyUrlStr || target.protocol !== "https:" || isLocalTarget) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(urlStr, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
      const buf = Buffer.from(await res.arrayBuffer());
      const outHeaders: Record<string, string> = {};
      res.headers.forEach((v, k) => {
        outHeaders[k.toLowerCase()] = v;
      });
      return makeResponse(res.status, outHeaders, buf);
    } finally {
      clearTimeout(timer);
    }
  }

  // Standard RFC 7231 HTTP CONNECT tunnel over HTTPS_PROXY
  const proxy = new URL(proxyUrlStr);
  const proxyHost = proxy.hostname;
  const proxyPort = Number(proxy.port) || 80;
  const targetPort = Number(target.port) || 443;

  return new Promise<ServerFetchResponse>((resolve, reject) => {
    let settled = false;
    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    };

    const timer = setTimeout(() => {
      connectReq.destroy();
      fail(new Error(`Proxy request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    const connectReq = http.request({
      host: proxyHost,
      port: proxyPort,
      method: "CONNECT",
      path: `${target.hostname}:${targetPort}`,
      headers: {
        Host: `${target.hostname}:${targetPort}`,
      },
    });

    connectReq.on("error", (err) => fail(err));

    connectReq.on("connect", (proxyRes, socket) => {
      if (proxyRes.statusCode !== 200) {
        socket.destroy();
        fail(new Error(`Proxy CONNECT failed with HTTP ${proxyRes.statusCode}`));
        return;
      }

      const tlsSocket = tls.connect({
        socket,
        servername: target.hostname,
      });

      tlsSocket.on("error", (err) => fail(err));

      const bodyBuf = body ? Buffer.from(body, "utf8") : undefined;
      const reqHeaders: Record<string, string | number> = {
        ...headers,
        Host: target.host,
      };
      if (bodyBuf && !reqHeaders["Content-Length"] && !reqHeaders["content-length"]) {
        reqHeaders["Content-Length"] = bodyBuf.length;
      }

      const httpsReq = https.request(
        {
          host: target.hostname,
          port: targetPort,
          path: `${target.pathname}${target.search}`,
          method,
          headers: reqHeaders,
          createConnection: () => tlsSocket,
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            const fullBuf = Buffer.concat(chunks);
            const outHeaders: Record<string, string> = {};
            for (const [k, v] of Object.entries(res.headers)) {
              if (typeof v === "string") outHeaders[k.toLowerCase()] = v;
              else if (Array.isArray(v))
                outHeaders[k.toLowerCase()] = v.join(", ");
            }
            resolve(makeResponse(res.statusCode || 500, outHeaders, fullBuf));
          });
          res.on("error", (err) => fail(err));
        }
      );

      httpsReq.on("error", (err) => fail(err));
      if (bodyBuf) httpsReq.write(bodyBuf);
      httpsReq.end();
    });

    connectReq.end();
  });
}

function makeResponse(
  status: number,
  headers: Record<string, string>,
  buf: Buffer
): ServerFetchResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    text: async () => buf.toString("utf8"),
    json: async <T = unknown>() => JSON.parse(buf.toString("utf8")) as T,
    arrayBuffer: async () =>
      buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
  };
}
