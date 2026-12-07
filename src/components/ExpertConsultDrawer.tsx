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
  CalendarClock,
} from "lucide-react";
import {
  ConsultContextPayload,
  ConsultMessage,
  ExpertConsultTicket,
  RegionInfo,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import {
  RAG_QUICK_QUESTIONS,
  VIDEO_TUTORIAL_LIBRARY,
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
  onCreateExpertTicket: (
    ticket: ExpertConsultTicket
  ) => Promise<ExpertConsultTicket> | void;
  onSimulateExpertReply: (
    ticketId: string,
    preSyncedTicket?: ExpertConsultTicket
  ) => Promise<ExpertConsultTicket | null> | void;
  onPlayVideo: (video: VideoTutorial) => void;
  onOpenPestDetail: (pestId: string) => void;
  onGoToRecords: () => void;
}

const CONSULT_STORAGE_KEY = "tea-guardian-consult-msgs-v2";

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

function buildWelcomeMessage(plotName: string): ConsultMessage {
  return {
    id: `sys-welcome-${Date.now()}`,
    sender: "rag",
    senderName: "农技助手",
    timestamp: nowTime(),
    text: `您好，当前片区为「${plotName}」。可直接在下方询问病虫识别与采前用药安全间隔期，拿不准时也可一键提交农技专家人工看图复核。`,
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

function detectPestIdFromContext(
  texts: (string | undefined)[],
  fallbackPestId?: string
): string | undefined {
  const combined = texts.filter(Boolean).join(" ");
  if (!combined) return fallbackPestId;

  for (const pest of GUANGXI_PEST_KNOWLEDGE) {
    if (combined.includes(pest.name)) {
      return pest.id;
    }
    if (pest.alias) {
      const aliases = pest.alias.split(/[\/、\s]+/).filter(Boolean);
      if (aliases.some((a) => combined.includes(a))) {
        return pest.id;
      }
    }
  }

  if (
    combined.includes("旱害") ||
    combined.includes("日灼") ||
    combined.includes("晒伤")
  ) {
    return "drought-scorch";
  }

  return fallbackPestId;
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
  const topCardRef = useRef<HTMLDivElement | null>(null);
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
    return [buildWelcomeMessage(selectedPlot.name)];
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

  // Expert ticket draft & closed-loop simulation states
  const [showTicketDraft, setShowTicketDraft] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState("");
  const [draftHarvestLabel, setDraftHarvestLabel] = useState<
    string | undefined
  >(undefined);
  const [draftVisualTags, setDraftVisualTags] = useState<string[] | undefined>(
    undefined
  );
  const [submittedTicket, setSubmittedTicket] =
    useState<ExpertConsultTicket | null>(null);
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [isWaitingMockReply, setIsWaitingMockReply] = useState(false);
  const [plotPickerOpen, setPlotPickerOpen] = useState(false);
  const [isRagThinking, setIsRagThinking] = useState(false);
  const [escalateHint, setEscalateHint] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Persist messages cleanly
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

  // Inject fresh context when opened from DiagnosisTab or EncyclopediaTab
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

    if (contextPayload.initialQuestion) {
      setShowTicketDraft(false);
      setPendingImage(undefined);
      setPendingVideoUrl(undefined);
      void sendFarmerQuery(contextPayload.initialQuestion, {
        overrideImage: contextPayload.image,
        overrideVideoUrl: contextPayload.videoUrl,
      });
      return;
    }

    // Brought from Diagnosis Step 2 / Step 3 ("拿不准？带图问专家")
    setSubmittedTicket(null);
    setShowTicketDraft(true);
    setPendingImage(contextPayload.image);
    setPendingVideoUrl(contextPayload.videoUrl);
    setDraftHarvestLabel(contextPayload.harvestLabel);
    setDraftVisualTags(contextPayload.visualTags);
    setDraftQuestion(
      contextPayload.aiSummary ||
        `片区「${selectedPlot.name}」发现叶片异常，请农技专家结合实拍图帮忙确认病虫种类与采前安全防控方案。`
    );

    setTimeout(() => {
      topCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextPayload]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 92)}px`;
  }, [inputText]);

  if (!open) return null;

  const handleResetChat = () => {
    const fresh = [buildWelcomeMessage(selectedPlot.name)];
    setMessages(fresh);
    setSubmittedTicket(null);
    setShowTicketDraft(false);
    setDraftQuestion("");
    setDraftHarvestLabel(undefined);
    setDraftVisualTags(undefined);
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
    options?: {
      voiceDuration?: string;
      overrideImage?: string;
      overrideVideoUrl?: string;
    }
  ) => {
    const cleanText = textToSend.trim();
    const imageToSend = options?.overrideImage ?? pendingImage;
    const videoToSend = options?.overrideVideoUrl ?? pendingVideoUrl;
    if ((!cleanText && !imageToSend && !videoToSend) || isRagThinking) return;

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
    if (!showTicketDraft) {
      setPendingImage(undefined);
      setPendingVideoUrl(undefined);
      setPendingVideoPoster(undefined);
      setPendingVideoDuration(undefined);
    }
    setEscalateHint(null);
    setIsRagThinking(true);

    setTimeout(() => {
      bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 60);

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
          answer: string;
          confidenceLevel?: "grounded" | "clarify" | "abstain";
          requiresExpertEscalation?: boolean;
          guardrailWarning?: string;
          relatedPestId?: string;
          relatedPestName?: string;
          recommendedVideoId?: string;
          sourceCitation?: string;
          standardCitation?: string;
          expertSource?: string;
          retrievedTitles?: string[];
        };

        if (data.ok && data.answer) {
          const ragMsg: ConsultMessage = {
            id: `rag-${Date.now() + 1}`,
            sender: "rag",
            senderName: "农技助手",
            timestamp: nowTime(),
            text: data.answer,
            confidenceLevel: data.confidenceLevel,
            requiresExpertEscalation: data.requiresExpertEscalation,
            guardrailWarning: data.guardrailWarning,
            relatedPestId: data.relatedPestId,
            relatedPestName: data.relatedPestName,
            recommendedVideoId: data.recommendedVideoId,
            sourceCitation: data.sourceCitation,
            standardCitation: data.standardCitation,
            expertSource: data.expertSource,
            retrievedTitles: data.retrievedTitles,
          };
          setMessages((prev) => [...prev, ragMsg]);
          onPersistExchange?.(farmerMsg, ragMsg);
          return;
        }
      }
      throw new Error("Consult fallback");
    } catch {
      const ragMsg: ConsultMessage = {
        id: `rag-${Date.now() + 1}`,
        sender: "rag",
        senderName: "农技助手",
        timestamp: nowTime(),
        text: "当前网络暂不可用，尚未完成植保规程核验。距离采茶不足 7 天严禁喷施化学合成农药，建议点击上方按钮提交农技专家看图复核。",
        confidenceLevel: "abstain",
        requiresExpertEscalation: true,
        recommendedVideoId: "vid-photo-guide",
      };
      setMessages((prev) => [...prev, ragMsg]);
      onPersistExchange?.(farmerMsg, ragMsg);
    } finally {
      setIsRagThinking(false);
      setTimeout(() => {
        bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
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
      sendFarmerQuery(script, { voiceDuration: "6秒" });
    } else {
      setIsRecording(true);
    }
  };

  const handleOpenManualDraft = () => {
    const lastFarmerMsg = [...messages]
      .reverse()
      .find((m) => m.sender === "farmer");
    setSubmittedTicket(null);
    setShowTicketDraft(true);
    setDraftHarvestLabel(contextPayload?.harvestLabel);
    setDraftVisualTags(contextPayload?.visualTags);
    setDraftQuestion(
      inputText.trim() ||
        lastFarmerMsg?.text ||
        contextPayload?.aiSummary ||
        ""
    );
    setTimeout(() => {
      topCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const handleSubmitExpertTicket = async () => {
    if (isSubmittingTicket) return;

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
      draftQuestion.trim() ||
      inputText.trim() ||
      lastFarmerMsg?.text ||
      contextPayload?.aiSummary ||
      "";

    if (!mediaImage && !mediaVideoUrl && !rawSummary) {
      setEscalateHint(
        "请先补充一句症状描述或上传病叶照片，再提交农技专家求助单。"
      );
      return;
    }

    setEscalateHint(null);
    setIsSubmittingTicket(true);

    const summaryText =
      rawSummary ||
      (mediaVideoUrl
        ? `片区「${selectedPlot.name}」上传了一段田间短视频，申请农技专家人工复核。`
        : `片区「${selectedPlot.name}」上传了病叶照片，申请农技专家人工看图复核。`);

    const lastRelatedPestId = [...messages]
      .reverse()
      .find((m) => m.relatedPestId)?.relatedPestId;

    const resolvedPestId = detectPestIdFromContext(
      [
        summaryText,
        contextPayload?.sourceLabel,
        contextPayload?.aiSummary,
        (draftVisualTags || contextPayload?.visualTags || []).join(" "),
      ],
      lastRelatedPestId
    );

    const draftTicket: ExpertConsultTicket = {
      id: `exp-${Date.now()}`,
      timestamp: `刚刚 ${nowTime()}`,
      regionLabel: region.label,
      plotName: selectedPlot.name,
      isOrganicPlot: Boolean(selectedPlot.isOrganicCertified),
      status: "pending",
      expertName: "韦高级农艺师",
      expertTitle: `${region.countyName}农技站 · 茶园植保专家`,
      questionSummary: summaryText,
      harvestLabel:
        draftHarvestLabel || contextPayload?.harvestLabel || "未填写",
      weatherNote: region.weatherCapsule,
      mediaImage,
      mediaVideoUrl,
      aiTop1PestId: resolvedPestId,
      aiVisualTags: draftVisualTags || contextPayload?.visualTags,
    };

    try {
      const persisted = await onCreateExpertTicket(draftTicket);
      const finalTicket = persisted || draftTicket;
      setSubmittedTicket(finalTicket);
      setShowTicketDraft(false);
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
          senderName: "专家求助单已建立",
          timestamp: nowTime(),
          text: `已将病叶资料、茶园片区（${selectedPlot.name}）与距采茶期（${finalTicket.harvestLabel || "未填写"}）提交给「${finalTicket.expertName}」，记录已保存至「我的」。`,
        },
      ]);
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  const handleTriggerMockExpertReply = async () => {
    if (
      !submittedTicket ||
      submittedTicket.status === "replied" ||
      isWaitingMockReply
    ) {
      return;
    }
    setIsWaitingMockReply(true);
    setEscalateHint(null);

    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "simulate_expert_reply",
          ticketId: submittedTicket.id,
        }),
      });

      if (!res.ok) {
        throw new Error("模拟专家回复请求失败");
      }

      const data = (await res.json()) as {
        ok: boolean;
        ticket?: ExpertConsultTicket;
        reply?: ExpertConsultTicket["expertReply"];
      };

      if (!data.ok || !data.ticket || !data.ticket.expertReply) {
        throw new Error("未获取到专家复核内容");
      }

      const repliedTicket = data.ticket;
      const expertReply = repliedTicket.expertReply!;

      setSubmittedTicket(repliedTicket);
      await onSimulateExpertReply(repliedTicket.id, repliedTicket);

      setMessages((prev) => [
        ...prev,
        {
          id: `expert-reply-${Date.now()}`,
          sender: "expert",
          senderName: `${repliedTicket.expertName} · ${repliedTicket.expertTitle}`,
          timestamp: nowTime(),
          text: `${expertReply.diagnosisConclusion}\n${expertReply.adviceText}`,
          recommendedVideoId: expertReply.recommendedVideoId,
        },
      ]);
    } catch {
      setEscalateHint("生成模拟专家回复失败，请稍后重试。");
    } finally {
      setIsWaitingMockReply(false);
    }
  };

  // Identify latest assistant reply index for follow-up chips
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

  // Strictly enforce 1 solid bg-tea-deep primary CTA across the entire drawer
  const hasCardPrimaryCta =
    (showTicketDraft && !submittedTicket) ||
    Boolean(submittedTicket && submittedTicket.status === "pending");

  const abstainEscalationIdx =
    !hasCardPrimaryCta && !submittedTicket
      ? messages.findIndex(
          (m) =>
            m.sender === "rag" &&
            (m.confidenceLevel === "abstain" || m.requiresExpertEscalation)
        )
      : -1;

  const composerIsPrimary = !hasCardPrimaryCta && abstainEscalationIdx === -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 animate-fade-slide-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="在线问专家与农技咨询"
    >
      <div
        className="w-full max-w-[430px] h-[92vh] sm:h-[88vh] bg-tea-paper rounded-t-[20px] sm:rounded-[20px] border border-tea-ink/12 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Direct h2 first */}
        <div className="px-4 py-3 bg-white border-b border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-tea-ink font-serif truncate">
              带图问农技专家
            </h2>
            <p className="text-[13px] text-tea-ink-muted truncate">
              提交茶园实拍求助单 · 农技助手同步答疑
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(messages.length > 1 || submittedTicket) && (
              <button
                type="button"
                onClick={handleResetChat}
                aria-label="重置对话"
                className="h-9 px-3 rounded-full bg-white border border-tea-ink/12 hover:border-tea-deep/40 text-tea-ink-muted hover:text-tea-deep text-[13px] font-medium flex items-center gap-1 transition-colors duration-150"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>新咨询</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭窗口"
              className="w-9 h-9 rounded-full bg-tea-paper text-tea-ink flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Plot & Quick Escalation Strip */}
        <div className="px-4 py-2.5 bg-white border-b border-tea-ink/[0.08] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPlotPickerOpen((prev) => !prev)}
              className="flex items-center gap-1.5 min-w-0 text-[13px] text-tea-ink hover:text-tea-deep transition-colors duration-150"
            >
              <MapPinned className="w-4 h-4 text-tea-deep shrink-0" />
              <span className="font-medium truncate">{selectedPlot.name}</span>
              <span className="text-tea-deep font-semibold shrink-0">
                {plotPickerOpen ? "收起" : "切换"}
              </span>
            </button>

            {!showTicketDraft && !submittedTicket ? (
              <button
                type="button"
                onClick={handleOpenManualDraft}
                className="h-8 px-3 rounded-full bg-white border border-tea-ink/15 hover:border-tea-deep/40 text-tea-deep text-[13px] font-medium flex items-center gap-1 shrink-0 transition-colors duration-150"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>填写专家求助单</span>
              </button>
            ) : submittedTicket ? (
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-tea-deep">
                  {submittedTicket.status === "replied" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                  )}
                  <span>
                    {submittedTicket.status === "replied"
                      ? "专家已回复"
                      : "待专家接单"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToRecords();
                  }}
                  className="text-[13px] font-medium text-tea-deep underline underline-offset-2"
                >
                  去「我的」
                </button>
              </div>
            ) : null}
          </div>

          {plotPickerOpen && (
            <PlotSelectorBar
              plots={plots}
              selectedPlot={selectedPlot}
              onSelectPlot={(p) => {
                onSelectPlot(p);
                setPlotPickerOpen(false);
              }}
              onAddPlot={(n, a, org) => {
                onAddPlot(n, a, org);
                setPlotPickerOpen(false);
              }}
              compact
            />
          )}

          {escalateHint && (
            <div
              role="alert"
              className="rounded-[12px] bg-amber-alert-bg/75 border-l-[3px] border-l-amber-alert px-3 py-2 flex items-start justify-between gap-2 text-[13px] text-amber-950 animate-fade-slide-up"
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
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 no-scrollbar">
          <div ref={topCardRef} />

          {/* ==================== 1. DRAFT TICKET CARD (Auto-prefilled from Diagnosis) ==================== */}
          {showTicketDraft && !submittedTicket && (
            <section className="rounded-[20px] bg-white border border-tea-ink/10 p-4 space-y-3.5 animate-fade-slide-up">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-tea-ink">
                  专家看图求助单
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTicketDraft(false)}
                  className="text-[13px] text-tea-ink-muted hover:text-tea-ink"
                >
                  暂不提交
                </button>
              </div>

              <div className="flex items-start gap-3 pt-1 border-t border-tea-ink/[0.08]">
                {pendingImage || contextPayload?.image ? (
                  <button
                    type="button"
                    onClick={() =>
                      setZoomImage((pendingImage || contextPayload?.image)!)
                    }
                    className="shrink-0"
                  >
                    <img
                      src={pendingImage || contextPayload?.image}
                      alt="带入的病叶图像"
                      className="w-16 h-16 rounded-[12px] object-cover border border-tea-ink/10"
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="w-16 h-16 rounded-[12px] bg-tea-paper border border-tea-ink/12 text-tea-deep flex flex-col items-center justify-center gap-1 shrink-0 text-[12px] font-medium"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>补传图</span>
                  </button>
                )}

                <div className="flex-1 min-w-0 space-y-1 text-[13px]">
                  <div className="font-medium text-tea-ink truncate">
                    片区：{selectedPlot.name}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-tea-ink-muted">
                    <span className="inline-flex items-center gap-1 text-tea-deep font-medium">
                      <CalendarClock className="w-3.5 h-3.5" />
                      距采茶：{draftHarvestLabel || "待确认"}
                    </span>
                    <span>·</span>
                    <span>{region.weatherSummary}</span>
                  </div>
                  {draftVisualTags && draftVisualTags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {draftVisualTags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-tea-bud text-tea-deep text-[12px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="expert-ticket-question"
                  className="block text-[13px] font-medium text-tea-ink-muted"
                >
                  初诊摘要与补充疑问（可直接修改或补充）
                </label>
                <textarea
                  id="expert-ticket-question"
                  rows={3}
                  value={draftQuestion}
                  onChange={(e) => setDraftQuestion(e.target.value)}
                  placeholder="请描述田间拿不准的症状，例如周边是否打过除草剂、能否混配某种药剂…"
                  className="w-full rounded-[12px] bg-tea-paper/70 border border-tea-ink/12 focus:border-tea-deep/40 px-3 py-2 text-[14px] text-tea-ink leading-relaxed resize-none"
                />
              </div>

              <button
                type="button"
                disabled={isSubmittingTicket}
                onClick={() => void handleSubmitExpertTicket()}
                className="w-full h-11 rounded-[12px] bg-tea-deep hover:bg-tea-deep-hover text-white font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors duration-150 ease-out"
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {isSubmittingTicket ? "正在提交求助单…" : "提交专家求助单"}
                </span>
              </button>
            </section>
          )}

          {/* ==================== 2. SUBMITTED / REPLIED TICKET CLOSED-LOOP CARD ==================== */}
          {submittedTicket && (
            <section className="rounded-[20px] bg-white border border-tea-ink/10 p-4 space-y-3.5 animate-fade-slide-up">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[16px] font-semibold text-tea-ink">
                    {submittedTicket.status === "replied"
                      ? "农技专家复核意见"
                      : "专家求助单已派发"}
                  </h3>
                  <p className="text-[13px] text-tea-ink-muted mt-0.5 tabular-nums">
                    {submittedTicket.ticketNo
                      ? `单号 ${submittedTicket.ticketNo} · `
                      : ""}
                    {submittedTicket.expertName} · 距采茶{" "}
                    {submittedTicket.harvestLabel || "未填写"}
                  </p>
                </div>

                {submittedTicket.status === "replied" &&
                  submittedTicket.expertReply && (
                    <SpeechPlayerButton
                      text={submittedTicket.expertReply.speechScript}
                      compact
                    />
                  )}
              </div>

              {/* Original submitted summary */}
              <div className="pt-2.5 border-t border-tea-ink/[0.08] flex items-start gap-3">
                {submittedTicket.mediaImage && (
                  <button
                    type="button"
                    onClick={() => setZoomImage(submittedTicket.mediaImage!)}
                    className="shrink-0"
                  >
                    <img
                      src={submittedTicket.mediaImage}
                      alt="求助病叶照片"
                      className="w-14 h-14 rounded-[12px] object-cover border border-tea-ink/10"
                    />
                  </button>
                )}
                <p className="text-[13px] text-tea-ink-muted leading-relaxed line-clamp-3">
                  {submittedTicket.questionSummary}
                </p>
              </div>

              {submittedTicket.status === "pending" ? (
                <div className="space-y-3 pt-1">
                  <div className="rounded-[12px] bg-amber-alert-bg/65 border-l-[3px] border-l-amber-alert px-3 py-2.5 text-[13px] text-amber-950">
                    求助单已写入本地农事档案，点击下方按钮可立即演示专家针对当前病虫与采茶期的复核回复。
                  </div>

                  <button
                    type="button"
                    disabled={isWaitingMockReply}
                    onClick={() => void handleTriggerMockExpertReply()}
                    className="w-full h-11 rounded-[12px] bg-tea-deep hover:bg-tea-deep-hover text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors duration-150 ease-out"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {isWaitingMockReply
                        ? "专家正在看图复核…"
                        : "演示：模拟专家接单回复"}
                    </span>
                  </button>
                </div>
              ) : submittedTicket.expertReply ? (
                <div className="space-y-3 pt-2.5 border-t border-tea-ink/[0.08]">
                  <div className="rounded-[12px] bg-tea-bud/60 border-l-[3px] border-l-tea-deep px-3 py-2.5 text-[14px] font-semibold text-tea-deep">
                    {submittedTicket.expertReply.diagnosisConclusion}
                  </div>

                  <p className="text-[14px] text-tea-ink leading-relaxed">
                    {submittedTicket.expertReply.adviceText}
                  </p>

                  {(() => {
                    const vid = VIDEO_TUTORIAL_LIBRARY.find(
                      (v) =>
                        v.id === submittedTicket.expertReply?.recommendedVideoId
                    );
                    if (!vid) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => onPlayVideo(vid)}
                        className="w-full rounded-[12px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 p-2.5 flex items-center gap-3 text-left transition-colors duration-150"
                      >
                        <div className="relative w-20 h-14 rounded-[12px] overflow-hidden bg-black shrink-0">
                          <img
                            src={vid.poster}
                            alt={vid.title}
                            className="w-full h-full object-cover opacity-85"
                          />
                          <PlayCircle className="w-6 h-6 text-white absolute inset-0 m-auto" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-tea-deep">
                            配套实操视频 · {vid.duration}
                          </div>
                          <div className="text-[14px] font-semibold text-tea-ink leading-snug line-clamp-1">
                            {vid.title}
                          </div>
                        </div>
                      </button>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToRecords();
                      }}
                      className="h-10 px-3 rounded-[12px] bg-white hover:bg-tea-paper border border-tea-ink/12 text-tea-deep font-semibold text-[13px] flex items-center justify-center transition-colors duration-150"
                    >
                      去「我的」查看记录
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedTicket(null);
                        setShowTicketDraft(true);
                        setDraftQuestion("");
                      }}
                      className="h-10 px-3 rounded-[12px] bg-white hover:bg-tea-paper border border-tea-ink/12 text-tea-ink font-medium text-[13px] flex items-center justify-center transition-colors duration-150"
                    >
                      新建求助单
                    </button>
                  </div>
                </div>
              ) : null}
            </section>
          )}

          {/* Quick Questions when chat is fresh */}
          {messages.length <= 1 && !showTicketDraft && !submittedTicket && (
            <div className="space-y-2">
              <div className="text-[13px] font-medium text-tea-ink-muted">
                常见农事问题速查
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RAG_QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendFarmerQuery(q)}
                    className="text-left text-[13px] font-medium px-3 py-2 rounded-[12px] bg-white border border-tea-ink/10 text-tea-ink hover:border-tea-deep/40 transition-colors duration-150"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chat Stream */}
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
                  className="rounded-[12px] bg-tea-bud/55 border-l-[3px] border-l-tea-deep p-3 text-[13px] text-tea-ink space-y-1.5"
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
                  className={`max-w-[90%] rounded-[20px] p-3.5 text-[14px] leading-relaxed space-y-2.5 ${
                    isFarmer
                      ? "bg-tea-bud/80 border border-tea-deep/20 text-tea-ink"
                      : isExpert
                        ? "bg-white border border-tea-ink/12 border-l-[3px] border-l-tea-deep text-tea-ink"
                        : "bg-white border border-tea-ink/10 text-tea-ink"
                  }`}
                >
                  {msg.voiceDuration && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/70 text-tea-deep text-[12px] font-medium">
                      <Mic className="w-3.5 h-3.5" />
                      <span>语音输入 · {msg.voiceDuration}</span>
                    </div>
                  )}

                  {msg.videoUrl ? (
                    <video
                      src={msg.videoUrl}
                      poster={msg.image}
                      controls
                      playsInline
                      className="w-56 max-h-40 rounded-[12px] bg-black"
                    />
                  ) : msg.image ? (
                    <button
                      type="button"
                      onClick={() => setZoomImage(msg.image!)}
                      className="block rounded-[12px] overflow-hidden border border-tea-ink/10 active:opacity-90 transition-opacity duration-150"
                    >
                      <img
                        src={msg.image}
                        alt="点击放大查看"
                        className="w-44 h-32 object-cover"
                      />
                    </button>
                  ) : null}

                  {isRagAnswer && msg.guardrailWarning && (
                    <div
                      role="alert"
                      className={`rounded-[12px] border-l-[3px] px-3 py-2 flex items-start gap-2 text-[13px] leading-snug ${
                        msg.confidenceLevel === "abstain" ||
                        msg.requiresExpertEscalation
                          ? "bg-crimson-alert-bg/45 border-l-crimson-alert text-crimson-alert"
                          : "bg-amber-alert-bg/75 border-l-amber-alert text-amber-950"
                      }`}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="font-medium">{msg.guardrailWarning}</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line">{msg.text}</p>

                  {/* Escalation CTA when assistant abstains on high-risk cases */}
                  {isRagAnswer &&
                    (msg.confidenceLevel === "abstain" ||
                      msg.requiresExpertEscalation) &&
                    !submittedTicket && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={handleOpenManualDraft}
                          className={`w-full h-10 px-3.5 rounded-[12px] text-[14px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                            idx === abstainEscalationIdx
                              ? "bg-tea-deep hover:bg-tea-deep-hover text-white"
                              : "bg-white border border-tea-ink/15 text-tea-deep"
                          }`}
                        >
                          <UserCheck className="w-4 h-4 shrink-0" />
                          <span>提交农技专家看图核实</span>
                        </button>
                      </div>
                    )}

                  {/* Speech Playback & Secondary Escalate Link */}
                  {(isExpert || isRagAnswer) && (
                    <div className="pt-0.5 flex items-center justify-between gap-2 flex-wrap">
                      <SpeechPlayerButton text={msg.text} compact />
                      {isRagAnswer &&
                        !submittedTicket &&
                        !showTicketDraft &&
                        !msg.requiresExpertEscalation &&
                        msg.confidenceLevel !== "abstain" && (
                          <button
                            type="button"
                            onClick={handleOpenManualDraft}
                            className="text-[13px] font-medium text-tea-deep hover:underline inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>拿不准？问专家</span>
                          </button>
                        )}
                    </div>
                  )}

                  {/* Recommended Teaching Video */}
                  {matchedVideo && (
                    <button
                      type="button"
                      onClick={() => onPlayVideo(matchedVideo)}
                      className="w-full rounded-[12px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 p-2.5 flex items-center gap-2.5 text-left transition-colors duration-150"
                    >
                      <div className="relative w-16 h-12 rounded-[12px] overflow-hidden shrink-0 bg-black">
                        <img
                          src={matchedVideo.poster}
                          alt={matchedVideo.title}
                          className="w-full h-full object-cover opacity-85"
                        />
                        <PlayCircle className="w-6 h-6 text-white absolute inset-0 m-auto" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-tea-deep">
                          实操视频 · {matchedVideo.duration}
                        </div>
                        <div className="text-[13px] font-semibold text-tea-ink leading-snug line-clamp-2">
                          {matchedVideo.title}
                        </div>
                      </div>
                    </button>
                  )}

                  {/* Authority Citations & Pest Encyclopedia Reference */}
                  {(msg.standardCitation ||
                    msg.expertSource ||
                    msg.relatedPestId ||
                    (msg.retrievedTitles && msg.retrievedTitles.length > 0)) && (
                    <div className="pt-2.5 border-t border-tea-ink/[0.08] space-y-1.5 text-[13px]">
                      {msg.standardCitation && (
                        <div className="text-tea-ink-muted leading-snug">
                          <span className="font-medium text-tea-ink">
                            植保规程依据：
                          </span>
                          <span>{msg.standardCitation}</span>
                        </div>
                      )}
                      {msg.expertSource && (
                        <div className="text-tea-ink-muted leading-snug">
                          <span className="font-medium text-tea-ink">
                            农艺师实操参考：
                          </span>
                          <span>{msg.expertSource}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                        {msg.retrievedTitles &&
                          msg.retrievedTitles.length > 0 && (
                            <div className="flex items-center flex-wrap gap-1.5 text-tea-ink-muted">
                              {msg.retrievedTitles.slice(0, 2).map((t) => (
                                <span
                                  key={t}
                                  className="px-2.5 py-0.5 rounded-full bg-tea-paper text-tea-ink text-[12px]"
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
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-tea-deep hover:underline"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>查「{msg.relatedPestName}」图鉴</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Follow-Up Chips */}
                {showFollowUps && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5 max-w-[92%]">
                    {buildFollowUpChips(msg, region).map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => void sendFarmerQuery(chip)}
                        className="text-left text-[13px] font-medium px-3 py-1.5 rounded-full bg-white border border-tea-ink/12 text-tea-ink hover:border-tea-deep/40 hover:text-tea-deep transition-colors duration-150"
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
              <div className="rounded-[20px] bg-white border border-tea-ink/10 px-3.5 py-2.5 text-[13px] text-tea-ink-muted animate-pulse-soft">
                正在核查茶园植保规范与安全间隔期…
              </div>
            </div>
          )}
          <div ref={bottomScrollRef} />
        </div>

        {/* Pending Media Bar (Shown when not already displayed inside Ticket Draft card) */}
        {!showTicketDraft && (pendingImage || pendingVideoUrl) && (
          <div className="px-4 py-2 bg-tea-bud/50 border-t border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {pendingVideoUrl ? (
                <div className="relative w-14 h-10 rounded-[12px] overflow-hidden bg-tea-ink shrink-0 border border-tea-ink/15">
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
                    className="w-10 h-10 rounded-[12px] object-cover border border-tea-ink/15"
                  />
                </button>
              ) : null}
              <div className="text-[13px] min-w-0">
                <div className="font-semibold text-tea-ink truncate">
                  {pendingVideoUrl
                    ? `已附田间短视频${pendingVideoDuration ? ` (${pendingVideoDuration})` : ""}`
                    : "已附病叶照片"}
                </div>
                <div className="text-[12px] text-tea-ink-muted truncate">
                  可发送给农技助手，或填写专家求助单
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

        {/* Multimodal Composer */}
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
              className={`h-9 px-2 rounded-[12px] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 ${
                isRecording
                  ? "bg-crimson-alert-bg text-crimson-alert border border-crimson-alert"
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
              className="h-9 px-2 rounded-[12px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 text-tea-ink text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <ImagePlus className="w-3.5 h-3.5 text-tea-deep" />
              <span>传照片</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="h-9 px-2 rounded-[12px] bg-tea-paper border border-tea-ink/10 hover:border-tea-deep/40 text-tea-ink text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150"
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
                  void sendFarmerQuery(inputText);
                }
              }}
              placeholder="输入农事用药疑问向助手提问…"
              className="flex-1 min-h-[44px] max-h-[92px] py-2.5 px-3.5 rounded-[12px] bg-tea-paper border border-tea-ink/12 focus:border-tea-deep/40 text-[14px] text-tea-ink leading-snug resize-none"
            />
            <button
              type="button"
              onClick={() => void sendFarmerQuery(inputText)}
              disabled={!inputText.trim() && !pendingImage && !pendingVideoUrl}
              aria-label="发送问题"
              className={`w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0 transition-colors duration-150 ${
                composerIsPrimary
                  ? "bg-tea-deep hover:bg-tea-deep-hover disabled:bg-tea-ink/15 text-white"
                  : "bg-white hover:bg-tea-paper border border-tea-ink/15 disabled:opacity-45 text-tea-deep"
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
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
