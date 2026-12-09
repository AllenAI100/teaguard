import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import { INITIAL_TEA_PLOTS } from "@/data/v2Data";
import {
  PesticideRegistryRow,
  queryPestCompliancePlan,
} from "@/lib/sagWikiEngine";
import {
  DiagnosisRecord,
  ExpertConsultTicket,
  HarvestWindow,
  PestKnowledgeItem,
  TeaPlot,
} from "@/types/tea";

export const GUEST_DEMO_USER_ID = "guest-demo";

export interface UserDemoBundle {
  plots: TeaPlot[];
  records: DiagnosisRecord[];
  tickets: ExpertConsultTicket[];
}

interface DemoStoreSchema {
  version: 1;
  users: Record<string, UserDemoBundle>;
}

const IS_SERVERLESS_RUNTIME = Boolean(
  process.env.VERCEL ||
    process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.env.NETLIFY
);

const STORE_FILE_PATH = IS_SERVERLESS_RUNTIME
  ? path.join(os.tmpdir(), "teaguard-demo-store.json")
  : path.join(process.cwd(), "data", "demo-store.json");

let memoryFallbackStore: DemoStoreSchema | null = null;

function cloneInitialPlots(): TeaPlot[] {
  return INITIAL_TEA_PLOTS.map((plot) => ({ ...plot }));
}

function normalizeUserId(userId?: string | null): string {
  const cleaned = (userId || "").trim();
  return cleaned || GUEST_DEMO_USER_ID;
}

function formatNowShort(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `刚刚 ${hh}:${mm}`;
}

function buildTicketNo(seq: number): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `TG-${yyyy}${mm}${dd}-${String(seq).padStart(2, "0")}`;
}

function readStoreFile(): DemoStoreSchema {
  try {
    if (!fs.existsSync(STORE_FILE_PATH)) {
      return memoryFallbackStore ?? { version: 1, users: {} };
    }
    const raw = fs.readFileSync(STORE_FILE_PATH, "utf8");
    if (!raw.trim()) {
      return memoryFallbackStore ?? { version: 1, users: {} };
    }
    const parsed = JSON.parse(raw) as Partial<DemoStoreSchema>;
    if (!parsed || typeof parsed !== "object" || !parsed.users) {
      return memoryFallbackStore ?? { version: 1, users: {} };
    }
    const hydrated: DemoStoreSchema = {
      version: 1,
      users: parsed.users,
    };
    memoryFallbackStore = hydrated;
    return hydrated;
  } catch {
    return memoryFallbackStore ?? { version: 1, users: {} };
  }
}

function writeStoreFile(store: DemoStoreSchema): void {
  memoryFallbackStore = store;
  const dir = path.dirname(STORE_FILE_PATH);
  const tmpPath = `${STORE_FILE_PATH}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmpPath, STORE_FILE_PATH);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // ignore cleanup failure
    }
    // Serverless / read-only FS fallback: keep latest state in memory instead of throwing 500
  }
}

function ensureUserBundle(
  store: DemoStoreSchema,
  userId?: string | null
): { uid: string; bundle: UserDemoBundle; initialized: boolean } {
  const uid = normalizeUserId(userId);
  const existing = store.users[uid];

  if (!existing) {
    const fresh: UserDemoBundle = {
      plots: cloneInitialPlots(),
      records: [],
      tickets: [],
    };
    store.users[uid] = fresh;
    return { uid, bundle: fresh, initialized: true };
  }

  let mutated = false;
  if (!Array.isArray(existing.plots) || existing.plots.length === 0) {
    existing.plots = cloneInitialPlots();
    mutated = true;
  }
  if (!Array.isArray(existing.records)) {
    existing.records = [];
    mutated = true;
  }
  if (!Array.isArray(existing.tickets)) {
    existing.tickets = [];
    mutated = true;
  }

  return { uid, bundle: existing, initialized: mutated };
}

export function getUserDemoBundle(userId?: string | null): UserDemoBundle {
  const store = readStoreFile();
  const { bundle, initialized } = ensureUserBundle(store, userId);
  if (initialized) {
    writeStoreFile(store);
  }
  return bundle;
}

export function saveDemoRecord(
  userId: string | null | undefined,
  record: DiagnosisRecord
): { record: DiagnosisRecord; records: DiagnosisRecord[] } {
  const store = readStoreFile();
  const { bundle } = ensureUserBundle(store, userId);

  const cleanImage =
    record.image && !record.image.startsWith("blob:")
      ? record.image
      : "/images/tea_leafhopper_damage.jpg";

  const normalized: DiagnosisRecord = {
    ...record,
    id: record.id || `rec-${Date.now()}`,
    timestamp: record.timestamp || formatNowShort(),
    image: cleanImage,
    adopted: Boolean(record.adopted),
  };

  const existingIdx = bundle.records.findIndex((r) => r.id === normalized.id);
  if (existingIdx >= 0) {
    bundle.records[existingIdx] = normalized;
  } else {
    bundle.records.unshift(normalized);
  }
  bundle.records = bundle.records.slice(0, 50);

  writeStoreFile(store);
  return { record: normalized, records: bundle.records };
}

export function toggleDemoRecordAdopted(
  userId: string | null | undefined,
  recordId: string,
  adopted?: boolean
): { record: DiagnosisRecord | null; records: DiagnosisRecord[] } {
  const store = readStoreFile();
  const { bundle } = ensureUserBundle(store, userId);

  const target = bundle.records.find((r) => r.id === recordId) || null;
  if (target) {
    target.adopted =
      typeof adopted === "boolean" ? adopted : !Boolean(target.adopted);
    writeStoreFile(store);
  }

  return { record: target, records: bundle.records };
}

export function addDemoTeaPlot(
  userId: string | null | undefined,
  input: {
    id?: string;
    regionId?: string;
    name: string;
    areaMu?: string;
    terrainNote?: string;
    isOrganicCertified?: boolean;
  }
): { plot: TeaPlot; plots: TeaPlot[] } {
  const store = readStoreFile();
  const { bundle } = ensureUserBundle(store, userId);

  const newPlot: TeaPlot = {
    id: input.id || `plot-${Date.now()}`,
    regionId: input.regionId || "sanjiang",
    name: input.name.trim() || "新建茶园片区",
    areaMu: (input.areaMu || "6 亩").trim(),
    terrainNote:
      input.terrainNote ||
      (input.isOrganicCertified ? "有机管理建档片区" : "茶农常驻自建片区"),
    isCustom: true,
    isOrganicCertified: Boolean(input.isOrganicCertified),
  };

  bundle.plots.unshift(newPlot);
  writeStoreFile(store);
  return { plot: newPlot, plots: bundle.plots };
}

const PEST_KEYWORD_MATCHERS: { pestId: string; keywords: string[] }[] = [
  {
    pestId: "blister-blight",
    keywords: ["茶饼病", "叶肿病", "肉包子", "白粉鼓包", "白色粉状", "白包"],
  },
  {
    pestId: "white-scab",
    keywords: ["茶白星病", "白星病", "胡椒斑", "盐星", "灰白小圆"],
  },
  {
    pestId: "anthracnose",
    keywords: ["茶炭疽病", "炭疽", "褐枯病", "灰白干斑", "深褐线"],
  },
  {
    pestId: "sooty-mold",
    keywords: ["茶煤病", "煤污病", "锅底灰", "黑烟灰", "黑霉"],
  },
  {
    pestId: "spiny-whitefly",
    keywords: ["黑刺粉虱", "粉虱", "黑虱子", "白蜡边", "蜜露"],
  },
  {
    pestId: "tea-thrips",
    keywords: ["茶黄蓟马", "蓟马", "锉伤", "砂纸磨"],
  },
  {
    pestId: "orange-mite",
    keywords: ["茶橙瘿螨", "瘿螨", "锈壁虱", "红叶螨", "古铜色"],
  },
  {
    pestId: "tea-geometrid",
    keywords: ["灰茶尺蠖", "茶尺蠖", "尺蠖", "拱拱虫", "量步虫", "光杆"],
  },
  {
    pestId: "tea-tussock-moth",
    keywords: ["茶毛虫", "毒毛虫", "摆头虫", "毒毛", "红疹"],
  },
  {
    pestId: "tea-leaf-beetle",
    keywords: ["茶角胸叶甲", "角胸叶甲", "叶甲", "黑壳虫", "跳甲", "筛子"],
  },
  {
    pestId: "green-mirid-bug",
    keywords: ["绿盲蝽", "盲蝽", "破叶疯", "花叶虫", "小臭虫"],
  },
  {
    pestId: "leafhopper",
    keywords: ["茶小绿叶蝉", "小绿叶蝉", "叶蝉", "浮尘子", "横着爬", "小绿虫"],
  },
];

export function inferPestIdFromText(rawText: string): string | undefined {
  const text = (rawText || "").trim();
  if (!text) return undefined;

  for (const item of PEST_KEYWORD_MATCHERS) {
    if (item.keywords.some((kw) => text.includes(kw))) {
      return item.pestId;
    }
  }

  if (
    text.includes("旱害") ||
    text.includes("日灼") ||
    text.includes("晒伤")
  ) {
    return "drought-scorch";
  }

  return undefined;
}

export function createDemoExpertTicket(
  userId: string | null | undefined,
  ticketInput: Partial<ExpertConsultTicket> & { question?: string }
): { ticket: ExpertConsultTicket; tickets: ExpertConsultTicket[] } {
  const store = readStoreFile();
  const { bundle } = ensureUserBundle(store, userId);

  const summary = (
    ticketInput.questionSummary ||
    ticketInput.question ||
    "茶园叶片出现异常症状，申请农技专家看图复核防治与采前安全方案。"
  ).trim();

  const textForInference = `${summary} ${(ticketInput.aiVisualTags || []).join(" ")}`;
  const inferredFromText = inferPestIdFromText(textForInference);

  const normalized: ExpertConsultTicket = {
    id: ticketInput.id || `exp-${Date.now()}`,
    ticketNo:
      ticketInput.ticketNo || buildTicketNo(bundle.tickets.length + 1),
    timestamp: ticketInput.timestamp || formatNowShort(),
    regionLabel: ticketInput.regionLabel || "广西·三江县",
    plotName: ticketInput.plotName || bundle.plots[0]?.name || "常驻茶园片区",
    isOrganicPlot: Boolean(ticketInput.isOrganicPlot),
    status: ticketInput.status || "pending",
    expertName: ticketInput.expertName || "韦高级农艺师",
    expertTitle:
      ticketInput.expertTitle || "县域茶业农技站 · 茶园植保专家",
    questionSummary: summary,
    harvestLabel: ticketInput.harvestLabel || "未填写",
    weatherNote: ticketInput.weatherNote || "多云 · 适宜田间作业",
    mediaImage:
      ticketInput.mediaImage && !ticketInput.mediaImage.startsWith("blob:")
        ? ticketInput.mediaImage
        : undefined,
    mediaVideoUrl:
      ticketInput.mediaVideoUrl &&
      !ticketInput.mediaVideoUrl.startsWith("blob:")
        ? ticketInput.mediaVideoUrl
        : undefined,
    aiTop1PestId: inferredFromText || ticketInput.aiTop1PestId || undefined,
    aiVisualTags: ticketInput.aiVisualTags || [],
    expertPestId: ticketInput.expertPestId,
    isAiOverridden: ticketInput.isAiOverridden,
    expertReply: ticketInput.expertReply,
  };

  const existingIdx = bundle.tickets.findIndex((t) => t.id === normalized.id);
  if (existingIdx >= 0) {
    bundle.tickets[existingIdx] = normalized;
  } else {
    bundle.tickets.unshift(normalized);
  }
  bundle.tickets = bundle.tickets.slice(0, 50);

  writeStoreFile(store);
  return { ticket: normalized, tickets: bundle.tickets };
}

interface PestExpertProfile {
  conclusionTitle: string;
  fieldEvidence: string;
  videoId: string;
}

const PEST_EXPERT_PROFILES: Record<string, PestExpertProfile> = {
  leafhopper: {
    conclusionTitle: "茶小绿叶蝉刺吸危害",
    fieldEvidence:
      "嫩梢叶尖与叶缘失绿焦黄、芽头生长放缓，符合茶小绿叶蝉刺吸特征",
    videoId: "vid-leafhopper-board",
  },
  "tea-geometrid": {
    conclusionTitle: "灰茶尺蠖幼虫啃食危害",
    fieldEvidence:
      "嫩叶与成叶边缘呈不规则大口缺刻，符合灰茶尺蠖低中龄期取食症状",
    videoId: "vid-leafhopper-board",
  },
  "orange-mite": {
    conclusionTitle: "茶橙瘿螨刺吸危害",
    fieldEvidence:
      "叶片失去油光转呈暗红古铜色、叶背带细微蜕皮粉感，属典型茶橙瘿螨危害",
    videoId: "vid-photo-guide",
  },
  "spiny-whitefly": {
    conclusionTitle: "黑刺粉虱聚集危害",
    fieldEvidence:
      "茶蓬中下部老叶背面附着黑亮带白蜡边若虫并排泄蜜露，确认为黑刺粉虱",
    videoId: "vid-whitefly-sooty",
  },
  "tea-thrips": {
    conclusionTitle: "茶黄蓟马锉吸危害",
    fieldEvidence:
      "嫩叶背面沿主脉两侧出现红褐色纵行粗糙锉痕、芽叶变脆，确认为茶黄蓟马",
    videoId: "vid-leafhopper-board",
  },
  "tea-tussock-moth": {
    conclusionTitle: "茶毛虫低龄群聚危害",
    fieldEvidence:
      "叶背幼虫成群啃食叶肉呈半透明网状并带毒毛，确认为茶毛虫虫窝",
    videoId: "vid-leafhopper-board",
  },
  "tea-leaf-beetle": {
    conclusionTitle: "茶角胸叶甲咬食危害",
    fieldEvidence:
      "嫩叶与二三叶布满筛孔状圆形小洞、成虫受惊假死落地，确认为茶角胸叶甲",
    videoId: "vid-leafhopper-board",
  },
  "green-mirid-bug": {
    conclusionTitle: "早春绿盲蝽刺吸破叶",
    fieldEvidence:
      "芽头散生红褐针尖斑点、展叶后拉裂成不规则碎洞，确认为绿盲蝽危害",
    videoId: "vid-leafhopper-id",
  },
  "blister-blight": {
    conclusionTitle: "高山早春茶饼病",
    fieldEvidence:
      "嫩叶正面浅黄下凹、叶背隆起白色粉状鼓包，确认为低温高湿诱发的茶饼病",
    videoId: "vid-blister-id",
  },
  anthracnose: {
    conclusionTitle: "茶炭疽病侵染",
    fieldEvidence:
      "成叶叶尖与叶缘呈灰白色枯斑、病健交界有清晰深褐线及细黑粒点，确认为茶炭疽病",
    videoId: "vid-anthracnose-control",
  },
  "sooty-mold": {
    conclusionTitle: "茶煤病（伴随粉虱蜜露诱发）",
    fieldEvidence:
      "叶面覆盖乌黑煤灰状霉层，根源多为上方叶片黑刺粉虱或蚜虫分泌蜜露所致",
    videoId: "vid-whitefly-sooty",
  },
  "white-scab": {
    conclusionTitle: "高山早春茶白星病",
    fieldEvidence:
      "嫩叶密布紫褐边灰白色扁平细小圆斑、叶背无凸起鼓包，确认为茶白星病",
    videoId: "vid-blister-id",
  },
};

function sanitizePeerCopy(text: string): string {
  return text.replace(/[！!]/g, "。").replace(/。。+/g, "。");
}

function formatRegistryAgentSpec(agent: PesticideRegistryRow): string {
  const doseParts: string[] = [];
  if (agent.bucket_15l_ml) {
    doseParts.push(agent.bucket_15l_ml);
  }
  if (agent.dilution_ratio) {
    doseParts.push(`稀释 ${agent.dilution_ratio}`);
  }
  const dose = doseParts.join("，") || "按登记标签配比";
  const phi =
    agent.phi_days === 0
      ? "安全间隔期 0 天"
      : `安全间隔期 ${agent.phi_days} 天`;
  return `${agent.standard_name}（${dose}，${phi}）`;
}

function resolveHarvestSelection(
  harvestLabel: string | undefined,
  questionText: string
): {
  mode: "near" | "mid" | "long" | "unknown";
  window: HarvestWindow;
} {
  const h = (harvestLabel || "").trim();
  if (h === "3天内" || h.includes("3天")) {
    return { mode: "near", window: "within-3" };
  }
  if (h === "4-7天" || h.includes("4-7")) {
    return { mode: "near", window: "4-7" };
  }
  if (h === "7-15天" || h.includes("7-15")) {
    return { mode: "mid", window: "7-15" };
  }
  if (h === "15天以上" || h.includes("15天")) {
    return { mode: "long", window: "over-15" };
  }

  if (
    /今天.{0,6}采|明天.{0,6}采|后天.{0,6}采|(?:[1-3]|一|二|两|三)\s*天|马上采|即将开采/.test(
      questionText
    )
  ) {
    return { mode: "near", window: "within-3" };
  }
  if (/(?:[4-7]|四|五|六|七)\s*天|明前|快采茶/.test(questionText)) {
    return { mode: "near", window: "4-7" };
  }
  if (/(?:8|9|10|11|12|13|14|十)\s*天/.test(questionText)) {
    return { mode: "mid", window: "7-15" };
  }
  if (/封园|休眠|采后|二十天|一个月/.test(questionText)) {
    return { mode: "long", window: "over-15" };
  }

  return { mode: "unknown", window: "4-7" };
}

function hasRainRisk(weatherNote?: string): boolean {
  const w = weatherNote || "";
  return w.includes("雨") && !w.includes("无明显降雨");
}

function buildPestSafetyAdvice(
  pest: PestKnowledgeItem,
  harvestMode: "near" | "mid" | "long" | "unknown",
  harvestWindow: HarvestWindow,
  harvestLabel: string | undefined,
  isOrganic: boolean,
  rainRisk: boolean
): string {
  const rawPhysical =
    pest.controlPlan.physicalAgronomic.methods[0] ||
    "先开展田间人工清理与物理诱控。";
  const firstPhysical = sanitizePeerCopy(rawPhysical);

  const plan = queryPestCompliancePlan(pest.id, harvestWindow);
  const strictNearPlan = queryPestCompliancePlan(pest.id, "within-3");

  const zeroPhiBio = plan.compliantBio.find((b) => b.phi_days === 0);
  const primaryBio = plan.compliantBio[0];
  const primaryChem = plan.compliantChem[0];

  const blockedChemRows = plan.blockedByPhi.filter(
    (a) => a.agent_category === "chemical" || a.agent_category === "mineral"
  );
  const allRegisteredChemRows = strictNearPlan.blockedByPhi.filter(
    (a) => a.agent_category === "chemical" || a.agent_category === "mineral"
  );

  const formatBlockedList = (rows: PesticideRegistryRow[]) =>
    rows
      .slice(0, 3)
      .map((c) => `${c.standard_name}（安全间隔期 ${c.phi_days} 天）`)
      .join("、");

  const blockedChemNames = formatBlockedList(blockedChemRows);
  const allChemNames = formatBlockedList(allRegisteredChemRows);

  const parts: string[] = [];

  if (isOrganic) {
    parts.push(
      `该片区为有机管理茶园，全程停用化学合成农药${allChemNames ? `（如${allChemNames}）` : ""}。`
    );
    parts.push(`建议先执行农艺措施：${firstPhysical}`);
    if (zeroPhiBio) {
      parts.push(`确需压低基数时，可选用 ${formatRegistryAgentSpec(zeroPhiBio)}。`);
    } else if (primaryBio && harvestMode !== "unknown") {
      parts.push(
        `确需辅助防控时，可在核准采摘间隔期的前提下选用植物或微生物源 ${formatRegistryAgentSpec(primaryBio)}。`
      );
    }
  } else if (harvestMode === "near") {
    const windowDesc =
      harvestLabel && harvestLabel !== "未填写"
        ? `距离下次采茶仅 ${harvestLabel}`
        : `当前距采茶不足 ${plan.maxPhiDays} 天`;
    parts.push(
      `${windowDesc}，严禁喷施${allChemNames || "任何化学合成农药"}，守住鲜叶与干茶农残安全线。`
    );
    parts.push(`田间优先执行：${firstPhysical}`);
    if (zeroPhiBio) {
      parts.push(
        `如需辅助防控，优先选用 ${formatRegistryAgentSpec(zeroPhiBio)}，或待本轮鲜叶采下后再作治理。`
      );
    } else if (primaryBio) {
      parts.push(
        `若虫口偏密且距采摘严格满 ${primaryBio.phi_days} 天以上，可谨慎选用 ${formatRegistryAgentSpec(primaryBio)}，否则一律先抢采达标芽叶后再防治。`
      );
    } else {
      parts.push("建议先分批抢采达标嫩芽，待本轮采摘结束后再安排药剂防控。");
    }
  } else if (harvestMode === "mid") {
    parts.push(
      `当前距采茶 ${harvestLabel || "7-15天"}${blockedChemNames ? `，超安全间隔期的 ${blockedChemNames} 严禁使用` : "，施药前须严格核对剩余采摘天数"}。`
    );
    parts.push(`第一步先落实：${firstPhysical}`);
    if (primaryBio) {
      parts.push(`优先选用短间隔期生物或植物源制剂 ${formatRegistryAgentSpec(primaryBio)}。`);
    } else if (primaryChem) {
      const seasonCap = primaryChem.max_uses_per_season
        ? `，每季最多 ${primaryChem.max_uses_per_season} 次`
        : "";
      parts.push(
        `若发生较重且距采茶确保满 ${primaryChem.phi_days} 天以上，可按规程选用 ${formatRegistryAgentSpec(primaryChem)}${seasonCap}。`
      );
    }
  } else if (harvestMode === "long") {
    parts.push(
      `当前距采茶 ${harvestLabel || "15天以上"}，处于封园或留养综合治理窗口。`
    );
    parts.push(`先做好基础清园：${firstPhysical}`);
    if (primaryBio && primaryChem) {
      const seasonCap = primaryChem.max_uses_per_season
        ? `，每季最多使用 ${primaryChem.max_uses_per_season} 次`
        : "";
      parts.push(
        `轻中度发生优先选用 ${formatRegistryAgentSpec(primaryBio)}；若虫口或病指偏高，可按规程轮换使用 ${formatRegistryAgentSpec(primaryChem)}${seasonCap}。`
      );
    } else if (primaryChem) {
      parts.push(
        `发生偏重时可规范选用 ${formatRegistryAgentSpec(primaryChem)}。`
      );
    } else if (primaryBio) {
      parts.push(`药剂防控推荐选用 ${formatRegistryAgentSpec(primaryBio)}。`);
    }
  } else {
    parts.push(
      `施药前请先核实距下次采茶的具体天数：若不足 7 天，严禁使用${allChemNames || "任何化学合成农药"}。`
    );
    parts.push(`当前最稳妥的做法是：${firstPhysical}`);
    if (zeroPhiBio) {
      parts.push(`采茶季推荐优先采用 ${formatRegistryAgentSpec(zeroPhiBio)}。`);
    }
  }

  if (rainRisk) {
    parts.push(
      "另外产区预报近期有雨，今天暂缓叶面喷雾以免药液冲刷流失，先做手工清理或插板排湿，待雨停叶面干爽后傍晚再喷。"
    );
  }

  return sanitizePeerCopy(parts.join(""));
}

export function buildRealisticExpertReply(
  ticket: ExpertConsultTicket
): NonNullable<ExpertConsultTicket["expertReply"]> {
  const combinedText = `${ticket.questionSummary || ""} ${(ticket.aiVisualTags || []).join(" ")}`;
  const expertName = ticket.expertName || "韦高级农艺师";
  const { mode: harvestMode, window: harvestWindow } = resolveHarvestSelection(
    ticket.harvestLabel,
    combinedText
  );
  const isOrganic =
    Boolean(ticket.isOrganicPlot) || (ticket.plotName || "").includes("有机");
  const rainRisk = hasRainRisk(ticket.weatherNote);
  const repliedAt = formatNowShort();

  // 1. 除草剂飘移 / 药害研判
  if (/草甘膦|草铵膦|百草枯|除草剂|飘移|药害|柳叶|畸形/.test(combinedText)) {
    const diagnosisConclusion =
      "人工复核研判：疑似除草剂飘移药害（非传染性损伤）";
    const adviceText =
      `结合您反映的情况与片区位置（${ticket.plotName}），新梢扭曲发黄呈现典型除草剂雾滴飘移药害，并非病虫侵染。` +
      `请立即暂停一切杀虫杀菌药剂，避免加重茶树代谢负担；趁早晚用清水连续喷淋蓬面冲洗残留，随后喷施氨基酸或海藻酸叶面营养液促新芽萌发。` +
      `受损发黄畸形芽叶严禁采摘入茶，同时排查茶园上风口或林缘近期是否打过草甘膦、草铵膦。`;
    const speechScript = `${expertName}复核意见：根据症状判断属于除草剂飘移引起的药害，不是虫害。请立即停打杀虫杀菌药，先用清水喷淋冲洗茶蓬表面，受损畸形芽叶不要采摘，待新梢恢复正常后再按安全间隔期管理。`;
    return {
      repliedAt,
      diagnosisConclusion,
      adviceText,
      recommendedVideoId: "vid-blister-safety",
      speechScript,
    };
  }

  // 2. 烧根 / 肥害 / 积水沤根研判
  if (/烧根|肥害|化肥|尿素|复合肥|烂根|沤根|积水/.test(combinedText)) {
    const diagnosisConclusion =
      "人工复核研判：疑似根际肥害或积水沤根导致焦边落叶";
    const adviceText =
      `从症状描述看，整株中下部叶片成片焦枯脱落，重点怀疑根系受损而非叶部病虫，盲目叶面打药无效。` +
      `建议先扒开茶蓬滴水线处表土检查须根：若近期集中重施过尿素或复合肥，立即引清水浇灌稀释盐分；若是山坳低洼积水沤根，抓紧开深沟沥水透气，待新白根萌动后再薄施腐熟水肥恢复树势。`;
    const speechScript = `${expertName}复核意见：这种情况重点考虑烧根肥害或积水沤根，先不要往叶面打农药。请扒开茶树滴水线表土查看须根，重施化肥的及时灌水淋洗，低洼积水的抓紧开沟排湿。`;
    return {
      repliedAt,
      diagnosisConclusion,
      adviceText,
      recommendedVideoId: "vid-anthracnose-control",
      speechScript,
    };
  }

  // 3. 违规药剂混配 / 石硫合剂封园红线
  if (/混配|混用|掺着|一起打|石硫合剂|波尔多液|碱性/.test(combinedText)) {
    const diagnosisConclusion =
      "人工复核提醒：高风险药剂混配拦截（严防药害与农残超标）";
    const adviceText =
      `您咨询的药剂混配存在明确风险：石硫合剂、波尔多液等碱性药剂严禁与生物菌剂（枯草芽孢杆菌、白僵菌、苏云金杆菌）或菊酯类混用，混配不仅药效归零还会灼伤春芽；且石硫合剂安全间隔期长达 30 天，仅限冬季封园清园使用。` +
      `采茶季每次只单用一种合规制剂、现配现用，距离采茶不足 7 天一律改用粘虫板、人工清理或 0 天间隔期生物制剂。`;
    const speechScript = `${expertName}复核提醒：碱性药剂如石硫合剂绝不能和生物菌剂或菊酯混配，而且石硫合剂只能在冬季封园时使用。采茶期间请单用合规绿色防控手段，守住农残底线。`;
    return {
      repliedAt,
      diagnosisConclusion,
      adviceText,
      recommendedVideoId: "vid-blister-safety",
      speechScript,
    };
  }

  // 4. 旱害 / 日灼非虫害研判
  const resolvedPestId =
    inferPestIdFromText(combinedText) || ticket.aiTop1PestId;
  if (resolvedPestId === "drought-scorch") {
    const diagnosisConclusion =
      "人工复核确诊：高温旱害与日灼焦边（生理性失水）";
    const adviceText =
      `结合向阳坡地形（${ticket.plotName}）与叶片表现，整片均匀干脆焦边且轻摇茶蓬无活虫，确认为高温日灼与土壤缺水所致，切勿误打杀虫剂。` +
      `建议在茶行铺设稻草或修剪枝叶覆盖保墒，早晚低温时段引水滴灌或喷灌降温，同时疏剪表层严重枯焦枝叶减少水分蒸发。`;
    const speechScript = `${expertName}复核意见：确诊为高温旱害日灼，不是小绿叶蝉危害，不需要打杀虫剂。建议茶行铺草保墒，早晚浇水降温即可逐步恢复。`;
    return {
      repliedAt,
      diagnosisConclusion,
      adviceText,
      recommendedVideoId: "vid-leafhopper-id",
      speechScript,
    };
  }

  // 5. 12 种常见病虫害精准复核
  const matchedPest = GUANGXI_PEST_KNOWLEDGE.find(
    (p) => p.id === resolvedPestId
  );

  if (matchedPest) {
    const profile = PEST_EXPERT_PROFILES[matchedPest.id] || {
      conclusionTitle: `${matchedPest.name}危害`,
      fieldEvidence: matchedPest.oneLineFeature,
      videoId:
        matchedPest.category === "disease"
          ? "vid-blister-safety"
          : "vid-leafhopper-board",
    };

    const recommendedVideoId =
      rainRisk && matchedPest.category === "disease"
        ? "vid-blister-safety"
        : profile.videoId;

    const diagnosisConclusion = `人工复核确诊：${profile.conclusionTitle}`;
    const safetyAdvice = buildPestSafetyAdvice(
      matchedPest,
      harvestMode,
      harvestWindow,
      ticket.harvestLabel,
      isOrganic,
      rainRisk
    );
    const adviceText = sanitizePeerCopy(
      `已核看「${ticket.plotName}」提交的资料：${sanitizePeerCopy(profile.fieldEvidence)}。${safetyAdvice}`
    );

    const harvestSpoken =
      harvestMode === "near"
        ? `当前临近采茶期，严禁使用化学合成农药，请按建议采取人工农艺与零间隔期绿色防控。`
        : harvestMode === "mid"
          ? `当前距采茶 ${ticket.harvestLabel || "十天左右"}，请严格核对药剂安全间隔期，优先选用短间隔期生物制剂。`
          : `请先落实清园农艺措施，施用任何药剂前务必核准距下次采茶的安全间隔天数。`;
    const rainSpoken = rainRisk
      ? "近期产区预报有雨，今天暂缓叶面喷雾，等雨停叶干后再作业。"
      : "";

    const speechScript = `${expertName}为您复核回复：确诊为${matchedPest.name}。${harvestSpoken}${rainSpoken}下方已附上实操教学视频供对照操作。`;

    return {
      repliedAt,
      diagnosisConclusion,
      adviceText,
      recommendedVideoId,
      speechScript,
    };
  }

  // 6. 通用兜底（未命中特定病虫关键词时，结合采茶窗口给出稳妥复核建议）
  const diagnosisConclusion =
    "人工复核意见：建议补拍叶背近景，采前严守零化学用药";
  const adviceText =
    `已收到「${ticket.plotName}」的求助信息。仅凭当前描述尚需排除相似症状，建议顺光靠近病叶 15 厘米补拍一张叶背细节（留意是否有白粉鼓包、黑刺粉虱或跳动若虫）。` +
    (harvestMode === "near" || isOrganic
      ? `鉴于当前${isOrganic ? "为有机管理片区" : `距采茶仅 ${ticket.harvestLabel}`}，确诊前严禁喷施任何化学农药，可先分批抢采正常嫩芽并清理明显病虫枝叶。`
      : `未核准安全间隔期前请勿盲目混配化学药剂，可参考下方 15 秒拍照指引补传清晰叶背图。`) +
    (rainRisk ? "今日预报有雨，请暂缓一切叶面喷施作业。" : "");

  return {
    repliedAt,
    diagnosisConclusion,
    adviceText,
    recommendedVideoId: "vid-photo-guide",
    speechScript: `${expertName}复核回复：建议顺光补拍一张叶片背面近景以便精准定性。在核准采茶安全间隔期前不要盲目打化学农药，可先观看下方十五秒拍照指引。`,
  };
}

export function simulateDemoExpertReply(
  userId: string | null | undefined,
  ticketId: string,
  customReply?: ExpertConsultTicket["expertReply"]
): { ticket: ExpertConsultTicket | null; tickets: ExpertConsultTicket[] } {
  const store = readStoreFile();
  const { bundle } = ensureUserBundle(store, userId);

  const target =
    (ticketId
      ? bundle.tickets.find((t) => t.id === ticketId)
      : bundle.tickets.find((t) => t.status === "pending") ||
        bundle.tickets[0]) || null;

  if (!target) {
    return { ticket: null, tickets: bundle.tickets };
  }

  const finalReply = customReply ?? buildRealisticExpertReply(target);
  const resolvedPestId =
    inferPestIdFromText(
      `${target.questionSummary || ""} ${(target.aiVisualTags || []).join(" ")}`
    ) || target.aiTop1PestId;

  target.status = "replied";
  target.expertReply = finalReply;
  if (resolvedPestId && !target.expertPestId) {
    target.expertPestId = resolvedPestId;
  }

  writeStoreFile(store);
  return { ticket: target, tickets: bundle.tickets };
}
