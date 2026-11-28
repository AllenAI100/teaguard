import { NextRequest, NextResponse } from "next/server";
import { GUANGXI_REGIONS } from "@/data/guangxiData";
import {
  buildLocalRagFallbackAnswer,
  retrieveKnowledgeChunks,
} from "@/lib/knowledgeRag";
import { runRagConsultCompletion } from "@/lib/llmProvider";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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

    // Step 1: Retrieve top-K structured Knowledge Graph chunks + Published Cloud RAG Chunks from Supabase
    const retrieved = retrieveKnowledgeChunks(
      `${effectiveQuestion} ${body.contextSummary || ""}`,
      4
    );

    let cloudApprovedChunks: {
      title: string;
      content_text: string;
      related_pest_id: string | null;
      recommended_video_id: string | null;
    }[] = [];

    if (
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ) {
      try {
        const supabase = await createSupabaseServerClient();
        const { data: rows } = await supabase
          .from("rag_knowledge_chunks")
          .select(
            "title, content_text, related_pest_id, recommended_video_id, source_type"
          )
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(12);

        if (rows && rows.length > 0) {
          const qTokens = effectiveQuestion
            .replace(/[？?，,。！!、\s]/g, " ")
            .split(" ")
            .filter((t) => t.length >= 2);
          cloudApprovedChunks = rows
            .filter((r) => {
              if (qTokens.length === 0) return r.source_type === "approved_expert_qa";
              const hay = `${r.title} ${r.content_text}`;
              return qTokens.some((tk) => hay.includes(tk)) ||
                effectiveQuestion
                  .split("")
                  .filter((ch) => /[\u4e00-\u9fa5]/.test(ch))
                  .filter((ch) => `${r.title}${r.content_text}`.includes(ch))
                  .length >= 3;
            })
            .slice(0, 3);
        }
      } catch {
        // Keep local retrieval smoothly if cloud query times out
      }
    }

    const cloudBlock = cloudApprovedChunks.map(
      (c, idx) =>
        `[云端主审知识库 #${idx + 1}] ${c.title}\n${c.content_text}`
    );

    const localBlock = retrieved.map(
      (r, i) =>
        `[图谱 #${i + 1}] ${r.chunk.title}（出处：${r.chunk.citation}）\n${r.chunk.content}`
    );

    const combinedLines = [...cloudBlock, ...localBlock];
    const retrievedContextText =
      combinedLines.length > 0
        ? combinedLines.join("\n\n")
        : "未命中特定病虫节点，请遵循茶园通用绿色防控与农残红线原则作答。";

    const topPestChunk = retrieved.find((r) => r.chunk.pestId)?.chunk;
    const topVideoId =
      cloudApprovedChunks.find((c) => c.recommended_video_id)
        ?.recommended_video_id ||
      retrieved.find((r) => r.chunk.recommendedVideoId)?.chunk
        .recommendedVideoId;
    const topCitation =
      cloudApprovedChunks.length > 0
        ? "《TeaGuard 云端主审专家知识库 + 植保图谱》"
        : retrieved[0]?.chunk.citation ||
          "《TeaGuard 病虫害-症状-防治药剂知识图谱》";
    const allRetrievedTitles = [
      ...cloudApprovedChunks.map((c) => c.title),
      ...retrieved.map((r) => r.chunk.title),
    ].slice(0, 5);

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
          retrievedTitles: allRetrievedTitles,
        });
      }
    } catch (err) {
      console.warn("[/api/rag] LLM call failed, falling back to local RAG:", err);
    }

    // Step 3: Grounded deterministic local + cloud Knowledge-Graph RAG fallback
    const localAnswer = buildLocalRagFallbackAnswer({
      question: effectiveQuestion,
      region,
      retrieved,
    });

    const mergedAnswer =
      cloudApprovedChunks.length > 0
        ? `【主审专家入库解答】${cloudApprovedChunks[0].content_text}\n\n${localAnswer.answer}`
        : localAnswer.answer;

    return NextResponse.json({
      ok: true,
      mode: "local-rag",
      providerName:
        cloudApprovedChunks.length > 0
          ? "Supabase 云端主审知识库 + 图谱检索"
          : "本地知识图谱 RAG 检索（配置 Key 后启用 VLM 自然语言推理）",
      answer: mergedAnswer,
      relatedPestId:
        cloudApprovedChunks[0]?.related_pest_id || localAnswer.relatedPestId,
      relatedPestName: localAnswer.relatedPestName,
      recommendedVideoId: topVideoId || localAnswer.recommendedVideoId,
      sourceCitation: topCitation,
      retrievedTitles: allRetrievedTitles,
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
