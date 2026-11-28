import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { INITIAL_TEA_PLOTS } from "@/data/v2Data";

export const dynamic = "force-dynamic";

// In-memory 5-minute OTP store for rapid validation without external SMS gateway fees
const otpStore = new Map<string, { code: string; expiresAt: number }>();
const UNIVERSAL_DEV_CODE = "888888";

function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^86(\d{11})$/, "$1");
}

function isValidMainlandPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

function deriveInternalCredentials(phone: string): {
  email: string;
  password: string;
} {
  const secret =
    process.env.TEAGUARD_OTP_HMAC_SECRET || "teaguard-v04-dev-fallback-secret";
  const digest = crypto
    .createHmac("sha256", secret)
    .update(`teaguard-phone:${phone}`)
    .digest("hex");
  return {
    email: `p_${phone}@auth.teaguard.internal`,
    password: `Tg#${digest.slice(0, 40)}!9`,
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
      otpStore.set(phone, {
        code: generated,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });

      return NextResponse.json({
        ok: true,
        phone,
        expiresInSec: 300,
        // Rapid validation mode: surface test OTP so user can verify immediately without SMS gateway
        devCode: generated,
        universalHint: UNIVERSAL_DEV_CODE,
      });
    }

    if (body.action === "verify") {
      const code = (body.code || "").trim();
      const record = otpStore.get(phone);
      const isUniversal = code === UNIVERSAL_DEV_CODE;
      const isMatched =
        record && record.expiresAt > Date.now() && record.code === code;

      if (!isUniversal && !isMatched) {
        return NextResponse.json(
          { ok: false, error: "验证码错误或已过期，请重新获取（测试可用 888888）" },
          { status: 400 }
        );
      }

      otpStore.delete(phone);

      const supabase = await createSupabaseServerClient();
      const { email, password } = deriveInternalCredentials(phone);

      // 1) Try signing in existing phone user
      const signInRes = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      let authedUser = signInRes.data.user;
      let authErrorMessage = signInRes.error?.message;

      // 2) First-time phone registration -> auto-register & trigger public.users sync
      if (signInRes.error || !authedUser) {
        const signUpRes = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              phone_number: phone,
            },
          },
        });

        authedUser = signUpRes.data.user;
        authErrorMessage = signUpRes.error?.message;

        // Ensure active cookie session if signUp returned user without immediate session
        if (!signUpRes.error && authedUser && !signUpRes.data.session) {
          const retrySignIn = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          authedUser = retrySignIn.data.user ?? authedUser;
          authErrorMessage = retrySignIn.error?.message;
        }
      }

      if (!authedUser) {
        return NextResponse.json(
          {
            ok: false,
            error: authErrorMessage || "登录会话建立失败，请重试",
          },
          { status: 500 }
        );
      }

      const userId = authedUser.id;

      // Fetch synced public.users profile
      const { data: profile } = await supabase
        .from("users")
        .select("id, phone, nickname, role, expert_title, default_region_code")
        .eq("id", userId)
        .single();

      // Seed default tea plots on first farmer login if none exist yet
      const { count: plotCount } = await supabase
        .from("tea_plots")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId);

      if ((plotCount ?? 0) === 0) {
        const seedRows = INITIAL_TEA_PLOTS.map((p, idx) => ({
          user_id: userId,
          name: p.name,
          region_code: p.regionId,
          area_mu: p.areaMu,
          terrain_note: p.terrainNote,
          is_organic_certified: p.terrainNote.includes("有机"),
          is_default: idx === 0,
        }));
        await supabase.from("tea_plots").insert(seedRows);
      }

      return NextResponse.json({
        ok: true,
        user: {
          id: userId,
          phone: profile?.phone ?? phone,
          nickname: profile?.nickname ?? `茶农_${phone.slice(-4)}`,
          role: profile?.role ?? "farmer",
          expertTitle: profile?.expert_title ?? null,
          defaultRegionCode: profile?.default_region_code ?? "sanjiang",
        },
      });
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
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
