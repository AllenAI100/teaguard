import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const { data: profile } = await supabase
      .from("users")
      .select("id, phone, nickname, role, expert_title, default_region_code")
      .eq("id", user.id)
      .single();

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        phone: profile?.phone ?? null,
        nickname: profile?.nickname ?? "茶农用户",
        role: profile?.role ?? "farmer",
        expertTitle: profile?.expert_title ?? null,
        defaultRegionCode: profile?.default_region_code ?? "sanjiang",
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, user: null });
  }
}
