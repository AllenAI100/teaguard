"use client";

import React, { useMemo, useState } from "react";
import {
  Bug,
  Leaf,
  ChevronRight,
  ChevronDown,
  GitBranch,
  PlayCircle,
  CalendarRange,
  Check,
} from "lucide-react";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import {
  SEASONAL_SPOTLIGHTS,
  SeasonalSpotlight,
  VIDEO_TUTORIAL_LIBRARY,
} from "@/data/v2Data";
import {
  ConsultContextPayload,
  PestKnowledgeItem,
  VideoTutorial,
} from "@/types/tea";

interface EncyclopediaTabProps {
  onSelectPest: (pest: PestKnowledgeItem) => void;
  onOpenPestById: (pestId: string) => void;
  onPlayVideo: (video: VideoTutorial) => void;
  onOpenConsult: (payload?: ConsultContextPayload) => void;
}

type SeasonSelectKey = SeasonalSpotlight["seasonKey"] | "all";

// Ordered seasonal pest IDs (most frequent key pests first for instant field comparison)
const SEASONAL_PEST_IDS: Record<SeasonalSpotlight["seasonKey"], string[]> = {
  spring: [
    "blister-blight",
    "leafhopper",
    "white-scab",
    "green-mirid-bug",
    "tea-geometrid",
    "tea-tussock-moth",
  ],
  summer: [
    "leafhopper",
    "tea-thrips",
    "anthracnose",
    "tea-leaf-beetle",
    "orange-mite",
    "spiny-whitefly",
  ],
  autumn: [
    "spiny-whitefly",
    "sooty-mold",
    "tea-geometrid",
    "leafhopper",
    "blister-blight",
    "orange-mite",
  ],
  winter: [
    "anthracnose",
    "orange-mite",
    "tea-tussock-moth",
    "sooty-mold",
    "spiny-whitefly",
  ],
};

// Secondary practical control video per season
const SEASONAL_SECONDARY_VIDEO_ID: Record<
  SeasonalSpotlight["seasonKey"],
  string
> = {
  spring: "vid-blister-safety",
  summer: "vid-leafhopper-board",
  autumn: "vid-leafhopper-board",
  winter: "vid-blister-safety",
};

function detectCurrentSeason(): SeasonalSpotlight["seasonKey"] {
  const m = new Date().getMonth() + 1;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter";
}

export default function EncyclopediaTab({
  onSelectPest,
  onPlayVideo,
}: EncyclopediaTabProps) {
  const currentCalendarSeason = useMemo(() => detectCurrentSeason(), []);

  const [selectedKey, setSelectedKey] =
    useState<SeasonSelectKey>(currentCalendarSeason);
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);

  const effectiveSeason: SeasonalSpotlight["seasonKey"] =
    selectedKey === "all" ? currentCalendarSeason : selectedKey;

  const activeSpotlight = useMemo(
    () =>
      SEASONAL_SPOTLIGHTS.find((s) => s.seasonKey === effectiveSeason) ??
      SEASONAL_SPOTLIGHTS[0],
    [effectiveSeason]
  );

  const featuredVideo = useMemo(
    () =>
      VIDEO_TUTORIAL_LIBRARY.find(
        (v) => v.id === activeSpotlight.featuredVideoId
      ) ?? VIDEO_TUTORIAL_LIBRARY[0],
    [activeSpotlight]
  );

  const secondaryVideo = useMemo(() => {
    const vidId = SEASONAL_SECONDARY_VIDEO_ID[effectiveSeason];
    const found = VIDEO_TUTORIAL_LIBRARY.find((v) => v.id === vidId);
    return found && found.id !== featuredVideo.id ? found : null;
  }, [effectiveSeason, featuredVideo]);

  const keyPestIdSet = useMemo(
    () => new Set(activeSpotlight.keyPests.map((kp) => kp.id)),
    [activeSpotlight]
  );

  const displayedList = useMemo(() => {
    if (selectedKey === "all") {
      return GUANGXI_PEST_KNOWLEDGE;
    }
    const ids = SEASONAL_PEST_IDS[selectedKey];
    return ids
      .map((id) => GUANGXI_PEST_KNOWLEDGE.find((item) => item.id === id))
      .filter((item): item is PestKnowledgeItem => Boolean(item));
  }, [selectedKey]);

  const currentButtonLabel =
    selectedKey === "all"
      ? "全年全部"
      : `${activeSpotlight.seasonLabel} (${activeSpotlight.monthTag.split(" · ")[0]})`;

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
      {/* 1. Header + Explicit Season Switcher Dropdown */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[21px] font-extrabold text-tea-ink font-serif leading-tight">
            常见病虫图鉴
          </h2>
          <p className="text-[13px] text-tea-ink-muted mt-0.5">
            {selectedKey === currentCalendarSeason
              ? "已按当前月份匹配高发病虫，直接看图对照"
              : selectedKey === "all"
                ? "正在浏览全年常见病虫案例"
                : `正在查看${activeSpotlight.seasonLabel}常见案例`}
          </p>
        </div>

        {/* Unmistakable Clickable Season Selector Pill */}
        <div className="relative shrink-0 mt-0.5">
          <button
            type="button"
            onClick={() => setSeasonMenuOpen((prev) => !prev)}
            aria-expanded={seasonMenuOpen}
            aria-label="切换查看季节"
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white ring-1 ring-tea-deep/20 shadow-card text-[13px] font-bold text-tea-deep hover:bg-tea-bud/50 active:scale-95 transition"
          >
            <CalendarRange className="w-3.5 h-3.5 shrink-0" />
            <span>{currentButtonLabel}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${
                seasonMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {seasonMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setSeasonMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-tea-deep/15 shadow-xl z-40 overflow-hidden animate-fade-slide-up">
                <div className="px-3.5 py-2 bg-tea-bud/60 border-b border-tea-deep/10 text-[12px] font-bold text-tea-deep">
                  切换查看不同季节
                </div>
                <div className="p-1.5 space-y-1">
                  {SEASONAL_SPOTLIGHTS.map((s) => {
                    const isSelected = s.seasonKey === selectedKey;
                    const isCurrentNow =
                      s.seasonKey === currentCalendarSeason;
                    return (
                      <button
                        key={s.seasonKey}
                        type="button"
                        onClick={() => {
                          setSelectedKey(s.seasonKey);
                          setSeasonMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between transition ${
                          isSelected
                            ? "bg-tea-deep text-white"
                            : "hover:bg-tea-bud/60 text-tea-ink"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[14px] font-bold">
                              {s.seasonLabel}
                            </span>
                            {isCurrentNow && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-tea-bud text-tea-deep"
                                }`}
                              >
                                当前时令
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              isSelected
                                ? "text-tea-bud"
                                : "text-tea-ink-muted"
                            }`}
                          >
                            {s.monthTag}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}

                  <div className="border-t border-tea-deep/10 my-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedKey("all");
                        setSeasonMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition ${
                        selectedKey === "all"
                          ? "bg-tea-deep text-white"
                          : "hover:bg-tea-bud/60 text-tea-ink"
                      }`}
                    >
                      <div>
                        <div className="text-[13px] font-bold">
                          查看全年全部案例 ({GUANGXI_PEST_KNOWLEDGE.length})
                        </div>
                        <div
                          className={`text-[11px] ${
                            selectedKey === "all"
                              ? "text-tea-bud"
                              : "text-tea-ink-muted"
                          }`}
                        >
                          跨季节完整病虫图鉴
                        </div>
                      </div>
                      {selectedKey === "all" && (
                        <Check className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 2. Top Area: Seasonal High-Incidence Pest & Disease Video Spotlight */}
      <section className="rounded-3xl bg-tea-deep text-white p-3.5 shadow-card space-y-2.5 overflow-hidden">
        {/* Main Featured Seasonal Video */}
        <button
          type="button"
          onClick={() => onPlayVideo(featuredVideo)}
          className="w-full text-left group space-y-2.5 block active:scale-[0.99] transition"
        >
          <div className="relative w-full h-40 rounded-2xl overflow-hidden bg-black/40 ring-1 ring-white/15">
            <img
              src={featuredVideo.poster}
              alt={featuredVideo.title}
              className="w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-amber-300 text-amber-950 text-[11px] font-extrabold shadow-sm">
              {activeSpotlight.seasonLabel} · 必看实拍视频
            </span>

            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-white/95 text-tea-deep flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <PlayCircle className="w-7 h-7" />
              </div>
            </div>

            <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
              <div className="text-[15px] font-bold text-white leading-snug line-clamp-2 drop-shadow-sm">
                {featuredVideo.title}
              </div>
              <span className="px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-bold tabular-nums shrink-0">
                {featuredVideo.duration}
              </span>
            </div>
          </div>

          <p className="text-[12px] text-tea-bud/95 leading-relaxed px-0.5">
            <strong className="text-white">当季提醒：</strong>
            {activeSpotlight.tip}
          </p>
        </button>

        {/* Secondary Seasonal Action Video Row */}
        {secondaryVideo && (
          <button
            type="button"
            onClick={() => onPlayVideo(secondaryVideo)}
            className="w-full pt-2.5 border-t border-white/15 flex items-center justify-between gap-2.5 text-left hover:opacity-95 active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2 min-w-0">
              <PlayCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-white/15 text-tea-bud shrink-0">
                配套实操
              </span>
              <span className="text-[13px] font-semibold text-white truncate">
                {secondaryVideo.title}
              </span>
            </div>
            <span className="text-[11px] text-tea-bud/85 font-semibold tabular-nums shrink-0">
              {secondaryVideo.duration} ›
            </span>
          </button>
        )}
      </section>

      {/* 3. Direct Visual Comparison Cards (No Search, No Pagination) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-[15px] font-extrabold text-tea-ink">
            {selectedKey === "all"
              ? `全年常见病虫（${displayedList.length} 种）`
              : `${activeSpotlight.seasonLabel}常见病虫（${displayedList.length} 种）`}
          </h3>
          <span className="text-[12px] text-tea-ink-muted">
            点卡片看防治方案
          </span>
        </div>

        {displayedList.map((item) => {
          const firstRel = item.relations[0];
          const isSeasonKey =
            selectedKey !== "all" && keyPestIdSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPest(item)}
              className="w-full rounded-2xl bg-white ring-1 ring-tea-deep/[0.08] hover:ring-tea-deep/35 p-3.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.985] text-left flex items-start gap-3"
            >
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-[70px] h-[70px] rounded-xl object-cover shrink-0 border border-tea-deep/15 mt-0.5"
                />
              ) : (
                <div
                  className="w-[70px] h-[70px] rounded-xl flex flex-col items-center justify-center shrink-0 text-white shadow-sm mt-0.5"
                  style={{ backgroundColor: item.accentColor }}
                >
                  {item.category === "pest" ? (
                    <Bug className="w-6 h-6" />
                  ) : (
                    <Leaf className="w-6 h-6" />
                  )}
                  <span className="text-[11px] font-bold mt-1 opacity-90">
                    {item.category === "pest" ? "虫害" : "病害"}
                  </span>
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[17px] font-extrabold text-tea-ink leading-tight">
                      {item.name}
                    </span>
                    {isSeasonKey && (
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-amber-alert-bg text-amber-900">
                        本季重点
                      </span>
                    )}
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-tea-bud text-tea-deep">
                      {item.category === "pest" ? "虫害" : "病害"}
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-tea-bamboo shrink-0" />
                </div>

                <p className="text-[14px] text-tea-ink-muted mt-1.5 leading-snug line-clamp-2">
                  {item.oneLineFeature}
                </p>

                <div className="mt-2 flex items-center flex-wrap gap-1.5">
                  <span className="text-[11px] font-semibold text-tea-ink-muted bg-tea-paper px-2 py-0.5 rounded-md">
                    高发：{item.peakMonths}
                  </span>
                  {firstRel && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-tea-deep bg-tea-paper-warm px-2 py-0.5 rounded-md">
                      <GitBranch className="w-3 h-3 shrink-0" />
                      <span>
                        {firstRel.relationType}：{firstRel.targetName}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}

        <p className="pt-1 pb-2 text-center text-[12px] text-tea-ink-muted">
          没看到和手里一样的症状？可点右下角「求助」拍张照问专家
        </p>
      </div>
    </div>
  );
}
