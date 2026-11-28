"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Video,
  Mic,
  MicOff,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  CloudRain,
  Sun,
  ArrowRight,
  RotateCcw,
  BookmarkCheck,
  AlertTriangle,
  Eye,
  ChevronRight,
  BookOpen,
  X,
  Leaf,
  Bug,
  CalendarClock,
  UserCheck,
  PlayCircle,
  MessageCircleQuestion,
  MapPinned,
  Copy,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import {
  DEMO_SCENARIOS,
  HARVEST_WINDOW_OPTIONS,
  createCustomUploadScenario,
} from "@/data/guangxiData";
import { VIDEO_TUTORIAL_LIBRARY } from "@/data/v2Data";
import { generateDecisionReport, getHarvestLabel } from "@/lib/decisionEngine";
import {
  ConsultContextPayload,
  DecisionReport,
  DiagnosisRecord,
  DiagnosisScenario,
  HarvestWindow,
  PestKnowledgeItem,
  RegionInfo,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import SpeechPlayerButton from "@/components/SpeechPlayerButton";
import PlotSelectorBar from "@/components/PlotSelectorBar";
import { compressImageFile, extractVideoKeyframe } from "@/lib/mediaUtils";

interface DiagnosisTabProps {
  region: RegionInfo;
  plots: TeaPlot[];
  selectedPlot: TeaPlot;
  onSelectPlot: (plot: TeaPlot) => void;
  onAddPlot: (
    name: string,
    areaMu: string,
    isOrganicCertified?: boolean
  ) => void;
  onSaveRecord: (
    record: DiagnosisRecord,
    meta?: {
      isStaticDemo?: boolean;
      voiceTranscript?: string;
      confidence?: number;
    }
  ) => void;
  onOpenPestDetail: (pestId: string) => void;
  onGoToRecords: () => void;
  onOpenConsult: (payload?: ConsultContextPayload) => void;
  onPlayVideo: (video: VideoTutorial) => void;
  requireAuth?: (reason: string, onAuthed?: () => void) => boolean;
  preselectedPest?: PestKnowledgeItem | null;
  onConsumePreselectedPest?: () => void;
}

const SAMPLE_VOICE_SCRIPTS = [
  "三江这边茶树嫩叶边边发黄发焦，芽头长不大，轻摇茶蓬好像有会跳的小绿虫……",
  "高山茶园这几天雾大下雨，嫩叶背面长出一颗颗白色粉状小鼓包，看着像起泡一样……",
];

function formatSafeHarvestDate(phiDays: number): string {
  if (phiDays <= 0) return "当天可采";
  const d = new Date();
  d.setDate(d.getDate() + phiDays);
  return `${d.getMonth() + 1}月${d.getDate()}日后可采`;
}

export default function DiagnosisTab({
  region,
  plots,
  selectedPlot,
  onSelectPlot,
  onAddPlot,
  onSaveRecord,
  onOpenPestDetail,
  onGoToRecords,
  onOpenConsult,
  onPlayVideo,
  requireAuth,
  preselectedPest,
  onConsumePreselectedPest,
}: DiagnosisTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  const [activeScenario, setActiveScenario] =
    useState<DiagnosisScenario | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const scanAbortRef = useRef<AbortController | null>(null);
  const scanStageTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Step 2 selections
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(
    null
  );
  const [selectedHarvest, setSelectedHarvest] = useState<HarvestWindow | null>(
    null
  );

  // Step 3 visibility, collapsed step 1-2 toggle, auto-save & copy state
  const [showReport, setShowReport] = useState(false);
  const [stepsExpanded, setStepsExpanded] = useState(false);
  const [plotPickerOpen, setPlotPickerOpen] = useState(false);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Voice simulation state
  const [isListening, setIsListening] = useState(false);
  const [voiceScriptIndex, setVoiceScriptIndex] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const voiceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const photoGuideVideo = VIDEO_TUTORIAL_LIBRARY.find(
    (v) => v.id === "vid-photo-guide"
  );

  // Direct entry from Encyclopedia -> pre-fill confirmed pest and jump straight to harvest window check
  useEffect(() => {
    if (!preselectedPest) return;
    stopVoiceRecording();
    const scenarioFromPest: DiagnosisScenario = {
      id: `encyclopedia-${preselectedPest.id}`,
      title: preselectedPest.name,
      shortLabel: preselectedPest.oneLineFeature,
      image: preselectedPest.image || "",
      confidence: 100,
      isStaticDemo: true,
      visualTags: [
        preselectedPest.category === "pest" ? "虫害" : "病害",
        `高发：${preselectedPest.peakMonths}`,
        preselectedPest.harmParts,
      ],
      initialSummary: `已从「常见病虫图鉴」选定「${preselectedPest.name}」。请选择距离下次采茶的天数，系统将结合当前产区天气与安全间隔期生成合规农事处方。`,
      suspects: [
        {
          id: preselectedPest.id,
          name: preselectedPest.name,
          subtitle: preselectedPest.alias || preselectedPest.harmParts,
          badge: "图鉴已选定",
          probability: 100,
          image: preselectedPest.image,
          visualCue: preselectedPest.oneLineFeature,
          fieldCheckTip: preselectedPest.typicalSymptoms[0] || preselectedPest.oneLineFeature,
        },
      ],
    };

    setActiveScenario(scenarioFromPest);
    setSelectedSuspectId(preselectedPest.id);
    setSelectedHarvest(null);
    setShowReport(false);
    setStepsExpanded(false);
    setPlotPickerOpen(false);
    setSavedSignature(null);
    setIsScanning(false);
    onConsumePreselectedPest?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedPest]);

  // Dynamic decision report recomputes immediately if region or harvest window changes
  const currentReport: DecisionReport | null = useMemo(() => {
    if (!showReport || !selectedSuspectId || !selectedHarvest) return null;
    const base = generateDecisionReport({
      confirmedId: selectedSuspectId,
      harvestWindow: selectedHarvest,
      region,
    });
    return {
      ...base,
      plotName: selectedPlot.name,
    };
  }, [showReport, selectedSuspectId, selectedHarvest, region, selectedPlot]);

  // Auto-save prescription to Records when Step 3 report is generated
  useEffect(() => {
    if (!currentReport || !activeScenario || !selectedSuspectId || !selectedHarvest) {
      return;
    }
    const sig = `${activeScenario.id}-${selectedSuspectId}-${selectedHarvest}-${selectedPlot.id}`;
    if (savedSignature === sig) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    const guardrailTags: DiagnosisRecord["guardrailTags"] = [];
    if (currentReport.pesticideGuardrail.level === "danger") {
      guardrailTags.push({ label: "已拦截化学药剂", tone: "danger" });
    } else if (currentReport.pesticideGuardrail.level === "caution") {
      guardrailTags.push({ label: "严控安全间隔期", tone: "warning" });
    } else {
      guardrailTags.push({ label: "农残校验通过", tone: "safe" });
    }

    if (currentReport.weatherGuardrail.level === "warning") {
      guardrailTags.push({ label: "降雨暂缓喷雾", tone: "warning" });
    }

    const newRecord: DiagnosisRecord = {
      id: `rec-${Date.now()}`,
      timestamp: `刚刚 ${hh}:${mm}`,
      regionLabel: region.label,
      plotName: selectedPlot.name,
      image: activeScenario.image,
      confirmedName: currentReport.confirmedName,
      confirmedPestId: currentReport.confirmedPestId,
      harvestLabel: currentReport.harvestLabel,
      visualTags: activeScenario.visualTags,
      guardrailTags,
      adopted: false,
      report: currentReport,
    };

    onSaveRecord(newRecord, {
      isStaticDemo: Boolean(activeScenario.isStaticDemo),
      voiceTranscript: activeScenario.voiceTranscript,
      confidence: activeScenario.confidence,
    });
    setSavedSignature(sig);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentReport]);

  const clearScanTimers = () => {
    scanStageTimersRef.current.forEach((t) => clearTimeout(t));
    scanStageTimersRef.current = [];
  };

  const startScanStages = () => {
    clearScanTimers();
    setScanStage(0);
    scanStageTimersRef.current = [
      setTimeout(() => setScanStage(1), 500),
      setTimeout(() => setScanStage(2), 1400),
    ];
  };

  const handleCancelScan = () => {
    scanAbortRef.current?.abort();
    scanAbortRef.current = null;
    clearScanTimers();
    setIsScanning(false);
    setActiveScenario(null);
    setMediaNotice(null);
  };

  const startScenarioFlow = (scenario: DiagnosisScenario) => {
    stopVoiceRecording();
    setMediaNotice(null);
    setActiveScenario({ ...scenario, isStaticDemo: true });
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setStepsExpanded(false);
    setPlotPickerOpen(false);
    setSavedSignature(null);
    setIsScanning(true);
    startScanStages();

    const doneTimer = setTimeout(() => {
      clearScanTimers();
      setIsScanning(false);
    }, 650);
    scanStageTimersRef.current.push(doneTimer);
  };

  const runBackendDiagnosis = async (params: {
    imageDataUrl?: string;
    voiceTranscript?: string;
    fallbackScenario: DiagnosisScenario;
  }) => {
    stopVoiceRecording();
    scanAbortRef.current?.abort();
    const controller = new AbortController();
    scanAbortRef.current = controller;

    setActiveScenario(params.fallbackScenario);
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setStepsExpanded(false);
    setPlotPickerOpen(false);
    setSavedSignature(null);
    setIsScanning(true);
    startScanStages();

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageDataUrl: params.imageDataUrl,
          voiceTranscript: params.voiceTranscript,
          regionLabel: region.label,
          plotName: selectedPlot.name,
          mediaType: params.fallbackScenario.mediaType,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok: boolean;
          mode: "live-vlm" | "local-demo";
          providerName?: string;
          scenario?: DiagnosisScenario;
        };
        if (data.ok && data.scenario && !controller.signal.aborted) {
          setActiveScenario({
            ...data.scenario,
            image: params.imageDataUrl || data.scenario.image,
            videoUrl: params.fallbackScenario.videoUrl,
          });
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") {
        return;
      }
      // Keep fallbackScenario gracefully
    } finally {
      if (!controller.signal.aborted) {
        clearScanTimers();
        setIsScanning(false);
      }
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMediaNotice(null);

    try {
      const compressed = await compressImageFile(file, 1280, 0.82);
      if (compressed.originalSizeKB > 600) {
        setMediaNotice(
          `已自动优化图片体积（${(compressed.originalSizeKB / 1024).toFixed(1)} MB → ${compressed.compressedSizeKB} KB），适应茶山弱网上传。`
        );
      }
      const fallback: DiagnosisScenario = {
        ...createCustomUploadScenario(compressed.dataUrl),
        mediaType: "image",
        exifMissing: true,
      };
      void runBackendDiagnosis({
        imageDataUrl: compressed.dataUrl,
        fallbackScenario: fallback,
      });
    } catch {
      setMediaNotice("图片读取失败，请重新拍摄或选择相册照片。");
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMediaNotice(null);

    const extracted = await extractVideoKeyframe(file, 20, 30);
    if (extracted.warning) {
      setMediaNotice(extracted.warning);
    } else if (extracted.posterDataUrl) {
      setMediaNotice(
        `已自动从 ${extracted.durationLabel} 视频中提取清晰关键帧并送入识别。`
      );
    }

    const posterImage =
      extracted.posterDataUrl || "/images/tea_leafhopper_damage.jpg";

    const fallback: DiagnosisScenario = {
      ...createCustomUploadScenario(posterImage),
      id: "custom-video-upload",
      title: "田间短视频关键帧初诊",
      mediaType: "video",
      image: posterImage,
      videoUrl: extracted.objectUrl,
      exifMissing: true,
      visualTags: ["视频关键帧识别", "叶缘焦黄", "嫩梢异常"],
      initialSummary:
        "已从田间短视频提取清晰关键帧完成初诊，请在下方核对疑似对象，或直接带视频转交农技专家复核。",
    };

    void runBackendDiagnosis({
      imageDataUrl: extracted.posterDataUrl || undefined,
      fallbackScenario: fallback,
    });
  };

  const stopVoiceRecording = () => {
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleVoice = () => {
    if (
      !isListening &&
      requireAuth &&
      !requireAuth("发起语音病虫问诊需先完成手机号注册登录，以便保存您的云端问诊处方")
    ) {
      return;
    }
    if (isListening) {
      stopVoiceRecording();
      return;
    }
    const targetScript = SAMPLE_VOICE_SCRIPTS[voiceScriptIndex];
    setVoiceTranscript("");
    setIsListening(true);

    let charIdx = 0;
    voiceTimerRef.current = setInterval(() => {
      charIdx += 3;
      if (charIdx >= targetScript.length) {
        setVoiceTranscript(targetScript);
        stopVoiceRecording();
      } else {
        setVoiceTranscript(targetScript.slice(0, charIdx));
      }
    }, 90);
  };

  const handleSubmitVoiceDiagnosis = () => {
    const finalScript =
      voiceTranscript.trim() || SAMPLE_VOICE_SCRIPTS[voiceScriptIndex];
    const fallback = createCustomUploadScenario("", finalScript);
    setVoiceScriptIndex((prev) => (prev + 1) % SAMPLE_VOICE_SCRIPTS.length);
    setVoiceTranscript("");
    void runBackendDiagnosis({
      voiceTranscript: finalScript,
      fallbackScenario: fallback,
    });
  };

  const handleGenerateReport = () => {
    if (!selectedSuspectId || !selectedHarvest) return;
    setShowReport(true);
    setStepsExpanded(false);
    setTimeout(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  const handleCopySummary = async () => {
    if (!currentReport) return;
    const lines = [
      `【茶园卫士 · 农事处方】`,
      `产区片区：${region.label} · ${selectedPlot.name}`,
      `确诊对象：${currentReport.confirmedName}（距采茶 ${currentReport.harvestLabel}）`,
      `农残提示：${currentReport.pesticideGuardrail.title}`,
      `气象提示：${currentReport.weatherGuardrail.title}`,
      `执行步骤：`,
      ...currentReport.actionSteps.map(
        (s) => `${s.stepNumber}. [${s.timingTag}] ${s.title}：${s.detail}`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Fallback ignored silently
    }
  };

  const handleReset = () => {
    stopVoiceRecording();
    scanAbortRef.current?.abort();
    clearScanTimers();
    setActiveScenario(null);
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setStepsExpanded(false);
    setPlotPickerOpen(false);
    setSavedSignature(null);
    setMediaNotice(null);
    setVoiceTranscript("");
  };

  // ==================== IDLE HOME VIEW ====================
  if (!activeScenario) {
    return (
      <div className="px-4 pt-5 pb-6 space-y-5 animate-fade-slide-up">
        {/* Clean Editorial Heading */}
        <section className="px-0.5 space-y-1">
          <p className="text-[13px] font-medium text-tea-deep">
            {region.specialtyTea} · {selectedPlot.name}
          </p>
          <h2 className="text-[23px] font-bold leading-snug tracking-tight text-tea-ink font-serif">
            拍张病叶，守住无农残安全线
          </h2>
        </section>

        {/* Primary Action Area: Solid Deep Tea-Green Card + Clean Voice Bar */}
        <section className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoUpload}
            className="hidden"
          />

          {/* Solid, High-Craft Flagship Camera Card (No glow orbs, no 3-stop gradients) */}
          <div className="rounded-[20px] bg-tea-deep text-white overflow-hidden">
            <button
              type="button"
              onClick={() => {
                if (
                  requireAuth &&
                  !requireAuth(
                    "拍照或上传病叶初诊需先完成手机号注册登录，以便云端保存您的农事处方",
                    () => fileInputRef.current?.click()
                  )
                ) {
                  return;
                }
                fileInputRef.current?.click();
              }}
              className="w-full group px-5 pt-5 pb-4 text-left flex items-center gap-4 active:opacity-95 transition"
            >
              <div className="w-14 h-14 rounded-[14px] bg-white/12 border border-white/20 text-white flex items-center justify-center shrink-0">
                <Camera className="w-7 h-7 stroke-[1.9]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[19px] font-semibold text-white leading-tight tracking-tight">
                  拍照或上传病叶
                </div>
                <p className="text-[13px] text-tea-bud/90 mt-1 leading-snug">
                  靠近发黄、焦边或叶背白斑拍摄，自动校验农残与降雨
                </p>
                <div className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-white">
                  <span>立即拍摄选图</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Secondary Action Rail separated by 1px hairline */}
            <div className="px-3.5 py-2.5 border-t border-white/15 bg-black/10 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (
                    requireAuth &&
                    !requireAuth(
                      "上传茶园短视频初诊需先完成手机号注册登录，以便云端存储视频与处方记录",
                      () => videoInputRef.current?.click()
                    )
                  ) {
                    return;
                  }
                  videoInputRef.current?.click();
                }}
                className="h-10 px-3 rounded-[12px] bg-white/10 hover:bg-white/18 text-[13px] font-medium text-white flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
              >
                <Video className="w-4 h-4 text-tea-bud shrink-0" />
                <span>上传短视频</span>
              </button>

              {photoGuideVideo && (
                <button
                  type="button"
                  onClick={() => onPlayVideo(photoGuideVideo)}
                  className="h-10 px-3 rounded-[12px] bg-white/10 hover:bg-white/18 text-[13px] font-medium text-tea-bud flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>拍照指引 15s</span>
                </button>
              )}
            </div>
          </div>

          {/* Voice Input Bar (Truthful click-to-toggle copy, crisp 1px border, no rest shadow) */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`w-full h-[50px] px-4 rounded-[16px] font-semibold text-[15px] flex items-center justify-center gap-2.5 transition active:scale-[0.99] ${
                isListening
                  ? "bg-tea-deep text-white"
                  : "bg-white text-tea-ink border border-tea-ink/12 hover:border-tea-deep/40"
              }`}
            >
              {isListening ? (
                <>
                  <span
                    className="flex items-end gap-[3px] h-4"
                    aria-hidden="true"
                  >
                    <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-1" />
                    <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-2" />
                    <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-3" />
                    <span className="w-[3px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-4" />
                  </span>
                  <span>正在聆听 · 点击停止</span>
                  <MicOff className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 text-tea-deep" />
                  <span>点击口述病叶症状</span>
                </>
              )}
            </button>

            {(isListening || voiceTranscript) && (
              <div className="p-3.5 rounded-[16px] bg-white border border-tea-ink/12 space-y-3 animate-fade-slide-up">
                <div className="flex items-center justify-between text-[12px] font-medium text-tea-ink-muted">
                  <span>
                    {isListening
                      ? "语音转写中（支持普通话与方言）"
                      : "转写完成 · 可直接修改或补充"}
                  </span>
                  {!isListening && (
                    <button
                      type="button"
                      onClick={() => setVoiceTranscript("")}
                      className="text-tea-ink-muted hover:text-tea-ink"
                    >
                      清空
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={voiceTranscript}
                  readOnly={isListening}
                  onChange={(e) => setVoiceTranscript(e.target.value)}
                  placeholder="请描述叶片颜色、斑点位置及是否有虫…"
                  aria-label="病叶症状描述"
                  className="w-full rounded-[12px] bg-tea-paper/70 border border-tea-ink/10 focus:border-tea-deep/40 px-3 py-2.5 text-[14px] text-tea-ink leading-relaxed resize-none transition"
                />
                {!isListening && voiceTranscript.trim() && (
                  <button
                    type="button"
                    onClick={handleSubmitVoiceDiagnosis}
                    className="w-full h-11 rounded-[12px] bg-tea-deep hover:bg-tea-deep-hover text-white font-semibold text-[14px] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                  >
                    <span>按症状描述开始排查</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Symptom Quick-Check (Works both for live no-photo triage and smooth demo) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-[14px] font-semibold text-tea-ink">
              没拍到图？按常见症状快查
            </h3>
            <span className="text-[12px] text-tea-ink-muted">
              点选相似症状排查
            </span>
          </div>

          <div className="rounded-[20px] bg-white border border-tea-ink/10 divide-y divide-tea-ink/[0.08] overflow-hidden">
            {[
              {
                scenario: DEMO_SCENARIOS.A,
                tag: "农残间隔期校验",
                tagClass: "bg-crimson-alert-bg text-crimson-alert",
              },
              {
                scenario: DEMO_SCENARIOS.B,
                tag: "雨前喷药校验",
                tagClass: "bg-amber-alert-bg text-amber-900",
              },
            ].map(({ scenario, tag, tagClass }) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => startScenarioFlow(scenario)}
                className="w-full p-3.5 hover:bg-tea-paper/60 transition text-left flex items-center gap-3.5 active:bg-tea-paper"
              >
                <img
                  src={scenario.image}
                  alt={scenario.title}
                  className="w-16 h-16 rounded-[12px] object-cover shrink-0 border border-tea-ink/10"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${tagClass}`}
                    >
                      {tag}
                    </span>
                  </div>
                  <div className="text-[15px] font-semibold text-tea-ink mt-1 leading-snug">
                    {scenario.title}
                  </div>
                  <p className="text-[13px] text-tea-ink-muted mt-0.5 leading-snug line-clamp-1">
                    {scenario.shortLabel}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-tea-bamboo shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* Quiet Safety Footer */}
        <footer className="pt-1 flex items-center justify-center gap-1.5 text-[12px] text-tea-ink-muted">
          <ShieldCheck className="w-3.5 h-3.5 text-tea-deep shrink-0" />
          <span>农残安全间隔期 · 48 小时县域降雨校验</span>
        </footer>
      </div>
    );
  }

  // ==================== ACTIVE DIAGNOSIS FLOW ====================
  const activeStepNum = showReport ? 3 : 2;

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Top Flow Stepper + Reset */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold">
          <span className="px-2.5 py-1 rounded-full bg-tea-deep text-white">
            1. 视觉初诊
          </span>
          <span className="text-tea-bamboo">/</span>
          <span
            className={`px-2.5 py-1 rounded-full ${
              activeStepNum >= 2
                ? "bg-tea-deep text-white"
                : "bg-white border border-tea-ink/10 text-tea-ink-muted"
            }`}
          >
            2. 核对风控
          </span>
          <span className="text-tea-bamboo">/</span>
          <span
            className={`px-2.5 py-1 rounded-full ${
              activeStepNum === 3
                ? "bg-tea-deep text-white"
                : "bg-white border border-tea-ink/10 text-tea-ink-muted"
            }`}
          >
            3. 农事处方
          </span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="text-[13px] font-medium text-tea-ink-muted hover:text-tea-deep flex items-center gap-1 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>重选</span>
        </button>
      </div>

      {/* Staged Scanning State with Cancel Control */}
      {isScanning ? (
        <div className="rounded-[20px] bg-white border border-tea-ink/10 p-6 space-y-4 text-center">
          <div className="relative mx-auto w-52 h-52 rounded-[16px] overflow-hidden border border-tea-deep/25">
            {activeScenario.image ? (
              <img
                src={activeScenario.image}
                alt="识别中"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-tea-bud flex items-center justify-center text-tea-deep">
                <Leaf className="w-12 h-12" />
              </div>
            )}
            <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-scan-line" />
            <div className="absolute inset-0 bg-tea-deep/10" />
          </div>
          <div className="space-y-1.5">
            <div className="text-[16px] font-semibold text-tea-ink">
              {scanStage === 0
                ? activeScenario.mediaType === "video"
                  ? "1/3 正在提取视频关键帧…"
                  : "1/3 正在压缩并上传病叶画面…"
                : scanStage === 1
                  ? "2/3 正在识别病斑与虫体特征…"
                  : "3/3 正在匹配产区天气与安全间隔期…"}
            </div>
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {[0, 1, 2].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx <= scanStage
                      ? "w-6 bg-tea-deep"
                      : "w-2 bg-tea-ink/15"
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancelScan}
            className="px-4 h-9 rounded-full bg-tea-paper hover:bg-tea-bud/60 border border-tea-ink/12 text-[13px] font-medium text-tea-ink-muted hover:text-tea-ink transition"
          >
            取消识别
          </button>
        </div>
      ) : (
        <>
          {mediaNotice && (
            <div className="rounded-[12px] bg-tea-bud/55 border-l-[3px] border-l-tea-deep px-3.5 py-2.5 flex items-start justify-between gap-2 text-[12px] text-tea-ink">
              <span className="leading-snug">{mediaNotice}</span>
              <button
                type="button"
                onClick={() => setMediaNotice(null)}
                aria-label="关闭提示"
                className="text-tea-ink-muted hover:text-tea-ink shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {/* Compact Non-intrusive Plot Strip (Replaces loud yellow EXIF warning) */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setPlotPickerOpen((prev) => !prev)}
              className="w-full px-3.5 py-2.5 rounded-[14px] bg-white border border-tea-ink/10 flex items-center justify-between gap-2 text-left text-[13px] hover:border-tea-deep/35 transition"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPinned className="w-4 h-4 text-tea-deep shrink-0" />
                <span className="text-tea-ink-muted shrink-0">片区：</span>
                <span className="font-semibold text-tea-ink truncate">
                  {selectedPlot.name}
                </span>
              </div>
              <span className="text-[12px] font-medium text-tea-deep shrink-0">
                {plotPickerOpen ? "收起" : "切换"}
              </span>
            </button>

            {plotPickerOpen && (
              <PlotSelectorBar
                plots={plots}
                selectedPlot={selectedPlot}
                onSelectPlot={(p) => {
                  onSelectPlot(p);
                  setPlotPickerOpen(false);
                }}
                onAddPlot={(n, a) => {
                  onAddPlot(n, a);
                  setPlotPickerOpen(false);
                }}
                compact
              />
            )}
          </div>

          {/* When Step 3 Report is active, collapse Steps 1-2 into a clean editable summary bar */}
          {showReport && currentReport && !stepsExpanded && (
            <button
              type="button"
              onClick={() => setStepsExpanded(true)}
              className="w-full px-4 py-3 rounded-[16px] bg-white border border-tea-ink/10 hover:border-tea-deep/35 flex items-center justify-between gap-3 text-left transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                {activeScenario.image ? (
                  <img
                    src={activeScenario.image}
                    alt={currentReport.confirmedName}
                    className="w-10 h-10 rounded-[10px] object-cover shrink-0 border border-tea-ink/10"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-[10px] bg-tea-bud text-tea-deep flex items-center justify-center shrink-0">
                    <Leaf className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-tea-ink truncate">
                    已确认：{currentReport.confirmedName}
                  </div>
                  <div className="text-[12px] text-tea-ink-muted truncate">
                    距采茶 {currentReport.harvestLabel} · 点击可修改初诊与天数
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-tea-deep shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>修改</span>
              </span>
            </button>
          )}

          {/* ==================== STEP 1 & STEP 2 (Visible before report or when expanded) ==================== */}
          {(!showReport || stepsExpanded) && (
            <div className="space-y-4">
              {/* STEP 1: VISUAL PRE-DIAGNOSIS */}
              <section className="rounded-[20px] bg-white border border-tea-ink/10 p-4 space-y-3.5 animate-fade-slide-up">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-tea-deep text-white text-[12px] font-semibold flex items-center justify-center">
                      1
                    </span>
                    <h2 className="text-[16px] font-semibold text-tea-ink">
                      视觉初诊结果
                    </h2>
                  </div>
                  <span className="text-[12px] font-medium px-2.5 py-0.5 rounded-full bg-amber-alert-bg text-amber-900">
                    {activeScenario.suspects.length === 1
                      ? "图鉴已选定"
                      : `初步匹配 ${activeScenario.suspects.length} 种可能 · 请对照确认`}
                  </span>
                </div>

                {activeScenario.videoUrl ? (
                  <video
                    src={activeScenario.videoUrl}
                    controls
                    playsInline
                    className="w-full max-h-48 rounded-[12px] bg-black border border-tea-ink/10"
                  />
                ) : (
                  <div className="flex gap-3.5 items-start">
                    {activeScenario.image ? (
                      <button
                        type="button"
                        onClick={() => setZoomImage(activeScenario.image)}
                        className="relative group w-20 h-20 rounded-[12px] overflow-hidden shrink-0 border border-tea-ink/10"
                      >
                        <img
                          src={activeScenario.image}
                          alt="上传病叶缩略图"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[11px] py-0.5 flex items-center justify-center gap-0.5">
                          <Eye className="w-3 h-3" />
                          放大
                        </span>
                      </button>
                    ) : (
                      <div className="w-20 h-20 rounded-[12px] bg-tea-bud text-tea-deep flex flex-col items-center justify-center shrink-0 border border-tea-ink/10">
                        <Leaf className="w-6 h-6" />
                        <span className="text-[11px] font-medium mt-1">
                          图鉴选定
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="text-[12px] font-medium text-tea-ink-muted">
                        识别到的主要视觉特征
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeScenario.visualTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-[8px] bg-tea-bud text-tea-deep text-[13px] font-medium"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeScenario.voiceTranscript && (
                  <p className="text-[13px] text-tea-ink pt-2.5 border-t border-tea-ink/[0.08] leading-relaxed">
                    <span className="font-semibold text-tea-deep">口述症状：</span>
                    “{activeScenario.voiceTranscript}”
                  </p>
                )}

                <p className="text-[14px] text-tea-ink-muted pt-2.5 border-t border-tea-ink/[0.08] leading-relaxed">
                  {activeScenario.initialSummary}
                </p>
              </section>

              {/* STEP 2: HEURISTIC QUESTIONING & RISK GUARDRAIL INPUT */}
              <section className="rounded-[20px] bg-white border border-tea-ink/12 p-4 space-y-5 animate-fade-slide-up">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-tea-deep text-white text-[12px] font-semibold flex items-center justify-center">
                      2
                    </span>
                    <h2 className="text-[16px] font-semibold text-tea-ink">
                      田间核对与采茶窗口
                    </h2>
                  </div>
                  <span className="text-[12px] font-medium text-tea-ink-muted">
                    2 项必选
                  </span>
                </div>

                {/* 2A: Side-by-side Top-2 Suspect Cards */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[14px] font-semibold text-tea-ink">
                    <Bug className="w-4 h-4 text-tea-deep" />
                    <span>对照田间实况，选择更接近的一项</span>
                  </div>

                  <div
                    className={`grid gap-2.5 ${
                      activeScenario.suspects.length === 1
                        ? "grid-cols-1"
                        : "grid-cols-2"
                    }`}
                  >
                    {activeScenario.suspects.map((suspect) => {
                      const isSelected = selectedSuspectId === suspect.id;
                      return (
                        <button
                          key={suspect.id}
                          type="button"
                          onClick={() => setSelectedSuspectId(suspect.id)}
                          aria-pressed={isSelected}
                          className={`relative rounded-[14px] p-3 text-left transition flex flex-col justify-between border active:scale-[0.99] ${
                            isSelected
                              ? "bg-tea-bud/55 border-tea-deep ring-1 ring-tea-deep"
                              : "bg-tea-paper/60 border-tea-ink/10 hover:border-tea-deep/40"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-2 tabular-nums">
                              <span
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                  isSelected
                                    ? "bg-tea-deep text-white"
                                    : "bg-white text-tea-deep border border-tea-ink/10"
                                }`}
                              >
                                {suspect.badge} {suspect.probability}%
                              </span>
                              {isSelected && (
                                <CheckCircle2 className="w-4 h-4 text-tea-deep shrink-0" />
                              )}
                            </div>

                            {suspect.image ? (
                              <img
                                src={suspect.image}
                                alt={suspect.name}
                                className="w-full h-24 rounded-[10px] object-cover mb-2 border border-tea-ink/10"
                              />
                            ) : (
                              <div className="w-full h-24 rounded-[10px] mb-2 bg-tea-paper-warm border border-tea-ink/10 flex flex-col items-center justify-center p-2 text-center">
                                <Leaf className="w-6 h-6 text-amber-700/70 mb-1" />
                                <span className="text-[12px] font-medium text-tea-ink-muted leading-tight">
                                  {suspect.subtitle}
                                </span>
                              </div>
                            )}

                            <div className="text-[15px] font-semibold text-tea-ink leading-tight">
                              {suspect.name}
                            </div>
                            <div className="text-[12px] text-tea-ink-muted mt-0.5">
                              {suspect.subtitle}
                            </div>
                          </div>

                          <p className="mt-2 pt-2 border-t border-tea-ink/[0.08] text-[12px] text-tea-ink leading-snug">
                            <span className="font-semibold text-tea-deep">自查：</span>
                            {suspect.fieldCheckTip}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Escalation to Expert */}
                  <button
                    type="button"
                    onClick={() =>
                      onOpenConsult({
                        sourceLabel: "田间核对 · 转专家复核",
                        image: activeScenario.image,
                        videoUrl: activeScenario.videoUrl,
                        visualTags: activeScenario.visualTags,
                        aiSummary: activeScenario.initialSummary,
                        harvestLabel: selectedHarvest
                          ? getHarvestLabel(selectedHarvest)
                          : undefined,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-[12px] bg-tea-paper hover:bg-tea-bud/50 border border-tea-ink/12 text-tea-deep flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MessageCircleQuestion className="w-4 h-4 shrink-0" />
                      <span className="text-[13px] font-semibold truncate">
                        两项都不像？带图与天气转农技专家复核
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>

                {/* 2B: Harvest Window Selection */}
                <div className="space-y-2.5 pt-3 border-t border-tea-ink/[0.08]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[14px] font-semibold text-tea-ink">
                      <CalendarClock className="w-4 h-4 text-crimson-alert" />
                      <span>距离下次采茶还有几天？</span>
                    </div>
                    <span className="text-[12px] font-medium text-crimson-alert">
                      安全间隔期校验
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {HARVEST_WINDOW_OPTIONS.map((opt) => {
                      const isActive = selectedHarvest === opt.value;
                      const activeClasses =
                        opt.riskLevel === "high"
                          ? "bg-crimson-alert text-white border-crimson-alert"
                          : opt.riskLevel === "medium"
                            ? "bg-amber-600 text-white border-amber-600"
                            : "bg-tea-deep text-white border-tea-deep";

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSelectedHarvest(opt.value)}
                          aria-pressed={isActive}
                          className={`min-h-[54px] px-3.5 py-2 rounded-[12px] border text-left transition active:scale-[0.98] flex items-center justify-between ${
                            isActive
                              ? activeClasses
                              : "bg-white border-tea-ink/12 text-tea-ink hover:border-tea-deep/40"
                          }`}
                        >
                          <div>
                            <div className="text-[15px] font-semibold leading-tight">
                              {opt.label}
                            </div>
                            <div
                              className={`text-[12px] mt-0.5 ${
                                isActive ? "text-white/90" : "text-tea-ink-muted"
                              }`}
                            >
                              {opt.sublabel}
                            </div>
                          </div>
                          {isActive && (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="button"
                  disabled={!selectedSuspectId || !selectedHarvest}
                  onClick={handleGenerateReport}
                  className={`w-full h-12 rounded-[14px] font-semibold text-[15px] flex items-center justify-center gap-2 transition ${
                    selectedSuspectId && selectedHarvest
                      ? "bg-tea-deep hover:bg-tea-deep-hover text-white active:scale-[0.99]"
                      : "bg-tea-ink/10 text-tea-ink-muted cursor-not-allowed"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {!selectedSuspectId
                      ? "请先选择上方疑似对象"
                      : !selectedHarvest
                        ? "请选择距离下次采茶天数"
                        : showReport
                          ? "更新农事处方"
                          : "生成合规农事处方"}
                  </span>
                </button>
              </section>
            </div>
          )}

          {/* ==================== STEP 3: FINAL DECISION REPORT (De-nested, Hairline Craft) ==================== */}
          {currentReport && (
            <section
              ref={reportRef}
              className="rounded-[20px] bg-white border border-tea-ink/12 overflow-hidden animate-fade-slide-up"
            >
              {/* Header */}
              <div className="px-4 py-4 flex items-start justify-between gap-3 border-b border-tea-ink/[0.08]">
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-tea-ink-muted">
                    {region.label} · {selectedPlot.name} · 距采茶{" "}
                    {currentReport.harvestLabel}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <h2 className="text-[20px] font-bold text-tea-ink font-serif leading-tight">
                      {currentReport.confirmedName}
                    </h2>
                    <span className="text-[12px] font-medium px-2 py-0.5 rounded-md bg-tea-paper text-tea-ink-muted">
                      {currentReport.severityLabel}
                    </span>
                  </div>
                </div>
                <SpeechPlayerButton text={currentReport.speechScript} compact />
              </div>

              {/* Dual Guardrails: Restraint Left-Accent-Bar Style (90-95% neutral principle) */}
              <div className="px-4 py-3.5 space-y-2.5 border-b border-tea-ink/[0.08]">
                {/* Pesticide Residue Guardrail */}
                <div
                  role="alert"
                  className={`rounded-[12px] p-3 border-l-[3px] space-y-1.5 ${
                    currentReport.pesticideGuardrail.level === "danger"
                      ? "bg-crimson-alert-bg/55 border-l-crimson-alert text-red-950"
                      : currentReport.pesticideGuardrail.level === "caution"
                        ? "bg-amber-alert-bg/65 border-l-amber-alert text-amber-950"
                        : "bg-tea-bud/55 border-l-tea-deep text-tea-ink"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {currentReport.pesticideGuardrail.level === "danger" ? (
                      <ShieldAlert className="w-5 h-5 text-crimson-alert shrink-0 mt-0.5" />
                    ) : currentReport.pesticideGuardrail.level === "caution" ? (
                      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldCheck className="w-5 h-5 text-tea-deep shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-0.5">
                      <div className="text-[14px] font-semibold leading-snug">
                        {currentReport.pesticideGuardrail.title}
                      </div>
                      <p className="text-[13px] leading-relaxed opacity-90">
                        {currentReport.pesticideGuardrail.message}
                      </p>
                    </div>
                  </div>

                  {currentReport.pesticideGuardrail.blockedItems &&
                    currentReport.pesticideGuardrail.blockedItems.length > 0 && (
                      <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[12px] font-semibold text-crimson-alert">
                          已屏蔽禁用：
                        </span>
                        {currentReport.pesticideGuardrail.blockedItems.map(
                          (item) => (
                            <span
                              key={item}
                              className="text-[12px] font-medium px-2 py-0.5 rounded bg-white text-crimson-alert line-through"
                            >
                              {item}
                            </span>
                          )
                        )}
                      </div>
                    )}
                </div>

                {/* Weather Guardrail */}
                <div
                  role="status"
                  className={`rounded-[12px] p-3 border-l-[3px] flex items-start gap-2 ${
                    currentReport.weatherGuardrail.level === "warning"
                      ? "bg-amber-alert-bg/65 border-l-amber-alert text-amber-950"
                      : "bg-tea-paper border-l-tea-deep text-tea-ink"
                  }`}
                >
                  {currentReport.weatherGuardrail.level === "warning" ? (
                    <CloudRain className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <Sun className="w-5 h-5 text-tea-deep shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div className="text-[14px] font-semibold leading-snug">
                      {currentReport.weatherGuardrail.title}
                    </div>
                    <p className="text-[13px] leading-relaxed opacity-90">
                      {currentReport.weatherGuardrail.message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Checklist: Clean Hairline Rows (No nested boxes) */}
              <div className="px-4 py-4 space-y-3 border-b border-tea-ink/[0.08]">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-tea-ink">
                    农事执行清单
                  </h3>
                  {currentReport.confirmedPestId && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPestDetail(currentReport.confirmedPestId!)
                      }
                      className="text-[13px] font-medium text-tea-deep inline-flex items-center gap-1 hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>查图鉴与视频</span>
                    </button>
                  )}
                </div>

                <ol className="divide-y divide-tea-ink/[0.08]">
                  {currentReport.actionSteps.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="py-3 first:pt-0 last:pb-0 flex items-start gap-3"
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-[12px] font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                          step.isWarning
                            ? "bg-crimson-alert text-white"
                            : "bg-tea-deep text-white"
                        }`}
                      >
                        {step.stepNumber}
                      </span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[12px] font-semibold ${
                              step.isWarning
                                ? "text-crimson-alert"
                                : "text-tea-deep"
                            }`}
                          >
                            {step.timingTag}
                          </span>
                          <h4 className="text-[15px] font-semibold text-tea-ink leading-snug">
                            {step.title}
                          </h4>
                        </div>
                        <p className="text-[14px] text-tea-ink-muted leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Compliant Measures: Clean Hairline Table Rows */}
              <div className="px-4 py-4 space-y-2.5 border-b border-tea-ink/[0.08]">
                <div className="text-[14px] font-semibold text-tea-ink">
                  当前合规可用方案
                </div>
                <div className="divide-y divide-tea-ink/[0.08]">
                  {currentReport.recommendedProducts.map((prod, idx) => (
                    <div
                      key={idx}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-tea-ink">
                          {prod.name}
                        </div>
                        <div className="text-[13px] text-tea-ink-muted mt-0.5 leading-snug">
                          {prod.note}
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className="inline-block text-[12px] font-medium px-2 py-0.5 rounded bg-tea-bud text-tea-deep">
                          {prod.type}
                        </span>
                        <div className="text-[12px] font-medium text-tea-ink mt-1">
                          间隔 {prod.phiDays} 天
                        </div>
                        <div className="text-[11px] font-medium text-tea-deep">
                          {formatSafeHarvestDate(prod.phiDays)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Actions: Auto-saved status + Copy/Share + Consult */}
              <div className="p-4 bg-tea-paper/50 space-y-2.5">
                <div className="flex items-center justify-between text-[12px] text-tea-deep font-medium">
                  <span className="inline-flex items-center gap-1">
                    <BookmarkCheck className="w-4 h-4" />
                    <span>已自动存入「我的」</span>
                  </span>
                  <button
                    type="button"
                    onClick={onGoToRecords}
                    className="underline underline-offset-2"
                  >
                    查看记录
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="h-11 px-3 rounded-[12px] bg-tea-deep hover:bg-tea-deep-hover text-white font-semibold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>已复制处方</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>复制发同事/农资店</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-11 px-3 rounded-[12px] bg-white hover:bg-tea-paper text-tea-ink border border-tea-ink/12 font-semibold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>新诊断</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenConsult({
                      sourceLabel: `方案复核 · ${currentReport.confirmedName}`,
                      image: activeScenario.image,
                      videoUrl: activeScenario.videoUrl,
                      visualTags: activeScenario.visualTags,
                      aiSummary: `已生成「${currentReport.confirmedName}」防治方案（距采茶 ${currentReport.harvestLabel}），申请进一步咨询或人工复核。`,
                      harvestLabel: currentReport.harvestLabel,
                    })
                  }
                  className="w-full py-2 text-[13px] font-medium text-tea-deep hover:underline flex items-center justify-center gap-1.5"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>对方案有疑问？转在线咨询或专家复核</span>
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* Fullscreen Image Preview Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-w-[400px] w-full bg-black rounded-[20px] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomImage}
              alt="病叶高清预览"
              className="w-full max-h-[70vh] object-contain"
            />
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              aria-label="关闭预览"
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
