"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  CloudRain,
  Sun,
  MapPin,
  Droplets,
  Thermometer,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Cpu,
} from "lucide-react";
import { AiEngineStatus, RegionInfo } from "@/types/tea";

interface TopStatusBarProps {
  regions: RegionInfo[];
  selectedRegion: RegionInfo;
  onSelectRegion: (region: RegionInfo) => void;
  weatherLoading?: boolean;
  onRefreshWeather?: () => void;
  onSimulateRainWeather?: () => void;
  aiStatus?: AiEngineStatus | null;
}

export default function TopStatusBar({
  regions,
  selectedRegion,
  onSelectRegion,
  weatherLoading = false,
  onRefreshWeather,
  onSimulateRainWeather,
  aiStatus,
}: TopStatusBarProps) {
  const [regionOpen, setRegionOpen] = useState(false);
  const [weatherExpanded, setWeatherExpanded] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-tea-paper/92 backdrop-blur-xl border-b border-tea-deep/[0.08]">
      {/* Row 1: Subtle Neo-Chinese brand ribbon */}
      <div className="px-4 pt-3 pb-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/images/teaguard_logo_framed_one_bud_one_leaf.jpg"
              alt="茶园卫士 TeaGuard 一芽一叶双线盾牌 Logo"
              className="w-full h-full object-contain scale-[1.35] mix-blend-multiply"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <h1 className="text-[20px] font-bold tracking-tight text-tea-ink leading-none font-serif">
              茶园卫士
            </h1>
            <span className="text-[11px] font-semibold tracking-wider uppercase text-tea-deep/75">
              TeaGuard
            </span>
          </div>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-tea-bud/90 text-tea-deep">
          广西茶区 · 适老版
        </span>
      </div>

      {/* Row 2: Left County Dropdown + Right Real-time Weather Capsule */}
      <div className="px-4 pb-2.5 flex items-center justify-between gap-2">
        {/* Left: Guangxi Region Switcher */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setRegionOpen((prev) => !prev);
              setWeatherExpanded(false);
            }}
            aria-label="切换广西茶产区"
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white ring-1 ring-tea-deep/12 shadow-card text-[13px] font-semibold text-tea-ink hover:bg-tea-bud/50 active:scale-95 transition"
          >
            <MapPin className="w-3.5 h-3.5 text-tea-deep shrink-0" />
            <span>{selectedRegion.label}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-tea-ink-muted transition-transform ${
                regionOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {regionOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setRegionOpen(false)}
              />
              <div className="absolute left-0 mt-2 w-60 rounded-2xl bg-white border border-tea-deep/15 shadow-xl z-50 overflow-hidden animate-fade-slide-up">
                <div className="px-3.5 py-2 bg-tea-bud/60 border-b border-tea-deep/10 text-[12px] font-semibold text-tea-deep">
                  切换广西茶产区定位
                </div>
                <div className="p-1.5 space-y-1">
                  {regions.map((reg) => {
                    const isActive = reg.id === selectedRegion.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => {
                          onSelectRegion(reg);
                          setRegionOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between transition ${
                          isActive
                            ? "bg-tea-deep text-white"
                            : "hover:bg-tea-bud/60 text-tea-ink"
                        }`}
                      >
                        <div>
                          <div className="text-[15px] font-bold leading-snug">
                            {reg.label}
                          </div>
                          <div
                            className={`text-[12px] ${
                              isActive ? "text-tea-bud" : "text-tea-ink-muted"
                            }`}
                          >
                            {reg.specialtyTea}
                          </div>
                        </div>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                            isActive
                              ? "bg-white/20 text-white"
                              : reg.rainAlert
                                ? "bg-amber-alert-bg text-amber-800"
                                : "bg-tea-bud text-tea-deep"
                          }`}
                        >
                          {reg.rainAlert ? "有雨" : "多云"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right: Real-time Agricultural Weather Capsule */}
        <button
          type="button"
          onClick={() => {
            setWeatherExpanded((prev) => !prev);
            setRegionOpen(false);
          }}
          aria-expanded={weatherExpanded}
          className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-full flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            selectedRegion.rainAlert
              ? "bg-amber-alert-bg ring-1 ring-amber-alert/35 text-amber-950"
              : "bg-tea-bud/90 ring-1 ring-tea-deep/15 text-tea-deep"
          }`}
        >
          {weatherLoading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          ) : selectedRegion.rainAlert ? (
            <CloudRain className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-tea-deep shrink-0" />
          )}
          <span className="text-[12px] font-semibold truncate tabular-nums">
            {selectedRegion.weatherCapsule}
          </span>
          {selectedRegion.weatherSource === "live" && (
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse-soft"
              title="Open-Meteo 实时气象"
            />
          )}
        </button>
      </div>

      {/* Expandable 48h Weather Detail Card */}
      {weatherExpanded && (
        <div className="px-3.5 pb-3 animate-fade-slide-up">
          <div className="p-3 rounded-2xl bg-white border border-tea-deep/15 shadow-sm text-[13px] space-y-2.5">
            <div className="flex items-center justify-between text-tea-ink gap-2">
              <div className="min-w-0">
                <span className="font-bold">
                  {selectedRegion.countyName} · {selectedRegion.specialtyTea}
                </span>
                <div className="text-[11px] text-tea-ink-muted mt-0.5">
                  {selectedRegion.weatherSource === "live"
                    ? `Open-Meteo 实时气象 · 更新于 ${selectedRegion.weatherUpdatedAt || "刚刚"}`
                    : "产区演示气象数据（支持一键拉取实时预报）"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWeatherExpanded(false)}
                className="text-[12px] font-semibold text-tea-deep shrink-0"
              >
                收起
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-xl bg-tea-paper flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-tea-deep shrink-0" />
                <div>
                  <div className="text-[11px] text-tea-ink-muted">气温</div>
                  <div className="font-bold text-[12px]">
                    {selectedRegion.tempRange}
                  </div>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-tea-paper flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <div className="text-[11px] text-tea-ink-muted">湿度</div>
                  <div className="font-bold text-[12px]">
                    {selectedRegion.humidity}
                  </div>
                </div>
              </div>
              <div className="p-2 rounded-xl bg-tea-paper flex items-center gap-1.5">
                {selectedRegion.rainAlert ? (
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-tea-deep shrink-0" />
                )}
                <div>
                  <div className="text-[11px] text-tea-ink-muted">农事建议</div>
                  <div className="font-bold text-[12px]">
                    {selectedRegion.sprayAdvice}
                  </div>
                </div>
              </div>
            </div>
            <p className="text-[12px] text-tea-ink-muted leading-relaxed">
              {selectedRegion.weatherGuardrailText}
            </p>

            {/* Live Weather Refresh / Demo Rain Toggle + AI Engine Status */}
            <div className="pt-2 border-t border-tea-deep/10 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-tea-ink-muted">
                <Cpu className="w-3.5 h-3.5 text-tea-deep shrink-0" />
                <span>
                  AI 引擎：
                  <strong className="text-tea-deep">
                    {aiStatus?.configured
                      ? `${aiStatus.providerDisplayName} (在线)`
                      : "本地图谱 RAG（配 Key 启 VLM）"}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {onRefreshWeather && (
                  <button
                    type="button"
                    onClick={onRefreshWeather}
                    className="px-2 py-1 rounded-lg bg-tea-bud text-tea-deep text-[11px] font-bold flex items-center gap-1 active:scale-95 transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>刷新实况</span>
                  </button>
                )}
                {onSimulateRainWeather && !selectedRegion.rainAlert && (
                  <button
                    type="button"
                    onClick={onSimulateRainWeather}
                    className="px-2 py-1 rounded-lg bg-amber-alert-bg text-amber-900 text-[11px] font-bold active:scale-95 transition"
                  >
                    模拟中雨演示护栏
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
