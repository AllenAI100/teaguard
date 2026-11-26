import { buildPestOntologyPromptDigest } from "@/lib/knowledgeRag";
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

  if (jsonMode && config.provider === "openai") {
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

  const systemPrompt = `你是「茶园卫士 TeaGuard」的 AI 茶博士，面向广西一线中老年茶农解答茶园病虫害与安全用药问题。
【必须严格遵守的红线】
1. 只能依据下方【知识图谱检索结果】推荐药剂与安全间隔期天数，严禁编造未经验证的农药名称或缩短安全间隔期；
2. 距采茶 7 天内一律禁止化学农药，必须优先推荐物理/农艺或 0 天间隔期生物制剂；
3. 若当前产区预报有雨，必须提醒“雨前严禁叶面喷雾”；
4. 用温暖、接地气的大白话分点作答，总字数控制在 220 字以内，方便老人手机阅读。

【当前农事环境】
- 产区：${params.regionLabel}${params.plotName ? `（片区：${params.plotName}）` : ""}
- 实时气象：${params.weatherCapsule}
${params.contextSummary ? `- 问诊上下文：${params.contextSummary}` : ""}

【知识图谱检索结果（病虫害—症状—防治药剂）】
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
