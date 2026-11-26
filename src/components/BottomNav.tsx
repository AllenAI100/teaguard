"use client";

import React from "react";
import { ScanSearch, BookOpen, ClipboardList } from "lucide-react";
import { TabId } from "@/types/tea";

interface BottomNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  recordCount: number;
}

export default function BottomNav({
  activeTab,
  onTabChange,
  recordCount,
}: BottomNavProps) {
  const navItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    {
      id: "diagnosis",
      label: "茶园问诊",
      icon: ScanSearch,
    },
    {
      id: "encyclopedia",
      label: "常见病虫",
      icon: BookOpen,
    },
    {
      id: "records",
      label: "问诊记录",
      icon: ClipboardList,
      badge: recordCount,
    },
  ];

  return (
    <nav
      aria-label="主导航"
      className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-xl border-t border-tea-deep/[0.08] px-4 pt-2 pb-3 shadow-[0_-8px_24px_-12px_rgba(27,38,27,0.10)]"
    >
      <div className="grid grid-cols-3 gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? "page" : undefined}
              className="group flex flex-col items-center justify-center py-0.5 transition-all active:scale-95"
            >
              {/* Material Design 3 style active pill indicator behind icon */}
              <div
                className={`relative w-14 h-8 rounded-full flex items-center justify-center transition-all duration-200 ${
                  isActive
                    ? "bg-tea-bud text-tea-deep"
                    : "bg-transparent text-tea-ink-muted group-hover:bg-tea-paper"
                }`}
              >
                <Icon
                  className={`w-[22px] h-[22px] transition-transform ${
                    isActive ? "stroke-[2.3]" : "stroke-[1.85]"
                  }`}
                />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`absolute -top-0.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white ${
                      isActive
                        ? "bg-tea-deep text-white"
                        : "bg-tea-deep/85 text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[12px] mt-1 leading-none tracking-wide transition-colors ${
                  isActive
                    ? "font-bold text-tea-deep"
                    : "font-medium text-tea-ink-muted"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
