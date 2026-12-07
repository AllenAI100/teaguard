import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const DEMO_SESSION_COOKIE = "tg_demo_session";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (!raw) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (!parsed?.id) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: String(parsed.id),
        phone: parsed.phone ?? null,
        nickname: parsed.nickname ?? "茶农用户",
        role: parsed.role ?? "farmer",
        expertTitle: parsed.expertTitle ?? null,
        defaultRegionCode: parsed.defaultRegionCode ?? "sanjiang",
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, user: null });
  }
}
