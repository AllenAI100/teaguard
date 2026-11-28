"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Send,
  Mic,
  MicOff,
  ImagePlus,
  Video,
  UserCheck,
  PlayCircle,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  MapPinned,
  CloudRain,
  Clock,
  Play,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import {
  ConsultContextPayload,
  ConsultMessage,
  ExpertConsultTicket,
  RegionInfo,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import {
  RAG_QUICK_QUESTIONS,
  VIDEO_TUTORIAL_LIBRARY,
  queryRagKnowledge,
} from "@/data/v2Data";
import PlotSelectorBar from "@/components/PlotSelectorBar";
import SpeechPlayerButton from "@/components/SpeechPlayerButton";
import { compressImageFile, extractVideoKeyframe } from "@/lib/mediaUtils";

interface ExpertConsultDrawerProps {
  open: boolean;
  onClose: () => void;
  region: RegionInfo;
  plots: TeaPlot[];
  selectedPlot: TeaPlot;
  onSelectPlot: (plot: TeaPlot) => void;
  onAddPlot: (
    name: string,
    areaMu: string,
    isOrganicCertified?: boolean
  ) => void;
  contextPayload: ConsultContextPayload | null;
  onPersistExchange?: (farmerMsg: ConsultMessage, ragMsg: ConsultMessage) => void;
  onCreateExpertTicket: (ticket: ExpertConsultTicket) => void;
  onSimulateExpertReply: (
    ticketId: string,
    reply: NonNullable<ExpertConsultTicket["expertReply"]>
  ) => void;
  onPlayVideo: (video: VideoTutorial) => void;
  onOpenPestDetail: (pestId: string) => void;
  onGoToRecords: () => void;
}

const CONSULT_STORAGE_KEY = "tea-guardian-consult-msgs-v1";

const VOICE_DEMO_QUERIES = [
  "老师帮我看看，三江这边采茶前 5 天能不能打苦参碱或联苯菊酯？",
  "叶子背面发黑像沾了锅底灰一样，这是什么病虫害？",
  "明天预报有中雨，今天能不能趁没下雨抢着打一遍药？",
];

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

function buildWelcomeMessage(
  plotName: string,
  hasContextMedia?: boolean
): ConsultMessage {
  return {
    id: `sys-welcome-${Date.now()}`,
    sender: "rag",
    senderName: "农技助手",
    timestamp: nowTime(),
    text: hasContextMedia
      ? `已带入当前病叶资料（片区：${plotName}）。可直接提问用药间隔期或鉴别要点，也可点右上角「转专家看图」提交人工复核。`
      : `您好，我是茶园农技助手。可直接输入文字、语音或发照片视频咨询病虫防治与安全间隔期；复杂情况可随时转广西农技专家人工看图。`,
  };
}

function buildFollowUpChips(
  msg: ConsultMessage,
  region: RegionInfo
): string[] {
  const chips: string[] = [];
  if (msg.relatedPestName) {
    chips.push(`采茶前 5 天，${msg.relatedPestName}能用什么药？`);
  } else {
    chips.push("采茶前 7 天内有哪些安全防控办法？");
  }
  if (region.rainAlert) {
    chips.push(`${region.weatherSummary}，今天还能叶面喷雾吗？`);
  } else {
    chips.push("一桶水（15升）怎么配比最稳妥？");
  }
  return chips;
}

export default function ExpertConsultDrawer({
  open,
  onClose,
  region,
  plots,
  selectedPlot,
  onSelectPlot,
  onAddPlot,
  contextPayload,
  onPersistExchange,
  onCreateExpertTicket,
  onSimulateExpertReply,
  onPlayVideo,
  onOpenPestDetail,
  onGoToRecords,
}: ExpertConsultDrawerProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const bottomScrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastHandledPayloadRef = useRef<ConsultContextPayload | null>(null);

  const [messages, setMessages] = useState<ConsultMessage[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(CONSULT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ConsultMessage[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return [buildWelcomeMessage(selectedPlot.name, false)];
  });

  const [inputText, setInputText] = useState("");
  const [pendingImage, setPendingImage] = useState<string | undefined>(
    undefined
  );
  const [pendingVideoUrl, setPendingVideoUrl] = useState<string | undefined>(
    undefined
  );
  const [pendingVideoPoster, setPendingVideoPoster] = useState<
    string | undefined
  >(undefined);
  const [pendingVideoDuration, setPendingVideoDuration] = useState<
    string | undefined
  >(undefined);

  // Voice recording simulation
  const [isRecording, setIsRecording] = useState(false);
  const [voiceDemoIdx, setVoiceDemoIdx] = useState(0);

  // Expert escalation & UI states
  const [submittedTicket, setSubmittedTicket] =
    useState<ExpertConsultTicket | null>(null);
  const [isWaitingMockReply, setIsWaitingMockReply] = useState(false);
  const [plotPickerOpen, setPlotPickerOpen] = useState(false);
  const [isRagThinking, setIsRagThinking] = useState(false);
  const [escalateHint, setEscalateHint] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Persist messages (strip ephemeral blob: URLs so reloaded sessions stay clean)
  useEffect(() => {
    if (messages.length === 0) return;
    try {
      const serializable = messages.slice(-24).map((m) => ({
        ...m,
        videoUrl: m.videoUrl?.startsWith("blob:") ? undefined : m.videoUrl,
      }));
      window.localStorage.setItem(
        CONSULT_STORAGE_KEY,
        JSON.stringify(serializable)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  // Preserve conversation on reopen; only inject new context when a fresh contextPayload arrives
  useEffect(() => {
    if (!open) return;
    setPlotPickerOpen(false);
    setEscalateHint(null);

    const isNewContext =
      contextPayload !== null &&
      contextPayload !== lastHandledPayloadRef.current &&
      Boolean(
        contextPayload.image ||
          contextPayload.videoUrl ||
          contextPayload.initialQuestion ||
          contextPayload.aiSummary
      );

    if (!isNewContext) return;
    lastHandledPayloadRef.current = contextPayload;

    if (contextPayload.image) setPendingImage(contextPayload.image);
    if (contextPayload.videoUrl) setPendingVideoUrl(contextPayload.videoUrl);

    if (contextPayload.initialQuestion) {
      const rag = queryRagKnowledge(contextPayload.initialQuestion, region);
      setMessages((prev) => [
        ...prev,
        {
          id: `farmer-init-${Date.now()}`,
          sender: "farmer",
          senderName: "我",
          timestamp: nowTime(),
          text: contextPayload.initialQuestion!,
          image: contextPayload.image,
          videoUrl: contextPayload.videoUrl,
        },
        {
          id: `rag-init-${Date.now() + 1}`,
          sender: "rag",
          senderName: "农技助手",
          timestamp: nowTime(),
          text: rag.answer,
          relatedPestId: rag.relatedPestId,
          relatedPestName: rag.relatedPestName,
          recommendedVideoId: rag.recommendedVideoId,
        },
      ]);
      setPendingImage(undefined);
      setPendingVideoUrl(undefined);
    } else if (contextPayload.image || contextPayload.videoUrl) {
      setMessages((prev) => [
        ...prev,
        buildWelcomeMessage(selectedPlot.name, true),
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextPayload]);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [messages, open, submittedTicket, isRagThinking]);

  // Auto-resize composer textarea (1–3 lines)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 92)}px`;
  }, [inputText]);

  if (!open) return null;

  const handleResetChat = () => {
    const fresh = [buildWelcomeMessage(selectedPlot.name, false)];
    setMessages(fresh);
    setSubmittedTicket(null);
    setIsWaitingMockReply(false);
    setPendingImage(undefined);
    setPendingVideoUrl(undefined);
    setPendingVideoPoster(undefined);
    setPendingVideoDuration(undefined);
    setEscalateHint(null);
    setInputText("");
    try {
      window.localStorage.removeItem(CONSULT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const sendFarmerQuery = async (
    textToSend: string,
    options?: { voiceDuration?: string }
  ) => {
    const cleanText = textToSend.trim();
    if ((!cleanText && !pendingImage && !pendingVideoUrl) || isRagThinking)
      return;

    const imageToSend = pendingImage;
    const videoToSend = pendingVideoUrl;
    const videoPosterToSend = pendingVideoPoster;

    const farmerMsg: ConsultMessage = {
      id: `farmer-${Date.now()}`,
      sender: "farmer",
      senderName: "我",
      timestamp: nowTime(),
      text:
        cleanText ||
        (videoToSend
          ? "上传了一段茶园现场短视频，请协助研判病虫害"
          : "上传了一张病叶照片，请协助研判情况"),
      image: imageToSend || (!videoToSend ? undefined : videoPosterToSend),
      videoUrl: videoToSend,
      voiceDuration: options?.voiceDuration,
    };

    setMessages((prev) => [...prev, farmerMsg]);
    setInputText("");
    setPendingImage(undefined);
    setPendingVideoUrl(undefined);
    setPendingVideoPoster(undefined);
    setPendingVideoDuration(undefined);
    setEscalateHint(null);
    setIsRagThinking(true);

    const visualPayload =
      imageToSend && imageToSend.startsWith("data:")
        ? imageToSend
        : videoPosterToSend && videoPosterToSend.startsWith("data:")
          ? videoPosterToSend
          : undefined;

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: farmerMsg.text,
          region,
          plotName: selectedPlot.name,
          contextSummary: contextPayload?.aiSummary,
          imageDataUrl: visualPayload,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          ok: boolean;
          mode: "live-rag" | "local-rag";
          providerName?: string;
          answer: string;
          relatedPestId?: string;
          relatedPestName?: string;
          recommendedVideoId?: string;
          sourceCitation?: string;
          retrievedTitles?: string[];
        };

        if (data.ok && data.answer) {
          const ragMsg: ConsultMessage = {
            id: `rag-${Date.now() + 1}`,
            sender: "rag",
            senderName: "农技助手",
            timestamp: nowTime(),
            text: data.answer,
            relatedPestId: data.relatedPestId,
            relatedPestName: data.relatedPestName,
            recommendedVideoId: data.recommendedVideoId,
            sourceCitation: data.sourceCitation,
            retrievedTitles: data.retrievedTitles,
          };
          setMessages((prev) => [...prev, ragMsg]);
          onPersistExchange?.(farmerMsg, ragMsg);
          return;
        }
      }
      throw new Error("RAG endpoint fallback");
    } catch {
      const rag = queryRagKnowledge(farmerMsg.text, region);
      const ragMsg: ConsultMessage = {
        id: `rag-${Date.now() + 1}`,
        sender: "rag",
        senderName: "农技助手",
        timestamp: nowTime(),
        text: rag.answer,
        relatedPestId: rag.relatedPestId,
        relatedPestName: rag.relatedPestName,
        recommendedVideoId: rag.recommendedVideoId,
      };
      setMessages((prev) => [...prev, ragMsg]);
      onPersistExchange?.(farmerMsg, ragMsg);
    } finally {
      setIsRagThinking(false);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1280, 0.82);
      setPendingImage(compressed.dataUrl);
      setEscalateHint(null);
    } catch {
      setEscalateHint("图片读取失败，请重新选择照片。");
    }
  };

  const handleVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const extracted = await extractVideoKeyframe(file, 20, 30);
    setPendingVideoUrl(extracted.objectUrl);
    setPendingVideoPoster(extracted.posterDataUrl || undefined);
    setPendingVideoDuration(extracted.durationLabel);
    setEscalateHint(extracted.warning ?? null);
  };

  const handleVoiceToggle = () => {
    if (isRecording) {
      setIsRecording(false);
      const script = VOICE_DEMO_QUERIES[voiceDemoIdx];
      setVoiceDemoIdx((prev) => (prev + 1) % VOICE_DEMO_QUERIES.length);
      sendFarmerQuery(script, { voiceDuration: "6″" });
    } else {
      setIsRecording(true);
    }
  };

  const handleEscalateToExpert = () => {
    const lastFarmerMsg = [...messages]
      .reverse()
      .find((m) => m.sender === "farmer");
    const mediaImage =
      pendingImage ||
      pendingVideoPoster ||
      lastFarmerMsg?.image ||
      contextPayload?.image;
    const mediaVideoUrl =
      pendingVideoUrl || lastFarmerMsg?.videoUrl || contextPayload?.videoUrl;

    const rawSummary =
      inputText.trim() ||
      lastFarmerMsg?.text ||
      contextPayload?.aiSummary ||
      "";

    if (!mediaImage && !mediaVideoUrl && !rawSummary) {
      setEscalateHint(
        "请先在下方上传病叶照片、拍短视频，或语音/文字描述一句症状，再转农技专家复核。"
      );
      return;
    }

    setEscalateHint(null);

    const summaryText =
      rawSummary ||
      (mediaVideoUrl
        ? `片区「${selectedPlot.name}」上传了一段田间短视频，申请农技专家人工复核。`
        : `片区「${selectedPlot.name}」上传了病叶照片，申请农技专家人工看图复核。`);

    const lastRelatedPestId = [...messages]
      .reverse()
      .find((m) => m.relatedPestId)?.relatedPestId;

    const ticket: ExpertConsultTicket = {
      id: `exp-${Date.now()}`,
      timestamp: `刚刚 ${nowTime()}`,
      regionLabel: region.label,
      plotName: selectedPlot.name,
      isOrganicPlot: Boolean(selectedPlot.isOrganicCertified),
      status: "pending",
      expertName: "韦高级农艺师",
      expertTitle: `${region.countyName}农技站 · 茶园植保专家`,
      questionSummary: summaryText,
      harvestLabel: contextPayload?.harvestLabel || "未填写",
      weatherNote: region.weatherCapsule,
      mediaImage,
      mediaVideoUrl,
      aiTop1PestId: lastRelatedPestId || "leafhopper",
      aiVisualTags: contextPayload?.visualTags,
    };

    onCreateExpertTicket(ticket);
    setSubmittedTicket(ticket);
    setPendingImage(undefined);
    setPendingVideoUrl(undefined);
    setPendingVideoPoster(undefined);
    setPendingVideoDuration(undefined);
    setInputText("");

    setMessages((prev) => [
      ...prev,
      {
        id: `sys-ticket-${Date.now()}`,
        sender: "system",
        senderName: "专家复核派单",
        timestamp: nowTime(),
        text: `已将病叶资料、片区（${selectedPlot.name}）与当前天气发送给「${ticket.expertName}」，并同步至「我的」。预计 15 分钟内回复。`,
      },
    ]);
  };

  const handleTriggerMockExpertReply = () => {
    if (!submittedTicket || submittedTicket.status === "replied") return;
    setIsWaitingMockReply(true);

    setTimeout(() => {
      const isBlister =
        submittedTicket.questionSummary.includes("白粉") ||
        submittedTicket.questionSummary.includes("鼓包") ||
        (submittedTicket.aiVisualTags || []).some((t) => t.includes("白粉"));

      const mockReply: NonNullable<ExpertConsultTicket["expertReply"]> =
        isBlister
          ? {
              repliedAt: `刚刚 ${nowTime()}`,
              diagnosisConclusion: "专家复核确诊：早春高山茶饼病初期",
              adviceText:
                "结合照片与当前高湿天气，叶背白粉鼓包确认为茶饼病初期。两点建议：一是未来有雨今天暂停叶面喷雾；二是尽快带袋手工摘除带白粉病叶并带出茶园深埋。下方附 28 秒辨认与雨停处理视频。",
              recommendedVideoId: "vid-blister-id",
              speechScript:
                "韦高级农艺师复核回复。结合照片和湿度情况，确诊为茶饼病初期。未来有雨今天暂停喷药，尽快手工摘除带白包的嫩叶带出茶园深埋，雨停后再喷枯草芽孢杆菌。",
            }
          : {
              repliedAt: `刚刚 ${nowTime()}`,
              diagnosisConclusion: "专家复核确诊：茶小绿叶蝉早期危害",
              adviceText:
                "结合照片与向阳坡片区情况，叶缘焦黄属于茶小绿叶蝉刺吸。临近采茶严禁使用联苯菊酯等化学农药，建议先分批抢采嫩芽，同时插设黄绿粘虫板。下方附 40 秒粘虫板插设高度实操视频。",
              recommendedVideoId: "vid-leafhopper-board",
              speechScript:
                "韦高级农艺师复核回复。结合照片和向阳坡片区情况，确诊为茶小绿叶蝉早期危害。临近采茶严禁使用化学农药，建议抓紧分批抢采嫩芽并插设黄绿粘虫板。",
            };

      onSimulateExpertReply(submittedTicket.id, mockReply);
      setSubmittedTicket((prev) =>
        prev ? { ...prev, status: "replied", expertReply: mockReply } : null
      );
      setIsWaitingMockReply(false);

      setMessages((prev) => [
        ...prev,
        {
          id: `expert-reply-${Date.now()}`,
          sender: "expert",
          senderName: `${submittedTicket.expertName} · ${submittedTicket.expertTitle}`,
          timestamp: nowTime(),
          text: `${mockReply.diagnosisConclusion}\n${mockReply.adviceText}`,
          recommendedVideoId: mockReply.recommendedVideoId,
        },
      ]);
    }, 800);
  };

  // Identify latest AI reply index (excluding initial welcome message) for follow-up chips
  const lastRagIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (
        messages[i].sender === "rag" &&
        !messages[i].id.startsWith("sys-welcome")
      ) {
        return i;
      }
    }
    return -1;
  })();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 animate-fade-slide-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="在线咨询与农技专家"
    >
      <div
        className="w-full max-w-[430px] h-[92vh] sm:h-[88vh] bg-tea-paper rounded-t-[24px] sm:rounded-[24px] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Compact Header with New Chat button */}
        <div className="px-4 py-3 bg-white border-b border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-tea-ink font-serif truncate">
              在线咨询
            </h2>
            <p className="text-[12px] text-tea-ink-muted truncate">
              农技助手即时答疑 · 复杂情况转专家看图
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 1 && (
              <button
                type="button"
                onClick={handleResetChat}
                aria-label="开启新对话"
                title="开启新对话"
                className="h-9 px-2.5 rounded-full bg-tea-paper hover:bg-tea-bud/60 text-tea-ink-muted hover:text-tea-deep text-[12px] font-medium flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>新对话</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭在线咨询"
              className="w-9 h-9 rounded-full bg-tea-paper text-tea-ink flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Single Compact Context & Expert Escalation Strip */}
        <div className="px-4 py-2 bg-white border-b border-tea-ink/[0.08] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPlotPickerOpen((prev) => !prev)}
              className="flex items-center gap-1.5 min-w-0 text-[12px] text-tea-ink hover:text-tea-deep transition"
            >
              <MapPinned className="w-3.5 h-3.5 text-tea-deep shrink-0" />
              <span className="font-medium truncate">{selectedPlot.name}</span>
              <span className="text-tea-deep font-semibold shrink-0">
                {plotPickerOpen ? "收起" : "切换"}
              </span>
            </button>

            {!submittedTicket ? (
              <button
                type="button"
                onClick={handleEscalateToExpert}
                className="h-8 px-3 rounded-full bg-tea-deep hover:bg-tea-deep-hover text-white text-[12px] font-semibold flex items-center gap-1 shrink-0 active:scale-95 transition"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>转专家看图</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-tea-deep">
                  {submittedTicket.status === "replied" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                  )}
                  <span>
                    {submittedTicket.status === "replied"
                      ? "专家已复核"
                      : "已派单"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToRecords();
                  }}
                  className="text-[12px] font-medium text-tea-deep underline underline-offset-2"
                >
                  去「我的」
                </button>
              </div>
            )}
          </div>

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

          {escalateHint && (
            <div
              role="alert"
              className="rounded-[10px] bg-amber-alert-bg/75 border-l-[3px] border-l-amber-alert px-3 py-2 flex items-start justify-between gap-2 text-[12px] text-amber-950 animate-fade-slide-up"
            >
              <div className="flex items-start gap-1.5 min-w-0">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="leading-snug">{escalateHint}</span>
              </div>
              <button
                type="button"
                onClick={() => setEscalateHint(null)}
                aria-label="关闭提示"
                className="text-amber-900/70 hover:text-amber-950 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {submittedTicket && submittedTicket.status === "pending" && (
            <button
              type="button"
              onClick={handleTriggerMockExpertReply}
              disabled={isWaitingMockReply}
              className="w-full h-9 rounded-[10px] bg-amber-alert-bg/70 hover:bg-amber-alert-bg text-amber-950 text-[12px] font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {isWaitingMockReply
                  ? "正在生成专家复核回复…"
                  : "模拟专家复核回复（含实操视频）"}
              </span>
            </button>
          )}
        </div>

        {/* Generous Scrollable Chat Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 no-scrollbar">
          {/* Quick Questions (Shown cleanly when chat is fresh) */}
          {messages.length <= 1 && (
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-tea-ink-muted">
                常见问题速查
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RAG_QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendFarmerQuery(q)}
                    className="text-left text-[13px] font-medium px-3 py-1.5 rounded-[10px] bg-white border border-tea-ink/10 text-tea-ink hover:border-tea-deep/40 active:scale-[0.98] transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg, idx) => {
            const isFarmer = msg.sender === "farmer";
            const isExpert = msg.sender === "expert";
            const isSystem = msg.sender === "system";
            const isRagAnswer =
              msg.sender === "rag" && !msg.id.startsWith("sys-welcome");
            const showFollowUps = idx === lastRagIdx && !isRagThinking;
            const matchedVideo = msg.recommendedVideoId
              ? VIDEO_TUTORIAL_LIBRARY.find(
                  (v) => v.id === msg.recommendedVideoId
                )
              : undefined;

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  className="rounded-[14px] bg-tea-bud/55 border-l-[3px] border-l-tea-deep p-3 text-[13px] text-tea-ink space-y-1.5"
                >
                  <div className="font-semibold text-tea-deep flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{msg.senderName}</span>
                    <span className="text-[12px] font-normal text-tea-ink-muted tabular-nums">
                      · {msg.timestamp}
                    </span>
                  </div>
                  <p className="leading-relaxed">{msg.text}</p>
                  <div className="flex flex-wrap gap-2 pt-0.5 text-[12px] text-tea-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPinned className="w-3.5 h-3.5 text-tea-deep" />
                      {selectedPlot.name}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CloudRain className="w-3.5 h-3.5 text-tea-deep" />
                      {region.weatherSummary}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isFarmer ? "items-end" : "items-start"
                } space-y-1.5`}
              >
                <div className="text-[12px] text-tea-ink-muted px-0.5 tabular-nums">
                  {msg.senderName} · {msg.timestamp}
                </div>

                <div
                  className={`max-w-[90%] rounded-[16px] p-3.5 text-[14px] leading-relaxed space-y-2.5 ${
                    isFarmer
                      ? "bg-tea-deep text-white rounded-tr-[4px]"
                      : isExpert
                        ? "bg-white border border-tea-deep/40 border-l-[3px] border-l-tea-deep text-tea-ink rounded-tl-[4px]"
                        : "bg-white border border-tea-ink/10 text-tea-ink rounded-tl-[4px]"
                  }`}
                >
                  {msg.voiceDuration && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[12px] font-medium">
                      <Mic className="w-3.5 h-3.5" />
                      <span>语音转文字 · {msg.voiceDuration}</span>
                    </div>
                  )}

                  {msg.videoUrl ? (
                    <video
                      src={msg.videoUrl}
                      poster={msg.image}
                      controls
                      playsInline
                      className="w-56 max-h-40 rounded-[10px] bg-black"
                    />
                  ) : msg.image ? (
                    <button
                      type="button"
                      onClick={() => setZoomImage(msg.image!)}
                      className="block rounded-[10px] overflow-hidden border border-white/20 active:opacity-90 transition"
                    >
                      <img
                        src={msg.image}
                        alt="点击放大查看"
                        className="w-44 h-32 object-cover"
                      />
                    </button>
                  ) : null}

                  <p className="whitespace-pre-line">{msg.text}</p>

                  {/* Speech Playback for both Expert & AI Assistant Answers */}
                  {(isExpert || isRagAnswer) && (
                    <div className="pt-0.5 flex items-center justify-between gap-2 flex-wrap">
                      <SpeechPlayerButton text={msg.text} compact />
                      {isRagAnswer && !submittedTicket && (
                        <button
                          type="button"
                          onClick={handleEscalateToExpert}
                          className="text-[12px] font-medium text-tea-deep hover:underline inline-flex items-center gap-1"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>拿不准？转专家复核</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Recommended Teaching Video */}
                  {matchedVideo && (
                    <button
                      type="button"
                      onClick={() => onPlayVideo(matchedVideo)}
                      className="w-full rounded-[12px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 p-2.5 flex items-center gap-2.5 text-left transition active:scale-[0.99]"
                    >
                      <div className="relative w-16 h-12 rounded-[8px] overflow-hidden shrink-0 bg-black">
                        <img
                          src={matchedVideo.poster}
                          alt={matchedVideo.title}
                          className="w-full h-full object-cover opacity-85"
                        />
                        <PlayCircle className="w-6 h-6 text-white absolute inset-0 m-auto drop-shadow" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-medium text-tea-deep">
                          实操视频 · {matchedVideo.duration}
                        </div>
                        <div className="text-[13px] font-semibold text-tea-ink leading-snug line-clamp-2">
                          {matchedVideo.title}
                        </div>
                      </div>
                    </button>
                  )}

                  {/* Related Pest Reference */}
                  {(msg.relatedPestId ||
                    (msg.retrievedTitles && msg.retrievedTitles.length > 0)) && (
                    <div className="pt-2 border-t border-tea-ink/[0.08] flex items-center justify-between gap-2 flex-wrap">
                      {msg.retrievedTitles && msg.retrievedTitles.length > 0 && (
                        <div className="flex items-center flex-wrap gap-1 text-[12px] text-tea-ink-muted">
                          <span>参考：</span>
                          {msg.retrievedTitles.slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="px-1.5 py-0.5 rounded bg-tea-paper text-tea-ink"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      {msg.relatedPestId && (
                        <button
                          type="button"
                          onClick={() => {
                            const id = msg.relatedPestId!;
                            onClose();
                            onOpenPestDetail(id);
                          }}
                          className="inline-flex items-center gap-1 text-[12px] font-semibold text-tea-deep hover:underline"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>查「{msg.relatedPestName}」图鉴</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Contextual 1-Tap Follow-Up Chips under latest AI answer */}
                {showFollowUps && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-[92%]">
                    {buildFollowUpChips(msg, region).map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendFarmerQuery(chip)}
                        className="text-left text-[12px] font-medium px-2.5 py-1.5 rounded-full bg-white border border-tea-ink/12 text-tea-ink hover:border-tea-deep/40 hover:text-tea-deep active:scale-95 transition"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isRagThinking && (
            <div className="flex items-start">
              <div className="rounded-[14px] rounded-tl-[4px] bg-white border border-tea-ink/10 px-3.5 py-2.5 text-[13px] text-tea-ink-muted animate-pulse-soft">
                正在检索植保规范与安全间隔期…
              </div>
            </div>
          )}
          <div ref={bottomScrollRef} />
        </div>

        {/* Pending Attachment Preview (Shows real video cover frame + duration) */}
        {(pendingImage || pendingVideoUrl) && (
          <div className="px-4 py-2 bg-tea-bud/50 border-t border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {pendingVideoUrl ? (
                <div className="relative w-12 h-10 rounded-[8px] overflow-hidden bg-tea-ink shrink-0 border border-tea-ink/15">
                  {pendingVideoPoster ? (
                    <img
                      src={pendingVideoPoster}
                      alt="视频封面"
                      className="w-full h-full object-cover opacity-90"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      <Video className="w-4 h-4" />
                    </div>
                  )}
                  {pendingVideoDuration && (
                    <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/75 text-white text-[9px] font-semibold tabular-nums leading-tight">
                      {pendingVideoDuration}
                    </span>
                  )}
                </div>
              ) : pendingImage ? (
                <button
                  type="button"
                  onClick={() => setZoomImage(pendingImage)}
                  className="shrink-0"
                >
                  <img
                    src={pendingImage}
                    alt="待发送图片"
                    className="w-10 h-10 rounded-[8px] object-cover border border-tea-ink/15"
                  />
                </button>
              ) : null}
              <div className="text-[12px] min-w-0">
                <div className="font-semibold text-tea-ink truncate">
                  {pendingVideoUrl
                    ? `已附田间短视频${pendingVideoDuration ? ` (${pendingVideoDuration})` : ""}`
                    : "已附病叶照片"}
                </div>
                <div className="text-tea-ink-muted truncate">
                  点发送问 AI，或点右上角转专家看图
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingImage(undefined);
                setPendingVideoUrl(undefined);
                setPendingVideoPoster(undefined);
                setPendingVideoDuration(undefined);
              }}
              aria-label="移除附件"
              className="w-7 h-7 rounded-full bg-white text-tea-ink-muted flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clean Multimodal Composer with Auto-Growing Textarea */}
        <div className="px-4 pt-2.5 pb-3.5 bg-white border-t border-tea-ink/[0.08] space-y-2 shrink-0">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImagePick}
            className="hidden"
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoPick}
            className="hidden"
          />

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`h-9 px-2 rounded-[10px] text-[13px] font-medium flex items-center justify-center gap-1.5 transition active:scale-95 ${
                isRecording
                  ? "bg-crimson-alert text-white"
                  : "bg-tea-paper border border-tea-ink/10 text-tea-ink hover:border-tea-deep/40"
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="w-3.5 h-3.5" />
                  <span>说完发送</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5 text-tea-deep" />
                  <span>点击语音</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="h-9 px-2 rounded-[10px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 text-tea-ink text-[13px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <ImagePlus className="w-3.5 h-3.5 text-tea-deep" />
              <span>传照片</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="h-9 px-2 rounded-[10px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 text-tea-ink text-[13px] font-medium flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Video className="w-3.5 h-3.5 text-tea-deep" />
              <span>传短视频</span>
            </button>
          </div>

          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                if (escalateHint) setEscalateHint(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendFarmerQuery(inputText);
                }
              }}
              placeholder="输入问题，或发照片、语音咨询…"
              className="flex-1 min-h-[44px] max-h-[92px] py-2.5 px-3.5 rounded-[12px] bg-tea-paper border border-tea-ink/12 focus:border-tea-deep/40 text-[14px] text-tea-ink leading-snug resize-none"
            />
            <button
              type="button"
              onClick={() => sendFarmerQuery(inputText)}
              disabled={!inputText.trim() && !pendingImage && !pendingVideoUrl}
              aria-label="发送问题"
              className="w-11 h-11 rounded-[12px] bg-tea-deep disabled:bg-tea-ink/15 text-white flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Chat Image Lightbox */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-w-[400px] w-full bg-black rounded-[20px] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={zoomImage}
              alt="图片预览"
              className="w-full max-h-[75vh] object-contain"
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
