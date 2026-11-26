"use client";

import React, { useState } from "react";
import {
  MapPin,
  MapPinned,
  Clock,
  CheckCircle2,
  Circle,
  ShieldAlert,
  CloudRain,
  ShieldCheck,
  ChevronRight,
  X,
  BookOpen,
  UserCheck,
  PlayCircle,
  Play,
  Leaf,
} from "lucide-react";
import {
  ConsultContextPayload,
  DiagnosisRecord,
  ExpertConsultTicket,
  VideoTutorial,
} from "@/types/tea";
import { VIDEO_TUTORIAL_LIBRARY } from "@/data/v2Data";
import SpeechPlayerButton from "@/components/SpeechPlayerButton";

interface RecordsTabProps {
  records: DiagnosisRecord[];
  expertTickets: ExpertConsultTicket[];
  onToggleAdopted: (recordId: string) => void;
  onOpenPestDetail: (pestId: string) => void;
  onStartNewDiagnosis: () => void;
  onPlayVideo: (video: VideoTutorial) => void;
  onOpenConsult: (payload?: ConsultContextPayload) => void;
  onSimulateExpertReply: (
    ticketId: string,
    reply: NonNullable<ExpertConsultTicket["expertReply"]>
  ) => void;
}

type RecordFilter = "all" | "ai" | "expert";

export default function RecordsTab({
  records,
  expertTickets,
  onToggleAdopted,
  onOpenPestDetail,
  onStartNewDiagnosis,
  onPlayVideo,
  onSimulateExpertReply,
}: RecordsTabProps) {
  const [filter, setFilter] = useState<RecordFilter>("all");
  const [selectedRecord, setSelectedRecord] = useState<DiagnosisRecord | null>(
    null
  );
  const [selectedTicket, setSelectedTicket] =
    useState<ExpertConsultTicket | null>(null);

  const interceptedCount = records.filter((r) =>
    r.guardrailTags.some((t) => t.tone === "danger")
  ).length;
  const pendingRecordsCount = records.filter((r) => !r.adopted).length;
  const repliedTicketsCount = expertTickets.filter(
    (t) => t.status === "replied"
  ).length;
  const pendingTicketsCount = expertTickets.filter(
    (t) => t.status === "pending"
  ).length;

  const showExpertList = filter === "all" || filter === "expert";
  const showAiList = filter === "all" || filter === "ai";

  const triggerMockReply = (ticket: ExpertConsultTicket) => {
    const now = new Date();
    const tStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
    const reply: NonNullable<ExpertConsultTicket["expertReply"]> = {
      repliedAt: `刚刚 ${tStr}`,
      diagnosisConclusion: "专家复核确诊：茶小绿叶蝉早期危害",
      adviceText:
        "看了上传的照片和片区情况，嫩叶焦边属于茶小绿叶蝉刺吸。临近采茶切勿使用联苯菊酯等化学农药，建议先分批抢采符合标准的嫩芽，同时每亩插设 20 张黄绿粘虫板；下方附 40 秒插板实操视频供参考。",
      recommendedVideoId: "vid-leafhopper-board",
      speechScript:
        "韦高级农艺师复核回复。看了您上传的照片和片区情况，确诊是茶小绿叶蝉早期危害。临近采茶不要使用化学农药，先把嫩芽分批抢采下来，每亩插二十张黄绿粘虫板，可点开下方四十秒实操视频对照操作。",
    };
    onSimulateExpertReply(ticket.id, reply);
    setSelectedTicket((prev) =>
      prev && prev.id === ticket.id
        ? { ...prev, status: "replied", expertReply: reply }
        : prev
    );
  };

  return (
    <div className="px-4 pt-4 pb-8 space-y-4 animate-fade-slide-up">
      {/* Header & Clean Farm Log Summary Strip */}
      <div className="space-y-3">
        <div className="px-0.5">
          <h2 className="text-[21px] font-bold tracking-tight text-tea-ink font-serif leading-snug">
            我的
          </h2>
          <p className="text-[13px] text-tea-ink-muted mt-0.5">
            待跟进农事、处方台账与专家复核
          </p>
        </div>

        {/* Personal Pending Reminders inside「我的」 */}
        {(pendingRecordsCount > 0 ||
          pendingTicketsCount > 0 ||
          repliedTicketsCount > 0) && (
          <div className="rounded-[16px] bg-white border border-tea-ink/10 border-l-[3px] border-l-tea-deep px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px]">
            <div className="min-w-0 text-tea-ink leading-snug">
              <span className="font-semibold text-tea-deep">待办提醒：</span>
              {pendingRecordsCount > 0 && (
                <span>{pendingRecordsCount} 项处方待执行</span>
              )}
              {pendingRecordsCount > 0 &&
                (pendingTicketsCount > 0 || repliedTicketsCount > 0) && (
                  <span className="mx-1 text-tea-ink-muted">·</span>
                )}
              {pendingTicketsCount > 0 && (
                <span>{pendingTicketsCount} 单待专家看图</span>
              )}
              {pendingTicketsCount === 0 && repliedTicketsCount > 0 && (
                <span>{repliedTicketsCount} 单专家已复核</span>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                setFilter(pendingTicketsCount > 0 ? "expert" : "ai")
              }
              className="text-[12px] font-semibold text-tea-deep shrink-0 hover:underline"
            >
              筛选查看
            </button>
          </div>
        )}

        {/* Single Unified Neutral Summary Bar (Replaces 3-colored KPI stat strip) */}
        <div className="rounded-[16px] bg-white border border-tea-ink/10 grid grid-cols-3 divide-x divide-tea-ink/[0.08] py-3 tabular-nums">
          <div className="text-center px-2">
            <div className="text-[20px] font-semibold text-tea-ink leading-none">
              {records.length + expertTickets.length}
            </div>
            <div className="text-[12px] text-tea-ink-muted mt-1.5">
              累计记录
            </div>
          </div>
          <div className="text-center px-2">
            <div className="text-[20px] font-semibold text-crimson-alert leading-none">
              {interceptedCount}
            </div>
            <div className="text-[12px] text-tea-ink-muted mt-1.5">
              农残拦截
            </div>
          </div>
          <div className="text-center px-2">
            <div className="text-[20px] font-semibold text-tea-deep leading-none">
              {expertTickets.length}
            </div>
            <div className="text-[12px] text-tea-ink-muted mt-1.5">
              专家复核
            </div>
          </div>
        </div>

        {/* Segmented Filter */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-[14px] bg-tea-paper-warm border border-tea-ink/[0.08] tabular-nums">
          {[
            {
              key: "all" as const,
              label: `全部 ${records.length + expertTickets.length}`,
            },
            { key: "expert" as const, label: `专家复核 ${expertTickets.length}` },
            { key: "ai" as const, label: `农事处方 ${records.length}` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`h-9 rounded-[10px] text-[13px] font-semibold transition ${
                filter === item.key
                  ? "bg-white text-tea-deep border border-tea-ink/[0.06]"
                  : "text-tea-ink-muted hover:text-tea-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expert Consultation Tickets Section */}
      {showExpertList && expertTickets.length > 0 && (
        <div className="space-y-2.5">
          {filter === "all" && (
            <div className="text-[13px] font-semibold text-tea-ink-muted flex items-center gap-1.5 px-0.5">
              <UserCheck className="w-3.5 h-3.5 text-tea-deep" />
              <span>农技专家复核单</span>
            </div>
          )}

          {expertTickets.map((ticket) => {
            const isReplied = ticket.status === "replied";
            const pushedVideo = ticket.expertReply?.recommendedVideoId
              ? VIDEO_TUTORIAL_LIBRARY.find(
                  (v) => v.id === ticket.expertReply?.recommendedVideoId
                )
              : undefined;

            return (
              <div
                key={ticket.id}
                className="rounded-[18px] bg-white border border-tea-ink/12 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTicket(ticket)}
                  className="w-full p-3.5 text-left space-y-2.5 hover:bg-tea-paper/50 active:bg-tea-paper transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 text-[12px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                          isReplied
                            ? "bg-tea-bud text-tea-deep"
                            : "bg-amber-alert-bg text-amber-900"
                        }`}
                      >
                        {isReplied ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span>{isReplied ? "专家已复核" : "待专家看图"}</span>
                      </span>
                      <span className="text-[13px] font-semibold text-tea-ink truncate">
                        {ticket.expertName}
                      </span>
                    </div>
                    <span className="text-[12px] text-tea-ink-muted shrink-0 tabular-nums">
                      {ticket.timestamp}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    {ticket.mediaImage && (
                      <img
                        src={ticket.mediaImage}
                        alt="专家复核照片"
                        className="w-16 h-16 rounded-[12px] object-cover shrink-0 border border-tea-ink/10"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-[14px] font-semibold text-tea-ink leading-snug line-clamp-2">
                        {isReplied && ticket.expertReply
                          ? ticket.expertReply.diagnosisConclusion
                          : ticket.questionSummary}
                      </div>
                      <div className="flex items-center gap-1 text-[12px] text-tea-ink-muted">
                        <MapPinned className="w-3.5 h-3.5 text-tea-deep shrink-0" />
                        <span className="truncate">
                          {ticket.regionLabel} · {ticket.plotName}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-tea-bamboo shrink-0 mt-1" />
                  </div>
                </button>

                {/* Bottom Action Strip */}
                <div className="px-3.5 py-2.5 bg-tea-paper/60 border-t border-tea-ink/[0.08] flex items-center justify-between gap-2">
                  {isReplied && pushedVideo ? (
                    <button
                      type="button"
                      onClick={() => onPlayVideo(pushedVideo)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-tea-deep hover:underline"
                    >
                      <PlayCircle className="w-4 h-4 shrink-0" />
                      <span>播放推荐视频 ({pushedVideo.duration})</span>
                    </button>
                  ) : !isReplied ? (
                    <button
                      type="button"
                      onClick={() => triggerMockReply(ticket)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-amber-900 hover:underline"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>模拟专家回复</span>
                    </button>
                  ) : (
                    <span className="text-[12px] text-tea-ink-muted tabular-nums">
                      {ticket.expertReply?.repliedAt}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedTicket(ticket)}
                    className="text-[13px] font-semibold text-tea-deep shrink-0 hover:underline"
                  >
                    查看详情
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Diagnosis Records List */}
      {showAiList && (
        <div className="space-y-2.5">
          {filter === "all" && records.length > 0 && (
            <div className="text-[13px] font-semibold text-tea-ink-muted px-0.5 pt-1">
              农事处方档案
            </div>
          )}

          {records.length === 0 ? (
            <div className="rounded-[20px] bg-white border border-tea-ink/10 p-8 text-center space-y-3">
              <div className="text-[16px] font-semibold text-tea-ink">
                暂无问诊记录
              </div>
              <p className="text-[13px] text-tea-ink-muted">
                在「茶园问诊」拍张病叶生成处方后，会自动留存到这里。
              </p>
              <button
                type="button"
                onClick={onStartNewDiagnosis}
                className="px-5 h-11 rounded-[12px] bg-tea-deep text-white font-semibold text-[14px]"
              >
                去茶园问诊
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-[18px] bg-white border border-tea-ink/10 overflow-hidden hover:border-tea-deep/30 transition"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="w-full p-3.5 text-left flex items-start gap-3 active:bg-tea-paper/60 transition"
                  >
                    {rec.image ? (
                      <img
                        src={rec.image}
                        alt={rec.confirmedName}
                        className="w-16 h-16 rounded-[12px] object-cover shrink-0 border border-tea-ink/10"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-[12px] bg-tea-bud text-tea-deep flex items-center justify-center shrink-0 border border-tea-ink/10">
                        <Leaf className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[16px] font-semibold text-tea-ink truncate">
                          {rec.confirmedName}
                        </span>
                        <ChevronRight className="w-4 h-4 text-tea-bamboo shrink-0" />
                      </div>

                      <div className="flex items-center gap-1.5 text-[12px] text-tea-ink-muted flex-wrap tabular-nums">
                        <span className="inline-flex items-center gap-0.5 font-medium text-tea-ink">
                          <MapPin className="w-3.5 h-3.5 text-tea-deep" />
                          {rec.regionLabel}
                          {rec.plotName ? ` · ${rec.plotName}` : ""}
                        </span>
                        <span>·</span>
                        <span>{rec.timestamp}</span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rec.guardrailTags.map((tag, i) => (
                          <span
                            key={i}
                            className={`text-[12px] font-medium px-2 py-0.5 rounded-md ${
                              tag.tone === "danger"
                                ? "bg-crimson-alert-bg text-crimson-alert"
                                : tag.tone === "warning"
                                  ? "bg-amber-alert-bg text-amber-900"
                                  : "bg-tea-bud text-tea-deep"
                            }`}
                          >
                            {tag.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>

                  {/* Footer Strip */}
                  <div className="px-3.5 py-2.5 bg-tea-paper/60 border-t border-tea-ink/[0.08] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onToggleAdopted(rec.id)}
                      className={`inline-flex items-center gap-1.5 text-[13px] font-medium transition active:scale-95 ${
                        rec.adopted ? "text-tea-deep" : "text-tea-ink-muted"
                      }`}
                    >
                      {rec.adopted ? (
                        <CheckCircle2 className="w-4 h-4 text-tea-deep" />
                      ) : (
                        <Circle className="w-4 h-4 text-tea-bamboo" />
                      )}
                      <span>{rec.adopted ? "已执行" : "标记已执行"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedRecord(rec)}
                      className="text-[13px] font-semibold text-tea-deep hover:underline"
                    >
                      查看处方
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== EXPERT TICKET DETAIL DRAWER ==================== */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 animate-fade-slide-up"
          onClick={() => setSelectedTicket(null)}
          role="dialog"
          aria-modal="true"
          aria-label="专家复核单详情"
        >
          <div
            className="w-full max-w-[430px] max-h-[88vh] bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[12px] text-tea-ink-muted">
                  {selectedTicket.regionLabel} · {selectedTicket.plotName}
                </div>
                <h3 className="text-[18px] font-bold text-tea-ink font-serif mt-0.5">
                  农技专家复核单
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label="关闭专家复核单"
                className="w-9 h-9 rounded-full bg-tea-paper text-tea-ink flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar">
              {/* Submitted Context (Flat hairline section) */}
              <div className="space-y-2.5 pb-4 border-b border-tea-ink/[0.08]">
                <div className="text-[13px] font-semibold text-tea-ink-muted">
                  提交资料 · {selectedTicket.timestamp}
                </div>
                {selectedTicket.mediaVideoUrl ? (
                  <video
                    src={selectedTicket.mediaVideoUrl}
                    controls
                    playsInline
                    className="w-full max-h-44 rounded-[12px] bg-black"
                  />
                ) : selectedTicket.mediaImage ? (
                  <img
                    src={selectedTicket.mediaImage}
                    alt="提交的病叶照片"
                    className="w-full h-40 rounded-[12px] object-cover border border-tea-ink/10"
                  />
                ) : null}
                <p className="text-[14px] text-tea-ink leading-relaxed">
                  {selectedTicket.questionSummary}
                </p>
                <div className="flex flex-wrap gap-2 text-[12px] text-tea-ink-muted">
                  <span>片区：{selectedTicket.plotName}</span>
                  <span>·</span>
                  <span>气象：{selectedTicket.weatherNote}</span>
                </div>
              </div>

              {/* Expert Reply */}
              {selectedTicket.status === "replied" &&
              selectedTicket.expertReply ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-semibold text-tea-ink">
                        {selectedTicket.expertName}
                      </div>
                      <div className="text-[12px] text-tea-ink-muted">
                        {selectedTicket.expertTitle} ·{" "}
                        {selectedTicket.expertReply.repliedAt}
                      </div>
                    </div>
                    <SpeechPlayerButton
                      text={selectedTicket.expertReply.speechScript}
                      compact
                    />
                  </div>

                  <div className="px-3 py-2.5 rounded-[12px] bg-tea-bud/60 border-l-[3px] border-l-tea-deep text-tea-deep text-[14px] font-semibold">
                    {selectedTicket.expertReply.diagnosisConclusion}
                  </div>

                  <p className="text-[14px] text-tea-ink leading-relaxed">
                    {selectedTicket.expertReply.adviceText}
                  </p>

                  {(() => {
                    const vid = VIDEO_TUTORIAL_LIBRARY.find(
                      (v) =>
                        v.id === selectedTicket.expertReply?.recommendedVideoId
                    );
                    if (!vid) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => onPlayVideo(vid)}
                        className="w-full rounded-[14px] bg-tea-paper border border-tea-ink/12 p-2.5 flex items-center gap-3 text-left active:scale-[0.99] transition"
                      >
                        <div className="relative w-20 h-14 rounded-[10px] overflow-hidden bg-black shrink-0">
                          <img
                            src={vid.poster}
                            alt={vid.title}
                            className="w-full h-full object-cover opacity-85"
                          />
                          <PlayCircle className="w-7 h-7 text-white absolute inset-0 m-auto" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium text-tea-deep">
                            专家推荐实操视频 · {vid.duration}
                          </div>
                          <div className="text-[14px] font-semibold text-tea-ink leading-snug mt-0.5">
                            {vid.title}
                          </div>
                        </div>
                      </button>
                    );
                  })()}
                </div>
              ) : (
                <div className="rounded-[14px] bg-amber-alert-bg/60 border-l-[3px] border-l-amber-alert p-4 space-y-2.5">
                  <div className="text-[14px] font-semibold text-amber-950">
                    已派单至 {selectedTicket.expertName}，等待人工看图复核
                  </div>
                  <p className="text-[13px] text-amber-900">
                    回复后将同步展示复核结论与配套实操视频。
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerMockReply(selectedTicket)}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[10px] bg-tea-deep text-white font-semibold text-[13px]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>模拟专家复核回复</span>
                  </button>
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-white border-t border-tea-ink/[0.08] shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="w-full h-11 rounded-[12px] bg-tea-deep text-white font-semibold text-[15px]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== AI HISTORY DETAIL DRAWER (De-nested) ==================== */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 animate-fade-slide-up"
          onClick={() => setSelectedRecord(null)}
          role="dialog"
          aria-modal="true"
          aria-label="历史处方回看"
        >
          <div
            className="w-full max-w-[430px] max-h-[88vh] bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[12px] text-tea-ink-muted">
                  {selectedRecord.regionLabel}
                  {selectedRecord.plotName
                    ? ` · ${selectedRecord.plotName}`
                    : ""}{" "}
                  · {selectedRecord.timestamp}
                </div>
                <h3 className="text-[18px] font-bold text-tea-ink font-serif mt-0.5">
                  {selectedRecord.confirmedName} · 农事处方
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="关闭历史回看"
                className="w-9 h-9 rounded-full bg-tea-paper text-tea-ink flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar">
              {/* Top Context Row */}
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-tea-ink/[0.08]">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedRecord.image ? (
                    <img
                      src={selectedRecord.image}
                      alt={selectedRecord.confirmedName}
                      className="w-14 h-14 rounded-[12px] object-cover shrink-0 border border-tea-ink/10"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-[12px] bg-tea-bud text-tea-deep flex items-center justify-center shrink-0 border border-tea-ink/10">
                      <Leaf className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-tea-ink">
                      距采茶 {selectedRecord.harvestLabel}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedRecord.visualTags.map((t) => (
                        <span
                          key={t}
                          className="text-[12px] font-medium px-2 py-0.5 rounded bg-tea-bud text-tea-deep"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <SpeechPlayerButton
                  text={selectedRecord.report.speechScript}
                  compact
                />
              </div>

              {/* Left-Accent-Bar Guardrails */}
              <div className="space-y-2">
                <div
                  className={`rounded-[12px] p-3 border-l-[3px] flex items-start gap-2 ${
                    selectedRecord.report.pesticideGuardrail.level === "danger"
                      ? "bg-crimson-alert-bg/55 border-l-crimson-alert text-red-950"
                      : selectedRecord.report.pesticideGuardrail.level ===
                          "caution"
                        ? "bg-amber-alert-bg/65 border-l-amber-alert text-amber-950"
                        : "bg-tea-bud/55 border-l-tea-deep text-tea-ink"
                  }`}
                >
                  {selectedRecord.report.pesticideGuardrail.level ===
                  "danger" ? (
                    <ShieldAlert className="w-5 h-5 text-crimson-alert shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-tea-deep shrink-0 mt-0.5" />
                  )}
                  <div className="text-[13px] leading-snug">
                    <div className="font-semibold">
                      {selectedRecord.report.pesticideGuardrail.title}
                    </div>
                    <p className="mt-0.5 opacity-90">
                      {selectedRecord.report.pesticideGuardrail.message}
                    </p>
                  </div>
                </div>

                {selectedRecord.report.weatherGuardrail.level === "warning" && (
                  <div className="rounded-[12px] p-3 border-l-[3px] bg-amber-alert-bg/65 border-l-amber-alert text-amber-950 flex items-start gap-2">
                    <CloudRain className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-[13px] leading-snug">
                      <div className="font-semibold">
                        {selectedRecord.report.weatherGuardrail.title}
                      </div>
                      <p className="mt-0.5 opacity-90">
                        {selectedRecord.report.weatherGuardrail.message}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Steps as Clean Hairline Rows */}
              <ol className="divide-y divide-tea-ink/[0.08]">
                {selectedRecord.report.actionSteps.map((step) => (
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
                        <span className="text-[15px] font-semibold text-tea-ink">
                          {step.title}
                        </span>
                      </div>
                      <p className="text-[14px] text-tea-ink-muted leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="px-4 py-3 bg-white border-t border-tea-ink/[0.08] flex gap-2.5 shrink-0">
              {selectedRecord.confirmedPestId && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedRecord.confirmedPestId!;
                    setSelectedRecord(null);
                    onOpenPestDetail(id);
                  }}
                  className="flex-1 h-11 rounded-[12px] bg-white border border-tea-ink/12 text-tea-ink font-semibold text-[14px] flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4 text-tea-deep" />
                  <span>查看病虫图鉴</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="flex-1 h-11 rounded-[12px] bg-tea-deep text-white font-semibold text-[14px]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
