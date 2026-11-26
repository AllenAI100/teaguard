import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import { VIDEO_TUTORIAL_LIBRARY, getVideosForPest } from "@/data/v2Data";
import { RegionInfo } from "@/types/tea";

export interface KnowledgeGraphChunk {
  id: string;
  title: string;
  pestId?: string;
  pestName?: string;
  category: "pest-graph" | "guardrail-policy";
  content: string;
  citation: string;
  keywords: string[];
  recommendedVideoId?: string;
}

export interface RetrievedChunkResult {
  chunk: KnowledgeGraphChunk;
  score: number;
}

const GUARDRAIL_POLICY_CHUNKS: KnowledgeGraphChunk[] = [
  {
    id: "policy-phi-redline",
    title: "茶叶农残安全间隔期（PHI）红线规范",
    category: "guardrail-policy",
    citation: "《GB 2763 茶叶农药最大残留限量与安全间隔期速查表》",
    recommendedVideoId: "vid-leafhopper-board",
    keywords: [
      "安全间隔期",
      "农残",
      "采茶",
      "几天",
      "联苯菊酯",
      "虫螨腈",
      "苦参碱",
      "印楝素",
      "吡唑醚菌酯",
      "白僵菌",
      "枯草芽孢杆菌",
      "禁用",
      "化学农药",
    ],
    content:
      "核心农残红线规则：距采茶 7 天内（3天内或4-7天）绝对禁止使用所有化学农药（如联苯菊酯需10天、虫螨腈需14天、吡唑醚菌酯需10天、哒螨灵需14天、苯醚甲环唑需14天），必须自动切换为物理/农艺防控（黄绿粘虫板、分批抢采、手工摘除病叶）或安全间隔期 0 天的生物制剂（球孢白僵菌、枯草芽孢杆菌、苏云金杆菌 Bt、茶尺蠖病毒）。0.3%印楝素安全间隔期为 3 天，0.5%苦参碱为 5 天，2%宁南霉素为 5 天。",
  },
  {
    id: "policy-weather-rain",
    title: "降雨天气与茶园叶面喷雾气象护栏规范",
    category: "guardrail-policy",
    citation: "《广西茶园绿色防控与气象农事作业规范》第 3.2 节",
    recommendedVideoId: "vid-blister-safety",
    keywords: [
      "下雨",
      "中雨",
      "阵雨",
      "降雨",
      "天气",
      "喷药",
      "打药",
      "叶面喷雾",
      "雨停",
      "湿度",
    ],
    content:
      "气象护栏规则：当未来 48 小时降雨概率 ≥50% 或预计有阵雨/中雨以上降水时，今日严禁叶面喷雾，避免药液在 4 小时内被雨水冲刷流失造成浪费与面源污染。雨前应优先开展非喷雾农艺措施（摘除病叶装袋深埋、插设粘虫板、清通茶行排水沟），待雨停茶蓬无明水后再于傍晚 16:30 后规范作业。",
  },
  {
    id: "policy-drought-scorch",
    title: "茶园旱害/日灼与虫害焦边田间鉴别指南",
    category: "guardrail-policy",
    citation: "《广西早春茶主要刺吸害虫与非侵染性胁迫鉴别手册》",
    recommendedVideoId: "vid-leafhopper-id",
    keywords: [
      "旱害",
      "日灼",
      "晒伤",
      "焦边",
      "干裂",
      "浇水",
      "向阳坡",
      "叶面肥",
      "烧叶",
    ],
    content:
      "旱害/日灼鉴别：虽同样引起嫩叶焦边，但摇晃茶蓬无活虫、向阳坡整片均匀发生、茶行土壤发白干裂。确诊旱害后严禁盲目喷洒杀虫剂或高浓度叶面肥（防二次烧叶），应先铺干草/秸秆保墒降温，傍晚土温下降后灌水抗旱。",
  },
];

function buildAllKnowledgeChunks(): KnowledgeGraphChunk[] {
  const pestChunks: KnowledgeGraphChunk[] = GUANGXI_PEST_KNOWLEDGE.map(
    (pest) => {
      const relationSummary = pest.relations
        .map(
          (r) =>
            `${pest.name} → ${r.relationType} → ${r.targetName}（${r.explanation}）`
        )
        .join("；");

      const bioSummary = pest.controlPlan.biological
        .map((b) => `${b.name}（${b.usage}，安全间隔期 ${b.phiDays} 天）`)
        .join("；");

      const chemSummary = pest.controlPlan.chemical
        .map(
          (c) =>
            `${c.name}（${c.usage}，安全间隔期 ${c.phiDays} 天${
              c.warning ? `，警示：${c.warning}` : ""
            }）`
        )
        .join("；");

      const vids = getVideosForPest(pest.id);

      return {
        id: `pest-${pest.id}`,
        title: `${pest.name}${pest.alias ? `（俗称：${pest.alias}）` : ""}`,
        pestId: pest.id,
        pestName: pest.name,
        category: "pest-graph",
        citation: `《TeaGuard 病虫害-症状-防治药剂知识图谱 · ${pest.name}》`,
        recommendedVideoId: vids[0]?.id,
        keywords: [
          pest.name,
          ...(pest.alias ? pest.alias.split(/[\/\s、]+/) : []),
          pest.category === "pest" ? "虫害" : "病害",
          pest.harmParts,
          pest.peakMonths,
          ...pest.relations.map((r) => r.targetName),
          ...pest.controlPlan.biological.map((b) => b.name),
          ...pest.controlPlan.chemical.map((c) => c.name),
        ],
        content: [
          `【对象】${pest.name}（${pest.category === "pest" ? "核心虫害" : "核心病害"}，广西高发期：${pest.peakMonths}，危害部位：${pest.harmParts}）`,
          `【核心特征】${pest.oneLineFeature}`,
          `【典型症状】${pest.typicalSymptoms.join(" ")}`,
          `【知识图谱关联】${relationSummary}`,
          `【物理/农艺防控（安全间隔期 0 天）】${pest.controlPlan.physicalAgronomic.methods.join("；")}（要点：${pest.controlPlan.physicalAgronomic.note}）`,
          `【生物制剂】${bioSummary}`,
          `【化学药剂及安全间隔期】${chemSummary}`,
        ].join("\n"),
      };
    }
  );

  return [...pestChunks, ...GUARDRAIL_POLICY_CHUNKS];
}

const ALL_CHUNKS = buildAllKnowledgeChunks();

function extractBigrams(text: string): string[] {
  const clean = text
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9]/g, "");
  const grams: string[] = [];
  for (let i = 0; i < clean.length - 1; i++) {
    grams.push(clean.slice(i, i + 2));
  }
  return grams;
}

/**
 * Retrieve top-K structured chunks from the 「病虫害 — 症状 — 防治药剂」 Knowledge Graph.
 */
export function retrieveKnowledgeChunks(
  query: string,
  topK = 4
): RetrievedChunkResult[] {
  const qLower = query.toLowerCase();
  const qBigrams = extractBigrams(query);

  const scored: RetrievedChunkResult[] = ALL_CHUNKS.map((chunk) => {
    let score = 0;

    // 1. Direct exact keyword / entity matches (highest precision)
    for (const kw of chunk.keywords) {
      const k = kw.toLowerCase().trim();
      if (k.length >= 2 && qLower.includes(k)) {
        score += k.length >= 3 ? 12 : 7;
      }
    }

    // 2. Title match boost
    if (chunk.pestName && qLower.includes(chunk.pestName.toLowerCase())) {
      score += 18;
    }

    // 3. Bigram overlap across full structured content
    const contentLower = `${chunk.title} ${chunk.content}`.toLowerCase();
    for (const bg of qBigrams) {
      if (contentLower.includes(bg)) {
        score += 1.2;
      }
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.filter((item) => item.score >= 2).slice(0, topK);
}

/**
 * Compact ontology digest injected into VLM system prompt so VLM aligns its
 * visual classification with our 12 Guangxi pests + drought-scorch IDs.
 */
export function buildPestOntologyPromptDigest(): string {
  const items = GUANGXI_PEST_KNOWLEDGE.map(
    (p) =>
      `- id="${p.id}" | name="${p.name}" (${p.category === "pest" ? "虫害" : "病害"}) | 特征：${p.oneLineFeature}`
  );
  items.push(
    `- id="drought-scorch" | name="旱害 / 日灼" (生理性胁迫) | 特征：向阳坡整片焦边失水发脆，摇晃茶树无活虫`
  );
  return items.join("\n");
}

/**
 * Deterministic grounded local RAG synthesizer when no external LLM key is configured.
 */
export function buildLocalRagFallbackAnswer(params: {
  question: string;
  region: RegionInfo;
  retrieved: RetrievedChunkResult[];
}): {
  answer: string;
  relatedPestId?: string;
  relatedPestName?: string;
  recommendedVideoId?: string;
  sourceCitation: string;
} {
  const { question, region, retrieved } = params;
  const q = question.toLowerCase();

  // Weather-focused inquiry
  if (
    q.includes("雨") ||
    (q.includes("喷药") && (q.includes("今天") || q.includes("明天")))
  ) {
    return {
      answer: region.rainAlert
        ? `当前「${region.label}」气象显示「${region.weatherCapsule}」。**今日严禁叶面喷雾！** 药液遇雨极易冲刷流失，既白花药钱又污染茶园。建议今天先做农艺措施（摘病叶、插粘板、通水沟），等雨停叶片不滴水后于傍晚 16:30 后再作业。`
        : `当前「${region.label}」未来 48 小时无明显降雨（${region.weatherCapsule}），天气条件适宜。若需叶面作业请核对距离采茶的安全间隔期，建议傍晚 16:30 后避开烈日喷施。`,
      recommendedVideoId: "vid-blister-safety",
      sourceCitation: "《广西茶园绿色防控与气象农事作业规范》第 3.2 节",
    };
  }

  // Top matched knowledge graph item
  const top = retrieved[0]?.chunk;
  if (top) {
    if (top.pestId) {
      const pest = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === top.pestId);
      if (pest) {
        const bio = pest.controlPlan.biological[0];
        const chem = pest.controlPlan.chemical[0];
        const rel = pest.relations[0];
        return {
          answer: [
            `根据知识图谱匹配，您咨询的情况高度关联 **「${pest.name}」**（${pest.peakMonths}高发）：`,
            `• **怎么辨认**：${pest.oneLineFeature}`,
            rel
              ? `• **图谱提醒（${rel.relationType}）**：注意与「${rel.targetName}」区分/联防——${rel.explanation}`
              : "",
            `• **采茶期绿色方案（0天间隔）**：${pest.controlPlan.physicalAgronomic.methods[0]}`,
            `• **用药与安全间隔期**：生物制剂可选 ${bio.name}（安全间隔期 **${bio.phiDays} 天**）；化学药剂如 ${chem.name} 安全间隔期长达 **${chem.phiDays} 天**，临近采茶严禁使用！`,
          ]
            .filter(Boolean)
            .join("\n"),
          relatedPestId: pest.id,
          relatedPestName: pest.name,
          recommendedVideoId: top.recommendedVideoId,
          sourceCitation: top.citation,
        };
      }
    }

    // Policy chunk matched (PHI / drought)
    return {
      answer: `${top.content}\n\n（当前产区：${region.label}，实时气象状态：${region.weatherCapsule}）`,
      relatedPestId: retrieved.find((r) => r.chunk.pestId)?.chunk.pestId,
      relatedPestName: retrieved.find((r) => r.chunk.pestName)?.chunk.pestName,
      recommendedVideoId: top.recommendedVideoId,
      sourceCitation: top.citation,
    };
  }

  // Default helpful guidance
  const defaultVideo = VIDEO_TUTORIAL_LIBRARY.find(
    (v) => v.id === "vid-photo-guide"
  );
  return {
    answer: `已为您检索 TeaGuard 广西茶园知识图谱（当前产区：${region.label}）：\n1. 若现场症状较复杂，建议点下方 **「传照片」或「传短视频」** 顺光拍清嫩芽和叶背；\n2. 若距离采茶不足 7 天，系统一律拦截化学农药，建议优先采用物理/农艺或 0 天间隔期生物制剂；\n3. 您也可以直接点上方 **「发给专家」**，由广西农技专家人工看图复核！`,
    recommendedVideoId: defaultVideo?.id,
    sourceCitation: "《TeaGuard 病虫害-症状-防治药剂知识图谱》",
  };
}
