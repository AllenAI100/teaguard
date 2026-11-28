"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserCheck } from "lucide-react";
import { GUANGXI_PEST_KNOWLEDGE, GUANGXI_REGIONS } from "@/data/guangxiData";
import { INITIAL_TEA_PLOTS } from "@/data/v2Data";
import {
  AiEngineStatus,
  AuthUserProfile,
  ConsultContextPayload,
  ConsultMessage,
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
import ExpertWorkbenchModal from "@/components/ExpertWorkbenchModal";
import { unlockBrowserAudio } from "@/lib/ttsClient";
import {
  appendCloudConsultExchange,
  fetchUserCloudBundle,
  insertCloudDiagnosisSession,
  insertCloudExpertTicket,
  insertCloudTeaPlot,
  toggleCloudDiagnosisAdopted,
} from "@/lib/supabase/teaDbClient";

interface TeaGuardianAppProps {
  initialExpertWorkbenchOpen?: boolean;
}

const OFFLINE_CACHE_RECORDS_PREFIX = "teaguard-offline-records-";

export default function TeaGuardianApp({
  initialExpertWorkbenchOpen = false,
}: TeaGuardianAppProps) {
  const [activeTab, setActiveTab] = useState<TabId>("diagnosis");
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo>(
    GUANGXI_REGIONS[0]
  );
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState<AiEngineStatus | null>(null);

  // Authenticated User & Auth Gate State
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const pendingAfterLoginRef = useRef<(() => void) | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [expertWorkbenchOpen, setExpertWorkbenchOpen] = useState(
    initialExpertWorkbenchOpen
  );

  // Tea plots & user cloud data
  const [allPlots, setAllPlots] = useState<TeaPlot[]>(INITIAL_TEA_PLOTS);
  const [selectedPlotId, setSelectedPlotId] = useState<string>(
    INITIAL_TEA_PLOTS[0].id
  );
  const [records, setRecords] = useState<DiagnosisRecord[]>([]);
  const [expertTickets, setExpertTickets] = useState<ExpertConsultTicket[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);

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

  const syncUserCloudData = useCallback(
    async (user: AuthUserProfile, silent = true) => {
      setCloudLoading(true);
      try {
        const bundle = await fetchUserCloudBundle(user.id);
        if (bundle.plots.length > 0) {
          setAllPlots(bundle.plots);
          setSelectedPlotId((prev) =>
            bundle.plots.some((p) => p.id === prev) ? prev : bundle.plots[0].id
          );
        }
        setRecords(bundle.records);
        setExpertTickets(bundle.tickets);
        // Save read-only offline fallback copy of latest 20 prescriptions
        try {
          window.localStorage.setItem(
            `${OFFLINE_CACHE_RECORDS_PREFIX}${user.id}`,
            JSON.stringify(bundle.records.slice(0, 20))
          );
        } catch {
          // ignore storage quota
        }
        if (!silent) {
          showToast("已从云端同步最新问诊处方与专家回复");
        }
      } catch {
        // Offline read-only fallback
        try {
          const cached = window.localStorage.getItem(
            `${OFFLINE_CACHE_RECORDS_PREFIX}${user.id}`
          );
          if (cached) {
            setRecords(JSON.parse(cached) as DiagnosisRecord[]);
          }
        } catch {
          // ignore
        }
      } finally {
        setCloudLoading(false);
      }
    },
    [showToast]
  );

  // Initial mount: check authenticated session & AI engine status
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data?.user) {
          const u = data.user as AuthUserProfile;
          setCurrentUser(u);
          void syncUserCloudData(u, true);
        }
      })
      .catch(() => {});

    fetch("/api/status")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ai) setAiStatus(data.ai as AiEngineStatus);
      })
      .catch(() => {});
  }, [syncUserCloudData]);

  // Auth Gate helper: returns true immediately if logged in, otherwise opens AuthGateModal
  const requireAuth = useCallback(
    (reason: string, onAuthed?: () => void): boolean => {
      if (currentUser) return true;
      setAuthReason(reason);
      pendingAfterLoginRef.current = onAuthed ?? null;
      setAuthOpen(true);
      return false;
    },
    [currentUser]
  );

  const handleAuthSuccess = async (user: AuthUserProfile) => {
    setCurrentUser(user);
    setAuthOpen(false);
    showToast(`欢迎您，${user.nickname}`);
    await syncUserCloudData(user, true);

    const cb = pendingAfterLoginRef.current;
    pendingAfterLoginRef.current = null;
    if (cb) {
      setTimeout(() => cb(), 120);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/otp", { method: "DELETE" });
    setCurrentUser(null);
    setRecords([]);
    setExpertTickets([]);
    setAllPlots(INITIAL_TEA_PLOTS);
    setSelectedPlotId(INITIAL_TEA_PLOTS[0].id);
    setActiveConversationId(null);
    showToast("已退出当前账号");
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
    if (
      !requireAuth("新增并保存茶园片区档案需先完成手机号注册登录", () => {
        void handleAddPlot(name, areaMu, isOrganicCertified);
      })
    ) {
      return;
    }

    if (currentUser) {
      const cloudPlot = await insertCloudTeaPlot({
        userId: currentUser.id,
        regionId: selectedRegion.id,
        name,
        areaMu,
        isOrganicCertified,
      });
      if (cloudPlot) {
        setAllPlots((prev) => [cloudPlot, ...prev]);
        setSelectedPlotId(cloudPlot.id);
        showToast(
          `已云端建档片区「${name}」${isOrganicCertified ? "（有机:有）" : ""}`
        );
        return;
      }
    }
  };

  const handleSaveRecord = async (
    newRecord: DiagnosisRecord,
    meta?: {
      isStaticDemo?: boolean;
      voiceTranscript?: string;
      confidence?: number;
    }
  ) => {
    // Locked Rule #2: Static demo scenarios are免登录体验样板 and NEVER written to Supabase DB!
    if (meta?.isStaticDemo) {
      showToast("静态演示样板体验完成（真实拍照/语音问诊将自动入库归档）");
      return;
    }

    if (!currentUser) return;

    // Optimistic insert first, then replace with cloud UUID record
    setRecords((prev) => [newRecord, ...prev]);
    const saved = await insertCloudDiagnosisSession({
      userId: currentUser.id,
      plot: selectedPlot,
      region: selectedRegion,
      record: newRecord,
      voiceTranscript: meta?.voiceTranscript,
      confidence: meta?.confidence,
    });

    if (saved) {
      setRecords((prev) =>
        prev.map((r) => (r.id === newRecord.id ? saved : r))
      );
      showToast("农事处方已加密归档至云端「我的」");
    }
  };

  const handleToggleAdopted = async (recordId: string) => {
    const target = records.find((r) => r.id === recordId);
    if (!target) return;
    const nextAdopted = !target.adopted;
    setRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, adopted: nextAdopted } : r))
    );
    await toggleCloudDiagnosisAdopted(recordId, nextAdopted);
  };

  const handlePersistConsultExchange = async (
    farmerMsg: ConsultMessage,
    ragMsg: ConsultMessage
  ) => {
    if (!currentUser) return;
    const convId = await appendCloudConsultExchange({
      userId: currentUser.id,
      conversationId: activeConversationId,
      sourceLabel: consultContext?.sourceLabel || "在线求助",
      farmerMsg,
      ragMsg,
    });
    if (convId && convId !== activeConversationId) {
      setActiveConversationId(convId);
    }
  };

  const handleCreateExpertTicket = async (ticket: ExpertConsultTicket) => {
    if (!currentUser) return;

    setExpertTickets((prev) => [ticket, ...prev]);
    const cloudTicket = await insertCloudExpertTicket({
      userId: currentUser.id,
      plot: selectedPlot,
      ticket,
      conversationId: activeConversationId,
    });

    if (cloudTicket) {
      setExpertTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? cloudTicket : t))
      );
      showToast(
        `已提交云端工单 ${cloudTicket.ticketNo || ""}，可在「我的」跟踪专家回复`
      );
    } else {
      showToast(`已派单给 ${ticket.expertName}，可在「我的」查看进度`);
    }
  };

  const handleSimulateExpertReply = (
    ticketId: string,
    reply: NonNullable<ExpertConsultTicket["expertReply"]>
  ) => {
    setExpertTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId ? { ...t, status: "replied", expertReply: reply } : t
      )
    );
    showToast("已演示专家复核效果（正式工单可在专家后台真实回复）");
  };

  const handleOpenConsult = (payload?: ConsultContextPayload) => {
    if (
      !requireAuth(
        "使用「在线求助」向 AI 茶博士提问或提交农技专家看图，需先完成手机号注册登录",
        () => {
          setConsultContext(payload ?? null);
          setConsultOpen(true);
        }
      )
    ) {
      return;
    }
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
              requireAuth={requireAuth}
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
              cloudLoading={cloudLoading}
              onRequestLogin={() => {
                setAuthReason(
                  "登录后即可同步查看您的专属农事处方、茶园片区与农技专家人工复核记录"
                );
                setAuthOpen(true);
              }}
              onLogout={handleLogout}
              onRefreshCloud={() => {
                if (currentUser) void syncUserCloudData(currentUser, false);
              }}
              onOpenExpertWorkbench={() => {
                if (!currentUser) {
                  setAuthReason(
                    "请使用农技接单专家号（13900000001）或主审植保专家号（13900000002）登录进入专家后台"
                  );
                  pendingAfterLoginRef.current = () =>
                    setExpertWorkbenchOpen(true);
                  setAuthOpen(true);
                  return;
                }
                setExpertWorkbenchOpen(true);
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
          recordCount={
            currentUser ? records.length + expertTickets.length : 0
          }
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

      {/* Shared Pest Knowledge Detail Drawer */}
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
        onPersistExchange={handlePersistConsultExchange}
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

      {/* P0 Strong Registration/Login Interception Modal */}
      <AuthGateModal
        open={authOpen}
        reasonText={authReason}
        onClose={() => {
          setAuthOpen(false);
          pendingAfterLoginRef.current = null;
        }}
        onSuccess={handleAuthSuccess}
      />

      {/* Expert Ticket Reply & Knowledge Candidates Review Workbench */}
      <ExpertWorkbenchModal
        open={expertWorkbenchOpen}
        currentUser={currentUser}
        onClose={() => setExpertWorkbenchOpen(false)}
        onSwitchAccount={() => {
          setAuthReason("切换登录账号（支持茶农号 / 接单专家号 / 主审专家号）");
          pendingAfterLoginRef.current = () => setExpertWorkbenchOpen(true);
          setAuthOpen(true);
        }}
        onToast={showToast}
      />
    </div>
  );
}
