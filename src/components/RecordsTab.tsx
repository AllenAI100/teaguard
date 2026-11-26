"use client";

import React, { useState } from "react";
import {
  MapPin,
  Clock,
  CheckCircle2,
  Circle,
  ShieldAlert,
  CloudRain,
  ShieldCheck,
  ChevronRight,
  X,
  BookOpen,
} from "lucide-react";
import { DiagnosisRecord } from "@/types/tea";
import SpeechPlayerButton from "@/components/SpeechPlayerButton";

interface RecordsTabProps {
  records: DiagnosisRecord[];
  onToggleAdopted: (recordId: string) => void;
  onOpenPestDetail: (pestId: string) => void;
  onStartNewDiagnosis: () => void;
}

export default function RecordsTab({
  records,
  onToggleAdopted,
  onOpenPestDetail,
  onStartNewDiagnosis,
}: RecordsTabProps) {
  const [selectedRecord, setSelectedRecord] = useState<DiagnosisRecord | null>(
    null
  );

  const interceptedCount = records.filter((r) =>
    r.guardrailTags.some((t) => t.tone === "danger")
  ).length;
  const adoptedCount = records.filter((r) => r.adopted).length;

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
      {/* Header & Stats Summary */}
      <div className="space-y-3">
        <div>
          <h2 className="text-[20px] font-extrabold text-tea-ink font-serif">
            我的问诊记录
          </h2>
          <p className="text-[13px] text-tea-ink-muted mt-0.5">
            按时间留存每次拍照结果、农残安全拦截与行动清单
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white border border-tea-deep/12 p-3 text-center shadow-sm">
            <div className="text-[22px] font-extrabold text-tea-deep leading-none">
              {records.length}
            </div>
            <div className="text-[12px] font-semibold text-tea-ink-muted mt-1">
              累计诊治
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
              {adoptedCount}
            </div>
            <div className="text-[12px] font-semibold text-tea-deep mt-1">
              已采纳执行
            </div>
          </div>
        </div>
      </div>

      {/* Records List */}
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

                  <div className="flex items-center gap-2 text-[12px] text-tea-ink-muted flex-wrap">
                    <span className="inline-flex items-center gap-0.5 font-semibold text-tea-deep">
                      <MapPin className="w-3.5 h-3.5" />
                      {rec.regionLabel}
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

              {/* Footer strip: Adoption status toggle + Quick view link */}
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
                  <span>{rec.adopted ? "已采纳执行" : "待跟进（点击标记已执行）"}</span>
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

      {/* History Detail Drawer */}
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
            {/* Header */}
            <div className="px-4 pt-4 pb-3 bg-white border-b border-tea-deep/15 flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="text-[12px] font-semibold text-tea-ink-muted">
                  {selectedRecord.regionLabel} · {selectedRecord.timestamp}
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

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 no-scrollbar">
              {/* Photo + Voice Button */}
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

              {/* Guardrail Recap */}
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

              {/* 1-2-3 Checklist */}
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

            {/* Footer */}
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
                  <span>查看病虫图谱</span>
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
