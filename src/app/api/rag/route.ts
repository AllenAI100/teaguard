import { NextRequest, NextResponse } from "next/server";
import { GUANGXI_REGIONS } from "@/data/guangxiData";
import { runConstrainedSlotConsult } from "@/lib/llmProvider";
import {
  auditGeneratedAnswer,
  evaluateSagWikiQuery,
  hydrateSlotFilledConsultAnswer,
} from "@/lib/sagWikiEngine";
import { loadSagWikiBundle } from "@/lib/sagWikiLoader";
import { RegionInfo } from "@/types/tea";

export const dynamic = "force-dynamic";

function stripDosageFiguresForPrompt(text: string): string {
  return text
    .replace(/\d+(?:\.\d+)?\s*(?:%|％|g\/L|mg\/L)/gi, "")
    .replace(/\d+(?:[-~—至]\d+)?\s*(?:倍液|倍菌液|毫升|ml|克)/gi, "")
    .replace(/\[\[([a-z0-9-]+)\]\]/g, "$1");
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      question?: string;
      region?: RegionInfo;
      plotName?: string;
      contextSummary?: string;
      imageDataUrl?: string;
    };

    const question = (body.question || "").trim();
    const region = body.region ?? GUANGXI_REGIONS[0];

    if (!question && !body.imageDataUrl) {
      return NextResponse.json(
        { ok: false, error: "请提供咨询问题或病叶图片" },
        { status: 400 }
      );
    }

    const effectiveQuestion =
      question ||
      "请结合上传的茶叶叶片照片，帮我判断可能是什么病虫害并给出安全防治建议。";

    // Step 1: Load compiled pure-memory knowledge bundle (`kb-bundle.json`)
    const bundle = await loadSagWikiBundle();

    // Step 2: Run 3-Level Confidence Gate + Deterministic SAG Rules + Full-Page Wiki Backlink Evaluation
    const evaluation = evaluateSagWikiQuery({
      question: effectiveQuestion,
      region,
      contextSummary: body.contextSummary,
      hasImage: Boolean(body.imageDataUrl),
      bundle,
    });

    // Step 3: Hard redline / abstention / clarify gate -> 0ms deterministic return without calling LLM
    if (evaluation.bypassLlm) {
      const badgeLabel =
        evaluation.confidenceLevel === "abstain"
          ? "安全兜底 · 建议先咨询农技专家"
          : evaluation.confidenceLevel === "clarify"
            ? "先鉴别确认 · 暂不开化学药方"
            : "植保规程与用药红线硬核验";

      return NextResponse.json({
        ok: true,
        mode:
          evaluation.confidenceLevel === "abstain"
            ? "abstain-gate"
            : "sag-deterministic",
        providerName: badgeLabel,
        kbVersion: bundle.version,
        answer: evaluation.deterministicAnswer,
        confidenceLevel: evaluation.confidenceLevel,
        requiresExpertEscalation: evaluation.requiresExpertEscalation,
        guardrailWarning: evaluation.guardrailWarning,
        relatedPestId: evaluation.relatedPestId,
        relatedPestName: evaluation.relatedPestName,
        recommendedVideoId: evaluation.recommendedVideoId,
        sourceCitation: evaluation.standardCitation,
        standardCitation: evaluation.standardCitation,
        expertSource: evaluation.expertSource,
        retrievedTitles: evaluation.retrievedTitles,
      });
    }

    // Step 4: Constrained JSON slot selection + 100% registry hydration + strict dosage/whitelist audit
    try {
      const allowedAgents = evaluation.compliantAgents.map((agent) => ({
        agentId: agent.agent_id,
        category:
          agent.agent_category === "microbial"
            ? "微生物源制剂"
            : agent.agent_category === "botanical"
              ? "植物源/发酵源制剂"
              : "非采茶期合规药剂",
        targetDescription: `登记靶标 ${agent.target_pests.join("、")}${
          agent.sunlight_sensitive ? "，宜傍晚避光施用" : ""
        }`,
      }));

      const wikiDigest = [
        ...evaluation.matchedArticles.slice(0, 2),
        ...evaluation.linkedArticles.slice(0, 1),
      ]
        .map(
          (art) =>
            `【${art.title}】\n速认特征：${stripDosageFiguresForPrompt(art.summary_tldr)}\n农艺实操：${stripDosageFiguresForPrompt(art.expert_section)}`
        )
        .join("\n\n");

      const slotRes = await runConstrainedSlotConsult({
        question: effectiveQuestion,
        regionLabel: region.label,
        weatherCapsule: region.weatherCapsule,
        plotName: body.plotName,
        contextSummary: body.contextSummary,
        wikiDigest,
        allowedAgents,
        imageDataUrl: body.imageDataUrl,
      });

      if (slotRes) {
        const rawProseAudit = auditGeneratedAnswer({
          answer: [
            slotRes.slots.symptomAnalysis,
            ...slotRes.slots.agronomicActions,
          ].join("\n"),
          evaluation,
          pesticides: bundle.pesticides,
          forbidRawDosageNumbers: true,
        });

        const hydrated = rawProseAudit.safe
          ? hydrateSlotFilledConsultAnswer({
              slots: slotRes.slots,
              evaluation,
              region,
              pesticides: bundle.pesticides,
            })
          : {
              safe: false,
              answer: evaluation.deterministicAnswer,
              selectedAgents: [],
              violationReason: rawProseAudit.violationReason,
            };

        return NextResponse.json({
          ok: true,
          mode: hydrated.safe ? "live-sag-wiki" : "audit-fallback",
          providerName: hydrated.safe
            ? "植保规程核验 · 受控槽位解答"
            : "植保规程核验 · 安全兜底输出",
          kbVersion: bundle.version,
          answer: hydrated.safe ? hydrated.answer : evaluation.deterministicAnswer,
          confidenceLevel: evaluation.confidenceLevel,
          requiresExpertEscalation: evaluation.requiresExpertEscalation,
          guardrailWarning: evaluation.guardrailWarning,
          relatedPestId: evaluation.relatedPestId,
          relatedPestName: evaluation.relatedPestName,
          recommendedVideoId: evaluation.recommendedVideoId,
          sourceCitation: evaluation.standardCitation,
          standardCitation: evaluation.standardCitation,
          expertSource: evaluation.expertSource,
          retrievedTitles: evaluation.retrievedTitles,
        });
      }
    } catch (err) {
      console.warn(
        "[/api/rag] Constrained slot consult failed, falling back to deterministic Wiki composition:",
        err
      );
    }

    // Step 5: 0ms deterministic grounded fallback when no external LLM key is configured
    return NextResponse.json({
      ok: true,
      mode: "deterministic-wiki",
      providerName: "植保百科与用药规则库",
      kbVersion: bundle.version,
      answer: evaluation.deterministicAnswer,
      confidenceLevel: evaluation.confidenceLevel,
      requiresExpertEscalation: evaluation.requiresExpertEscalation,
      guardrailWarning: evaluation.guardrailWarning,
      relatedPestId: evaluation.relatedPestId,
      relatedPestName: evaluation.relatedPestName,
      recommendedVideoId: evaluation.recommendedVideoId,
      sourceCitation: evaluation.standardCitation,
      standardCitation: evaluation.standardCitation,
      expertSource: evaluation.expertSource,
      retrievedTitles: evaluation.retrievedTitles,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "咨询服务请求异常",
      },
      { status: 400 }
    );
  }
}
