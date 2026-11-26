"use client";

import React, { useEffect, useState } from "react";
import { GUANGXI_PEST_KNOWLEDGE, GUANGXI_REGIONS } from "@/data/guangxiData";
import { buildInitialMockRecords } from "@/lib/decisionEngine";
import {
  DiagnosisRecord,
  PestKnowledgeItem,
  RegionInfo,
  TabId,
} from "@/types/tea";
import TopStatusBar from "@/components/TopStatusBar";
import BottomNav from "@/components/BottomNav";
import DiagnosisTab from "@/components/DiagnosisTab";
import EncyclopediaTab from "@/components/EncyclopediaTab";
import RecordsTab from "@/components/RecordsTab";
import PestDetailDrawer from "@/components/PestDetailDrawer";

const STORAGE_KEY = "tea-guardian-records-v1";

export default function TeaGuardianApp() {
  const [activeTab, setActiveTab] = useState<TabId>("diagnosis");
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo>(
    GUANGXI_REGIONS[0]
  );
  const [records, setRecords] = useState<DiagnosisRecord[]>(() =>
    buildInitialMockRecords(GUANGXI_REGIONS)
  );
  const [activePestDrawer, setActivePestDrawer] =
    useState<PestKnowledgeItem | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Hydrate user-saved records from localStorage if available
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DiagnosisRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecords(parsed);
        }
      }
    } catch {
      // Ignore storage read issues
    }
  }, []);

  const persistRecords = (next: DiagnosisRecord[]) => {
    setRecords(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleSaveRecord = (newRecord: DiagnosisRecord) => {
    const updated = [newRecord, ...records];
    persistRecords(updated);
    showToast("已保存至「问诊记录」");
  };

  const handleToggleAdopted = (recordId: string) => {
    const updated = records.map((r) =>
      r.id === recordId ? { ...r, adopted: !r.adopted } : r
    );
    persistRecords(updated);
  };

  const handleOpenPestById = (pestId: string) => {
    const found = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === pestId);
    if (found) {
      setActivePestDrawer(found);
    }
  };

  return (
    <div className="min-h-screen tea-desktop-bg flex items-start sm:items-center justify-center sm:py-6 sm:px-4">
      {/* Centered 430px Mobile-First Phone Viewport Container */}
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[844px] sm:max-h-[92vh] bg-tea-paper sm:rounded-[36px] sm:border-[6px] sm:border-[#2B362B]/90 sm:shadow-phone flex flex-col overflow-hidden relative">
        {/* Top Status Bar */}
        <TopStatusBar
          regions={GUANGXI_REGIONS}
          selectedRegion={selectedRegion}
          onSelectRegion={(reg) => {
            setSelectedRegion(reg);
            showToast(`已切换产区：${reg.label}`);
          }}
        />

        {/* Scrollable Main Content Viewport */}
        <main className="flex-1 overflow-y-auto no-scrollbar pb-4">
          {activeTab === "diagnosis" && (
            <DiagnosisTab
              region={selectedRegion}
              onSaveRecord={handleSaveRecord}
              onOpenPestDetail={handleOpenPestById}
              onGoToRecords={() => setActiveTab("records")}
            />
          )}

          {activeTab === "encyclopedia" && (
            <EncyclopediaTab
              onSelectPest={(pest) => setActivePestDrawer(pest)}
            />
          )}

          {activeTab === "records" && (
            <RecordsTab
              records={records}
              onToggleAdopted={handleToggleAdopted}
              onOpenPestDetail={handleOpenPestById}
              onStartNewDiagnosis={() => setActiveTab("diagnosis")}
            />
          )}
        </main>

        {/* Bottom Fixed Navigation Bar */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          recordCount={records.length}
        />

        {/* Toast Notification */}
        {toastMsg && (
          <div
            role="status"
            className="fixed sm:absolute bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-tea-ink/92 text-white text-[14px] font-bold shadow-lg whitespace-nowrap animate-fade-slide-up"
          >
            {toastMsg}
          </div>
        )}
      </div>

      {/* Shared Pest Knowledge Detail Drawer */}
      <PestDetailDrawer
        pest={activePestDrawer}
        onClose={() => setActivePestDrawer(null)}
        onSelectRelatedPest={(pestId) => handleOpenPestById(pestId)}
      />
    </div>
  );
}
