"use client";

import React from "react";
import {
  X,
  Bug,
  Leaf,
  Calendar,
  MapPin,
  GitBranch,
  ArrowRight,
  ShieldCheck,
  Sprout,
  FlaskConical,
  AlertTriangle,
  PlayCircle,
  Film,
} from "lucide-react";
import { PestKnowledgeItem, VideoTutorial } from "@/types/tea";
import { getVideosForPest } from "@/data/v2Data";

interface PestDetailDrawerProps {
  pest: PestKnowledgeItem | null;
  onClose: () => void;
  onSelectRelatedPest: (pestId: string) => void;
  onPlayVideo: (video: VideoTutorial) => void;
  onStartDiagnosisForPest?: (pest: PestKnowledgeItem) => void;
}

export default function PestDetailDrawer({
  pest,
  onClose,
  onSelectRelatedPest,
  onPlayVideo,
  onStartDiagnosisForPest,
}: PestDetailDrawerProps) {
  if (!pest) return null;
  const videos = getVideosForPest(pest.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-slide-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${pest.name} 详情`}
    >
      <div
        className="w-full max-w-[430px] max-h-[88vh] bg-tea-paper rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Drawer Header */}
        <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-deep/15 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {pest.image ? (
              <img
                src={pest.image}
                alt={pest.name}
                className="w-14 h-14 rounded-2xl object-cover border border-tea-deep/15 shrink-0"
              />
            ) : (
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-sm"
                style={{ backgroundColor: pest.accentColor }}
              >
                {pest.category === "pest" ? (
                  <Bug className="w-7 h-7" />
                ) : (
                  <Leaf className="w-7 h-7" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-[20px] font-extrabold text-tea-ink leading-tight">
                  {pest.name}
                </h2>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    pest.category === "pest"
                      ? "bg-amber-alert-bg text-amber-900"
                      : "bg-tea-bud text-tea-deep"
                  }`}
                >
                  {pest.category === "pest" ? "核心虫害" : "核心病害"}
                </span>
                {pest.earlySpringHigh && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-crimson-alert-bg text-crimson-alert">
                    早春高发
                  </span>
                )}
              </div>
              {pest.alias && (
                <p className="text-[12px] text-tea-ink-muted mt-0.5 truncate">
                  俗称：{pest.alias}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭详情"
            className="w-9 h-9 rounded-full bg-tea-paper-warm hover:bg-tea-bud text-tea-ink flex items-center justify-center shrink-0 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 no-scrollbar">
          {/* Quick Metadata Pills */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white p-3 border border-tea-deep/10">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-tea-ink-muted">
                <Calendar className="w-3.5 h-3.5 text-tea-deep" />
                <span>广西高发月份</span>
              </div>
              <div className="text-[14px] font-bold text-tea-ink mt-1">
                {pest.peakMonths}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 border border-tea-deep/10">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-tea-ink-muted">
                <MapPin className="w-3.5 h-3.5 text-tea-deep" />
                <span>主要危害部位</span>
              </div>
              <div className="text-[14px] font-bold text-tea-ink mt-1">
                {pest.harmParts}
              </div>
            </div>
          </div>

          {/* 0. Short Teaching Videos Section (v0.2) */}
          {videos.length > 0 && (
            <section className="rounded-2xl bg-white p-4 border border-tea-deep/15 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-tea-ink flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-tea-deep" />
                  <span>实拍教学视频</span>
                </h3>
                <span className="text-[12px] font-semibold px-2 py-0.5 rounded-full bg-tea-bud text-tea-deep tabular-nums">
                  {videos.length} 条
                </span>
              </div>

              <div className="space-y-2.5">
                {videos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => onPlayVideo(vid)}
                    className="w-full rounded-2xl bg-tea-paper hover:bg-tea-bud/55 border border-tea-deep/15 p-2.5 flex items-center gap-3 text-left transition active:scale-[0.98]"
                  >
                    <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-black shrink-0 border border-tea-deep/10">
                      <img
                        src={vid.poster}
                        alt={vid.title}
                        className="w-full h-full object-cover opacity-85"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <PlayCircle className="w-8 h-8 text-white drop-shadow" />
                      </div>
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
                        {vid.duration}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-tea-bud text-tea-deep">
                          {vid.categoryLabel}
                        </span>
                        <span className="text-[11px] text-tea-ink-muted truncate">
                          {vid.speaker}
                        </span>
                      </div>
                      <div className="text-[14px] font-bold text-tea-ink mt-1 leading-snug line-clamp-2">
                        {vid.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 1. Field Typical Symptoms */}
          <section className="rounded-2xl bg-white p-4 border border-tea-deep/12 space-y-2.5">
            <h3 className="text-[16px] font-extrabold text-tea-ink flex items-center gap-1.5">
              <Sprout className="w-4 h-4 text-tea-deep" />
              <span>田间典型症状</span>
            </h3>
            <ul className="space-y-2">
              {pest.typicalSymptoms.map((symptom, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-[14px] text-tea-ink leading-relaxed"
                >
                  <span className="w-5 h-5 rounded-full bg-tea-bud text-tea-deep text-[12px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{symptom}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 2. Knowledge Graph Relations (易混淆鉴别 / 易诱发) */}
          <section className="rounded-2xl bg-white p-4 border border-tea-deep/12 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-tea-ink flex items-center gap-1.5">
                <GitBranch className="w-4 h-4 text-tea-deep" />
                <span>易混淆与关联鉴别</span>
              </h3>
              <span className="text-[12px] font-medium text-tea-deep bg-tea-bud px-2 py-0.5 rounded-md">
                点击可跳转
              </span>
            </div>

            <div className="space-y-2.5">
              {pest.relations.map((rel, idx) => {
                const isInduce = rel.relationType === "易诱发";
                const isCompanion = rel.relationType === "常伴发";
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-tea-paper p-3 border border-tea-deep/10 space-y-1.5"
                  >
                    <div className="flex items-center flex-wrap gap-1.5 text-[13px] font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-tea-deep/20 text-tea-ink">
                        {pest.name}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-tea-deep" />
                      <span
                        className={`px-2 py-0.5 rounded-md text-[12px] font-extrabold ${
                          isInduce
                            ? "bg-crimson-alert-bg text-crimson-alert"
                            : isCompanion
                              ? "bg-amber-alert-bg text-amber-900"
                              : "bg-tea-bud text-tea-deep"
                        }`}
                      >
                        {rel.relationType}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-tea-deep" />
                      {rel.targetId ? (
                        <button
                          type="button"
                          onClick={() => onSelectRelatedPest(rel.targetId!)}
                          className="px-2.5 py-0.5 rounded-md bg-tea-deep text-white hover:bg-tea-deep-hover transition active:scale-95 underline decoration-white/50 underline-offset-2"
                        >
                          {rel.targetName} →
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-tea-paper-warm text-tea-ink border border-tea-deep/15">
                          {rel.targetName}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-tea-ink-muted leading-relaxed">
                      {rel.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Layered Control Plan (物理农艺 / 生物制剂 / 化学药剂 + 安全间隔期) */}
          <section className="space-y-3">
            <h3 className="text-[16px] font-extrabold text-tea-ink px-1">
              防治方案分层（含安全间隔期）
            </h3>

            {/* Tier 1: Physical / Agronomic */}
            <div className="rounded-2xl bg-tea-bud/55 border border-tea-deep/25 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-tea-deep">
                  <ShieldCheck className="w-4 h-4" />
                  <span>① 物理 / 农艺防控（采茶期首选）</span>
                </div>
                <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-tea-deep text-white shrink-0">
                  安全间隔期 0天
                </span>
              </div>
              <ul className="space-y-1.5 text-[14px] text-tea-ink leading-relaxed list-disc pl-5">
                {pest.controlPlan.physicalAgronomic.methods.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
              <p className="text-[12px] font-semibold text-tea-deep bg-white/80 px-2.5 py-1.5 rounded-lg">
                要点：{pest.controlPlan.physicalAgronomic.note}
              </p>
            </div>

            {/* Tier 2: Biological Agents */}
            <div className="rounded-2xl bg-white border border-tea-deep/15 p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-tea-ink">
                <Leaf className="w-4 h-4 text-emerald-700" />
                <span>② 生物制剂（低毒环保）</span>
              </div>
              <div className="space-y-2">
                {pest.controlPlan.biological.map((agent, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-tea-paper p-2.5 border border-tea-deep/10 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="text-[14px] font-bold text-tea-ink">
                        {agent.name}
                      </div>
                      <p className="text-[13px] text-tea-ink-muted mt-0.5">
                        {agent.usage}
                      </p>
                    </div>
                    <span className="text-[12px] font-extrabold px-2 py-1 rounded-lg bg-tea-bud text-tea-deep shrink-0">
                      间隔期 {agent.phiDays}天
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tier 3: Chemical Pesticides with Strict PHI Badges */}
            <div className="rounded-2xl bg-white border-2 border-amber-alert/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-amber-950">
                  <FlaskConical className="w-4 h-4 text-amber-700" />
                  <span>③ 化学药剂（严守安全间隔期）</span>
                </div>
              </div>
              <div className="space-y-2">
                {pest.controlPlan.chemical.map((agent, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-red-50/60 p-3 border border-crimson-alert/25 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[14px] font-extrabold text-tea-ink">
                        {agent.name}
                      </div>
                      <span className="text-[12px] font-extrabold px-2.5 py-0.5 rounded-full bg-crimson-alert text-white shrink-0">
                        安全间隔期 {agent.phiDays}天
                      </span>
                    </div>
                    <p className="text-[13px] text-tea-ink-muted">
                      {agent.usage}
                    </p>
                    {agent.warning && (
                      <div className="flex items-center gap-1 text-[12px] font-bold text-crimson-alert">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{agent.warning}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Drawer Footer */}
        <div className="px-4 py-3 bg-white border-t border-tea-ink/[0.08] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-12 px-4 rounded-[14px] bg-white border border-tea-ink/12 hover:bg-tea-paper text-tea-ink font-semibold text-[14px] transition active:scale-[0.98] shrink-0"
          >
            返回
          </button>
          {onStartDiagnosisForPest && (
            <button
              type="button"
              onClick={() => onStartDiagnosisForPest(pest)}
              className="flex-1 h-12 px-4 rounded-[14px] bg-tea-deep hover:bg-tea-deep-hover text-white font-semibold text-[15px] flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>我家是这个 · 测算合规方案</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
