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
}: TopStatusBarProps) {
  const [regionOpen, setRegionOpen] = useState(false);
  const [weatherExpanded, setWeatherExpanded] = useState(false);

  const compactWeatherText = `${selectedRegion.weatherSummary} · ${selectedRegion.sprayAdvice}`;

  return (
    <header className="sticky top-0 z-30 bg-tea-paper border-b border-tea-ink/[0.08]">
      {/* Row 1: Brand mark + compact region & weather */}
      <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src="/images/teaguard_logo_framed_one_bud_one_leaf.jpg"
              alt="茶园卫士 TeaGuard"
              className="w-full h-full object-contain scale-[1.35] mix-blend-multiply"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <h1 className="text-[19px] font-bold tracking-tight text-tea-ink leading-none font-serif">
              茶园卫士
            </h1>
            <span
              className="inline-flex items-baseline gap-[1px] text-[12px] leading-none"
              aria-label="TeaGuard"
            >
              <span className="font-semibold text-tea-deep">Tea</span>
              <span className="font-normal text-tea-ink/50">Guard</span>
            </span>
          </div>
        </div>

        {/* Right: Region Switcher */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setRegionOpen((prev) => !prev);
              setWeatherExpanded(false);
            }}
            aria-label="切换茶产区"
            aria-expanded={regionOpen}
            className="h-8 flex items-center gap-1 px-2.5 rounded-full bg-white border border-tea-ink/12 text-[13px] font-medium text-tea-ink hover:border-tea-deep/40 active:scale-95 transition"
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
              <div className="absolute right-0 mt-1.5 w-60 rounded-[16px] bg-white border border-tea-ink/12 shadow-lg z-50 overflow-hidden animate-fade-slide-up">
                <div className="px-3.5 py-2 bg-tea-paper border-b border-tea-ink/[0.08] text-[12px] font-medium text-tea-ink-muted">
                  切换产区
                </div>
                <div className="p-1.5 space-y-0.5">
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
                        className={`w-full text-left px-3 py-2.5 rounded-[12px] flex items-center justify-between transition ${
                          isActive
                            ? "bg-tea-deep text-white"
                            : "hover:bg-tea-paper text-tea-ink"
                        }`}
                      >
                        <div>
                          <div className="text-[14px] font-semibold leading-snug">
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
                          className={`text-[12px] px-2 py-0.5 rounded-full font-medium ${
                            isActive
                              ? "bg-white/15 text-white"
                              : reg.rainAlert
                                ? "bg-amber-alert-bg text-amber-900"
                                : "bg-tea-bud text-tea-deep"
                          }`}
                        >
                          {reg.rainAlert ? "有雨" : "晴好"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Row 2: Crisp Single-line Agricultural Weather Strip */}
      <div className="px-4 pb-2.5">
        <button
          type="button"
          onClick={() => {
            setWeatherExpanded((prev) => !prev);
            setRegionOpen(false);
          }}
          aria-expanded={weatherExpanded}
          className={`w-full h-9 px-3 rounded-[12px] border flex items-center justify-between gap-2 transition active:scale-[0.99] ${
            selectedRegion.rainAlert
              ? "bg-amber-alert-bg/70 border-amber-alert/30 text-amber-950"
              : "bg-white border-tea-ink/10 text-tea-ink hover:border-tea-deep/30"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {weatherLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-tea-deep shrink-0" />
            ) : selectedRegion.rainAlert ? (
              <CloudRain className="w-4 h-4 text-amber-700 shrink-0" />
            ) : (
              <Sun className="w-4 h-4 text-tea-deep shrink-0" />
            )}
            <span className="text-[13px] font-semibold truncate tabular-nums">
              {compactWeatherText}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-[12px] text-tea-ink-muted tabular-nums">
            <span>降雨 {selectedRegion.rainfallProb}%</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                weatherExpanded ? "rotate-180" : ""
              }`}
            />
          </div>
        </button>
      </div>

      {/* Expandable 48h Weather Detail Panel */}
      {weatherExpanded && (
        <div className="px-4 pb-3 animate-fade-slide-up">
          <div className="p-3.5 rounded-[16px] bg-white border border-tea-ink/12 text-[13px] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-tea-ink">
                  {selectedRegion.countyName} · {selectedRegion.specialtyTea}
                </div>
                <div className="text-[12px] text-tea-ink-muted mt-0.5 tabular-nums">
                  {selectedRegion.weatherSource === "live"
                    ? `实况更新于 ${selectedRegion.weatherUpdatedAt || "刚刚"}`
                    : "产区气象基准数据"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWeatherExpanded(false)}
                className="text-[13px] font-medium text-tea-deep shrink-0"
              >
                收起
              </button>
            </div>

            <div className="grid grid-cols-3 divide-x divide-tea-ink/[0.08] py-2 border-y border-tea-ink/[0.08] tabular-nums">
              <div className="pr-2 flex items-center gap-1.5">
                <Thermometer className="w-4 h-4 text-tea-deep shrink-0" />
                <div>
                  <div className="text-[12px] text-tea-ink-muted">气温</div>
                  <div className="font-semibold text-[13px] text-tea-ink">
                    {selectedRegion.tempRange}
                  </div>
                </div>
              </div>
              <div className="px-2 flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-700 shrink-0" />
                <div>
                  <div className="text-[12px] text-tea-ink-muted">湿度</div>
                  <div className="font-semibold text-[13px] text-tea-ink">
                    {selectedRegion.humidity}
                  </div>
                </div>
              </div>
              <div className="pl-2 flex items-center gap-1.5">
                {selectedRegion.rainAlert ? (
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-tea-deep shrink-0" />
                )}
                <div>
                  <div className="text-[12px] text-tea-ink-muted">喷药</div>
                  <div className="font-semibold text-[13px] text-tea-ink">
                    {selectedRegion.sprayAdvice}
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[13px] text-tea-ink-muted leading-relaxed">
              {selectedRegion.weatherGuardrailText}
            </p>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              {onSimulateRainWeather && !selectedRegion.rainAlert ? (
                <button
                  type="button"
                  onClick={onSimulateRainWeather}
                  className="text-[12px] font-medium text-tea-ink-muted hover:text-tea-deep underline underline-offset-2 transition"
                >
                  切换模拟雨天态
                </button>
              ) : (
                <span className="text-[12px] text-tea-ink-muted">
                  未来 48 小时农事预报
                </span>
              )}

              {onRefreshWeather && (
                <button
                  type="button"
                  onClick={onRefreshWeather}
                  className="px-3 py-1.5 rounded-[10px] bg-tea-paper hover:bg-tea-bud text-tea-deep border border-tea-ink/10 text-[12px] font-semibold flex items-center gap-1 active:scale-95 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>刷新实况</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
