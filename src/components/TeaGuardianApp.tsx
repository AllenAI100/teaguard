"use client";

import React, { useEffect, useMemo, useState } from "react";
import { UserCheck } from "lucide-react";
import { GUANGXI_PEST_KNOWLEDGE, GUANGXI_REGIONS } from "@/data/guangxiData";
import {
  INITIAL_TEA_PLOTS,
  buildInitialMockExpertTickets,
} from "@/data/v2Data";
import { buildInitialMockRecords } from "@/lib/decisionEngine";
import {
  AiEngineStatus,
  ConsultContextPayload,
  DiagnosisRecord,
  ExpertConsultTicket,
  PestKnowledgeItem,
  RegionInfo,
  TabId,
  TeaPlot,
  VideoTutorial,
} from "@/types/tea";
import TopStatusBar from "@/components/TopStatusBar";
import BottomNav from "@/components/BottomNav";
import DiagnosisTab from "@/components/DiagnosisTab";
import EncyclopediaTab from "@/components/EncyclopediaTab";
import RecordsTab from "@/components/RecordsTab";
import PestDetailDrawer from "@/components/PestDetailDrawer";
import ExpertConsultDrawer from "@/components/ExpertConsultDrawer";
import VideoPlayerModal from "@/components/VideoPlayerModal";
import { unlockBrowserAudio } from "@/lib/ttsClient";

const RECORDS_STORAGE_KEY = "tea-guardian-records-v1";
const TICKETS_STORAGE_KEY = "tea-guardian-expert-tickets-v2";
const PLOTS_STORAGE_KEY = "tea-guardian-plots-v2";

export default function TeaGuardianApp() {
  const [activeTab, setActiveTab] = useState<TabId>("diagnosis");
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo>(
    GUANGXI_REGIONS[0]
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);

  // Tea plots per county + custom plots
  const [allPlots, setAllPlots] = useState<TeaPlot[]>(INITIAL_TEA_PLOTS);
  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    INITIAL_TEA_PLOTS[0].id
  );

  // Saved AI diagnosis records & Expert consultation tickets
  const [records, setRecords] = useState<DiagnosisRecord[]>(() =>
    buildInitialMockRecords(GUANGXI_REGIONS)
  );
  const [expertTickets, setExpertTickets] = useState<ExpertConsultTicket[]>(
    () => buildInitialMockExpertTickets()
  );

  // Shared modals / drawers
  const [activePestDrawer, setActivePestDrawer] =
    useState<PestKnowledgeItem | null>(null);
  const [preselectedPestForDiagnosis, setPreselectedPestForDiagnosis] =
    useState<PestKnowledgeItem | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);
  const [consultContext, setConsultContext] =
    useState<ConsultContextPayload | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoTutorial | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Hydrate persisted state from localStorage + fetch live AI status & county weather
  useEffect(() => {
    try {
      const rawRec = window.localStorage.getItem(RECORDS_STORAGE_KEY);
      if (rawRec) {
        const parsed = JSON.parse(rawRec) as DiagnosisRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) setRecords(parsed);
      }
      const rawTickets = window.localStorage.getItem(TICKETS_STORAGE_KEY);
      if (rawTickets) {
        const parsed = JSON.parse(rawTickets) as ExpertConsultTicket[];
        if (Array.isArray(parsed) && parsed.length > 0)
          setExpertTickets(parsed);
      }
      const rawPlots = window.localStorage.getItem(PLOTS_STORAGE_KEY);
      if (rawPlots) {
        const parsed = JSON.parse(rawPlots) as TeaPlot[];
        if (Array.isArray(parsed) && parsed.length > 0) setAllPlots(parsed);
      }
    } catch {
      // Ignore storage read issues
    }

    // Fetch backend VLM/RAG provider status
    fetch("/api/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ai) setAiStatus(data.ai as AiEngineStatus);
      })
      .catch(() => {});
  }, []);

  const fetchLiveWeather = async (regionId: string, silent = true) => {
    setWeatherLoading(true);
    try {
      const res = await fetch(
        `/api/weather?regionId=${encodeURIComponent(regionId)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        source: "live" | "fallback";
        updatedAt: string;
        region: RegionInfo;
      };
      if (data?.region) {
        setSelectedRegion((prev) =>
          prev.id === regionId
            ? {
                ...data.region,
                weatherSource: data.source,
                weatherUpdatedAt: data.updatedAt,
              }
            : prev
        );
        if (!silent) {
          showToast(
            data.source === "live"
              ? `已刷新 ${data.region.label} 实时气象`
              : "当前离线，已使用产区基准气象"
          );
        }
      }
    } catch {
      // Keep base region weather smoothly
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveWeather(selectedRegion.id, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegion.id]);

  const regionPlots = useMemo(() => {
    const list = allPlots.filter((p) => p.regionId === selectedRegion.id);
    return list.length > 0 ? list : [allPlots[0]];
  }, [allPlots, selectedRegion.id]);

  const selectedPlot = useMemo(() => {
    return (
      regionPlots.find((p) => p.id === selectedPlotId) ?? regionPlots[0]
    );
  }, [regionPlots, selectedPlotId]);

  const persistRecords = (next: DiagnosisRecord[]) => {
    setRecords(next);
    try {
      window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistTickets = (next: ExpertConsultTicket[]) => {
    setExpertTickets(next);
    try {
      window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistPlots = (next: TeaPlot[]) => {
    setAllPlots(next);
    try {
      window.localStorage.setItem(PLOTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleSelectRegion = (reg: RegionInfo) => {
    setSelectedRegion(reg);
    const firstPlot = allPlots.find((p) => p.regionId === reg.id);
    if (firstPlot) setSelectedPlotId(firstPlot.id);
    showToast(`已切换产区：${reg.label}`);
  };

  const handleAddPlot = (name: string, areaMu: string) => {
    const created: TeaPlot = {
      id: `plot-custom-${Date.now()}`,
      regionId: selectedRegion.id,
      name,
      areaMu,
      terrainNote: "茶农自定义常用片区",
      isCustom: true,
    };
    const updated = [created, ...allPlots];
    persistPlots(updated);
    setSelectedPlotId(created.id);
    showToast(`已新增片区「${name}」`);
  };

  const handleSaveRecord = (newRecord: DiagnosisRecord) => {
    const updated = [newRecord, ...records];
    persistRecords(updated);
    showToast("已自动存入「我的」");
  };

  const handleToggleAdopted = (recordId: string) => {
    const updated = records.map((r) =>
      r.id === recordId ? { ...r, adopted: !r.adopted } : r
    );
    persistRecords(updated);
  };

  const handleCreateExpertTicket = (ticket: ExpertConsultTicket) => {
    const updated = [ticket, ...expertTickets];
    persistTickets(updated);
    showToast(`已派单给 ${ticket.expertName}，可在「我的」查看进度`);
  };

  const handleSimulateExpertReply = (
    ticketId: string,
    reply: NonNullable<ExpertConsultTicket["expertReply"]>
  ) => {
    const updated = expertTickets.map((t) =>
      t.id === ticketId ? { ...t, status: "replied" as const, expertReply: reply } : t
    );
    persistTickets(updated);
    showToast("收到广西农技专家人工复核回复！");
  };

  const handleOpenConsult = (payload?: ConsultContextPayload) => {
    setConsultContext(payload ?? null);
    setConsultOpen(true);
  };

  const handleOpenVideo = (vid: VideoTutorial) => {
    unlockBrowserAudio();
    setActiveVideo(vid);
  };

  const handleOpenPestById = (pestId: string) => {
    const found = GUANGXI_PEST_KNOWLEDGE.find((p) => p.id === pestId);
    if (found) {
      setActivePestDrawer(found);
    }
  };

  const handleStartDiagnosisForPest = (pest: PestKnowledgeItem) => {
    setActivePestDrawer(null);
    setPreselectedPestForDiagnosis(pest);
    setActiveTab("diagnosis");
  };

  return (
    <div className="min-h-screen tea-desktop-bg flex items-start sm:items-center justify-center sm:py-6 sm:px-4">
      {/* Centered 430px Mobile-First Phone Viewport Container */}
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[844px] sm:max-h-[92vh] bg-tea-paper sm:rounded-[36px] sm:border-[6px] sm:border-[#2B362B]/90 sm:shadow-phone flex flex-col overflow-hidden relative">
        {/* Top Status Bar */}
        <TopStatusBar
          regions={GUANGXI_REGIONS}
          selectedRegion={selectedRegion}
          onSelectRegion={handleSelectRegion}
          weatherLoading={weatherLoading}
          onRefreshWeather={() => fetchLiveWeather(selectedRegion.id, false)}
          onSimulateRainWeather={() => {
            setSelectedRegion((prev) => ({
              ...prev,
              weatherSummary: "明日中雨",
              rainfallProb: 75,
              rainAlert: true,
              sprayAdvice: "不宜喷药",
              weatherCapsule: "明日中雨 · 降雨概率 75% · 不宜喷药",
              weatherGuardrailText: "未来 48 小时有中雨，今日严禁叶面喷雾",
              weatherSource: "fallback",
            }));
            showToast("已切换模拟中雨态，可体验气象护栏");
          }}
          aiStatus={aiStatus}
        />

        {/* Scrollable Main Content Viewport */}
        <main className="flex-1 overflow-y-auto no-scrollbar pb-24">
          {activeTab === "diagnosis" && (
            <DiagnosisTab
              region={selectedRegion}
              plots={regionPlots}
              selectedPlot={selectedPlot}
              onSelectPlot={(plot) => setSelectedPlotId(plot.id)}
              onAddPlot={handleAddPlot}
              onSaveRecord={handleSaveRecord}
              onOpenPestDetail={handleOpenPestById}
              onGoToRecords={() => setActiveTab("records")}
              onOpenConsult={handleOpenConsult}
              onPlayVideo={handleOpenVideo}
              preselectedPest={preselectedPestForDiagnosis}
              onConsumePreselectedPest={() =>
                setPreselectedPestForDiagnosis(null)
              }
            />
          )}

          {activeTab === "encyclopedia" && (
            <EncyclopediaTab
              onSelectPest={(pest) => setActivePestDrawer(pest)}
              onOpenPestById={handleOpenPestById}
              onPlayVideo={handleOpenVideo}
              onOpenConsult={handleOpenConsult}
            />
          )}

          {activeTab === "records" && (
            <RecordsTab
              records={records}
              expertTickets={expertTickets}
              onToggleAdopted={handleToggleAdopted}
              onOpenPestDetail={handleOpenPestById}
              onStartNewDiagnosis={() => setActiveTab("diagnosis")}
              onPlayVideo={handleOpenVideo}
              onOpenConsult={handleOpenConsult}
              onSimulateExpertReply={handleSimulateExpertReply}
            />
          )}
        </main>

        {/* Direct 1-Tap Bottom-Right Consult FAB */}
        <div className="pointer-events-none fixed sm:absolute right-4 bottom-[86px] z-20">
          <button
            type="button"
            onClick={() =>
              handleOpenConsult({
                sourceLabel:
                  activeTab === "diagnosis"
                    ? "茶园问诊"
                    : activeTab === "encyclopedia"
                      ? "常见病虫"
                      : "我的",
              })
            }
            aria-label="打开在线求助"
            className="pointer-events-auto relative w-[54px] h-[54px] rounded-full bg-tea-deep hover:bg-tea-deep-hover text-white shadow-float ring-2 ring-tea-paper flex flex-col items-center justify-center gap-0.5 active:scale-95 transition"
          >
            <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
            <UserCheck className="w-[19px] h-[19px] stroke-[2]" />
            <span className="text-[11px] font-semibold leading-none">
              求助
            </span>
          </button>
        </div>

        {/* Bottom Fixed Navigation Bar */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          recordCount={records.length + expertTickets.length}
        />

        {/* Toast Notification */}
        {toastMsg && (
          <div
            role="status"
            className="fixed sm:absolute bottom-36 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-tea-ink/92 text-white text-[14px] font-bold shadow-lg whitespace-nowrap animate-fade-slide-up"
          >
            {toastMsg}
          </div>
        )}
      </div>

      {/* Shared Pest Knowledge Detail Drawer (with Short Teaching Videos!) */}
      <PestDetailDrawer
        pest={activePestDrawer}
        onClose={() => setActivePestDrawer(null)}
        onSelectRelatedPest={(pestId) => handleOpenPestById(pestId)}
        onPlayVideo={handleOpenVideo}
        onStartDiagnosisForPest={handleStartDiagnosisForPest}
      />

      {/* Multimodal Online RAG + Human Expert Consultation Workbench */}
      <ExpertConsultDrawer
        open={consultOpen}
        onClose={() => setConsultOpen(false)}
        region={selectedRegion}
        plots={regionPlots}
        selectedPlot={selectedPlot}
        onSelectPlot={(plot) => setSelectedPlotId(plot.id)}
        onAddPlot={handleAddPlot}
        contextPayload={consultContext}
        onCreateExpertTicket={handleCreateExpertTicket}
        onSimulateExpertReply={handleSimulateExpertReply}
        onPlayVideo={handleOpenVideo}
        onOpenPestDetail={handleOpenPestById}
        onGoToRecords={() => setActiveTab("records")}
      />

      {/* Unified Elderly-Friendly Short Video Player Modal */}
      <VideoPlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        onOpenPestDetail={handleOpenPestById}
      />
    </div>
  );
}
