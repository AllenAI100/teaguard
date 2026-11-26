"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Search,
  Bug,
  Leaf,
  ChevronRight,
  ChevronLeft,
  GitBranch,
  Sparkles,
  X,
  PlayCircle,
  UserCheck,
  CalendarRange,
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

type FilterKey = "all" | "pest" | "disease" | "early-spring";
const PAGE_SIZE = 4;

export default function EncyclopediaTab({
  onSelectPest,
  onOpenPestById,
  onPlayVideo,
  onOpenConsult,
}: EncyclopediaTabProps) {
  const listTopRef = useRef<HTMLDivElement | null>(null);

  const [selectedSeason, setSelectedSeason] =
    useState<SeasonalSpotlight["seasonKey"]>("spring");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const activeSpotlight = useMemo(
    () =>
      SEASONAL_SPOTLIGHTS.find((s) => s.seasonKey === selectedSeason) ??
      SEASONAL_SPOTLIGHTS[0],
    [selectedSeason]
  );

  const featuredVideo = useMemo(
    () =>
      VIDEO_TUTORIAL_LIBRARY.find(
        (v) => v.id === activeSpotlight.featuredVideoId
      ) ?? VIDEO_TUTORIAL_LIBRARY[0],
    [activeSpotlight]
  );

  const counts = useMemo(() => {
    const pestCount = GUANGXI_PEST_KNOWLEDGE.filter(
      (i) => i.category === "pest"
    ).length;
    const diseaseCount = GUANGXI_PEST_KNOWLEDGE.filter(
      (i) => i.category === "disease"
    ).length;
    const earlySpringCount = GUANGXI_PEST_KNOWLEDGE.filter(
      (i) => i.earlySpringHigh
    ).length;
    return {
      all: GUANGXI_PEST_KNOWLEDGE.length,
      pest: pestCount,
      disease: diseaseCount,
      earlySpring: earlySpringCount,
    };
  }, []);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GUANGXI_PEST_KNOWLEDGE.filter((item) => {
      if (activeFilter === "pest" && item.category !== "pest") return false;
      if (activeFilter === "disease" && item.category !== "disease")
        return false;
      if (activeFilter === "early-spring" && !item.earlySpringHigh)
        return false;

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.alias && item.alias.toLowerCase().includes(q)) ||
        item.oneLineFeature.toLowerCase().includes(q) ||
        item.peakMonths.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, safePage]);

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setCurrentPage(clamped);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: `全部 (${counts.all})` },
    { key: "pest", label: `核心虫害 (${counts.pest})` },
    { key: "disease", label: `核心病害 (${counts.disease})` },
    { key: "early-spring", label: `早春高发 (${counts.earlySpring})` },
  ];

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
      {/* Header Row + Consistent Top-Right Expert Quick Entry */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-extrabold text-tea-ink font-serif">
            常见病虫案例图鉴
          </h2>
          <p className="text-[13px] text-tea-ink-muted mt-0.5">
            当季重点一目了然，看视频对照学防治
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            onOpenConsult({
              sourceLabel: "常见病虫页 · 顶部问专家",
            })
          }
          className="px-3 py-1.5 rounded-full bg-tea-bud hover:bg-tea-bud-strong text-tea-deep text-[12px] font-bold flex items-center gap-1 shrink-0 active:scale-95 transition border border-tea-deep/15"
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>问专家</span>
        </button>
      </div>

      {/* ==================== SEASONAL SPOTLIGHT & SHORT VIDEO BANNER ==================== */}
      <section className="rounded-3xl bg-gradient-to-br from-[#234A1E] via-tea-deep to-[#2E6028] text-white p-3.5 shadow-card space-y-3 overflow-hidden">
        {/* Season Switcher Pills */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[12px] font-bold text-tea-bud">
            <CalendarRange className="w-3.5 h-3.5 shrink-0" />
            <span>按季节看重点</span>
          </div>
          <div className="flex items-center gap-1">
            {SEASONAL_SPOTLIGHTS.map((s) => {
              const isSelected = s.seasonKey === selectedSeason;
              return (
                <button
                  key={s.seasonKey}
                  type="button"
                  onClick={() => setSelectedSeason(s.seasonKey)}
                  className={`px-2 py-1 rounded-full text-[11px] font-bold transition ${
                    isSelected
                      ? "bg-white text-tea-deep shadow-sm"
                      : "bg-white/15 text-tea-bud hover:bg-white/25"
                  }`}
                >
                  {s.seasonLabel.replace("高发", "").replace("清园", "清园")}
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Seasonal Video Card inside Banner */}
        <button
          type="button"
          onClick={() => onPlayVideo(featuredVideo)}
          className="w-full rounded-2xl bg-black/25 hover:bg-black/35 border border-white/15 p-2.5 flex items-center gap-3 text-left transition active:scale-[0.985]"
        >
          <div className="relative w-24 h-16 rounded-xl overflow-hidden shrink-0 bg-black border border-white/20">
            <img
              src={featuredVideo.poster}
              alt={featuredVideo.title}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
              <PlayCircle className="w-8 h-8 text-white drop-shadow" />
            </div>
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold">
              {featuredVideo.duration}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-300 text-amber-950">
                当季必看视频
              </span>
              <span className="text-[11px] text-tea-bud/90 truncate">
                {activeSpotlight.monthTag}
              </span>
            </div>
            <div className="text-[14px] font-bold text-white leading-snug mt-1 line-clamp-2">
              {featuredVideo.title}
            </div>
          </div>
        </button>

        {/* Seasonal Quick-Jump Key Pests */}
        <div className="space-y-1.5">
          <div className="text-[12px] text-tea-bud/90 leading-snug">
            <strong className="text-white">{activeSpotlight.headline}</strong>：
            {activeSpotlight.tip}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] text-tea-bud/80 font-semibold">
              直达高发案例：
            </span>
            {activeSpotlight.keyPests.map((kp) => (
              <button
                key={kp.id}
                type="button"
                onClick={() => onOpenPestById(kp.id)}
                className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[12px] font-bold active:scale-95 transition"
              >
                {kp.name} →
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search Bar & Filter Anchor */}
      <div ref={listTopRef} className="space-y-3 scroll-mt-4">
        <div className="relative">
          <Search className="w-5 h-5 text-tea-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="搜索病虫名或症状（如：白粉、焦边、粉虱…）"
            className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl bg-white border border-tea-deep/20 text-[15px] text-tea-ink placeholder:text-tea-ink-muted/70 shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
              }}
              aria-label="清空搜索"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-tea-paper-warm flex items-center justify-center text-tea-ink-muted"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {filterChips.map((chip) => {
            const isActive = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => {
                  setActiveFilter(chip.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-2 rounded-full text-[14px] font-bold whitespace-nowrap transition-all active:scale-95 shrink-0 ${
                  isActive
                    ? "bg-tea-deep text-white shadow-sm"
                    : "bg-white text-tea-ink-muted border border-tea-deep/15 hover:bg-tea-bud/60"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pest & Disease Paginated Cards List */}
      {filteredList.length === 0 ? (
        <div className="rounded-3xl bg-white border border-tea-deep/15 p-6 text-center space-y-3 shadow-sm">
          <Sparkles className="w-8 h-8 text-tea-bamboo mx-auto" />
          <div className="text-[17px] font-bold text-tea-ink">
            案例库里暂未搜到「{searchQuery}」
          </div>
          <p className="text-[14px] text-tea-ink-muted leading-relaxed">
            没关系！可直接把您搜的问题或病叶照片发给 AI 茶博士和广西农技专家，马上帮您看。
          </p>
          <button
            type="button"
            onClick={() =>
              onOpenConsult({
                sourceLabel: "常见病虫 · 未搜到转问专家",
                initialQuestion: `我在常见病虫里没找到「${searchQuery}」，请问茶园出现这个情况是什么原因，怎么处理？`,
              })
            }
            className="w-full py-3 rounded-2xl bg-tea-deep hover:bg-tea-deep-hover text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-95 transition"
          >
            <UserCheck className="w-5 h-5" />
            <span>带着这个问题直接问专家</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Page status micro-header */}
          <div className="flex items-center justify-between text-[12px] font-semibold text-tea-ink-muted px-1">
            <span>
              共 {filteredList.length} 个常见案例 · 当前第 {safePage} /{" "}
              {totalPages} 页
            </span>
            <span>每页展示 {PAGE_SIZE} 条</span>
          </div>

          {paginatedList.map((item) => {
            const firstRel = item.relations[0];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPest(item)}
                className="w-full rounded-2xl bg-white border border-tea-deep/12 hover:border-tea-deep/45 p-3.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.985] text-left flex items-start gap-3"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-tea-deep/15 mt-0.5"
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-xl flex flex-col items-center justify-center shrink-0 text-white shadow-sm mt-0.5"
                    style={{ backgroundColor: item.accentColor }}
                  >
                    {item.category === "pest" ? (
                      <Bug className="w-6 h-6" />
                    ) : (
                      <Leaf className="w-6 h-6" />
                    )}
                    <span className="text-[10px] font-bold mt-1 opacity-90">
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
                      {item.earlySpringHigh && (
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-crimson-alert-bg text-crimson-alert">
                          早春高发
                        </span>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-tea-bamboo shrink-0" />
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold px-2 py-0.5 rounded-md bg-tea-bud text-tea-deep">
                      高发期：{item.peakMonths}
                    </span>
                    <span className="text-[11px] font-semibold text-tea-ink-muted">
                      {item.category === "pest" ? "核心虫害" : "核心病害"}
                    </span>
                  </div>

                  <p className="text-[14px] text-tea-ink-muted mt-1.5 leading-snug line-clamp-2">
                    {item.oneLineFeature}
                  </p>

                  <div className="mt-2 flex items-center flex-wrap gap-1.5">
                    {firstRel && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-tea-deep bg-tea-paper-warm px-2 py-0.5 rounded-lg">
                        <GitBranch className="w-3 h-3 shrink-0" />
                        <span>
                          {firstRel.relationType}：{firstRel.targetName}
                        </span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-tea-bud/80 px-2 py-0.5 rounded-lg">
                      <PlayCircle className="w-3 h-3 shrink-0" />
                      <span>含实拍视频</span>
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Elderly-Friendly Pagination Controls */}
          <div className="pt-1 flex items-center justify-between gap-2 bg-white rounded-2xl p-2 border border-tea-deep/15 shadow-sm">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => handlePageChange(safePage - 1)}
              className="px-3 py-2 rounded-xl text-[14px] font-bold flex items-center gap-1 transition disabled:opacity-35 disabled:cursor-not-allowed bg-tea-paper hover:bg-tea-bud/70 text-tea-deep active:scale-95"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>上一页</span>
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (pageNum) => {
                  const isCurrent = pageNum === safePage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      aria-current={isCurrent ? "page" : undefined}
                      className={`w-9 h-9 rounded-xl text-[14px] font-extrabold transition ${
                        isCurrent
                          ? "bg-tea-deep text-white shadow-sm"
                          : "bg-tea-paper text-tea-ink-muted hover:bg-tea-bud/60"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                }
              )}
            </div>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => handlePageChange(safePage + 1)}
              className="px-3 py-2 rounded-xl text-[14px] font-bold flex items-center gap-1 transition disabled:opacity-35 disabled:cursor-not-allowed bg-tea-paper hover:bg-tea-bud/70 text-tea-deep active:scale-95"
            >
              <span>下一页</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
