"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserCheck } from "lucide-react";
import { GUANGXI_PEST_KNOWLEDGE, GUANGXI_REGIONS } from "@/data/guangxiData";
import { INITIAL_TEA_PLOTS } from "@/data/v2Data";
import {
  AiEngineStatus,
  AuthUserProfile,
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
import AuthGateModal from "@/components/AuthGateModal";
import { unlockBrowserAudio } from "@/lib/ttsClient";

interface DemoStateGetResponse {
  ok: boolean;
  userId: string;
  plots: TeaPlot[];
  records: DiagnosisRecord[];
  tickets: ExpertConsultTicket[];
}

export default function TeaGuardianApp() {
  const [activeTab, setActiveTab] = useState<TabId>("diagnosis");
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo>(
    GUANGXI_REGIONS[0]
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);

  // Optional farmer account & local demo state loading
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const pendingAfterLoginRef = useRef<(() => void) | null>(null);
  const [stateLoading, setStateLoading] = useState(false);

  // Tea plots, diagnosis prescriptions & expert consult tickets
  const [allPlots, setAllPlots] = useState<TeaPlot[]>(INITIAL_TEA_PLOTS);
  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    INITIAL_TEA_PLOTS[0].id
  );
  const [records, setRecords] = useState<DiagnosisRecord[]>([]);
  const [expertTickets, setExpertTickets] = useState<ExpertConsultTicket[]>([]);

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

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const syncLocalDemoState = useCallback(
    async (silent = true) => {
      setStateLoading(true);
      try {
        const res = await fetch("/api/demo-state", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as DemoStateGetResponse;
        if (!data.ok) return;

        if (Array.isArray(data.plots) && data.plots.length > 0) {
          setAllPlots(data.plots);
          setSelectedPlotId((prev) =>
            data.plots.some((p) => p.id === prev) ? prev : data.plots[0].id
          );
        }
        setRecords(Array.isArray(data.records) ? data.records : []);
        setExpertTickets(Array.isArray(data.tickets) ? data.tickets : []);

        if (!silent) {
          showToast("已刷新本地农事档案与专家复核记录");
        }
      } catch {
        // Keep current in-memory state gracefully
      } finally {
        setStateLoading(false);
      }
    },
    [showToast]
  );

  // Initial mount: load session profile, local demo state & engine status
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user as AuthUserProfile);
        }
      })
      .catch(() => {})
      .finally(() => {
        void syncLocalDemoState(true);
      });

    fetch("/api/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ai) setAiStatus(data.ai as AiEngineStatus);
      })
      .catch(() => {});
  }, [syncLocalDemoState]);

  const handleAuthSuccess = async (user: AuthUserProfile) => {
    setCurrentUser(user);
    setAuthOpen(false);
    showToast(`欢迎您，${user.nickname}`);
    await syncLocalDemoState(true);

    const cb = pendingAfterLoginRef.current;
    pendingAfterLoginRef.current = null;
    if (cb) {
      setTimeout(() => cb(), 120);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/otp", { method: "DELETE" });
    setCurrentUser(null);
    await syncLocalDemoState(true);
    showToast("已切换回默认演示档案");
  };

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
              ? `已刷新 ${data.region.label} 实时天气`
              : "当前离线，已使用产区基准天气"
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

  const handleSelectRegion = (reg: RegionInfo) => {
    setSelectedRegion(reg);
    const firstPlot = allPlots.find((p) => p.regionId === reg.id);
    if (firstPlot) setSelectedPlotId(firstPlot.id);
    showToast(`已切换产区：${reg.label}`);
  };

  const handleAddPlot = async (
    name: string,
    areaMu: string,
    isOrganicCertified = false
  ) => {
    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_plot",
          regionId: selectedRegion.id,
          name,
          areaMu,
          isOrganicCertified,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok: boolean;
        plot?: TeaPlot;
        plots?: TeaPlot[];
      };
      if (data.ok && data.plot) {
        setAllPlots(data.plots ?? [data.plot, ...allPlots]);
        setSelectedPlotId(data.plot.id);
        showToast(
          `已保存茶园片区「${data.plot.name}」${isOrganicCertified ? "（有机认证）" : ""}`
        );
      }
    } catch {
      showToast("保存茶园片区失败，请稍后重试");
    }
  };

  const handleSaveRecord = async (newRecord: DiagnosisRecord) => {
    setRecords((prev) => {
      const exists = prev.some((r) => r.id === newRecord.id);
      return exists
        ? prev.map((r) => (r.id === newRecord.id ? newRecord : r))
        : [newRecord, ...prev];
    });

    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_record",
          record: newRecord,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok: boolean;
        record?: DiagnosisRecord;
        records?: DiagnosisRecord[];
      };
      if (data.ok && Array.isArray(data.records)) {
        setRecords(data.records);
      }
    } catch {
      // Keep optimistic state if offline
    }
  };

  const handleToggleAdopted = async (recordId: string) => {
    const target = records.find((r) => r.id === recordId);
    if (!target) return;
    const nextAdopted = !target.adopted;

    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, adopted: nextAdopted } : r))
    );

    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_adopted",
          recordId,
          adopted: nextAdopted,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok: boolean;
          records?: DiagnosisRecord[];
        };
        if (data.ok && Array.isArray(data.records)) {
          setRecords(data.records);
        }
      }
    } catch {
      // Keep optimistic toggle
    }
  };

  const handleCreateExpertTicket = async (
    ticket: ExpertConsultTicket
  ): Promise<ExpertConsultTicket> => {
    setExpertTickets((prev) => [ticket, ...prev]);

    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_ticket",
          ticket,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok: boolean;
          ticket?: ExpertConsultTicket;
          tickets?: ExpertConsultTicket[];
        };
        if (data.ok && data.ticket) {
          if (Array.isArray(data.tickets)) {
            setExpertTickets(data.tickets);
          } else {
            setExpertTickets((prev) =>
              prev.map((t) => (t.id === ticket.id ? data.ticket! : t))
            );
          }
          showToast(
            `求助单 ${data.ticket.ticketNo || ""} 已保存，可一键演示专家回复`
          );
          return data.ticket;
        }
      }
    } catch {
      // Fallback to local state
    }

    showToast(`已提交给 ${ticket.expertName}，可在「我的」查看进度`);
    return ticket;
  };

  const handleSimulateExpertReply = async (
    ticketId: string,
    preSyncedTicket?: ExpertConsultTicket
  ): Promise<ExpertConsultTicket | null> => {
    if (preSyncedTicket && preSyncedTicket.expertReply) {
      setExpertTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? preSyncedTicket : t))
      );
      showToast("专家复核意见已生成并保存至「我的」");
      return preSyncedTicket;
    }

    try {
      const res = await fetch("/api/demo-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "simulate_expert_reply",
          ticketId,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok: boolean;
          ticket?: ExpertConsultTicket;
          tickets?: ExpertConsultTicket[];
        };
        if (data.ok && data.ticket) {
          if (Array.isArray(data.tickets)) {
            setExpertTickets(data.tickets);
          } else {
            setExpertTickets((prev) =>
              prev.map((t) => (t.id === ticketId ? data.ticket! : t))
            );
          }
          showToast("专家复核意见已生成并保存至「我的」");
          return data.ticket;
        }
      }
    } catch {
      showToast("模拟专家回复失败，请稍后重试");
    }
    return null;
  };

  const handleOpenConsult = (payload?: ConsultContextPayload) => {
    setConsultContext(payload ? { ...payload } : null);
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
      {/* Centered 430px Mobile-First Viewport Container */}
      <div className="w-full max-w-[430px] min-h-screen sm:min-h-[844px] sm:max-h-[92vh] bg-tea-paper sm:rounded-[24px] sm:border sm:border-tea-ink/12 flex flex-col overflow-hidden relative">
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
            showToast("已切换模拟中雨天气，可体验降雨护栏");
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
              currentUser={currentUser}
              cloudLoading={stateLoading}
              onRequestLogin={() => {
                setAuthReason("绑定手机号后可按个人账号独立管理茶园片区与问诊档案");
                setAuthOpen(true);
              }}
              onLogout={handleLogout}
              onRefreshCloud={() => {
                void syncLocalDemoState(false);
              }}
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

        {/* Secondary Floating Consult Shortcut (White 1px border so it never competes with page's single bg-tea-deep CTA) */}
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
            aria-label="打开在线问专家"
            className="pointer-events-auto w-[54px] h-[54px] rounded-full bg-white hover:bg-tea-bud/60 text-tea-deep border border-tea-ink/15 flex flex-col items-center justify-center gap-0.5 active:scale-95 transition-[background-color,transform] duration-150 ease-out"
          >
            <UserCheck className="w-[19px] h-[19px] stroke-[2]" />
            <span className="text-[12px] font-medium leading-none">
              问专家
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
            className="fixed sm:absolute bottom-36 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-tea-ink text-white text-[14px] font-medium whitespace-nowrap animate-fade-slide-up"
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
        onPlayVideo={handleOpenVideo}
        onStartDiagnosisForPest={handleStartDiagnosisForPest}
      />

      {/* Online Agronomic Assistant & Expert Consultation Drawer */}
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

      {/* Short Video Player Modal */}
      <VideoPlayerModal
        video={activeVideo}
        onClose={() => setActiveVideo(null)}
        onOpenPestDetail={handleOpenPestById}
      />

      {/* Optional Phone Login Modal */}
      <AuthGateModal
        open={authOpen}
        reasonText={authReason}
        onClose={() => {
          setAuthOpen(false);
          pendingAfterLoginRef.current = null;
        }}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
