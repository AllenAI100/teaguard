export type TabId = "diagnosis" | "encyclopedia" | "records";

export type HarvestWindow = "within-3" | "4-7" | "7-15" | "over-15";

export interface TeaPlot {
  id: string;
  regionId: string;
  name: string;
  areaMu: string;
  terrainNote: string;
  isCustom?: boolean;
}

export interface VideoTutorial {
  id: string;
  title: string;
  category: "identify" | "control" | "safety" | "guide";
  categoryLabel: string;
  duration: string;
  poster: string;
  pestId?: string;
  speaker: string;
  summary: string;
  captions: {
    timeRange: string;
    text: string;
  }[];
  narrationScript: string;
}

export interface RegionInfo {
  id: string;
  label: string;
  countyName: string;
  specialtyTea: string;
  weatherCapsule: string;
  weatherSummary: string;
  rainfallProb: number;
  rainAlert: boolean;
  weatherGuardrailText: string;
  tempRange: string;
  humidity: string;
  sprayAdvice: string;
  weatherSource?: "live" | "fallback";
  weatherUpdatedAt?: string;
}

export interface AiEngineStatus {
  configured: boolean;
  provider: string;
  providerDisplayName: string;
  visionModel: string;
  chatModel: string;
}

export interface PestRelation {
  targetId?: string;
  targetName: string;
  relationType: "易混淆" | "易诱发" | "常伴发";
  explanation: string;
}

export interface ControlAgent {
  name: string;
  usage: string;
  phiDays: number; // 安全间隔期（天）
  warning?: string;
}

export interface PestKnowledgeItem {
  id: string;
  name: string;
  alias?: string;
  category: "pest" | "disease";
  earlySpringHigh: boolean;
  peakMonths: string;
  guangxiDistribution: string;
  harmParts: string;
  oneLineFeature: string;
  accentColor: string;
  image?: string;
  typicalSymptoms: string[];
  relations: PestRelation[];
  controlPlan: {
    physicalAgronomic: {
      methods: string[];
      note: string;
    };
    biological: ControlAgent[];
    chemical: ControlAgent[];
  };
}

export interface SuspectOption {
  id: string;
  pestId?: string; // links to PestKnowledgeItem if applicable
  name: string;
  subtitle: string;
  probability: number;
  badge: string;
  fieldCheckTip: string;
  visualCue: string;
  image?: string;
}

export interface DiagnosisScenario {
  id: string;
  title: string;
  shortLabel: string;
  image: string;
  mediaType?: "image" | "video";
  videoUrl?: string;
  exifMissing?: boolean;
  voiceTranscript?: string;
  engineBadge?: string;
  visualTags: string[];
  confidence: number;
  initialSummary: string;
  suspects: [SuspectOption, SuspectOption];
  recommendedHarvestHint?: string;
}

export interface GuardrailBanner {
  type: "pesticide" | "weather";
  level: "danger" | "warning" | "caution" | "safe";
  title: string;
  message: string;
  blockedItems?: string[];
}

export interface ActionStep {
  stepNumber: 1 | 2 | 3;
  timingTag: string;
  title: string;
  detail: string;
  isWarning?: boolean;
}

export interface DecisionReport {
  confirmedId: string;
  confirmedPestId?: string;
  confirmedName: string;
  severityLabel: string;
  summary: string;
  harvestWindow: HarvestWindow;
  harvestLabel: string;
  region: RegionInfo;
  plotName?: string;
  pesticideGuardrail: GuardrailBanner;
  weatherGuardrail: GuardrailBanner;
  actionSteps: ActionStep[];
  recommendedProducts: {
    name: string;
    type: "物理农艺" | "生物制剂" | "合规化学药剂";
    phiDays: number;
    note: string;
  }[];
  speechScript: string;
}

export interface DiagnosisRecord {
  id: string;
  timestamp: string;
  regionLabel: string;
  plotName?: string;
  image: string;
  confirmedName: string;
  confirmedPestId?: string;
  harvestLabel: string;
  visualTags: string[];
  guardrailTags: {
    label: string;
    tone: "danger" | "warning" | "safe";
  }[];
  adopted: boolean;
  report: DecisionReport;
}

export interface ConsultContextPayload {
  sourceLabel: string;
  image?: string;
  videoUrl?: string;
  visualTags?: string[];
  aiSummary?: string;
  harvestLabel?: string;
  initialQuestion?: string;
}

export interface ConsultMessage {
  id: string;
  sender: "farmer" | "rag" | "expert" | "system";
  senderName: string;
  timestamp: string;
  text: string;
  image?: string;
  videoUrl?: string;
  voiceDuration?: string;
  relatedPestId?: string;
  relatedPestName?: string;
  recommendedVideoId?: string;
  sourceCitation?: string;
  retrievedTitles?: string[];
  engineBadge?: string;
}

export interface ExpertConsultTicket {
  id: string;
  timestamp: string;
  regionLabel: string;
  plotName: string;
  status: "pending" | "replied";
  expertName: string;
  expertTitle: string;
  questionSummary: string;
  harvestLabel?: string;
  weatherNote: string;
  mediaImage?: string;
  mediaVideoUrl?: string;
  aiVisualTags?: string[];
  expertReply?: {
    repliedAt: string;
    diagnosisConclusion: string;
    adviceText: string;
    recommendedVideoId?: string;
    speechScript: string;
  };
}
