import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { serverFetch } from "@/lib/serverFetch";

const proxyAwareWebFetch: typeof fetch = async (input, init) => {
  const urlStr =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  // Normalize headers into plain record
  const hdrs: Record<string, string> = {};
  if (init?.headers) {
    const h = new Headers(init.headers);
    h.forEach((v, k) => {
      hdrs[k] = v;
    });
  }

  let bodyStr: string | undefined;
  if (typeof init?.body === "string") {
    bodyStr = init.body;
  } else if (init?.body instanceof URLSearchParams) {
    bodyStr = init.body.toString();
  }

  try {
    const res = await serverFetch(urlStr, {
      method: init?.method || "GET",
      headers: hdrs,
      body: bodyStr,
      timeoutMs: 15000,
    });
    const ab = await res.arrayBuffer();
    return new Response(ab, {
      status: res.status,
      headers: res.headers,
    });
  } catch {
    // Fallback to native fetch if local proxy is offline
    return fetch(input, init);
  }
};

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: {
        fetch: proxyAwareWebFetch,
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options: CookieOptions;
          }[]
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Safe to ignore when called inside a read-only Server Component
          }
        },
      },
    }
  );
}
