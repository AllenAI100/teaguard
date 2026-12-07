import { buildPestOntologyPromptDigest } from "@/lib/knowledgeRag";
import { ConstrainedConsultSlots } from "@/lib/sagWikiEngine";
import { serverFetch } from "@/lib/serverFetch";

export type AiProviderKind = "dashscope" | "gemini" | "openai" | "none";

export interface AiProviderConfig {
  configured: boolean;
  provider: AiProviderKind;
  providerDisplayName: string;
  apiKey: string;
  baseUrl?: string;
  visionModel: string;
  chatModel: string;
}

export function resolveAiProviderConfig(): AiProviderConfig {
  const forced = (process.env.TEAGUARD_AI_PROVIDER || "").toLowerCase();

  const dashscopeKey = process.env.DASHSCOPE_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  const useDashscope = (): AiProviderConfig => ({
    configured: true,
    provider: "dashscope",
    providerDisplayName: "通义千问 Qwen-VL",
    apiKey: dashscopeKey!,
    baseUrl:
      process.env.DASHSCOPE_BASE_URL?.trim() ||
      "https://dashscope.aliyuncs.com/compatible-mode/v1",
    visionModel: process.env.DASHSCOPE_VISION_MODEL?.trim() || "qwen-vl-max",
    chatModel: process.env.DASHSCOPE_CHAT_MODEL?.trim() || "qwen-plus",
  });

  const useGemini = (): AiProviderConfig => ({
    configured: true,
    provider: "gemini",
    providerDisplayName: "Google Gemini VLM",
    apiKey: geminiKey!,
    visionModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
    chatModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
  });

  const useOpenAI = (): AiProviderConfig => ({
    configured: true,
    provider: "openai",
    providerDisplayName: "OpenAI 兼容 VLM",
    apiKey: openaiKey!,
    baseUrl:
      process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
    visionModel: process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o-mini",
    chatModel: process.env.OPENAI_CHAT_MODEL?.trim() || "gpt-4o-mini",
  });

  if (forced === "dashscope" && dashscopeKey) return useDashscope();
  if (forced === "gemini" && geminiKey) return useGemini();
  if (forced === "openai" && openaiKey) return useOpenAI();

  if (dashscopeKey) return useDashscope();
  if (geminiKey) return useGemini();
  if (openaiKey) return useOpenAI();

  return {
    configured: false,
    provider: "none",
    providerDisplayName: "本地知识图谱演示引擎",
    apiKey: "",
    visionModel: "local-demo",
    chatModel: "local-rag",
  };
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2] };
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<
      string,
      unknown
    >;
  } catch {
    return null;
  }
}

async function callOpenAICompatible(params: {
  config: AiProviderConfig;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  imageDataUrl?: string;
  jsonMode?: boolean;
}): Promise<string> {
  const { config, model, systemPrompt, userPrompt, imageDataUrl, jsonMode } =
    params;
  const endpoint = `${(config.baseUrl || "").replace(/\/$/, "")}/chat/completions`;

  const userContent: unknown = imageDataUrl
    ? [
        { type: "text", text: userPrompt },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ]
    : userPrompt;

  const body: Record<string, unknown> = {
    model,
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userContent },
    ],
  };

  if (jsonMode && (config.provider === "openai" || config.provider === "dashscope")) {
    body.response_format = { type: "json_object" };
  }

  const res = await serverFetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
    timeoutMs: 25000,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json<{
    choices?: { message?: { content?: string } }[];
  }>();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty response content from OpenAI-compatible API");
  return text;
}

async function callGeminiRest(params: {
  config: AiProviderConfig;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  imageDataUrl?: string;
  jsonMode?: boolean;
}): Promise<string> {
  const { config, model, systemPrompt, userPrompt, imageDataUrl, jsonMode } =
    params;
  const geminiBase = (
    process.env.GEMINI_BASE_URL?.trim() ||
    "https://generativelanguage.googleapis.com"
  ).replace(/\/$/, "");
  const endpoint = `${geminiBase}/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const parts: Record<string, unknown>[] = [{ text: userPrompt }];
  if (imageDataUrl) {
    const parsed = parseDataUrl(imageDataUrl);
    if (parsed) {
      parts.push({
        inline_data: {
          mime_type: parsed.mimeType,
          data: parsed.base64,
        },
      });
    }
  }

  const body: Record<string, unknown> = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.2,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };

  const res = await serverFetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    timeoutMs: 25000,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json<{
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  }>();
  const text = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join("");
  if (!text) throw new Error("Empty response content from Gemini API");
  return text;
}

export interface VlmDiagnosisOutput {
  visualTags: string[];
  confidence: number;
  initialSummary: string;
  suspects: [
    {
      id: string;
      name: string;
      subtitle: string;
      probability: number;
      fieldCheckTip: string;
      visualCue: string;
    },
    {
      id: string;
      name: string;
      subtitle: string;
      probability: number;
      fieldCheckTip: string;
      visualCue: string;
    },
  ];
}

export async function runVlmVisionDiagnosis(params: {
  imageDataUrl?: string;
  voiceTranscript?: string;
  regionLabel: string;
  plotName?: string;
}): Promise<{ data: VlmDiagnosisOutput; providerName: string } | null> {
  const config = resolveAiProviderConfig();
  if (!config.configured) return null;

  const ontology = buildPestOntologyPromptDigest();
  const systemPrompt = `你是「茶园卫士 TeaGuard」的广西茶树植保视觉大模型专家，专门在复杂田间自然背景中识别茶小绿叶蝉、茶橙瘿螨等微小害虫及茶饼病、茶炭疽病等叶片病斑。
请结合下方广西茶园标准病虫害知识图谱 ID，输出严格合法的 JSON 对象（不要输出任何多余解释）：
${ontology}

输出 JSON 格式必须严格遵守：
{
  "visualTags": ["标签1", "标签2", "标签3"],
  "confidence": 76,
  "initialSummary": "用温和通俗大白话总结图像/口述里看到的症状，提醒茶农进一步核对（60字以内）",
  "suspects": [
    {
      "id": "必须从上方标准 id 中选择最可能的 Top1",
      "name": "中文标准名",
      "subtitle": "简短定位，如 刺吸式害虫 · 嫩梢为主",
      "probability": 76,
      "fieldCheckTip": "给茶农的一句话田间自查动作提示（如轻摇茶蓬看叶背）",
      "visualCue": "视觉特征要点"
    },
    {
      "id": "必须从上方标准 id 中选择第二可能的易混淆对象 Top2",
      "name": "中文标准名",
      "subtitle": "简短定位",
      "probability": 24,
      "fieldCheckTip": "与 Top1 区分的一句话田间自查提示",
      "visualCue": "视觉特征要点"
    }
  ]
}`;

  const userPrompt = [
    `当前产区：${params.regionLabel}${params.plotName ? `（片区：${params.plotName}）` : ""}`,
    params.voiceTranscript
      ? `茶农口述症状：${params.voiceTranscript}`
      : "茶农上传了一张茶树叶片现场照片，请仔细分析叶片正反面病斑、焦边或微小虫害特征。",
    "请严格按要求返回 JSON。",
  ].join("\n");

  const rawText =
    config.provider === "gemini"
      ? await callGeminiRest({
          config,
          model: config.visionModel,
          systemPrompt,
          userPrompt,
          imageDataUrl: params.imageDataUrl,
          jsonMode: true,
        })
      : await callOpenAICompatible({
          config,
          model: config.visionModel,
          systemPrompt,
          userPrompt,
          imageDataUrl: params.imageDataUrl,
          jsonMode: true,
        });

  const parsed = extractJsonObject(rawText);
  if (
    !parsed ||
    !Array.isArray(parsed.visualTags) ||
    !Array.isArray(parsed.suspects) ||
    parsed.suspects.length < 2
  ) {
    return null;
  }

  const suspects = parsed.suspects as Record<string, unknown>[];
  const confidenceNum = Number(parsed.confidence);
  const safeConfidence = Number.isFinite(confidenceNum)
    ? Math.min(Math.max(Math.round(confidenceNum), 45), 95)
    : 75;

  return {
    providerName: config.providerDisplayName,
    data: {
      visualTags: (parsed.visualTags as unknown[])
        .map((t) => String(t).replace(/^#/, "").trim())
        .filter(Boolean)
        .slice(0, 4),
      confidence: safeConfidence,
      initialSummary: String(
        parsed.initialSummary || "已完成视觉特征提取，请按下方田间自查提示确认。"
      ),
      suspects: [
        {
          id: String(suspects[0].id || "leafhopper"),
          name: String(suspects[0].name || "茶小绿叶蝉"),
          subtitle: String(suspects[0].subtitle || "高疑似对象"),
          probability: Number(suspects[0].probability) || safeConfidence,
          fieldCheckTip: String(
            suspects[0].fieldCheckTip || "观察茶芽与叶背是否有对应典型特征"
          ),
          visualCue: String(suspects[0].visualCue || ""),
        },
        {
          id: String(suspects[1].id || "drought-scorch"),
          name: String(suspects[1].name || "旱害 / 日灼"),
          subtitle: String(suspects[1].subtitle || "易混淆需排除"),
          probability:
            Number(suspects[1].probability) || Math.max(100 - safeConfidence, 15),
          fieldCheckTip: String(
            suspects[1].fieldCheckTip || "检查周边茶树及叶片特征进一步排除"
          ),
          visualCue: String(suspects[1].visualCue || ""),
        },
      ],
    },
  };
}

export async function runRagConsultCompletion(params: {
  question: string;
  regionLabel: string;
  weatherCapsule: string;
  plotName?: string;
  contextSummary?: string;
  retrievedContext: string;
  imageDataUrl?: string;
}): Promise<{ answer: string; providerName: string } | null> {
  const config = resolveAiProviderConfig();
  if (!config.configured) return null;

  const systemPrompt = `你是「茶园卫士」的专业茶树植保农艺师，面向一线茶叶种植与管理人员解答病虫害鉴别与安全用药问题。
【必须严格遵守的安全铁律】
1. 只能严格依据下方【精准用药与安全核验事实】与【植保百科条目】中的药剂名称、安全间隔期天数（PHI）与 15 升桶配比作答，严禁编造、臆测任何未列出的农药、偏方或缩短安全间隔期；
2. 距采茶 7 天内严禁推荐任何化学合成农药，必须优先推荐物理农艺或 0 天安全间隔期生物制剂；
3. 若当前产区预报有雨，必须明确提醒「雨前严禁叶面喷雾，需等雨停叶面明水晾干后再施药」；
4. 若遇到无法确定或超出已有依据的细节，必须坦诚说明「建议先咨询农技专家核实后再做决策」，严禁硬编结论；
5. 用平等、利落、通俗的农艺同行口吻分点作答（先结论、再规程建议、再实操要点与避坑提醒），严禁使用系统 Emoji，严禁出现任何研发技术缩写，总字数控制在 260 字以内。

【当前农事环境】
- 产区：${params.regionLabel}${params.plotName ? `（片区：${params.plotName}）` : ""}
- 实时气象：${params.weatherCapsule}
${params.contextSummary ? `- 问诊上下文：${params.contextSummary}` : ""}

【已核验植保事实与百科全文】
${params.retrievedContext}`;

  const modelToUse = params.imageDataUrl ? config.visionModel : config.chatModel;
  const answer =
    config.provider === "gemini"
      ? await callGeminiRest({
          config,
          model: modelToUse,
          systemPrompt,
          userPrompt: params.question,
          imageDataUrl: params.imageDataUrl,
        })
      : await callOpenAICompatible({
          config,
          model: modelToUse,
          systemPrompt,
          userPrompt: params.question,
          imageDataUrl: params.imageDataUrl,
        });

  return {
    answer: answer.trim(),
    providerName: config.providerDisplayName,
  };
}

export interface AllowedAgentSlotOption {
  agentId: string;
  category: string;
  targetDescription: string;
}

/**
 * Constrained JSON slot-selection call for `/api/rag`.
 *
 * The LLM is ONLY allowed to select agent IDs from `allowedAgents` and write
 * qualitative `symptomAnalysis` + `agronomicActions`. All pesticide names,
 * PHI days, 15L knapsack dosages, and standard citations are hydrated by
 * deterministic TypeScript code from `kb-bundle.json`.
 */
export async function runConstrainedSlotConsult(params: {
  question: string;
  regionLabel: string;
  weatherCapsule: string;
  plotName?: string;
  contextSummary?: string;
  wikiDigest: string;
  allowedAgents: AllowedAgentSlotOption[];
  imageDataUrl?: string;
}): Promise<{ slots: ConstrainedConsultSlots; providerName: string } | null> {
  const config = resolveAiProviderConfig();
  if (!config.configured) return null;

  const allowedBlock =
    params.allowedAgents.length > 0
      ? params.allowedAgents
          .map(
            (a) =>
              `- agentId: "${a.agentId}" | 类型: ${a.category} | 适用靶标说明: ${a.targetDescription}`
          )
          .join("\n")
      : "（当前窗口无允许推荐的药剂 ID，selectedAgentIds 必须返回空数组 []）";

  const systemPrompt = `你是「茶园卫士」茶树植保农艺师。你只负责从合法候选 ID 中挑选药剂槽位并撰写定性田间判断与物理农艺措施，具体药名、浓度、毫升克数、稀释倍数与安全间隔期全部由后端合规引擎自动回填。

【必须遵守的输出契约】
只允许输出一个合法 JSON 对象（不要包含任何 Markdown 说明文字）：
{
  "selectedAgentIds": ["从下方合法候选列表中选择 0 至 2 个最贴切的 agentId"],
  "symptomAnalysis": "一句话平实同行口吻的田间症状鉴别结论（60字以内）",
  "agronomicActions": [
    "非化学物理或农艺操作要点1（如勤采、插粘虫板高度、剪除病叶装袋、清沟排湿等）",
    "非化学物理或农艺操作要点2"
  ]
}

【安全硬红线（违反任一条将被审计器直接拦截丢弃）】
1. selectedAgentIds 只能填写下方【当前窗口允许选用的合法药剂 ID】中的原样 agentId，严禁自造 ID；若无需用药或列表为空则填 []。
2. symptomAnalysis 与 agronomicActions 文本中严禁写出任何农药名称（含生物药与化学药名），严禁出现任何浓度百分比（%）、毫升数（ml/毫升）、克数（g/L/克）或稀释倍数（倍液/倍）。
3. 严禁使用系统 Emoji，严禁暴露任何研发技术缩写，口吻平实专业。

【当前农事环境】
- 产区：${params.regionLabel}${params.plotName ? `（片区：${params.plotName}）` : ""}
- 实时气象：${params.weatherCapsule}
${params.contextSummary ? `- 问诊上下文：${params.contextSummary}` : ""}

【当前窗口允许选用的合法药剂 ID（仅 ID 与靶标说明）】
${allowedBlock}

【植保百科症状与农艺背景】
${params.wikiDigest}`;

  const modelToUse = params.imageDataUrl ? config.visionModel : config.chatModel;
  const rawText =
    config.provider === "gemini"
      ? await callGeminiRest({
          config,
          model: modelToUse,
          systemPrompt,
          userPrompt: `${params.question}\n请严格按上述 JSON 结构输出。`,
          imageDataUrl: params.imageDataUrl,
          jsonMode: true,
        })
      : await callOpenAICompatible({
          config,
          model: modelToUse,
          systemPrompt,
          userPrompt: `${params.question}\n请严格按上述 JSON 结构输出。`,
          imageDataUrl: params.imageDataUrl,
          jsonMode: true,
        });

  const parsed = extractJsonObject(rawText);
  if (
    !parsed ||
    !Array.isArray(parsed.selectedAgentIds) ||
    typeof parsed.symptomAnalysis !== "string" ||
    !parsed.symptomAnalysis.trim() ||
    !Array.isArray(parsed.agronomicActions)
  ) {
    return null;
  }

  return {
    providerName: config.providerDisplayName,
    slots: {
      selectedAgentIds: (parsed.selectedAgentIds as unknown[]).map((id) =>
        String(id).trim()
      ),
      symptomAnalysis: parsed.symptomAnalysis.trim(),
      agronomicActions: (parsed.agronomicActions as unknown[])
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, 4),
    },
  };
}
