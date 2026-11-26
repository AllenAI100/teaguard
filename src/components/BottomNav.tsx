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
      className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-tea-deep/15 px-3 pt-2 pb-3 shadow-[0_-6px_20px_-8px_rgba(30,42,30,0.08)]"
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
              className={`relative flex flex-col items-center justify-center py-2 px-2 rounded-2xl transition-all active:scale-95 ${
                isActive
                  ? "bg-tea-bud text-tea-deep font-bold shadow-sm"
                  : "text-tea-ink-muted hover:bg-tea-paper font-medium"
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-6 h-6 transition-transform ${
                    isActive ? "scale-105 stroke-[2.3]" : "stroke-[1.9]"
                  }`}
                />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center ${
                      isActive
                        ? "bg-tea-deep text-white"
                        : "bg-tea-deep/85 text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[13px] mt-1 leading-none tracking-wide">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
