"use client";

import React, { useMemo, useState } from "react";
import {
  Search,
  Bug,
  Leaf,
  ChevronRight,
  GitBranch,
  Sparkles,
  X,
} from "lucide-react";
import { GUANGXI_PEST_KNOWLEDGE } from "@/data/guangxiData";
import { PestKnowledgeItem } from "@/types/tea";

interface EncyclopediaTabProps {
  onSelectPest: (pest: PestKnowledgeItem) => void;
}

type FilterKey = "all" | "pest" | "disease" | "early-spring";

export default function EncyclopediaTab({
  onSelectPest,
}: EncyclopediaTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");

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

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: `全部 (${counts.all})` },
    { key: "pest", label: `核心虫害 (${counts.pest})` },
    { key: "disease", label: `核心病害 (${counts.disease})` },
    { key: "early-spring", label: `早春高发 (${counts.earlySpring})` },
  ];

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-slide-up">
      {/* Header Intro */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-extrabold text-tea-ink font-serif">
            常见病虫案例图鉴
          </h2>
          <p className="text-[13px] text-tea-ink-muted mt-0.5">
            收录茶园常见 12 种虫害与病害，点开看图对照学防治
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-tea-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="搜索病虫名或症状（如：白粉、焦边、粉虱…）"
          className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl bg-white border border-tea-deep/20 text-[15px] text-tea-ink placeholder:text-tea-ink-muted/70 shadow-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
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
              onClick={() => setActiveFilter(chip.key)}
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

      {/* Quick Graph Highlight Callout */}
      <div className="rounded-2xl bg-tea-bud/65 border border-tea-deep/15 px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] text-tea-deep">
        <GitBranch className="w-4 h-4 shrink-0" />
        <span>
          <strong>图谱关联示例：</strong>点击卡片可查「黑刺粉虱 → 易诱发 →
          茶煤病」「茶饼病 ↔ 易混淆 ↔ 茶白星病」
        </span>
      </div>

      {/* Pest & Disease Cards List */}
      {filteredList.length === 0 ? (
        <div className="rounded-3xl bg-white border border-tea-deep/10 p-8 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-tea-bamboo mx-auto" />
          <div className="text-[16px] font-bold text-tea-ink">
            未找到匹配的病虫害
          </div>
          <p className="text-[13px] text-tea-ink-muted">
            试试搜索「叶蝉」「白粉」「黑煤」或切换上方分类标签
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredList.map((item) => {
            const firstRel = item.relations[0];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPest(item)}
                className="w-full rounded-2xl bg-white border border-tea-deep/12 hover:border-tea-deep/45 p-3.5 shadow-card hover:shadow-card-hover transition-all active:scale-[0.985] text-left flex items-start gap-3"
              >
                {/* Left Visual Badge or Photo */}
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

                {/* Right Text Body */}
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

                  {/* Guangxi Peak Months Tag */}
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                    <span className="text-[12px] font-bold px-2 py-0.5 rounded-md bg-tea-bud text-tea-deep">
                      高发期：{item.peakMonths}
                    </span>
                    <span className="text-[11px] font-semibold text-tea-ink-muted">
                      {item.category === "pest" ? "核心虫害" : "核心病害"}
                    </span>
                  </div>

                  {/* One-sentence feature */}
                  <p className="text-[14px] text-tea-ink-muted mt-1.5 leading-snug line-clamp-2">
                    {item.oneLineFeature}
                  </p>

                  {/* Mini Knowledge Graph Relation Preview */}
                  {firstRel && (
                    <div className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-tea-deep bg-tea-paper-warm px-2 py-0.5 rounded-lg">
                      <GitBranch className="w-3 h-3 shrink-0" />
                      <span>
                        {firstRel.relationType}：{firstRel.targetName}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
