import { NextRequest, NextResponse } from "next/server";
import {
  GUANGXI_PEST_KNOWLEDGE,
  createCustomUploadScenario,
} from "@/data/guangxiData";
import { runVlmVisionDiagnosis } from "@/lib/llmProvider";
import { DiagnosisScenario, SuspectOption } from "@/types/tea";

export const dynamic = "force-dynamic";

function enrichSuspect(raw: {
  id: string;
  name: string;
  subtitle: string;
  probability: number;
  fieldCheckTip: string;
  visualCue: string;
}, badge: string): SuspectOption {
  const matched = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === raw.id);
  return {
    id: matched ? matched.id : raw.id === "drought-scorch" ? "drought-scorch" : "leafhopper",
    pestId: matched?.id,
    name: matched ? matched.name : raw.name,
    subtitle: raw.subtitle,
    probability: raw.probability,
    badge,
    fieldCheckTip: raw.fieldCheckTip,
    visualCue: raw.visualCue || matched?.oneLineFeature || "",
    image: matched?.image,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      imageDataUrl?: string;
      voiceTranscript?: string;
      regionLabel?: string;
      plotName?: string;
      mediaType?: "image" | "video";
    };

    const regionLabel = body.regionLabel || "广西·三江县";
    const imageForScenario = body.imageDataUrl || "";

    // Attempt live VLM vision diagnosis if API key is configured
    try {
      const vlmResult = await runVlmVisionDiagnosis({
        imageDataUrl: body.imageDataUrl,
        voiceTranscript: body.voiceTranscript,
        regionLabel,
        plotName: body.plotName,
      });

      if (vlmResult) {
        const scenario: DiagnosisScenario = {
          id: `vlm-${Date.now()}`,
          title: body.voiceTranscript
            ? "VLM 多模态语音/图像初诊"
            : "VLM 视觉大模型实时初诊",
          shortLabel: `由 ${vlmResult.providerName} 实时分析`,
          image: imageForScenario || "/images/tea_leafhopper_damage.jpg",
          mediaType: body.mediaType || "image",
          exifMissing: Boolean(body.imageDataUrl),
          voiceTranscript: body.voiceTranscript,
          visualTags: vlmResult.data.visualTags,
          confidence: vlmResult.data.confidence,
          initialSummary: vlmResult.data.initialSummary,
          suspects: [
            enrichSuspect(vlmResult.data.suspects[0], "Top 1 疑似"),
            enrichSuspect(vlmResult.data.suspects[1], "Top 2 排除"),
          ],
        };

        return NextResponse.json({
          ok: true,
          mode: "live-vlm",
          providerName: vlmResult.providerName,
          scenario,
        });
      }
    } catch (err) {
      console.warn("[/api/diagnose] VLM call failed, falling back to local:", err);
    }

    // Graceful fallback when no API key is configured or upstream call fails
    const fallbackScenario: DiagnosisScenario = {
      ...createCustomUploadScenario(imageForScenario, body.voiceTranscript),
      mediaType: body.mediaType || "image",
      exifMissing: Boolean(body.imageDataUrl),
    };

    return NextResponse.json({
      ok: true,
      mode: "local-demo",
      providerName: "本地演示初诊引擎（在 .env.local 填入 Key 即启用真 VLM）",
      scenario: fallbackScenario,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Invalid request",
      },
      { status: 400 }
    );
  }
}
