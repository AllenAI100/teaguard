"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Send,
  RefreshCw,
  FileCheck2,
  Archive,
  Undo2,
  MapPinned,
  Film,
  Sparkles,
} from "lucide-react";
import {
  AuthUserProfile,
  ExpertConsultTicket,
  KnowledgeCandidateItem,
} from "@/types/tea";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import { VIDEO_TUTORIAL_LIBRARY } from "@/data/v2Data";
import {
  fetchExpertWorkbenchData,
  reviewKnowledgeCandidate,
  submitExpertTicketReplyAndStageCandidate,
} from "@/lib/supabase/teaDbClient";

interface ExpertWorkbenchModalProps {
  open: boolean;
  currentUser: AuthUserProfile | null;
  onClose: () => void;
  onSwitchAccount: () => void;
  onToast: (msg: string) => void;
}

export default function ExpertWorkbenchModal({
  open,
  currentUser,
  onClose,
  onSwitchAccount,
  onToast,
}: ExpertWorkbenchModalProps) {
  const [tab, setTab] = useState<"tickets" | "candidates">("tickets");
  const [loading, setLoading] = useState(false);
  const [tickets, setTickets] = useState<ExpertConsultTicket[]>([]);
  const [candidates, setCandidates] = useState<KnowledgeCandidateItem[]>([]);

  // Active ticket reply form
  const [activeTicket, setActiveTicket] = useState<ExpertConsultTicket | null>(
    null
  );
  const [confirmedPestId, setConfirmedPestId] = useState<string>("leafhopper");
  const [conclusion, setConclusion] = useState("");
  const [adviceText, setAdviceText] = useState("");
  const [attachedVideoId, setAttachedVideoId] = useState<string>("");
  const [submittingReply, setSubmittingReply] = useState(false);

  // Active candidate review edit
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(
    null
  );
  const [editQ, setEditQ] = useState("");
  const [editA, setEditA] = useState("");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const canReplyTickets =
    currentUser?.role === "expert" ||
    currentUser?.role === "chief_reviewer" ||
    currentUser?.role === "admin";
  const canApproveKnowledge =
    currentUser?.role === "chief_reviewer" || currentUser?.role === "admin";

  const loadData = async () => {
    if (!canReplyTickets) return;
    setLoading(true);
    try {
      const res = await fetchExpertWorkbenchData();
      setTickets(res.tickets);
      setCandidates(res.candidates);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && canReplyTickets) {
      void loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentUser?.id, currentUser?.role]);

  if (!open) return null;

  const openReplyComposer = (t: ExpertConsultTicket) => {
    setActiveTicket(t);
    const defaultPest = t.aiTop1PestId || "leafhopper";
    setConfirmedPestId(defaultPest);
    const pestObj = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === defaultPest);
    setConclusion(
      `人工复核确诊：${pestObj ? pestObj.name : "茶园常见病虫"}危害`
    );
    setAdviceText(
      "已查看您上传的茶园实拍与气象条件。建议优先采取分批抢采或物理诱控，雨停叶干后再按安全间隔期选用合规生物制剂。"
    );
    setAttachedVideoId("vid-leafhopper-board");
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeTicket) return;
    if (!conclusion.trim() || !adviceText.trim()) return;

    setSubmittingReply(true);
    const res = await submitExpertTicketReplyAndStageCandidate({
      expertUserId: currentUser.id,
      expertName: currentUser.nickname,
      expertTitle: currentUser.expertTitle || "茶叶植保农技专家",
      ticket: activeTicket,
      confirmedPestId,
      diagnosisConclusion: conclusion.trim(),
      adviceText: adviceText.trim(),
      recommendedVideoId: attachedVideoId || undefined,
    });
    setSubmittingReply(false);

    if (!res.ok) {
      onToast(res.error || "提交回复失败");
      return;
    }

    onToast("已回复茶农，并自动写入「待审知识候选池」！");
    setActiveTicket(null);
    await loadData();
  };

  const handleReviewAction = async (
    cand: KnowledgeCandidateItem,
    decision: "publish" | "archive" | "unpublish"
  ) => {
    if (!currentUser) return;
    setReviewingId(cand.id);
    const isEditing = editingCandidateId === cand.id;
    const res = await reviewKnowledgeCandidate({
      reviewerId: currentUser.id,
      candidate: cand,
      decision,
      editedQuestion: isEditing ? editQ : undefined,
      editedAnswer: isEditing ? editA : undefined,
    });
    setReviewingId(null);

    if (!res.ok) {
      onToast(res.error || "操作失败");
      return;
    }

    setEditingCandidateId(null);
    onToast(
      decision === "publish"
        ? "已审核通过并正式发布至线上 RAG 知识库！"
        : decision === "unpublish"
          ? "已从线上 RAG 知识库撤回下架"
          : "已归档留存（不进入公共知识库）"
    );
    await loadData();
  };

  const pendingTicketCount = tickets.filter(
    (t) => t.status === "pending"
  ).length;
  const pendingCandCount = candidates.filter(
    (c) => c.reviewStatus === "pending_review"
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-slide-up">
      <div className="w-full max-w-[460px] h-[92vh] sm:h-[86vh] bg-tea-paper rounded-t-[28px] sm:rounded-[28px] border border-tea-deep/20 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 py-3.5 bg-tea-deep text-white flex items-center justify-between gap-2 shrink-0">
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-[17px] font-bold font-serif">
                农技专家与知识主审后台
              </h3>
              {currentUser && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20">
                  {currentUser.role === "chief_reviewer"
                    ? "主审专家"
                    : currentUser.role === "expert"
                      ? "接单专家"
                      : "农户视角"}
                </span>
              )}
            </div>
            <p className="text-[11px] text-tea-bud/90 mt-0.5">
              {currentUser
                ? `${currentUser.nickname} · 双层隔离：专家接单入候选池 → 主审复核入正式库`
                : "请使用专家账号登录"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSwitchAccount}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold"
            >
              切换账号
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭专家后台"
              className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!canReplyTickets ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-amber-600" />
            <div className="text-[17px] font-bold text-tea-ink">
              当前登录为茶农账号（{currentUser?.nickname || "未登录"}）
            </div>
            <p className="text-[13px] text-tea-ink-muted leading-relaxed">
              Supabase RLS 行级权限已生效：普通茶农账号无法读取全站工单或操作知识候选池。可点击下方切换为预设专家号体验闭环：
              <br />
              <strong>13900000001</strong>（接单专家）或{" "}
              <strong>13900000002</strong>（主审植保专家）
            </p>
            <button
              type="button"
              onClick={onSwitchAccount}
              className="px-5 py-2.5 rounded-2xl bg-tea-deep text-white font-bold text-[14px]"
            >
              切换专家账号登录
            </button>
          </div>
        ) : (
          <>
            {/* Sub-Tabs */}
            <div className="px-4 py-2.5 bg-white border-b border-tea-ink/[0.08] flex items-center justify-between gap-2 shrink-0">
              <div className="grid grid-cols-2 gap-1.5 flex-1 bg-tea-paper p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setTab("tickets")}
                  className={`py-1.5 rounded-lg text-[13px] font-bold transition ${
                    tab === "tickets"
                      ? "bg-white text-tea-deep shadow-xs"
                      : "text-tea-ink-muted"
                  }`}
                >
                  待办工单池 ({pendingTicketCount}/{tickets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("candidates")}
                  className={`py-1.5 rounded-lg text-[13px] font-bold transition ${
                    tab === "candidates"
                      ? "bg-white text-tea-deep shadow-xs"
                      : "text-tea-ink-muted"
                  }`}
                >
                  待审知识候选池 ({pendingCandCount})
                </button>
              </div>
              <button
                type="button"
                onClick={loadData}
                aria-label="刷新列表"
                className="w-9 h-9 rounded-xl bg-tea-paper flex items-center justify-center text-tea-deep"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tab === "tickets" ? (
                tickets.length === 0 ? (
                  <div className="rounded-2xl bg-white p-6 text-center text-[13px] text-tea-ink-muted border border-tea-ink/10">
                    暂无茶农提交专家工单。可先用茶农账号提交一单「转专家看图」再来接单体验！
                  </div>
                ) : (
                  tickets.map((t) => {
                    const isPending = t.status === "pending";
                    const isEditingThis = activeTicket?.id === t.id;
                    return (
                      <div
                        key={t.id}
                        className="rounded-2xl bg-white border border-tea-ink/12 p-3.5 space-y-2.5 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                isPending
                                  ? "bg-amber-alert-bg text-amber-900"
                                  : "bg-tea-bud text-tea-deep"
                              }`}
                            >
                              {isPending ? "待接单" : "已解答"}
                            </span>
                            {t.ticketNo && (
                              <span className="text-[11px] text-tea-ink-muted font-mono">
                                {t.ticketNo}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-tea-ink-muted tabular-nums">
                            {t.timestamp}
                          </span>
                        </div>

                        <div className="flex items-start gap-3">
                          {t.mediaImage && (
                            <img
                              src={t.mediaImage}
                              alt="茶农实拍"
                              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-tea-ink/10"
                            />
                          )}
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="text-[14px] font-bold text-tea-ink leading-snug">
                              {t.questionSummary}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-tea-ink-muted">
                              <span className="inline-flex items-center gap-0.5">
                                <MapPinned className="w-3 h-3 text-tea-deep" />
                                {t.regionLabel} · {t.plotName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-tea-paper text-tea-ink font-semibold">
                                有机：{t.isOrganicPlot ? "有" : "无"}
                              </span>
                              {t.harvestLabel && (
                                <span className="px-1.5 py-0.5 rounded bg-crimson-alert-bg text-crimson-alert font-semibold">
                                  采茶：{t.harvestLabel}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-tea-ink-muted">
                              气象快照：{t.weatherNote}
                            </div>
                          </div>
                        </div>

                        {t.expertReply && !isEditingThis && (
                          <div className="rounded-xl bg-tea-bud/55 p-2.5 text-[12px] text-tea-ink space-y-1">
                            <div className="font-bold text-tea-deep flex items-center justify-between">
                              <span>{t.expertReply.diagnosisConclusion}</span>
                              {t.isAiOverridden && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 font-bold">
                                  已推翻AI初诊·纠偏样本
                                </span>
                              )}
                            </div>
                            <p className="text-tea-ink-muted leading-relaxed">
                              {t.expertReply.adviceText}
                            </p>
                          </div>
                        )}

                        {isPending && !isEditingThis && (
                          <button
                            type="button"
                            onClick={() => openReplyComposer(t)}
                            className="w-full py-2 rounded-xl bg-tea-deep hover:bg-tea-deep-hover text-white text-[13px] font-bold flex items-center justify-center gap-1.5 transition"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>接单并出具人工复核意见</span>
                          </button>
                        )}

                        {isEditingThis && (
                          <form
                            onSubmit={handleSubmitReply}
                            className="pt-2 border-t border-tea-ink/10 space-y-2.5 animate-fade-slide-up"
                          >
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] font-bold text-tea-ink-muted mb-1">
                                  人工最终确诊对象
                                </label>
                                <select
                                  value={confirmedPestId}
                                  onChange={(e) => {
                                    const pid = e.target.value;
                                    setConfirmedPestId(pid);
                                    const p = GUANGXI_PEST_KNOWLEDGE.find(
                                      (x) => x.id === pid
                                    );
                                    if (p) {
                                      setConclusion(
                                        `人工复核确诊：${p.name}危害`
                                      );
                                    }
                                  }}
                                  className="w-full h-9 px-2.5 rounded-xl bg-tea-paper border border-tea-deep/20 text-[13px] font-semibold"
                                >
                                  {GUANGXI_PEST_KNOWLEDGE.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-tea-ink-muted mb-1">
                                  随单推送实操短视频
                                </label>
                                <select
                                  value={attachedVideoId}
                                  onChange={(e) =>
                                    setAttachedVideoId(e.target.value)
                                  }
                                  className="w-full h-9 px-2.5 rounded-xl bg-tea-paper border border-tea-deep/20 text-[12px] font-semibold"
                                >
                                  <option value="">不附带视频</option>
                                  {VIDEO_TUTORIAL_LIBRARY.map((v) => (
                                    <option key={v.id} value={v.id}>
                                      {v.title.slice(0, 14)}…
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={conclusion}
                              onChange={(e) => setConclusion(e.target.value)}
                              placeholder="一句话确诊结论"
                              className="w-full h-9 px-3 rounded-xl bg-tea-paper border border-tea-deep/20 text-[13px] font-semibold"
                            />

                            <textarea
                              rows={3}
                              value={adviceText}
                              onChange={(e) => setAdviceText(e.target.value)}
                              placeholder="填写大白话防治指导（将同步沉淀至待审知识候选池）…"
                              className="w-full p-2.5 rounded-xl bg-tea-paper border border-tea-deep/20 text-[13px] leading-relaxed"
                            />

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveTicket(null)}
                                className="px-3 py-2 rounded-xl bg-tea-paper text-tea-ink-muted text-[12px] font-bold"
                              >
                                取消
                              </button>
                              <button
                                type="submit"
                                disabled={submittingReply}
                                className="flex-1 py-2 rounded-xl bg-tea-deep text-white text-[13px] font-bold flex items-center justify-center gap-1.5"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>
                                  {submittingReply
                                    ? "提交中…"
                                    : "发送回复并送入待审候选池"}
                                </span>
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })
                )
              ) : candidates.length === 0 ? (
                <div className="rounded-2xl bg-white p-6 text-center text-[13px] text-tea-ink-muted border border-tea-ink/10">
                  待审知识候选池暂无条目。当接单专家回复茶农工单后，解答草稿会自动隔离进入此处等待主审专家复核。
                </div>
              ) : (
                candidates.map((c) => {
                  const isPending = c.reviewStatus === "pending_review";
                  const isPublished = c.reviewStatus === "published";
                  const isEditing = editingCandidateId === c.id;

                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl bg-white border border-tea-ink/12 p-3.5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              isPending
                                ? "bg-amber-alert-bg text-amber-900"
                                : isPublished
                                  ? "bg-tea-bud text-tea-deep"
                                  : "bg-tea-paper text-tea-ink-muted"
                            }`}
                          >
                            {isPending
                              ? "待主审复核"
                              : isPublished
                                ? "已发布入RAG库"
                                : "仅归档"}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-tea-paper text-tea-ink">
                            {c.candidateType === "vision_hard_case"
                              ? "视觉纠偏样本"
                              : "新增农技QA"}
                          </span>
                          {c.phiComplianceWarn && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-crimson-alert-bg text-crimson-alert">
                              含化药词·请核PHI
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-tea-ink-muted tabular-nums">
                          {c.ticketNo || c.createdAt}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editQ}
                            onChange={(e) => setEditQ(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-xl bg-tea-paper border border-tea-deep/25 text-[13px] font-bold"
                          />
                          <textarea
                            rows={3}
                            value={editA}
                            onChange={(e) => setEditA(e.target.value)}
                            className="w-full p-2.5 rounded-xl bg-tea-paper border border-tea-deep/25 text-[12px] leading-relaxed"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-[14px] font-bold text-tea-ink">
                            问：{c.draftQuestion}
                          </div>
                          <p className="text-[12px] text-tea-ink-muted leading-relaxed bg-tea-paper/70 p-2.5 rounded-xl">
                            答：{c.draftAnswer}
                          </p>
                        </div>
                      )}

                      {!canApproveKnowledge ? (
                        <div className="text-[11px] text-amber-900 bg-amber-alert-bg/60 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                          <span>
                            需「主审植保专家（13900000002）」权限方可发布入正式库
                          </span>
                          <button
                            type="button"
                            onClick={onSwitchAccount}
                            className="font-bold underline shrink-0 ml-2"
                          >
                            切主审号
                          </button>
                        </div>
                      ) : isPending ? (
                        <div className="flex items-center gap-2 pt-1">
                          {!isEditing ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCandidateId(c.id);
                                setEditQ(c.draftQuestion);
                                setEditA(c.draftAnswer);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-tea-paper text-tea-ink text-[12px] font-semibold"
                            >
                              润色修改
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setEditingCandidateId(null)}
                              className="px-2.5 py-1.5 rounded-xl bg-tea-paper text-tea-ink-muted text-[12px] font-semibold"
                            >
                              取消修改
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={reviewingId === c.id}
                            onClick={() => handleReviewAction(c, "archive")}
                            className="px-3 py-1.5 rounded-xl bg-tea-paper hover:bg-tea-paper-warm text-tea-ink-muted text-[12px] font-bold flex items-center gap-1"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>仅归档</span>
                          </button>
                          <button
                            type="button"
                            disabled={reviewingId === c.id}
                            onClick={() => handleReviewAction(c, "publish")}
                            className="flex-1 py-1.5 rounded-xl bg-tea-deep hover:bg-tea-deep-hover text-white text-[12px] font-bold flex items-center justify-center gap-1"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>
                              {reviewingId === c.id
                                ? "入库中…"
                                : "主审通过·发布入库"}
                            </span>
                          </button>
                        </div>
                      ) : isPublished ? (
                        <div className="flex items-center justify-between pt-1 text-[11px] text-tea-deep">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>已对全站 AI 茶博士 RAG 实时生效</span>
                          </span>
                          <button
                            type="button"
                            disabled={reviewingId === c.id}
                            onClick={() => handleReviewAction(c, "unpublish")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-crimson-alert-bg text-crimson-alert font-bold"
                          >
                            <Undo2 className="w-3 h-3" />
                            <span>一键撤回下架</span>
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] text-tea-ink-muted flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{c.reviewNote || "已归档，未写入公共知识库"}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
