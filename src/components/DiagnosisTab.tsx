"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Camera,
  Video,
  Mic,
  MicOff,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  CloudRain,
  Sun,
  ArrowRight,
  RotateCcw,
  BookmarkCheck,
  BookmarkPlus,
  AlertTriangle,
  Eye,
  ChevronRight,
  BookOpen,
  X,
  Leaf,
  Bug,
  CalendarClock,
  Wand2,
  UserCheck,
  PlayCircle,
  MessageCircleQuestion,
  MapPinned,
  Wifi,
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
  RegionInfo,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import SpeechPlayerButton from "@/components/SpeechPlayerButton";
import PlotSelectorBar from "@/components/PlotSelectorBar";

interface DiagnosisTabProps {
  region: RegionInfo;
  plots: TeaPlot[];
  selectedPlot: TeaPlot;
  onSelectPlot: (plot: TeaPlot) => void;
  onAddPlot: (name: string, areaMu: string) => void;
  onSaveRecord: (record: DiagnosisRecord) => void;
  onOpenPestDetail: (pestId: string) => void;
  onGoToRecords: () => void;
  onOpenConsult: (payload?: ConsultContextPayload) => void;
  onPlayVideo: (video: VideoTutorial) => void;
}

const SAMPLE_VOICE_SCRIPTS = [
  "三江这边茶树嫩叶边边发黄发焦，芽头长不大，轻摇茶蓬好像有会跳的小绿虫……",
  "高山茶园这几天雾大下雨，嫩叶背面长出一颗颗白色粉状小鼓包，看着像起泡一样……",
];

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
}: DiagnosisTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  // Flow state: null = Home idle; non-null = active scenario
  const [activeScenario, setActiveScenario] =
    useState<DiagnosisScenario | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // Step 2 selections
  const [selectedSuspectId, setSelectedSuspectId] = useState<string | null>(
    null
  );
  const [selectedHarvest, setSelectedHarvest] = useState<HarvestWindow | null>(
    null
  );

  // Step 3 visibility & saved status
  const [showReport, setShowReport] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Voice simulation state
  const [isListening, setIsListening] = useState(false);
  const [voiceScriptIndex, setVoiceScriptIndex] = useState(0);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const voiceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const photoGuideVideo = VIDEO_TUTORIAL_LIBRARY.find(
    (v) => v.id === "vid-photo-guide"
  );

  // Dynamic decision report recomputes immediately if region or harvest window changes!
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

  const startScenarioFlow = (scenario: DiagnosisScenario) => {
    stopVoiceRecording();
    setActiveScenario(scenario);
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setSavedRecordId(null);
    setIsScanning(true);

    setTimeout(() => {
      setIsScanning(false);
    }, 650);
  };

  const runBackendDiagnosis = async (params: {
    imageDataUrl?: string;
    voiceTranscript?: string;
    fallbackScenario: DiagnosisScenario;
  }) => {
    stopVoiceRecording();
    setActiveScenario(params.fallbackScenario);
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setSavedRecordId(null);
    setIsScanning(true);

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        if (data.ok && data.scenario) {
          setActiveScenario({
            ...data.scenario,
            videoUrl: params.fallbackScenario.videoUrl,
            engineBadge:
              data.mode === "live-vlm"
                ? `VLM 实时识图 · ${data.providerName}`
                : "本地图谱初诊（配 Key 启 VLM）",
          });
        }
      }
    } catch {
      // Keep fallbackScenario gracefully
    } finally {
      setIsScanning(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      const fallback: DiagnosisScenario = {
        ...createCustomUploadScenario(dataUrl),
        mediaType: "image",
        exifMissing: true, // Demonstrate graceful no-EXIF plot fallback
      };
      void runBackendDiagnosis({
        imageDataUrl: dataUrl,
        fallbackScenario: fallback,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const custom: DiagnosisScenario = {
      ...createCustomUploadScenario("/images/tea_leafhopper_damage.jpg"),
      id: "custom-video-upload",
      title: "田间短视频抽帧智能初诊",
      mediaType: "video",
      videoUrl: objectUrl,
      exifMissing: true,
      visualTags: ["短视频抽帧识别", "叶缘焦黄", "嫩梢异常"],
      initialSummary:
        "已自动对您的田间短视频提取清晰关键帧并完成弱网压缩，识别到茶蓬局部嫩叶焦黄特征，请通过下方自查确认或一键转发广西农技专家看视频复核。",
    };
    startScenarioFlow(custom);
    e.target.value = "";
  };

  const stopVoiceRecording = () => {
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleVoice = () => {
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
    setSavedRecordId(null);
    setTimeout(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleSaveCurrentReport = () => {
    if (!currentReport || !activeScenario || savedRecordId) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");

    const guardrailTags: DiagnosisRecord["guardrailTags"] = [];
    if (currentReport.pesticideGuardrail.level === "danger") {
      guardrailTags.push({ label: "已拦截化学药剂", tone: "danger" });
    } else if (currentReport.pesticideGuardrail.level === "caution") {
      guardrailTags.push({ label: "严控安全间隔期", tone: "warning" });
    } else {
      guardrailTags.push({ label: "农残安全校验通过", tone: "safe" });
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
      adopted: true,
      report: currentReport,
    };

    onSaveRecord(newRecord);
    setSavedRecordId(newRecord.id);
  };

  const handleReset = () => {
    stopVoiceRecording();
    setActiveScenario(null);
    setSelectedSuspectId(null);
    setSelectedHarvest(null);
    setShowReport(false);
    setSavedRecordId(null);
    setVoiceTranscript("");
  };

  // ==================== IDLE HOME VIEW ====================
  if (!activeScenario) {
    return (
      <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
        {/* Warm Neo-Chinese Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-tea-deep via-[#285123] to-[#1E3F1A] p-5 text-white shadow-card">
          <div
            className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute right-3 bottom-2 opacity-15"
            aria-hidden="true"
          >
            <Leaf className="w-24 h-24 rotate-12" />
          </div>
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-1 rounded-full bg-white/15 text-tea-bud">
              <Sparkles className="w-3.5 h-3.5" />
              {region.specialtyTea} · 智能护航中
            </span>
            <h2 className="mt-2.5 text-[22px] font-bold leading-snug tracking-tight font-serif">
              拍张病叶，护一杯无农残放心茶
            </h2>
            <p className="mt-1.5 text-[14px] text-tea-bud/90 leading-relaxed">
              田间视觉初诊、启发追问核对，自动为您把关
              <strong className="text-white">农残安全间隔期</strong>与
              <strong className="text-white">降雨天气</strong>。
            </p>
          </div>
        </section>

        {/* Primary Action Area: Photo / Short Video + 10s Guide Micro-Video */}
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

          <div className="rounded-3xl bg-white border-2 border-tea-deep/25 p-4 shadow-card space-y-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full group text-left flex items-center gap-4 active:scale-[0.985] transition"
            >
              <div className="w-16 h-16 rounded-2xl bg-tea-deep text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0">
                <Camera className="w-8 h-8" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[20px] font-bold text-tea-ink leading-tight">
                  拍照 / 上传病叶照片
                </div>
                <p className="text-[14px] text-tea-ink-muted mt-1 leading-snug">
                  靠近发黄、焦边或长白斑的茶芽拍一张，AI 秒速识别
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-bold text-tea-deep">
                  <span>点击选图或拍摄</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Secondary Strip: Short Video Upload + 10s Photo Guide Video */}
            <div className="pt-2.5 border-t border-tea-deep/10 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="py-2 px-2.5 rounded-xl bg-tea-paper hover:bg-tea-bud/60 border border-tea-deep/15 text-[13px] font-bold text-tea-ink flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <Video className="w-4 h-4 text-tea-deep shrink-0" />
                <span>传15秒茶园视频</span>
              </button>

              {photoGuideVideo && (
                <button
                  type="button"
                  onClick={() => onPlayVideo(photoGuideVideo)}
                  className="py-2 px-2.5 rounded-xl bg-tea-bud/70 hover:bg-tea-bud text-[13px] font-bold text-tea-deep flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>10秒拍照指引</span>
                </button>
              )}
            </div>
          </div>

          {/* Voice Description Bar */}
          <div className="rounded-3xl bg-tea-bud/65 border border-tea-deep/20 p-3.5">
            <button
              type="button"
              onClick={handleToggleVoice}
              className={`w-full min-h-[54px] px-4 py-3 rounded-2xl font-bold text-[16px] flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] shadow-sm ${
                isListening
                  ? "bg-tea-deep text-white ring-4 ring-tea-deep/20"
                  : "bg-white text-tea-deep border border-tea-deep/20 hover:bg-tea-bud"
              }`}
            >
              {isListening ? (
                <>
                  <span
                    className="flex items-end gap-[3px] h-5"
                    aria-hidden="true"
                  >
                    <span className="w-[3.5px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-1" />
                    <span className="w-[3.5px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-2" />
                    <span className="w-[3.5px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-3" />
                    <span className="w-[3.5px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-4" />
                    <span className="w-[3.5px] h-full bg-tea-bud rounded-full origin-bottom animate-wave-5" />
                  </span>
                  <span>正在聆听症状… 点击停止</span>
                  <MicOff className="w-5 h-5" />
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  <span>按住说话描述症状</span>
                </>
              )}
            </button>

            {(isListening || voiceTranscript) && (
              <div className="mt-3 p-3.5 rounded-2xl bg-white border border-tea-deep/15 space-y-3 animate-fade-slide-up">
                <div className="flex items-center justify-between text-[12px] font-semibold text-tea-deep">
                  <span>
                    {isListening
                      ? "语音识别中（支持普通话 / 广西乡音）"
                      : "语音录入已完成"}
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
                <p className="text-[15px] text-tea-ink leading-relaxed font-medium min-h-[24px]">
                  “{voiceTranscript || "请说出您看到的茶叶症状…"}”
                </p>
                {!isListening && voiceTranscript && (
                  <button
                    type="button"
                    onClick={handleSubmitVoiceDiagnosis}
                    className="w-full py-3 rounded-xl bg-tea-deep hover:bg-tea-deep-hover text-white font-bold text-[15px] flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>根据语音描述开始诊断</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Quick Demo Scenarios */}
        <section className="space-y-3 pt-1">
          <div className="flex items-center gap-1.5">
            <Wand2 className="w-4 h-4 text-tea-deep" />
            <h3 className="text-[16px] font-bold text-tea-ink">
              快捷演示入口（一键体验完整闭环）
            </h3>
          </div>

          <div className="space-y-3">
            {/* Demo Scenario A */}
            <button
              type="button"
              onClick={() => startScenarioFlow(DEMO_SCENARIOS.A)}
              className="w-full rounded-2xl bg-white border border-tea-deep/15 hover:border-tea-deep p-3.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.985] text-left flex items-center gap-3.5"
            >
              <img
                src={DEMO_SCENARIOS.A.image}
                alt="嫩叶焦边发黄示例"
                className="w-20 h-20 rounded-xl object-cover shrink-0 border border-tea-deep/10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-crimson-alert-bg text-crimson-alert">
                    农残红线演示
                  </span>
                  <span className="text-[11px] font-semibold text-tea-ink-muted">
                    虫害追问
                  </span>
                </div>
                <div className="text-[16px] font-bold text-tea-ink mt-1 leading-snug">
                  {DEMO_SCENARIOS.A.title}
                </div>
                <p className="text-[13px] text-tea-ink-muted mt-0.5 leading-snug">
                  {DEMO_SCENARIOS.A.shortLabel}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-tea-deep shrink-0" />
            </button>

            {/* Demo Scenario B */}
            <button
              type="button"
              onClick={() => startScenarioFlow(DEMO_SCENARIOS.B)}
              className="w-full rounded-2xl bg-white border border-tea-deep/15 hover:border-tea-deep p-3.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.985] text-left flex items-center gap-3.5"
            >
              <img
                src={DEMO_SCENARIOS.B.image}
                alt="叶背白粉鼓包示例"
                className="w-20 h-20 rounded-xl object-cover shrink-0 border border-tea-deep/10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-alert-bg text-amber-800">
                    气象护栏演示
                  </span>
                  <span className="text-[11px] font-semibold text-tea-ink-muted">
                    病害鉴别
                  </span>
                </div>
                <div className="text-[16px] font-bold text-tea-ink mt-1 leading-snug">
                  {DEMO_SCENARIOS.B.title}
                </div>
                <p className="text-[13px] text-tea-ink-muted mt-0.5 leading-snug">
                  {DEMO_SCENARIOS.B.shortLabel}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-tea-deep shrink-0" />
            </button>
          </div>
        </section>

        {/* Elderly-friendly safety reassurance strip */}
        <section className="rounded-2xl bg-tea-paper-warm border border-tea-deep/10 p-3.5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-tea-deep shrink-0 mt-0.5" />
          <p className="text-[13px] text-tea-ink-muted leading-relaxed">
            <strong className="text-tea-ink">茶农安全承诺：</strong>
            每次农事方案均结合广西县域降雨预报与采茶安全间隔期双重校验，坚决守牢春茶零农残底线。
          </p>
        </section>
      </div>
    );
  }

  // ==================== ACTIVE DIAGNOSIS FLOW ====================
  const activeStepNum = showReport ? 3 : 2;

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Top Flow Stepper + Back button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[13px] font-bold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tea-deep text-white">
            1. 视觉初诊
          </span>
          <span className="text-tea-bamboo">›</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
              activeStepNum >= 2
                ? "bg-tea-deep text-white"
                : "bg-tea-bud text-tea-ink-muted"
            }`}
          >
            2. 启发追问
          </span>
          <span className="text-tea-bamboo">›</span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
              activeStepNum === 3
                ? "bg-tea-deep text-white"
                : "bg-tea-bud/80 text-tea-ink-muted"
            }`}
          >
            3. 行动清单
          </span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="text-[13px] font-semibold text-tea-ink-muted hover:text-tea-deep flex items-center gap-1 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>重选</span>
        </button>
      </div>

      {/* Scanning animation state */}
      {isScanning ? (
        <div className="rounded-3xl bg-white border border-tea-deep/15 p-5 shadow-card space-y-4 text-center">
          <div className="relative mx-auto w-56 h-56 rounded-2xl overflow-hidden border-2 border-tea-deep/30">
            <img
              src={activeScenario.image}
              alt="AI 识别中"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_16px_4px_rgba(52,211,153,0.75)] animate-scan-line" />
            <div className="absolute inset-0 bg-tea-deep/15" />
          </div>
          <div className="space-y-1">
            <div className="text-[18px] font-bold text-tea-deep">
              {activeScenario.mediaType === "video"
                ? "正在抽帧并弱网压缩您的茶园短视频…"
                : "AI 正在提取病叶视觉特征…"}
            </div>
            <p className="text-[14px] text-tea-ink-muted">
              正在比对茶园常见 12 类核心病虫害图谱与当前气象数据
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* If local upload lacks EXIF GPS, show friendly non-blocking plot fallback */}
          {activeScenario.exifMissing && (
            <PlotSelectorBar
              plots={plots}
              selectedPlot={selectedPlot}
              onSelectPlot={onSelectPlot}
              onAddPlot={onAddPlot}
              exifMissingHint
              compact
            />
          )}

          {/* ==================== STEP 1: VISUAL PRE-DIAGNOSIS CARD ==================== */}
          <section className="rounded-3xl bg-white border border-tea-deep/15 p-4 shadow-card space-y-3.5 animate-fade-slide-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-tea-deep text-white text-[13px] font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-[17px] font-bold text-tea-ink">
                  视觉初诊结果
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-alert-bg text-amber-900 border border-amber-alert/30 text-[12px] font-bold">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                当前置信度 {activeScenario.confidence}%，需进一步确认
              </span>
            </div>

            {activeScenario.videoUrl ? (
              <div className="space-y-2">
                <video
                  src={activeScenario.videoUrl}
                  controls
                  playsInline
                  className="w-full max-h-48 rounded-2xl bg-black border border-tea-deep/15"
                />
                <div className="flex items-center justify-between text-[12px] text-tea-deep bg-tea-bud/60 px-3 py-1.5 rounded-xl font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Wifi className="w-3.5 h-3.5" />
                    已启用茶山弱网压缩并提取关键帧
                  </span>
                  <span>{selectedPlot.name}</span>
                </div>
              </div>
            ) : (
              <div className="flex gap-3.5 items-start">
                <button
                  type="button"
                  onClick={() => setZoomImage(activeScenario.image)}
                  className="relative group w-24 h-24 rounded-2xl overflow-hidden shrink-0 border border-tea-deep/15"
                >
                  <img
                    src={activeScenario.image}
                    alt="上传病叶缩略图"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[11px] py-0.5 flex items-center justify-center gap-0.5">
                    <Eye className="w-3 h-3" />
                    放大
                  </span>
                </button>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-1 text-[12px] font-semibold text-tea-ink-muted">
                    <span>AI 提取视觉特征标签：</span>
                    <span className="inline-flex items-center gap-0.5 text-tea-deep truncate">
                      <MapPinned className="w-3 h-3 shrink-0" />
                      {selectedPlot.name}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeScenario.visualTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-lg bg-tea-bud text-tea-deep text-[13px] font-bold border border-tea-deep/15"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeScenario.voiceTranscript && (
              <div className="px-3 py-2 rounded-xl bg-tea-paper-warm text-[13px] text-tea-ink border border-tea-deep/10">
                <span className="font-bold text-tea-deep">茶农口述：</span>“
                {activeScenario.voiceTranscript}”
              </div>
            )}

            <p className="text-[14px] text-tea-ink-muted leading-relaxed bg-tea-paper p-3 rounded-2xl">
              {activeScenario.initialSummary}
            </p>

            {activeScenario.engineBadge && (
              <div className="flex items-center justify-end">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-tea-bud/80 text-tea-deep">
                  引擎：{activeScenario.engineBadge}
                </span>
              </div>
            )}
          </section>

          {/* ==================== STEP 2: HEURISTIC QUESTIONING & RISK GUARDRAIL INPUT ==================== */}
          <section className="rounded-3xl bg-white border-2 border-tea-deep/20 p-4 shadow-card space-y-5 animate-fade-slide-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-tea-deep text-white text-[13px] font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-[17px] font-bold text-tea-ink">
                  田间自查与风控确认
                </h2>
              </div>
              <span className="text-[12px] font-semibold text-tea-deep bg-tea-bud px-2 py-0.5 rounded-md">
                2 项必选
              </span>
            </div>

            {/* 2A: Side-by-side Top-2 Suspect Cards */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-[15px] font-bold text-tea-ink">
                <Bug className="w-4 h-4 text-tea-deep" />
                <span>① 图文反向确认：哪一种更像您茶园的情况？</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {activeScenario.suspects.map((suspect) => {
                  const isSelected = selectedSuspectId === suspect.id;
                  return (
                    <button
                      key={suspect.id}
                      type="button"
                      onClick={() => {
                        setSelectedSuspectId(suspect.id);
                        setSavedRecordId(null);
                      }}
                      aria-pressed={isSelected}
                      className={`relative rounded-2xl p-3 text-left transition-all flex flex-col justify-between border-2 active:scale-[0.98] ${
                        isSelected
                          ? "bg-tea-bud/70 border-tea-deep shadow-md ring-2 ring-tea-deep/20"
                          : "bg-tea-paper border-tea-deep/15 hover:border-tea-deep/45"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              isSelected
                                ? "bg-tea-deep text-white"
                                : "bg-white text-tea-deep border border-tea-deep/20"
                            }`}
                          >
                            {suspect.badge} · {suspect.probability}%
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-5 h-5 text-tea-deep shrink-0" />
                          )}
                        </div>

                        {suspect.image ? (
                          <img
                            src={suspect.image}
                            alt={suspect.name}
                            className="w-full h-24 rounded-xl object-cover mb-2.5 border border-tea-deep/10"
                          />
                        ) : (
                          <div className="w-full h-24 rounded-xl mb-2.5 bg-gradient-to-br from-tea-paper-warm to-amber-50 border border-tea-deep/10 flex flex-col items-center justify-center p-2 text-center">
                            <Leaf className="w-7 h-7 text-amber-700/70 mb-1" />
                            <span className="text-[12px] font-semibold text-tea-ink-muted leading-tight">
                              {suspect.subtitle}
                            </span>
                          </div>
                        )}

                        <div className="text-[16px] font-bold text-tea-ink leading-tight">
                          {suspect.name}
                        </div>
                        <div className="text-[12px] text-tea-ink-muted mt-0.5">
                          {suspect.subtitle}
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-tea-deep/10">
                        <div className="text-[11px] font-bold text-tea-deep mb-0.5">
                          田间自查提示：
                        </div>
                        <p className="text-[13px] font-medium text-tea-ink leading-snug">
                          {suspect.fieldCheckTip}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Entry ② (Golden Escalation): Unsure? One-tap package to Human Tea Expert */}
              <button
                type="button"
                onClick={() =>
                  onOpenConsult({
                    sourceLabel: "启发追问 · 拿不准转专家",
                    image: activeScenario.image,
                    videoUrl: activeScenario.videoUrl,
                    visualTags: activeScenario.visualTags,
                    aiSummary: activeScenario.initialSummary,
                    harvestLabel: selectedHarvest
                      ? getHarvestLabel(selectedHarvest)
                      : undefined,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-tea-paper-warm hover:bg-tea-bud/60 border border-dashed border-tea-deep/35 text-tea-deep flex items-center justify-between gap-2 text-left transition active:scale-[0.985]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircleQuestion className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold leading-tight">
                      两个都不像 / 看不准？发给广西茶叶专家帮看
                    </div>
                    <div className="text-[12px] text-tea-ink-muted truncate mt-0.5">
                      自动带走当前照片、片区与天气，支持补发语音和短视频
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* 2B: Pesticide Residue Redline Required Question */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[15px] font-bold text-tea-ink">
                  <CalendarClock className="w-4 h-4 text-crimson-alert" />
                  <span>② 距离下次采茶还有几天？</span>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-crimson-alert-bg text-crimson-alert">
                  农残红线必选
                </span>
              </div>

              {activeScenario.recommendedHarvestHint && !selectedHarvest && (
                <p className="text-[12px] text-tea-deep bg-tea-bud/60 px-3 py-1.5 rounded-xl font-medium">
                  {activeScenario.recommendedHarvestHint}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {HARVEST_WINDOW_OPTIONS.map((opt) => {
                  const isActive = selectedHarvest === opt.value;
                  const activeClasses =
                    opt.riskLevel === "high"
                      ? "bg-crimson-alert text-white border-crimson-alert shadow-md ring-2 ring-crimson-alert/25"
                      : opt.riskLevel === "medium"
                        ? "bg-amber-600 text-white border-amber-600 shadow-md ring-2 ring-amber-500/25"
                        : "bg-tea-deep text-white border-tea-deep shadow-md ring-2 ring-tea-deep/25";

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setSelectedHarvest(opt.value);
                        setSavedRecordId(null);
                      }}
                      aria-pressed={isActive}
                      className={`min-h-[58px] px-3.5 py-2.5 rounded-2xl border-2 text-left transition-all active:scale-[0.98] flex items-center justify-between ${
                        isActive
                          ? activeClasses
                          : "bg-tea-paper border-tea-deep/15 text-tea-ink hover:border-tea-deep/40"
                      }`}
                    >
                      <div>
                        <div className="text-[17px] font-bold leading-tight">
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
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit button for Step 2 */}
            <button
              type="button"
              disabled={!selectedSuspectId || !selectedHarvest}
              onClick={handleGenerateReport}
              className={`w-full min-h-[56px] rounded-2xl font-bold text-[17px] flex items-center justify-center gap-2 transition-all ${
                selectedSuspectId && selectedHarvest
                  ? "bg-tea-deep hover:bg-tea-deep-hover text-white shadow-md active:scale-[0.985]"
                  : "bg-tea-deep/20 text-tea-ink-muted cursor-not-allowed"
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span>
                {!selectedSuspectId
                  ? "请先点选上方 1 个疑似对象"
                  : !selectedHarvest
                    ? "请先选择距离下次采茶天数"
                    : showReport
                      ? "已生成下方农事决策报告（可随时修改重算）"
                      : "校验双护栏并生成农事方案"}
              </span>
            </button>
          </section>

          {/* ==================== STEP 3: FINAL DECISION REPORT CARD ==================== */}
          {currentReport && (
            <section
              ref={reportRef}
              className="rounded-3xl bg-white border-2 border-tea-deep/25 p-4 shadow-card-hover space-y-4 animate-fade-slide-up"
            >
              {/* Report Title Row */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-tea-deep text-white text-[13px] font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <h2 className="text-[18px] font-bold text-tea-ink leading-tight">
                      最终农事决策报告
                    </h2>
                    <p className="text-[12px] text-tea-ink-muted mt-0.5">
                      {region.label} · {selectedPlot.name} · 距采茶{" "}
                      {currentReport.harvestLabel}
                    </p>
                  </div>
                </div>
                <SpeechPlayerButton text={currentReport.speechScript} />
              </div>

              {/* TOP DUAL-GUARDRAIL BANNERS */}
              <div className="space-y-2.5">
                {/* Guardrail 1: Pesticide Residue Shield */}
                <div
                  role="alert"
                  className={`rounded-2xl p-3.5 border-2 space-y-2 ${
                    currentReport.pesticideGuardrail.level === "danger"
                      ? "bg-crimson-alert-bg border-crimson-alert text-red-950"
                      : currentReport.pesticideGuardrail.level === "caution"
                        ? "bg-amber-alert-bg border-amber-alert text-amber-950"
                        : "bg-tea-bud border-tea-deep/35 text-tea-ink"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {currentReport.pesticideGuardrail.level === "danger" ? (
                      <ShieldAlert className="w-6 h-6 text-crimson-alert shrink-0 mt-0.5" />
                    ) : currentReport.pesticideGuardrail.level === "caution" ? (
                      <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldCheck className="w-6 h-6 text-tea-deep shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div
                        className={`text-[15px] font-extrabold leading-snug ${
                          currentReport.pesticideGuardrail.level === "danger"
                            ? "text-crimson-alert"
                            : currentReport.pesticideGuardrail.level ===
                                "caution"
                              ? "text-amber-900"
                              : "text-tea-deep"
                        }`}
                      >
                        {currentReport.pesticideGuardrail.title}
                      </div>
                      <p className="text-[14px] font-bold leading-relaxed">
                        {currentReport.pesticideGuardrail.message}
                      </p>
                    </div>
                  </div>

                  {currentReport.pesticideGuardrail.blockedItems &&
                    currentReport.pesticideGuardrail.blockedItems.length > 0 && (
                      <div className="pt-2 border-t border-crimson-alert/20 flex flex-wrap items-center gap-1.5">
                        <span className="text-[12px] font-bold text-red-900">
                          已屏蔽禁用：
                        </span>
                        {currentReport.pesticideGuardrail.blockedItems.map(
                          (item) => (
                            <span
                              key={item}
                              className="text-[12px] font-semibold px-2 py-0.5 rounded-md bg-white/80 text-crimson-alert line-through decoration-crimson-alert/80"
                            >
                              {item}
                            </span>
                          )
                        )}
                      </div>
                    )}
                </div>

                {/* Guardrail 2: Weather Guardrail */}
                <div
                  role="status"
                  className={`rounded-2xl p-3.5 border-2 flex items-start gap-2.5 ${
                    currentReport.weatherGuardrail.level === "warning"
                      ? "bg-amber-alert-bg border-amber-alert text-amber-950"
                      : "bg-tea-bud/80 border-tea-deep/25 text-tea-ink"
                  }`}
                >
                  {currentReport.weatherGuardrail.level === "warning" ? (
                    <CloudRain className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <Sun className="w-6 h-6 text-tea-deep shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5">
                    <div
                      className={`text-[15px] font-extrabold leading-snug ${
                        currentReport.weatherGuardrail.level === "warning"
                          ? "text-amber-900"
                          : "text-tea-deep"
                      }`}
                    >
                      {currentReport.weatherGuardrail.title}
                    </div>
                    <p className="text-[14px] font-bold leading-relaxed">
                      {currentReport.weatherGuardrail.message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Confirmed Diagnosis Summary Strip */}
              <div className="rounded-2xl bg-tea-paper p-3.5 border border-tea-deep/15 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12px] font-semibold text-tea-ink-muted">
                    确认诊断对象
                  </div>
                  <div className="text-[19px] font-extrabold text-tea-deep mt-0.5">
                    {currentReport.confirmedName}
                  </div>
                  <div className="text-[12px] font-semibold text-tea-ink-muted mt-0.5">
                    {currentReport.severityLabel}
                  </div>
                </div>
                {currentReport.confirmedPestId && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPestDetail(currentReport.confirmedPestId!)
                    }
                    className="px-3 py-2 rounded-xl bg-white border border-tea-deep/20 text-tea-deep text-[13px] font-bold flex items-center gap-1 hover:bg-tea-bud shrink-0 active:scale-95 transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>查图鉴与视频</span>
                  </button>
                )}
              </div>

              {/* PLAIN-LANGUAGE 1-2-3 ACTION CHECKLIST */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-extrabold text-tea-ink">
                    大白话 1-2-3 行动清单
                  </h3>
                  <span className="text-[12px] text-tea-ink-muted">
                    照着做，不踩坑
                  </span>
                </div>

                <div className="space-y-2.5">
                  {currentReport.actionSteps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className={`rounded-2xl p-3.5 border ${
                        step.isWarning
                          ? "bg-red-50/70 border-crimson-alert/35"
                          : "bg-tea-paper border-tea-deep/15"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`w-6 h-6 rounded-full text-[13px] font-extrabold flex items-center justify-center shrink-0 ${
                            step.isWarning
                              ? "bg-crimson-alert text-white"
                              : "bg-tea-deep text-white"
                          }`}
                        >
                          {step.stepNumber}
                        </span>
                        <span
                          className={`text-[12px] font-bold px-2 py-0.5 rounded-md ${
                            step.isWarning
                              ? "bg-crimson-alert-bg text-crimson-alert"
                              : "bg-tea-bud text-tea-deep"
                          }`}
                        >
                          {step.timingTag}
                        </span>
                      </div>
                      <h4 className="text-[16px] font-bold text-tea-ink leading-snug">
                        {step.title}
                      </h4>
                      <p className="text-[14px] text-tea-ink-muted mt-1 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Safe Measures Summary */}
              <div className="rounded-2xl bg-tea-bud/45 border border-tea-deep/15 p-3.5 space-y-2">
                <div className="text-[14px] font-bold text-tea-deep">
                  当前合规可用方案（已过滤违规药剂）
                </div>
                <div className="space-y-2">
                  {currentReport.recommendedProducts.map((prod, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-xl p-2.5 border border-tea-deep/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-tea-ink">
                          {prod.name}
                        </div>
                        <div className="text-[12px] text-tea-ink-muted mt-0.5">
                          {prod.note}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-tea-bud text-tea-deep">
                          {prod.type}
                        </span>
                        <div className="text-[11px] font-bold text-tea-ink-muted mt-0.5">
                          安全间隔 {prod.phiDays} 天
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Action Buttons: Save to Records / Rediagnose */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {savedRecordId ? (
                  <button
                    type="button"
                    onClick={onGoToRecords}
                    className="min-h-[52px] px-3 py-3 rounded-2xl bg-tea-bud text-tea-deep border-2 border-tea-deep font-bold text-[15px] flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <BookmarkCheck className="w-5 h-5" />
                    <span>已保存 · 去查看</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveCurrentReport}
                    className="min-h-[52px] px-3 py-3 rounded-2xl bg-tea-deep hover:bg-tea-deep-hover text-white font-bold text-[15px] flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition"
                  >
                    <BookmarkPlus className="w-5 h-5" />
                    <span>保存到问诊记录</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[52px] px-3 py-3 rounded-2xl bg-tea-paper-warm hover:bg-tea-bud/60 text-tea-ink border border-tea-deep/20 font-bold text-[15px] flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>重新诊断</span>
                </button>
              </div>

              {/* Entry ③: Report Second-Opinion Link */}
              <button
                type="button"
                onClick={() =>
                  onOpenConsult({
                    sourceLabel: `方案复核 · ${currentReport.confirmedName}`,
                    image: activeScenario.image,
                    videoUrl: activeScenario.videoUrl,
                    visualTags: activeScenario.visualTags,
                    aiSummary: `AI 已生成「${currentReport.confirmedName}」防治方案（距采茶 ${currentReport.harvestLabel}），茶农申请进一步咨询或人工复核。`,
                    harvestLabel: currentReport.harvestLabel,
                  })
                }
                className="w-full py-2.5 rounded-xl bg-tea-paper hover:bg-tea-bud/60 text-tea-deep text-[13px] font-bold flex items-center justify-center gap-1.5 border border-tea-deep/15 transition"
              >
                <UserCheck className="w-4 h-4" />
                <span>对方案仍有疑问？追问 AI 茶博士 / 申请专家人工复核 →</span>
              </button>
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
            className="relative max-w-[400px] w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomImage}
              alt="病叶高清预览"
              className="w-full max-h-[70vh] object-contain bg-black"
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
