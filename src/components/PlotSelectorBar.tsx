"use client";

import React, { useState } from "react";
import {
  MapPinned,
  Plus,
  LocateFixed,
  Check,
  AlertCircle,
  X,
} from "lucide-react";
import { TeaPlot } from "@/types/tea";

interface PlotSelectorBarProps {
  plots: TeaPlot[];
  selectedPlot: TeaPlot;
  onSelectPlot: (plot: TeaPlot) => void;
  onAddPlot: (
    name: string,
    areaMu: string,
    isOrganicCertified?: boolean
  ) => void;
  exifMissingHint?: boolean;
  compact?: boolean;
}

export default function PlotSelectorBar({
  plots,
  selectedPlot,
  onSelectPlot,
  onAddPlot,
  exifMissingHint = false,
  compact = false,
}: PlotSelectorBarProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newIsOrganic, setNewIsOrganic] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locatedNotice, setLocatedNotice] = useState<string | null>(null);

  const handleLocateGps = () => {
    setLocating(true);
    setLocatedNotice(null);
    setTimeout(() => {
      setLocating(false);
      if (plots.length > 0) {
        onSelectPlot(plots[0]);
        setLocatedNotice(`已匹配当前附近片区：${plots[0].name}`);
        setTimeout(() => setLocatedNotice(null), 3000);
      }
    }, 550);
  };

  const handleSaveCustomPlot = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddPlot(trimmed, newArea.trim() || "5 亩", newIsOrganic);
    setNewName("");
    setNewArea("");
    setNewIsOrganic(false);
    setShowAddForm(false);
  };

  return (
    <div
      className={`rounded-2xl border ${
        exifMissingHint
          ? "bg-amber-alert-bg/65 border-amber-alert/45"
          : "bg-white border-tea-deep/15"
      } ${compact ? "p-3" : "p-3.5"} space-y-2.5 shadow-sm`}
    >
      {/* Top Row: Label + GPS Auto-Match Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPinned
            className={`w-4 h-4 shrink-0 ${
              exifMissingHint ? "text-amber-700" : "text-tea-deep"
            }`}
          />
          <span className="text-[13px] font-extrabold text-tea-ink truncate">
            {exifMissingHint
              ? "照片无 GPS 定位 · 请确认所在茶园片区"
              : "当前报告茶园片区"}
          </span>
        </div>

        <button
          type="button"
          onClick={handleLocateGps}
          disabled={locating}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tea-bud hover:bg-tea-bud-strong text-tea-deep text-[12px] font-bold shrink-0 active:scale-95 transition"
        >
          <LocateFixed
            className={`w-3.5 h-3.5 ${locating ? "animate-spin" : ""}`}
          />
          <span>{locating ? "定位中…" : "匹配当前位置"}</span>
        </button>
      </div>

      {/* EXIF Missing Explanation */}
      {exifMissingHint && (
        <div className="flex items-start gap-1.5 text-[12px] text-amber-950 bg-white/80 rounded-xl px-2.5 py-1.5">
          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
          <span>
            相册/微信原图常不含定位信息，已默认关联您常用片区，点下方标签即可一键切换。
          </span>
        </div>
      )}

      {locatedNotice && (
        <div className="text-[12px] font-bold text-tea-deep bg-tea-bud/80 px-2.5 py-1 rounded-lg">
          ✓ {locatedNotice}
        </div>
      )}

      {/* Plot Selection Chips */}
      <div className="flex flex-wrap gap-2">
        {plots.map((plot) => {
          const isSelected = plot.id === selectedPlot.id;
          return (
            <button
              key={plot.id}
              type="button"
              onClick={() => onSelectPlot(plot)}
              className={`px-3 py-1.5 rounded-xl text-[13px] font-bold border transition active:scale-95 flex items-center gap-1 ${
                isSelected
                  ? "bg-tea-deep text-white border-tea-deep shadow-sm"
                  : "bg-tea-paper text-tea-ink border-tea-deep/15 hover:border-tea-deep/40"
              }`}
            >
              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{plot.name}</span>
              <span
                className={`text-[11px] font-medium ${
                  isSelected ? "text-tea-bud" : "text-tea-ink-muted"
                }`}
              >
                ({plot.areaMu}
                {plot.isOrganicCertified ? " · 有机:有" : ""})
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="px-2.5 py-1.5 rounded-xl text-[13px] font-bold border border-dashed border-tea-deep/40 text-tea-deep hover:bg-tea-bud/60 flex items-center gap-1 transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>新增片区</span>
        </button>
      </div>

      {/* Inline Add Custom Tea Plot Form */}
      {showAddForm && (
        <div className="p-3 rounded-xl bg-tea-paper border border-tea-deep/20 space-y-2 animate-fade-slide-up">
          <div className="flex items-center justify-between text-[12px] font-bold text-tea-deep">
            <span>添加我的常用茶园片区（建好后每次一键点选）</span>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label="取消新增"
              className="text-tea-ink-muted"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="如：后山2号向阳坡"
              className="col-span-2 px-3 py-2 rounded-xl bg-white border border-tea-deep/20 text-[14px]"
            />
            <input
              type="text"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              placeholder="约 6 亩"
              className="col-span-1 px-3 py-2 rounded-xl bg-white border border-tea-deep/20 text-[14px]"
            />
          </div>
          <div className="flex items-center justify-between px-1 text-[12px] text-tea-ink">
            <span>有机茶园标识（仅做档案记录）：</span>
            <button
              type="button"
              onClick={() => setNewIsOrganic((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                newIsOrganic
                  ? "bg-tea-deep text-white"
                  : "bg-white border border-tea-deep/20 text-tea-ink-muted"
              }`}
            >
              有机：{newIsOrganic ? "有" : "无"}
            </button>
          </div>
          <button
            type="button"
            onClick={handleSaveCustomPlot}
            disabled={!newName.trim()}
            className="w-full py-2 rounded-xl bg-tea-deep disabled:bg-tea-deep/30 text-white font-bold text-[14px]"
          >
            保存并设为当前片区
          </button>
        </div>
      )}
    </div>
  );
}
