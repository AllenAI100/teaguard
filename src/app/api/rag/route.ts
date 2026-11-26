import { NextRequest, NextResponse } from "next/server";
import { GUANGXI_REGIONS } from "@/data/guangxiData";
import {
  buildLocalRagFallbackAnswer,
  retrieveKnowledgeChunks,
} from "@/lib/knowledgeRag";
import { runRagConsultCompletion } from "@/lib/llmProvider";
import { RegionInfo } from "@/types/tea";

export const dynamic = "force-dynamic";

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
      question || "请结合上传的茶叶叶片照片，帮我判断可能是什么病虫害并给出安全防治建议。";

    // Step 1: Retrieve top-K structured Knowledge Graph chunks (病虫害-症状-防治药剂)
    const retrieved = retrieveKnowledgeChunks(
      `${effectiveQuestion} ${body.contextSummary || ""}`,
      4
    );

    const retrievedContextText =
      retrieved.length > 0
        ? retrieved
            .map(
              (r, i) =>
                `[${i + 1}] ${r.chunk.title}（出处：${r.chunk.citation}）\n${r.chunk.content}`
            )
            .join("\n\n")
        : "未命中特定病虫节点，请遵循广西茶园通用绿色防控与农残红线原则作答。";

    const topPestChunk = retrieved.find((r) => r.chunk.pestId)?.chunk;
    const topVideoId = retrieved.find((r) => r.chunk.recommendedVideoId)?.chunk
      .recommendedVideoId;
    const topCitation =
      retrieved[0]?.chunk.citation || "《TeaGuard 病虫害-症状-防治药剂知识图谱》";

    // Step 2: If VLM/LLM API key is configured, generate natural-language RAG answer
    try {
      const llmRes = await runRagConsultCompletion({
        question: effectiveQuestion,
        regionLabel: region.label,
        weatherCapsule: region.weatherCapsule,
        plotName: body.plotName,
        contextSummary: body.contextSummary,
        retrievedContext: retrievedContextText,
        imageDataUrl: body.imageDataUrl,
      });

      if (llmRes) {
        return NextResponse.json({
          ok: true,
          mode: "live-rag",
          providerName: llmRes.providerName,
          answer: llmRes.answer,
          relatedPestId: topPestChunk?.pestId,
          relatedPestName: topPestChunk?.pestName,
          recommendedVideoId: topVideoId,
          sourceCitation: topCitation,
          retrievedTitles: retrieved.map((r) => r.chunk.title),
        });
      }
    } catch (err) {
      console.warn("[/api/rag] LLM call failed, falling back to local RAG:", err);
    }

    // Step 3: Grounded deterministic local Knowledge-Graph RAG fallback
    const localAnswer = buildLocalRagFallbackAnswer({
      question: effectiveQuestion,
      region,
      retrieved,
    });

    return NextResponse.json({
      ok: true,
      mode: "local-rag",
      providerName: "本地知识图谱 RAG 检索（配置 Key 后启用 VLM 自然语言推理）",
      answer: localAnswer.answer,
      relatedPestId: localAnswer.relatedPestId,
      relatedPestName: localAnswer.relatedPestName,
      recommendedVideoId: localAnswer.recommendedVideoId,
      sourceCitation: localAnswer.sourceCitation,
      retrievedTitles: retrieved.map((r) => r.chunk.title),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "RAG request error",
      },
      { status: 400 }
    );
  }
}
