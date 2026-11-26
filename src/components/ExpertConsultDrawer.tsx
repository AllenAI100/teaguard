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
  Sparkles,
  PlayCircle,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  MapPinned,
  CloudRain,
  Wifi,
  Clock,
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

interface ExpertConsultDrawerProps {
  open: boolean;
  onClose: () => void;
  region: RegionInfo;
  plots: TeaPlot[];
  selectedPlot: TeaPlot;
  onSelectPlot: (plot: TeaPlot) => void;
  onAddPlot: (name: string, areaMu: string) => void;
  contextPayload: ConsultContextPayload | null;
  onCreateExpertTicket: (ticket: ExpertConsultTicket) => void;
  onSimulateExpertReply: (
    ticketId: string,
    reply: NonNullable<ExpertConsultTicket["expertReply"]>
  ) => void;
  onPlayVideo: (video: VideoTutorial) => void;
  onOpenPestDetail: (pestId: string) => void;
  onGoToRecords: () => void;
}

const VOICE_DEMO_QUERIES = [
  "老师帮我看看，三江这边采茶前 5 天能不能打苦参碱或联苯菊酯？",
  "我拍不清虫子，叶子背面发黑像沾了锅底灰一样是怎么回事呀？",
  "明天预报有中雨，今天能不能趁没下雨抢着打一遍药？",
];

export default function ExpertConsultDrawer({
  open,
  onClose,
  region,
  plots,
  selectedPlot,
  onSelectPlot,
  onAddPlot,
  contextPayload,
  onCreateExpertTicket,
  onSimulateExpertReply,
  onPlayVideo,
  onOpenPestDetail,
  onGoToRecords,
}: ExpertConsultDrawerProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const bottomScrollRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ConsultMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [pendingImage, setPendingImage] = useState<string | undefined>(
    undefined
  );
  const [pendingVideoUrl, setPendingVideoUrl] = useState<string | undefined>(
    undefined
  );
  const [uploadExifNotice, setUploadExifNotice] = useState(false);

  // Voice recording simulation
  const [isRecording, setIsRecording] = useState(false);
  const [voiceDemoIdx, setVoiceDemoIdx] = useState(0);

  // Expert escalation state
  const [submittedTicket, setSubmittedTicket] =
    useState<ExpertConsultTicket | null>(null);
  const [isWaitingMockReply, setIsWaitingMockReply] = useState(false);
  const [plotPickerOpen, setPlotPickerOpen] = useState(false);
  const [isRagThinking, setIsRagThinking] = useState(false);

  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}`;
  };

  // Initialize conversation when drawer opens
  useEffect(() => {
    if (!open) return;

    setSubmittedTicket(null);
    setIsWaitingMockReply(false);
    setUploadExifNotice(false);
    setPendingImage(contextPayload?.image);
    setPendingVideoUrl(contextPayload?.videoUrl);

    const welcomeMsg: ConsultMessage = {
      id: "sys-welcome",
      sender: "rag",
      senderName: "AI 茶博士 · 农技知识库",
      timestamp: nowTime(),
      text: contextPayload?.image
        ? `已接收您从「${contextPayload.sourceLabel}」带过来的病叶资料（片区：${selectedPlot.name}）。您可以直接问我用药与鉴别问题，或点下方绿色按钮一键发给广西农技专家人工看图复核！`
        : `老乡您好！我是 AI 茶博士（接入广西茶园植保知识库）。您可以直接打字、按住说话、发照片或拍 15 秒茶园短视频；遇到拿不准的复杂情况，随时一键转广西农技专家人工看图！`,
      sourceCitation: "RAG 秒答分流 · 专家人工兜底",
    };

    const initialList: ConsultMessage[] = [welcomeMsg];

    if (contextPayload?.initialQuestion) {
      const rag = queryRagKnowledge(contextPayload.initialQuestion, region);
      initialList.push({
        id: `farmer-init-${Date.now()}`,
        sender: "farmer",
        senderName: "我（茶农）",
        timestamp: nowTime(),
        text: contextPayload.initialQuestion,
        image: contextPayload.image,
        videoUrl: contextPayload.videoUrl,
      });
      initialList.push({
        id: `rag-init-${Date.now() + 1}`,
        sender: "rag",
        senderName: "AI 茶博士 · 农技知识库",
        timestamp: nowTime(),
        text: rag.answer,
        relatedPestId: rag.relatedPestId,
        relatedPestName: rag.relatedPestName,
        recommendedVideoId: rag.recommendedVideoId,
        sourceCitation: rag.sourceCitation,
      });
    }

    setMessages(initialList);
    setInputText("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contextPayload]);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [messages, open, submittedTicket]);

  if (!open) return null;

  const sendFarmerQuery = async (
    textToSend: string,
    options?: { voiceDuration?: string }
  ) => {
    const cleanText = textToSend.trim();
    if ((!cleanText && !pendingImage && !pendingVideoUrl) || isRagThinking)
      return;

    const imageToSend = pendingImage;
    const videoToSend = pendingVideoUrl;

    const farmerMsg: ConsultMessage = {
      id: `farmer-${Date.now()}`,
      sender: "farmer",
      senderName: "我（茶农）",
      timestamp: nowTime(),
      text:
        cleanText ||
        (videoToSend
          ? "上传了一段茶园现场短视频，请帮我看看什么病虫害"
          : "上传了一张病叶照片，请帮我看看什么情况"),
      image: imageToSend,
      videoUrl: videoToSend,
      voiceDuration: options?.voiceDuration,
    };

    setMessages((prev) => [...prev, farmerMsg]);
    setInputText("");
    setPendingImage(undefined);
    setPendingVideoUrl(undefined);
    setIsRagThinking(true);

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: farmerMsg.text,
          region,
          plotName: selectedPlot.name,
          contextSummary: contextPayload?.aiSummary,
          imageDataUrl:
            imageToSend && imageToSend.startsWith("data:")
              ? imageToSend
              : undefined,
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
          setMessages((prev) => [
            ...prev,
            {
              id: `rag-${Date.now() + 1}`,
              sender: "rag",
              senderName:
                data.mode === "live-rag"
                  ? `AI 茶博士 · ${data.providerName}`
                  : "AI 茶博士 · 知识图谱 RAG",
              timestamp: nowTime(),
              text: data.answer,
              relatedPestId: data.relatedPestId,
              relatedPestName: data.relatedPestName,
              recommendedVideoId: data.recommendedVideoId,
              sourceCitation: data.sourceCitation,
              retrievedTitles: data.retrievedTitles,
              engineBadge:
                data.mode === "live-rag" ? "VLM+RAG 实时推理" : "本地图谱检索",
            },
          ]);
          return;
        }
      }
      throw new Error("RAG endpoint fallback");
    } catch {
      const rag = queryRagKnowledge(farmerMsg.text, region);
      setMessages((prev) => [
        ...prev,
        {
          id: `rag-${Date.now() + 1}`,
          sender: "rag",
          senderName: "AI 茶博士 · 农技知识库",
          timestamp: nowTime(),
          text: rag.answer,
          relatedPestId: rag.relatedPestId,
          relatedPestName: rag.relatedPestName,
          recommendedVideoId: rag.recommendedVideoId,
          sourceCitation: rag.sourceCitation,
          engineBadge: "离线图谱兜底",
        },
      ]);
    } finally {
      setIsRagThinking(false);
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingImage(reader.result);
        setUploadExifNotice(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleVideoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPendingVideoUrl(url);
    setUploadExifNotice(true);
    e.target.value = "";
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
      pendingImage || lastFarmerMsg?.image || contextPayload?.image;
    const mediaVideoUrl =
      pendingVideoUrl || lastFarmerMsg?.videoUrl || contextPayload?.videoUrl;

    const summaryText =
      inputText.trim() ||
      lastFarmerMsg?.text ||
      contextPayload?.aiSummary ||
      `片区「${selectedPlot.name}」茶树出现异常叶片，希望广西农技专家人工看图复核。`;

    const ticket: ExpertConsultTicket = {
      id: `exp-${Date.now()}`,
      timestamp: `刚刚 ${nowTime()}`,
      regionLabel: region.label,
      plotName: selectedPlot.name,
      status: "pending",
      expertName: "韦高级农艺师",
      expertTitle: `${region.countyName}农技站 · 茶园植保专家`,
      questionSummary: summaryText,
      harvestLabel: contextPayload?.harvestLabel || "未填写（待专家询问）",
      weatherNote: region.weatherCapsule,
      mediaImage: mediaImage || "/images/tea_leafhopper_damage.jpg",
      mediaVideoUrl,
      aiVisualTags: contextPayload?.visualTags,
    };

    onCreateExpertTicket(ticket);
    setSubmittedTicket(ticket);
    setPendingImage(undefined);
    setPendingVideoUrl(undefined);
    setInputText("");

    setMessages((prev) => [
      ...prev,
      {
        id: `sys-ticket-${Date.now()}`,
        sender: "system",
        senderName: "专家派单系统",
        timestamp: nowTime(),
        text: `已打包您的病叶资料、片区（${selectedPlot.name}）与当前气象发送给「${ticket.expertName}」，并同步留存在「问诊记录」中。预计 15 分钟内人工复核回复。`,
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
              repliedAt: `刚刚 ${nowTime()}（人工复核完成）`,
              diagnosisConclusion: "专家复核确诊：早春高山茶饼病初期",
              adviceText:
                "老乡，你发过来的图和片区湿度我都仔细看了，叶背确实是茶饼病初期的白粉小包。记住两件事：一是未来有雨今天千万别喷药；二是马上拿塑料袋把带白粉的嫩叶手工摘走深埋！我给你推了一条 28 秒茶饼病辨认和雨停处理视频，点开照着做最稳妥。",
              recommendedVideoId: "vid-blister-id",
              speechScript:
                "韦高级农艺师为您人工复核。您发过来的图我仔细看了，确诊是茶饼病初期。记住今天有雨千万别打药，马上拿塑料袋把长白包的嫩叶摘走深埋，等雨停再喷枯草芽孢杆菌。下方附了一条实拍视频，点开照着做就行。",
            }
          : {
              repliedAt: `刚刚 ${nowTime()}（人工复核完成）`,
              diagnosisConclusion: "专家复核确诊：茶小绿叶蝉早期危害",
              adviceText:
                "老乡你好，看了你传的照片和片区情况（向阳坡确实最容易先起虫），叶缘焦黄属于茶小绿叶蝉刺吸。临近采茶千万不要打联苯菊酯等化学农药，先把能采的嫩芽抢采掉，再插上黄绿粘板！我直接推你一条 40 秒《黄绿粘虫板怎么插高度最管用》实拍视频，一看就会。",
              recommendedVideoId: "vid-leafhopper-board",
              speechScript:
                "韦高级农艺师为您人工复核。看了您发的资料和向阳坡片区情况，确诊是茶小绿叶蝉早期危害。临近采茶千万不要打化学农药，抓紧分批抢采嫩芽并插上黄绿粘板。下方我给您推了一条四十秒插板教学视频，点开一看就会。",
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
          text: `【${mockReply.diagnosisConclusion}】\n${mockReply.adviceText}`,
          recommendedVideoId: mockReply.recommendedVideoId,
        },
      ]);
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] animate-fade-slide-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="在线求助与农技专家工作台"
    >
      <div
        className="w-full max-w-[430px] h-[92vh] sm:h-[88vh] bg-tea-paper rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 pt-3.5 pb-3 bg-white border-b border-tea-deep/15 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-tea-deep text-tea-bud flex items-center justify-center shrink-0 shadow-sm">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[17px] font-extrabold text-tea-ink truncate">
                  在线问诊 · 茶博士与专家
                </h2>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-tea-deep shrink-0">
                  在线
                </span>
              </div>
              <p className="text-[12px] text-tea-ink-muted truncate">
                RAG 知识库秒答 · 广西农技专家人工看图兜底
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭在线问诊"
            className="w-9 h-9 rounded-full bg-tea-paper-warm text-tea-ink flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Compact Collapsible Plot Strip & Expert Escalation */}
        <div className="px-3.5 pt-2.5 pb-2 bg-tea-paper border-b border-tea-deep/10 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setPlotPickerOpen((prev) => !prev)}
            className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left text-[12px] transition ${
              uploadExifNotice
                ? "bg-amber-alert-bg/80 border-amber-alert/45 text-amber-950"
                : "bg-white border-tea-deep/15 text-tea-ink"
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPinned className="w-3.5 h-3.5 text-tea-deep shrink-0" />
              <span className="font-bold truncate">
                {uploadExifNotice
                  ? `照片无 GPS · 已选片区：${selectedPlot.name}`
                  : `选填片区：${selectedPlot.name}`}
              </span>
            </div>
            <span className="text-tea-deep font-bold shrink-0">
              {plotPickerOpen ? "收起" : "切换/新增"}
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
              exifMissingHint={uploadExifNotice}
              compact
            />
          )}

          {/* Escalate to Real Human Expert Quick Banner */}
          {!submittedTicket ? (
            <button
              type="button"
              onClick={handleEscalateToExpert}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-tea-deep to-[#254B20] text-white flex items-center justify-between gap-2 shadow-sm active:scale-[0.985] transition"
            >
              <div className="flex items-center gap-2 text-left min-w-0">
                <UserCheck className="w-5 h-5 text-tea-bud shrink-0" />
                <div className="min-w-0">
                  <div className="text-[14px] font-extrabold leading-tight">
                    拍不清或拿不准？一键转广西农技专家看图
                  </div>
                  <div className="text-[11px] text-tea-bud/90 truncate mt-0.5">
                    自动打包照片/视频 + 片区「{selectedPlot.name}」+ 当地天气
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white/20 text-[12px] font-bold shrink-0">
                发给专家
              </span>
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-white border-2 border-tea-deep/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-tea-deep">
                  {submittedTicket.status === "replied" ? (
                    <CheckCircle2 className="w-4 h-4 text-tea-deep" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600" />
                  )}
                  <span>
                    {submittedTicket.status === "replied"
                      ? `专家已人工复核 · 已同步「问诊记录」`
                      : `已派单给 ${submittedTicket.expertName}（待专家看图）`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToRecords();
                  }}
                  className="text-[12px] font-bold text-tea-deep underline shrink-0"
                >
                  去记录查看
                </button>
              </div>

              {submittedTicket.status === "pending" && (
                <button
                  type="button"
                  onClick={handleTriggerMockExpertReply}
                  disabled={isWaitingMockReply}
                  className="w-full py-2 rounded-xl bg-amber-alert-bg hover:bg-amber-200/80 text-amber-950 border border-amber-alert/40 text-[13px] font-extrabold transition"
                >
                  {isWaitingMockReply
                    ? "韦高级农艺师正在查看您的图片并推送视频…"
                    : "▶ 演示体验：模拟农技专家回复（含 40秒实操教学视频）"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Chat Stream */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 no-scrollbar">
          {/* Quick RAG Question Chips */}
          <div className="space-y-1.5">
            <div className="text-[12px] font-bold text-tea-ink-muted flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-tea-deep" />
              <span>茶农常问（点一下知识库秒答）：</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {RAG_QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendFarmerQuery(q)}
                  className="text-left text-[12px] font-semibold px-2.5 py-1.5 rounded-xl bg-white border border-tea-deep/15 text-tea-ink hover:bg-tea-bud/60 active:scale-95 transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          {messages.map((msg) => {
            const isFarmer = msg.sender === "farmer";
            const isExpert = msg.sender === "expert";
            const isSystem = msg.sender === "system";
            const matchedVideo = msg.recommendedVideoId
              ? VIDEO_TUTORIAL_LIBRARY.find(
                  (v) => v.id === msg.recommendedVideoId
                )
              : undefined;

            if (isSystem) {
              return (
                <div
                  key={msg.id}
                  className="rounded-2xl bg-tea-bud/70 border border-tea-deep/20 p-3 text-[13px] text-tea-deep space-y-1"
                >
                  <div className="font-extrabold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>{msg.senderName}</span>
                    <span className="text-[11px] font-normal opacity-80">
                      · {msg.timestamp}
                    </span>
                  </div>
                  <p className="leading-relaxed">{msg.text}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80">
                      <MapPinned className="w-3 h-3" />
                      {selectedPlot.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80">
                      <CloudRain className="w-3 h-3" />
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
                } space-y-1`}
              >
                <div className="text-[11px] font-semibold text-tea-ink-muted px-1">
                  {msg.senderName} · {msg.timestamp}
                </div>

                <div
                  className={`max-w-[90%] rounded-2xl p-3.5 text-[14px] leading-relaxed space-y-2.5 shadow-sm ${
                    isFarmer
                      ? "bg-tea-deep text-white rounded-tr-md"
                      : isExpert
                        ? "bg-white border-2 border-tea-deep text-tea-ink rounded-tl-md"
                        : "bg-white border border-tea-deep/15 text-tea-ink rounded-tl-md"
                  }`}
                >
                  {msg.voiceDuration && (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[12px] font-bold">
                      <Mic className="w-3.5 h-3.5" />
                      <span>语音转文字 · {msg.voiceDuration}</span>
                    </div>
                  )}

                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="茶农上传病叶"
                      className="w-44 h-32 rounded-xl object-cover border border-white/20"
                    />
                  )}

                  {msg.videoUrl && (
                    <div className="space-y-1">
                      <video
                        src={msg.videoUrl}
                        controls
                        playsInline
                        className="w-56 max-h-40 rounded-xl bg-black"
                      />
                      <div className="inline-flex items-center gap-1 text-[11px] opacity-90">
                        <Wifi className="w-3 h-3" />
                        <span>已启用茶山弱网压缩 · 抽帧同步专家</span>
                      </div>
                    </div>
                  )}

                  <p className="whitespace-pre-line">{msg.text}</p>

                  {isExpert && (
                    <div className="pt-1">
                      <SpeechPlayerButton text={msg.text} compact />
                    </div>
                  )}

                  {/* Embedded Recommended Teaching Video Card (Expert/RAG pushes standard video!) */}
                  {matchedVideo && (
                    <button
                      type="button"
                      onClick={() => onPlayVideo(matchedVideo)}
                      className="w-full rounded-xl bg-tea-paper border border-tea-deep/20 hover:border-tea-deep p-2.5 flex items-center gap-2.5 text-left transition active:scale-[0.98]"
                    >
                      <div className="relative w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-black">
                        <img
                          src={matchedVideo.poster}
                          alt={matchedVideo.title}
                          className="w-full h-full object-cover opacity-85"
                        />
                        <PlayCircle className="w-6 h-6 text-white absolute inset-0 m-auto drop-shadow" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-tea-deep">
                          推荐实操短视频 · {matchedVideo.duration}
                        </div>
                        <div className="text-[13px] font-bold text-tea-ink leading-snug line-clamp-2">
                          {matchedVideo.title}
                        </div>
                      </div>
                    </button>
                  )}

                  {/* Related Pest Knowledge Link + Graph Hits + Citation */}
                  {(msg.relatedPestId ||
                    msg.sourceCitation ||
                    (msg.retrievedTitles && msg.retrievedTitles.length > 0)) && (
                    <div className="pt-1.5 border-t border-tea-deep/10 space-y-1.5">
                      {msg.retrievedTitles && msg.retrievedTitles.length > 0 && (
                        <div className="flex items-center flex-wrap gap-1">
                          <span className="text-[10px] font-bold text-tea-ink-muted">
                            图谱命中：
                          </span>
                          {msg.retrievedTitles.slice(0, 3).map((t) => (
                            <span
                              key={t}
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-tea-paper-warm text-tea-deep"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {msg.engineBadge && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-tea-bud text-tea-deep">
                              {msg.engineBadge}
                            </span>
                          )}
                          {msg.sourceCitation && (
                            <span className="text-[11px] text-tea-ink-muted">
                              {msg.sourceCitation}
                            </span>
                          )}
                        </div>
                        {msg.relatedPestId && (
                          <button
                            type="button"
                            onClick={() => {
                              const id = msg.relatedPestId!;
                              onClose();
                              onOpenPestDetail(id);
                            }}
                            className="inline-flex items-center gap-1 text-[12px] font-bold text-tea-deep hover:underline"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>查「{msg.relatedPestName}」图鉴</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isRagThinking && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-tl-md bg-white border border-tea-deep/15 px-3.5 py-2.5 text-[13px] font-semibold text-tea-deep flex items-center gap-2 shadow-sm animate-pulse-soft">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>AI 茶博士正在检索知识图谱并核验安全间隔期…</span>
              </div>
            </div>
          )}
          <div ref={bottomScrollRef} />
        </div>

        {/* Pending Attachment Preview Strip */}
        {(pendingImage || pendingVideoUrl) && (
          <div className="px-3.5 py-2 bg-tea-bud/60 border-t border-tea-deep/15 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {pendingImage && (
                <img
                  src={pendingImage}
                  alt="待发送图片"
                  className="w-12 h-12 rounded-xl object-cover border border-tea-deep/20 shrink-0"
                />
              )}
              {pendingVideoUrl && (
                <div className="w-12 h-12 rounded-xl bg-tea-ink text-white flex items-center justify-center shrink-0">
                  <Video className="w-5 h-5" />
                </div>
              )}
              <div className="text-[12px] min-w-0">
                <div className="font-bold text-tea-deep truncate">
                  {pendingVideoUrl
                    ? "已就绪：田间短视频（自动弱网压缩）"
                    : "已就绪：病叶实拍图片"}
                </div>
                <div className="text-tea-ink-muted truncate">
                  将自动关联片区「{selectedPlot.name}」
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingImage(undefined);
                setPendingVideoUrl(undefined);
              }}
              aria-label="移除附件"
              className="w-7 h-7 rounded-full bg-white text-tea-ink-muted flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Elderly-Friendly Multimodal Composer Bar */}
        <div className="px-3.5 pt-2.5 pb-3.5 bg-white border-t border-tea-deep/15 space-y-2 shrink-0">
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

          {/* Row 1: Big Multimodal Action Buttons (Voice / Photo / Short Video) */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`min-h-[42px] px-2 rounded-xl text-[13px] font-bold flex items-center justify-center gap-1.5 transition active:scale-95 ${
                isRecording
                  ? "bg-crimson-alert text-white ring-2 ring-crimson-alert/30"
                  : "bg-tea-bud text-tea-deep hover:bg-tea-bud-strong"
              }`}
            >
              {isRecording ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>说完点发</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>语音提问</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="min-h-[42px] px-2 rounded-xl bg-tea-paper hover:bg-tea-bud/60 border border-tea-deep/20 text-tea-ink text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <ImagePlus className="w-4 h-4 text-tea-deep" />
              <span>传照片</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="min-h-[42px] px-2 rounded-xl bg-tea-paper hover:bg-tea-bud/60 border border-tea-deep/20 text-tea-ink text-[13px] font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Video className="w-4 h-4 text-tea-deep" />
              <span>传短视频</span>
            </button>
          </div>

          {/* Row 2: Text Input + Send */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendFarmerQuery(inputText);
              }}
              placeholder="输入您的问题，或点上方语音/传短视频…"
              className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-tea-paper border border-tea-deep/20 text-[14px] text-tea-ink"
            />
            <button
              type="button"
              onClick={() => sendFarmerQuery(inputText)}
              disabled={!inputText.trim() && !pendingImage && !pendingVideoUrl}
              aria-label="发送问题"
              className="w-11 h-11 rounded-2xl bg-tea-deep disabled:bg-tea-deep/25 text-white flex items-center justify-center shrink-0 active:scale-95 transition"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
