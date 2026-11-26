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
  Sparkles,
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
  onOpenConsult,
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

  const showExpertList = filter === "all" || filter === "expert";
  const showAiList = filter === "all" || filter === "ai";

  const triggerMockReply = (ticket: ExpertConsultTicket) => {
    const now = new Date();
    const tStr = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")}`;
    const reply: NonNullable<ExpertConsultTicket["expertReply"]> = {
      repliedAt: `刚刚 ${tStr}（人工复核完成）`,
      diagnosisConclusion: "专家复核确诊：茶小绿叶蝉早期危害",
      adviceText:
        "老乡，看了你传的照片和片区情况，嫩叶焦边属于茶小绿叶蝉刺吸。临近采茶千万不要打联苯菊酯等化学农药，先把符合标准的嫩芽分批抢采掉，每亩插 20 张黄绿粘虫板；下面我附了一条 40 秒插板实操视频，照着做最稳妥。",
      recommendedVideoId: "vid-leafhopper-board",
      speechScript:
        "韦高级农艺师为您人工复核。看了您发的照片和片区情况，确诊是茶小绿叶蝉早期危害。临近采茶千万不要打化学农药，先把嫩芽分批抢采下来，每亩插二十张黄绿粘虫板，可以点下方四十秒实操视频照着做。",
    };
    onSimulateExpertReply(ticket.id, reply);
    setSelectedTicket((prev) =>
      prev && prev.id === ticket.id
        ? { ...prev, status: "replied", expertReply: reply }
        : prev
    );
  };

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
      {/* Header & Stats Summary */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[20px] font-extrabold text-tea-ink font-serif">
              我的问诊记录
            </h2>
            <p className="text-[13px] text-tea-ink-muted mt-0.5">
              留存 AI 农事方案、农残拦截与专家复核回复
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenConsult({ sourceLabel: "问诊记录页" })}
            className="px-3 py-1.5 rounded-full bg-tea-bud text-tea-deep text-[12px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>问专家</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white border border-tea-deep/12 p-3 text-center shadow-sm">
            <div className="text-[22px] font-extrabold text-tea-deep leading-none">
              {records.length + expertTickets.length}
            </div>
            <div className="text-[12px] font-semibold text-tea-ink-muted mt-1">
              累计问诊
            </div>
          </div>
          <div className="rounded-2xl bg-crimson-alert-bg/70 border border-crimson-alert/25 p-3 text-center shadow-sm">
            <div className="text-[22px] font-extrabold text-crimson-alert leading-none">
              {interceptedCount}
            </div>
            <div className="text-[12px] font-semibold text-red-900 mt-1">
              拦截违规药剂
            </div>
          </div>
          <div className="rounded-2xl bg-tea-bud/80 border border-tea-deep/20 p-3 text-center shadow-sm">
            <div className="text-[22px] font-extrabold text-tea-deep leading-none">
              {expertTickets.length}
            </div>
            <div className="text-[12px] font-semibold text-tea-deep mt-1">
              专家复核单
            </div>
          </div>
        </div>

        {/* Segmented Filter */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-tea-paper-warm border border-tea-deep/10">
          {[
            {
              key: "all" as const,
              label: `全部 (${records.length + expertTickets.length})`,
            },
            { key: "expert" as const, label: `专家复核 (${expertTickets.length})` },
            { key: "ai" as const, label: `AI 方案 (${records.length})` },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`py-2 rounded-xl text-[13px] font-bold transition ${
                filter === item.key
                  ? "bg-white text-tea-deep shadow-sm"
                  : "text-tea-ink-muted"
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
            <div className="text-[13px] font-extrabold text-tea-deep flex items-center gap-1.5 px-0.5">
              <UserCheck className="w-4 h-4" />
              <span>农技专家人工复核单</span>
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
                className="rounded-2xl bg-white border-2 border-tea-deep/20 shadow-card overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTicket(ticket)}
                  className="w-full p-3.5 text-left space-y-2.5 active:bg-tea-paper/60 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                          isReplied
                            ? "bg-tea-deep text-white"
                            : "bg-amber-alert-bg text-amber-900 border border-amber-alert/40"
                        }`}
                      >
                        {isReplied ? "✓ 专家已复核" : "⏳ 待专家看图"}
                      </span>
                      <span className="text-[13px] font-bold text-tea-ink truncate">
                        {ticket.expertName}
                      </span>
                    </div>
                    <span className="text-[11px] text-tea-ink-muted shrink-0">
                      {ticket.timestamp}
                    </span>
                  </div>

                  <div className="flex items-start gap-3">
                    {ticket.mediaImage && (
                      <img
                        src={ticket.mediaImage}
                        alt="专家复核照片"
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-tea-deep/15"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-[14px] font-bold text-tea-ink leading-snug line-clamp-2">
                        {isReplied && ticket.expertReply
                          ? ticket.expertReply.diagnosisConclusion
                          : ticket.questionSummary}
                      </div>
                      <div className="flex items-center gap-1.5 text-[12px] text-tea-deep font-semibold flex-wrap">
                        <MapPinned className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {ticket.regionLabel} · {ticket.plotName}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-tea-bamboo shrink-0 mt-1" />
                  </div>
                </button>

                {/* Bottom Action Bar for Expert Ticket */}
                <div className="px-3.5 py-2.5 bg-tea-paper/80 border-t border-tea-deep/10 flex items-center justify-between gap-2">
                  {isReplied && pushedVideo ? (
                    <button
                      type="button"
                      onClick={() => onPlayVideo(pushedVideo)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-extrabold text-tea-deep bg-tea-bud px-2.5 py-1 rounded-full active:scale-95 transition"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>播放专家推荐视频 ({pushedVideo.duration})</span>
                    </button>
                  ) : !isReplied ? (
                    <button
                      type="button"
                      onClick={() => triggerMockReply(ticket)}
                      className="inline-flex items-center gap-1 text-[12px] font-extrabold text-amber-950 bg-amber-alert-bg px-2.5 py-1 rounded-full border border-amber-alert/35 active:scale-95 transition"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>演示：模拟专家回复</span>
                    </button>
                  ) : (
                    <span className="text-[12px] text-tea-ink-muted">
                      {ticket.expertReply?.repliedAt}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedTicket(ticket)}
                    className="text-[13px] font-bold text-tea-deep shrink-0"
                  >
                    查看详情 →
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
            <div className="text-[13px] font-extrabold text-tea-ink-muted px-0.5 pt-1">
              AI 农事决策档案
            </div>
          )}

          {records.length === 0 ? (
            <div className="rounded-3xl bg-white border border-tea-deep/12 p-8 text-center space-y-3">
              <div className="text-[17px] font-bold text-tea-ink">
                暂无问诊记录
              </div>
              <p className="text-[14px] text-tea-ink-muted">
                前往「茶园问诊」拍张病叶或体验演示场景，即可保存防治方案。
              </p>
              <button
                type="button"
                onClick={onStartNewDiagnosis}
                className="px-5 py-2.5 rounded-2xl bg-tea-deep text-white font-bold text-[15px]"
              >
                去茶园问诊
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-2xl bg-white border border-tea-deep/15 shadow-card overflow-hidden transition hover:border-tea-deep/40"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedRecord(rec)}
                    className="w-full p-3.5 text-left flex items-start gap-3 active:bg-tea-paper/60 transition"
                  >
                    <img
                      src={rec.image}
                      alt={rec.confirmedName}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 border border-tea-deep/15"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[17px] font-extrabold text-tea-ink truncate">
                          {rec.confirmedName}
                        </span>
                        <ChevronRight className="w-5 h-5 text-tea-bamboo shrink-0" />
                      </div>

                      <div className="flex items-center gap-1.5 text-[12px] text-tea-ink-muted flex-wrap">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-tea-deep">
                          <MapPin className="w-3.5 h-3.5" />
                          {rec.regionLabel}
                          {rec.plotName ? ` · ${rec.plotName}` : ""}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <Clock className="w-3.5 h-3.5" />
                          {rec.timestamp}
                        </span>
                      </div>

                      {/* Guardrail Badges */}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {rec.guardrailTags.map((tag, i) => (
                          <span
                            key={i}
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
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

                  {/* Footer strip */}
                  <div className="px-3.5 py-2.5 bg-tea-paper/80 border-t border-tea-deep/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onToggleAdopted(rec.id)}
                      className={`inline-flex items-center gap-1.5 text-[13px] font-bold transition active:scale-95 ${
                        rec.adopted ? "text-tea-deep" : "text-tea-ink-muted"
                      }`}
                    >
                      {rec.adopted ? (
                        <CheckCircle2 className="w-4 h-4 text-tea-deep" />
                      ) : (
                        <Circle className="w-4 h-4 text-tea-bamboo" />
                      )}
                      <span>
                        {rec.adopted ? "已采纳执行" : "待跟进（点击标记已执行）"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedRecord(rec)}
                      className="text-[13px] font-bold text-tea-deep hover:underline"
                    >
                      回看行动清单 →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expert Ticket Detail Drawer */}
      {selectedTicket && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-slide-up"
          onClick={() => setSelectedTicket(null)}
          role="dialog"
          aria-modal="true"
          aria-label="专家复核单详情"
        >
          <div
            className="w-full max-w-[430px] max-h-[88vh] bg-tea-paper rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-deep/15 flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[12px] font-semibold text-tea-ink-muted">
                  {selectedTicket.regionLabel} · {selectedTicket.plotName}
                </div>
                <h3 className="text-[19px] font-extrabold text-tea-ink mt-0.5">
                  农技专家人工复核单
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label="关闭专家复核单"
                className="w-9 h-9 rounded-full bg-tea-paper-warm text-tea-ink flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
              {/* Submitted Context Card */}
              <div className="rounded-2xl bg-white p-3.5 border border-tea-deep/15 space-y-2.5">
                <div className="text-[13px] font-extrabold text-tea-deep">
                  我提交的茶园资料 · {selectedTicket.timestamp}
                </div>
                {selectedTicket.mediaVideoUrl ? (
                  <video
                    src={selectedTicket.mediaVideoUrl}
                    controls
                    playsInline
                    className="w-full max-h-44 rounded-xl bg-black"
                  />
                ) : selectedTicket.mediaImage ? (
                  <img
                    src={selectedTicket.mediaImage}
                    alt="提交的病叶照片"
                    className="w-full h-40 rounded-xl object-cover border border-tea-deep/10"
                  />
                ) : null}
                <p className="text-[14px] text-tea-ink leading-relaxed">
                  {selectedTicket.questionSummary}
                </p>
                <div className="flex flex-wrap gap-1.5 text-[12px]">
                  <span className="px-2 py-0.5 rounded-md bg-tea-bud text-tea-deep font-bold">
                    片区：{selectedTicket.plotName}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-alert-bg text-amber-900 font-bold">
                    气象：{selectedTicket.weatherNote}
                  </span>
                </div>
              </div>

              {/* Expert Reply Card */}
              {selectedTicket.status === "replied" &&
              selectedTicket.expertReply ? (
                <div className="rounded-2xl bg-white border-2 border-tea-deep p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-extrabold text-tea-deep">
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

                  <div className="px-3 py-2 rounded-xl bg-tea-bud text-tea-deep text-[15px] font-extrabold">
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
                        className="w-full rounded-2xl bg-tea-paper border border-tea-deep/25 p-3 flex items-center gap-3 text-left active:scale-[0.98] transition"
                      >
                        <div className="relative w-20 h-14 rounded-xl overflow-hidden bg-black shrink-0">
                          <img
                            src={vid.poster}
                            alt={vid.title}
                            className="w-full h-full object-cover opacity-85"
                          />
                          <PlayCircle className="w-7 h-7 text-white absolute inset-0 m-auto" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-tea-deep">
                            专家推送实操视频 · {vid.duration}
                          </div>
                          <div className="text-[14px] font-bold text-tea-ink leading-snug">
                            {vid.title}
                          </div>
                        </div>
                      </button>
                    );
                  })()}
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-alert-bg/75 border border-amber-alert/40 p-4 space-y-2.5 text-center">
                  <div className="text-[15px] font-extrabold text-amber-950">
                    已派单至 {selectedTicket.expertName}，正在人工看图中…
                  </div>
                  <p className="text-[13px] text-amber-900">
                    专家回复后将第一时间展示结论与配套实操视频。
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerMockReply(selectedTicket)}
                    className="w-full py-2.5 rounded-xl bg-tea-deep text-white font-bold text-[14px]"
                  >
                    ▶ 演示：立即模拟专家回复（含教学视频）
                  </button>
                </div>
              )}
            </div>

            <div className="px-4 py-3 bg-white border-t border-tea-deep/10 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="w-full min-h-[48px] rounded-2xl bg-tea-deep text-white font-bold text-[15px]"
              >
                关闭详情
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI History Detail Drawer */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-slide-up"
          onClick={() => setSelectedRecord(null)}
          role="dialog"
          aria-modal="true"
          aria-label="历史诊治方案回看"
        >
          <div
            className="w-full max-w-[430px] max-h-[88vh] bg-tea-paper rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-deep/15 flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[12px] font-semibold text-tea-ink-muted">
                  {selectedRecord.regionLabel}
                  {selectedRecord.plotName
                    ? ` · ${selectedRecord.plotName}`
                    : ""}{" "}
                  · {selectedRecord.timestamp}
                </div>
                <h3 className="text-[19px] font-extrabold text-tea-ink mt-0.5">
                  {selectedRecord.confirmedName} · 行动清单回看
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="关闭历史回看"
                className="w-9 h-9 rounded-full bg-tea-paper-warm text-tea-ink flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
              <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-tea-deep/12">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedRecord.image}
                    alt={selectedRecord.confirmedName}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-tea-deep/15"
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-tea-ink-muted">
                      距采茶时间：{selectedRecord.harvestLabel}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedRecord.visualTags.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-tea-bud text-tea-deep"
                        >
                          #{t}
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

              <div className="space-y-2">
                <div
                  className={`rounded-2xl p-3 border flex items-start gap-2 ${
                    selectedRecord.report.pesticideGuardrail.level === "danger"
                      ? "bg-crimson-alert-bg border-crimson-alert text-red-950"
                      : selectedRecord.report.pesticideGuardrail.level ===
                          "caution"
                        ? "bg-amber-alert-bg border-amber-alert text-amber-950"
                        : "bg-tea-bud border-tea-deep/25 text-tea-ink"
                  }`}
                >
                  {selectedRecord.report.pesticideGuardrail.level ===
                  "danger" ? (
                    <ShieldAlert className="w-5 h-5 text-crimson-alert shrink-0 mt-0.5" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-tea-deep shrink-0 mt-0.5" />
                  )}
                  <div className="text-[13px] leading-snug">
                    <div className="font-extrabold">
                      {selectedRecord.report.pesticideGuardrail.title}
                    </div>
                    <p className="font-medium mt-0.5">
                      {selectedRecord.report.pesticideGuardrail.message}
                    </p>
                  </div>
                </div>

                {selectedRecord.report.weatherGuardrail.level === "warning" && (
                  <div className="rounded-2xl p-3 border bg-amber-alert-bg border-amber-alert text-amber-950 flex items-start gap-2">
                    <CloudRain className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-[13px] leading-snug">
                      <div className="font-extrabold">
                        {selectedRecord.report.weatherGuardrail.title}
                      </div>
                      <p className="font-medium mt-0.5">
                        {selectedRecord.report.weatherGuardrail.message}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {selectedRecord.report.actionSteps.map((step) => (
                  <div
                    key={step.stepNumber}
                    className={`rounded-2xl p-3.5 border ${
                      step.isWarning
                        ? "bg-red-50/70 border-crimson-alert/35"
                        : "bg-white border-tea-deep/12"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`w-6 h-6 rounded-full text-[13px] font-extrabold flex items-center justify-center ${
                          step.isWarning
                            ? "bg-crimson-alert text-white"
                            : "bg-tea-deep text-white"
                        }`}
                      >
                        {step.stepNumber}
                      </span>
                      <span className="text-[12px] font-bold text-tea-deep">
                        {step.timingTag}
                      </span>
                    </div>
                    <div className="text-[15px] font-bold text-tea-ink">
                      {step.title}
                    </div>
                    <p className="text-[14px] text-tea-ink-muted mt-1 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-4 py-3 bg-white border-t border-tea-deep/10 flex gap-2.5 shrink-0">
              {selectedRecord.confirmedPestId && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedRecord.confirmedPestId!;
                    setSelectedRecord(null);
                    onOpenPestDetail(id);
                  }}
                  className="flex-1 min-h-[48px] rounded-2xl bg-tea-bud text-tea-deep font-bold text-[15px] flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>看病虫图鉴与视频</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="flex-1 min-h-[48px] rounded-2xl bg-tea-deep text-white font-bold text-[15px]"
              >
                关闭回看
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
