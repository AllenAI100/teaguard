import { NextResponse } from "next/server";
import { resolveAiProviderConfig } from "@/lib/llmProvider";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = resolveAiProviderConfig();
  return NextResponse.json({
    ok: true,
    ai: {
      configured: cfg.configured,
      provider: cfg.provider,
      providerDisplayName: cfg.providerDisplayName,
      visionModel: cfg.visionModel,
      chatModel: cfg.chatModel,
    },
    weather: {
      source: "open-meteo",
      label: "Open-Meteo 县域 48h 实时气象",
    },
  });
}
