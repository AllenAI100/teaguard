import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const UNIVERSAL_DEV_CODE = "888888";
const DEMO_SESSION_COOKIE = "tg_demo_session";

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 11);
}

function isValidMainlandPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

function buildMockUser(phone: string) {
  // Deterministic UUID-shaped id per phone so demo sessions stay consistent across reloads
  const hex = crypto
    .createHash("sha256")
    .update(`teaguard-demo:${phone}`)
    .digest("hex");
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;

  return {
    id,
    phone,
    nickname: `茶农_${phone.slice(-4)}`,
    role: "farmer" as const,
    expertTitle: null,
    defaultRegionCode: "sanjiang",
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: "send" | "verify";
      phone?: string;
      code?: string;
    };

    const phone = normalizePhone(body.phone || "");
    if (!isValidMainlandPhone(phone)) {
      return NextResponse.json(
        { ok: false, error: "请输入正确的 11 位中国大陆手机号码" },
        { status: 400 }
      );
    }

    if (body.action === "send") {
      const generated = String(crypto.randomInt(100000, 999999));
      return NextResponse.json({
        ok: true,
        phone,
        expiresInSec: 300,
        devCode: generated,
        universalHint: UNIVERSAL_DEV_CODE,
      });
    }

    if (body.action === "verify") {
      // Phase-1 Demo mode: mock login directly without external SMS / Supabase Auth verification
      const user = buildMockUser(phone);
      const encoded = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");

      const res = NextResponse.json({
        ok: true,
        mode: "demo-mock",
        user,
      });
      res.cookies.set(DEMO_SESSION_COOKIE, encoded, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    return NextResponse.json(
      { ok: false, error: "未知操作类型" },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "鉴权接口异常",
      },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DEMO_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
