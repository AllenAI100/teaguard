import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  ConsultMessage,
  DecisionReport,
  DiagnosisRecord,
  ExpertConsultTicket,
  KnowledgeCandidateItem,
  RegionInfo,
  TeaPlot,
} from "@/types/tea";

function formatShortTimestamp(iso?: string | null): string {
  if (!iso) return "刚刚";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "刚刚";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}-${dd} ${hh}:${min}`;
}

export async function uploadPrivateUserMedia(params: {
  userId: string;
  dataUrlOrBlob: string | Blob;
  mediaType: "image" | "video" | "audio";
  ext?: string;
}): Promise<{ mediaId?: string; signedUrl?: string }> {
  if (!isSupabaseConfigured()) return {};
  const supabase = createSupabaseBrowserClient();

  let blob: Blob;
  if (typeof params.dataUrlOrBlob === "string") {
    if (!params.dataUrlOrBlob.startsWith("data:")) {
      return { signedUrl: params.dataUrlOrBlob };
    }
    const res = await fetch(params.dataUrlOrBlob);
    blob = await res.blob();
  } else {
    blob = params.dataUrlOrBlob;
  }

  const ext =
    params.ext ||
    (params.mediaType === "image"
      ? "jpg"
      : params.mediaType === "video"
        ? "mp4"
        : "webm");
  const storageKey = `${params.userId}/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from("private-user")
    .upload(storageKey, blob, { upsert: false });

  if (upErr) {
    console.warn("[Storage] Upload failed:", upErr.message);
    return {};
  }

  // Create 7-day signed URL for convenient viewing by farmer & expert
  const { data: signed } = await supabase.storage
    .from("private-user")
    .createSignedUrl(storageKey, 7 * 24 * 3600);

  const { data: row } = await supabase
    .from("media_assets")
    .insert({
      uploader_id: params.userId,
      bucket_scope: "private_user",
      media_type: params.mediaType,
      storage_key: storageKey,
      public_url: signed?.signedUrl ?? null,
    })
    .select("id")
    .single();

  return {
    mediaId: row?.id,
    signedUrl: signed?.signedUrl,
  };
}

export async function fetchUserCloudBundle(userId: string): Promise<{
  plots: TeaPlot[];
  records: DiagnosisRecord[];
  tickets: ExpertConsultTicket[];
}> {
  const supabase = createSupabaseBrowserClient();

  const [plotsRes, sessionsRes, ticketsRes] = await Promise.all([
    supabase
      .from("tea_plots")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("diagnosis_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("expert_tickets")
      .select("*")
      .eq("farmer_id", userId)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const plots: TeaPlot[] = (plotsRes.data ?? []).map((p) => ({
    id: p.id,
    regionId: p.region_code,
    name: p.name,
    areaMu: p.area_mu || "5 亩",
    terrainNote: p.terrain_note || "常驻茶园片区",
    isOrganicCertified: Boolean(p.is_organic_certified),
  }));

  const records: DiagnosisRecord[] = (sessionsRes.data ?? []).map((s) => ({
    id: s.id,
    timestamp: formatShortTimestamp(s.created_at),
    regionLabel:
      (s.env_snapshot as { regionLabel?: string })?.regionLabel || "广西茶区",
    plotName: s.plot_name || undefined,
    image: s.primary_image_url || "/images/tea_leafhopper_damage.jpg",
    confirmedName: s.confirmed_name,
    confirmedPestId: s.confirmed_pest_id || undefined,
    harvestLabel: s.harvest_label || "未填写",
    visualTags:
      (s.ai_vision_output as { visualTags?: string[] })?.visualTags ?? [],
    guardrailTags:
      (s.guardrail_tags as DiagnosisRecord["guardrailTags"]) ?? [],
    adopted: Boolean(s.is_adopted),
    report: s.report_snapshot as DecisionReport,
  }));

  const tickets: ExpertConsultTicket[] = (ticketsRes.data ?? []).map(
    mapTicketRowToClient
  );

  return { plots, records, tickets };
}

export function mapTicketRowToClient(t: Record<string, unknown>): ExpertConsultTicket {
  const status = (t.status as "pending" | "replied" | "closed") || "pending";
  return {
    id: String(t.id),
    ticketNo: (t.ticket_no as string) || undefined,
    timestamp: formatShortTimestamp(t.created_at as string),
    regionLabel: String(t.region_label || ""),
    plotName: String(t.plot_name || ""),
    isOrganicPlot: Boolean(t.is_organic_plot),
    status,
    expertName: String(t.expert_name || "待分配农技专家"),
    expertTitle: String(t.expert_title || "茶叶植保专家组"),
    questionSummary: String(t.question_text || ""),
    harvestLabel: (t.harvest_label as string) || undefined,
    weatherNote: String(t.weather_note || ""),
    mediaImage: (t.media_image_url as string) || undefined,
    mediaVideoUrl: (t.media_video_url as string) || undefined,
    aiTop1PestId: (t.ai_top1_pest_id as string) || undefined,
    aiVisualTags: (t.ai_visual_tags as string[]) || [],
    expertPestId: (t.expert_pest_id as string) || undefined,
    isAiOverridden: Boolean(t.is_ai_overridden),
    expertReply:
      status !== "pending" && t.reply_text
        ? {
            repliedAt: formatShortTimestamp(t.replied_at as string),
            diagnosisConclusion: String(
              t.diagnosis_conclusion || "专家人工复核意见"
            ),
            adviceText: String(t.reply_text),
            recommendedVideoId: (t.attached_video_id as string) || undefined,
            speechScript: String(t.speech_script || t.reply_text),
          }
        : undefined,
  };
}

export async function insertCloudTeaPlot(params: {
  userId: string;
  regionId: string;
  name: string;
  areaMu: string;
  isOrganicCertified: boolean;
}): Promise<TeaPlot | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("tea_plots")
    .insert({
      user_id: params.userId,
      region_code: params.regionId,
      name: params.name,
      area_mu: params.areaMu,
      terrain_note: params.isOrganicCertified
        ? "有机茶园建档片区"
        : "茶农自定义常用片区",
      is_organic_certified: params.isOrganicCertified,
      is_default: false,
    })
    .select("*")
    .single();

  if (error || !data) return null;
  return {
    id: data.id,
    regionId: data.region_code,
    name: data.name,
    areaMu: data.area_mu || params.areaMu,
    terrainNote: data.terrain_note || "茶农自定义常用片区",
    isCustom: true,
    isOrganicCertified: Boolean(data.is_organic_certified),
  };
}

export async function insertCloudDiagnosisSession(params: {
  userId: string;
  plot: TeaPlot;
  region: RegionInfo;
  record: DiagnosisRecord;
  voiceTranscript?: string;
  confidence?: number;
}): Promise<DiagnosisRecord | null> {
  const supabase = createSupabaseBrowserClient();

  let cloudImageUrl = params.record.image;
  const mediaIds: string[] = [];
  if (cloudImageUrl && cloudImageUrl.startsWith("data:")) {
    const up = await uploadPrivateUserMedia({
      userId: params.userId,
      dataUrlOrBlob: cloudImageUrl,
      mediaType: "image",
    });
    if (up.signedUrl) cloudImageUrl = up.signedUrl;
    if (up.mediaId) mediaIds.push(up.mediaId);
  }

  const validPlotUuid = /^[0-9a-f-]{36}$/i.test(params.plot.id)
    ? params.plot.id
    : null;

  const { data, error } = await supabase
    .from("diagnosis_sessions")
    .insert({
      user_id: params.userId,
      plot_id: validPlotUuid,
      plot_name: params.plot.name,
      media_ids: mediaIds,
      primary_image_url: cloudImageUrl,
      asr_transcript: params.voiceTranscript || null,
      env_snapshot: {
        regionId: params.region.id,
        regionLabel: params.region.label,
        weatherCapsule: params.region.weatherCapsule,
        rainfallProb: params.region.rainfallProb,
        rainAlert: params.region.rainAlert,
        tempRange: params.region.tempRange,
      },
      ai_vision_output: {
        visualTags: params.record.visualTags,
        confidence: params.confidence ?? 88,
      },
      harvest_window: params.record.report.harvestWindow,
      harvest_label: params.record.harvestLabel,
      confirmed_pest_id: params.record.confirmedPestId || null,
      confirmed_name: params.record.confirmedName,
      phi_guardrail_hit:
        params.record.report.pesticideGuardrail.level === "danger",
      rain_guardrail_hit:
        params.record.report.weatherGuardrail.level === "warning",
      guardrail_tags: params.record.guardrailTags,
      report_snapshot: params.record.report,
      is_adopted: false,
    })
    .select("*")
    .single();

  if (error || !data) {
    console.warn("[DB] insertCloudDiagnosisSession error:", error?.message);
    return null;
  }

  return {
    ...params.record,
    id: data.id,
    image: cloudImageUrl,
    timestamp: formatShortTimestamp(data.created_at),
  };
}

export async function toggleCloudDiagnosisAdopted(
  sessionId: string,
  nextAdopted: boolean
): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(sessionId)) return false;
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from("diagnosis_sessions")
    .update({ is_adopted: nextAdopted })
    .eq("id", sessionId);
  return !error;
}

export async function appendCloudConsultExchange(params: {
  userId: string;
  conversationId?: string | null;
  sourceLabel?: string;
  farmerMsg: ConsultMessage;
  ragMsg: ConsultMessage;
}): Promise<string | null> {
  const supabase = createSupabaseBrowserClient();
  let convId = params.conversationId || null;

  if (!convId) {
    const { data: conv } = await supabase
      .from("consult_conversations")
      .insert({
        user_id: params.userId,
        source_label: params.sourceLabel || "在线求助",
      })
      .select("id")
      .single();
    convId = conv?.id ?? null;
  }
  if (!convId) return null;

  await supabase.from("consult_messages").insert([
    {
      conversation_id: convId,
      user_id: params.userId,
      sender_role: "farmer",
      sender_name: params.farmerMsg.senderName || "我",
      content_text: params.farmerMsg.text,
      media_url: params.farmerMsg.image || null,
    },
    {
      conversation_id: convId,
      user_id: params.userId,
      sender_role: "rag",
      sender_name: params.ragMsg.senderName || "AI 茶博士",
      content_text: params.ragMsg.text,
      rag_trace: {
        relatedPestId: params.ragMsg.relatedPestId,
        recommendedVideoId: params.ragMsg.recommendedVideoId,
        sourceCitation: params.ragMsg.sourceCitation,
      },
    },
  ]);

  return convId;
}

export async function insertCloudExpertTicket(params: {
  userId: string;
  plot: TeaPlot;
  ticket: ExpertConsultTicket;
  conversationId?: string | null;
}): Promise<ExpertConsultTicket | null> {
  const supabase = createSupabaseBrowserClient();

  let cloudImage = params.ticket.mediaImage;
  if (cloudImage && cloudImage.startsWith("data:")) {
    const up = await uploadPrivateUserMedia({
      userId: params.userId,
      dataUrlOrBlob: cloudImage,
      mediaType: "image",
    });
    if (up.signedUrl) cloudImage = up.signedUrl;
  }

  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const ticketNo = `TG-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;

  const { data, error } = await supabase
    .from("expert_tickets")
    .insert({
      ticket_no: ticketNo,
      farmer_id: params.userId,
      conversation_id: params.conversationId || null,
      region_label: params.ticket.regionLabel,
      plot_name: params.plot.name,
      is_organic_plot: Boolean(params.plot.isOrganicCertified),
      harvest_label: params.ticket.harvestLabel || null,
      weather_note: params.ticket.weatherNote,
      question_text: params.ticket.questionSummary,
      media_image_url: cloudImage || null,
      ai_top1_pest_id: params.ticket.aiTop1PestId || null,
      ai_visual_tags: params.ticket.aiVisualTags || [],
      status: "pending",
      expert_name: params.ticket.expertName,
      expert_title: params.ticket.expertTitle,
    })
    .select("*")
    .single();

  if (error || !data) {
    console.warn("[DB] insertCloudExpertTicket error:", error?.message);
    return null;
  }
  return mapTicketRowToClient(data);
}

// ==================== EXPERT WORKBENCH & STAGING POOL ====================

export async function fetchExpertWorkbenchData(): Promise<{
  tickets: ExpertConsultTicket[];
  candidates: KnowledgeCandidateItem[];
}> {
  const supabase = createSupabaseBrowserClient();
  const [tRes, cRes] = await Promise.all([
    supabase
      .from("expert_tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("knowledge_candidates")
      .select("*, expert_tickets(ticket_no)")
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const tickets = (tRes.data ?? []).map(mapTicketRowToClient);
  const candidates: KnowledgeCandidateItem[] = (cRes.data ?? []).map((c) => ({
    id: c.id,
    sourceTicketId: c.source_ticket_id,
    ticketNo:
      (c.expert_tickets as { ticket_no?: string } | null)?.ticket_no ||
      undefined,
    candidateType: c.candidate_type,
    draftQuestion: c.draft_question,
    draftAnswer: c.draft_answer,
    proposedPestId: c.proposed_pest_id,
    recommendedVideoId: c.recommended_video_id,
    phiComplianceWarn: Boolean(c.phi_compliance_warn),
    reviewStatus: c.review_status,
    reviewNote: c.review_note,
    publishedChunkId: c.published_chunk_id,
    createdAt: formatShortTimestamp(c.created_at),
    reviewedAt: c.reviewed_at ? formatShortTimestamp(c.reviewed_at) : null,
  }));

  return { tickets, candidates };
}

const HIGH_PHI_CHEMICAL_KEYWORDS = [
  "联苯菊酯",
  "虫螨腈",
  "吡唑醚菌酯",
  "苯醚甲环唑",
  "哒螨灵",
  "螺螨酯",
  "高效氯氟氰菊酯",
  "噻嗪酮",
];

export async function submitExpertTicketReplyAndStageCandidate(params: {
  expertUserId: string;
  expertName: string;
  expertTitle: string;
  ticket: ExpertConsultTicket;
  confirmedPestId: string;
  diagnosisConclusion: string;
  adviceText: string;
  recommendedVideoId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = createSupabaseBrowserClient();

  const isAiOverridden = Boolean(
    params.ticket.aiTop1PestId &&
      params.confirmedPestId &&
      params.ticket.aiTop1PestId !== params.confirmedPestId
  );

  const speechScript = `${params.expertName}复核回复：${params.diagnosisConclusion}。${params.adviceText}`;

  const { error: upErr } = await supabase
    .from("expert_tickets")
    .update({
      status: "replied",
      expert_id: params.expertUserId,
      expert_name: params.expertName,
      expert_title: params.expertTitle,
      expert_pest_id: params.confirmedPestId || null,
      diagnosis_conclusion: params.diagnosisConclusion,
      is_ai_overridden: isAiOverridden,
      reply_text: params.adviceText,
      attached_video_id: params.recommendedVideoId || null,
      speech_script: speechScript,
      replied_at: new Date().toISOString(),
    })
    .eq("id", params.ticket.id);

  if (upErr) {
    return { ok: false, error: upErr.message };
  }

  // P0 Dual-Layer Isolation: Stage into knowledge_candidates (NEVER directly into rag_knowledge_chunks!)
  const hasChemicalMention = HIGH_PHI_CHEMICAL_KEYWORDS.some((kw) =>
    params.adviceText.includes(kw)
  );

  const { error: candErr } = await supabase
    .from("knowledge_candidates")
    .insert({
      source_ticket_id: params.ticket.id,
      candidate_type: isAiOverridden ? "vision_hard_case" : "new_rag_qa",
      draft_question: params.ticket.questionSummary,
      draft_answer: `${params.diagnosisConclusion}。防治建议：${params.adviceText}`,
      proposed_pest_id: params.confirmedPestId || null,
      recommended_video_id: params.recommendedVideoId || null,
      draft_payload: {
        regionLabel: params.ticket.regionLabel,
        harvestLabel: params.ticket.harvestLabel,
        aiTop1PestId: params.ticket.aiTop1PestId,
        isAiOverridden,
      },
      phi_compliance_warn: hasChemicalMention,
      review_status: "pending_review",
    });

  if (candErr) {
    console.warn("[Staging Pool] Insert warning:", candErr.message);
  }

  return { ok: true };
}

export async function reviewKnowledgeCandidate(params: {
  reviewerId: string;
  candidate: KnowledgeCandidateItem;
  decision: "publish" | "archive" | "unpublish";
  editedQuestion?: string;
  editedAnswer?: string;
  reviewNote?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = createSupabaseBrowserClient();

  if (params.decision === "unpublish" && params.candidate.publishedChunkId) {
    const { error: deactErr } = await supabase
      .from("rag_knowledge_chunks")
      .update({ is_active: false })
      .eq("id", params.candidate.publishedChunkId);
    if (deactErr) return { ok: false, error: deactErr.message };

    const { error: stErr } = await supabase
      .from("knowledge_candidates")
      .update({
        review_status: "archived",
        reviewer_id: params.reviewerId,
        review_note: params.reviewNote || "主审专家已下架撤回",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", params.candidate.id);
    return stErr ? { ok: false, error: stErr.message } : { ok: true };
  }

  if (params.decision === "archive") {
    const { error } = await supabase
      .from("knowledge_candidates")
      .update({
        review_status: "archived",
        reviewer_id: params.reviewerId,
        review_note: params.reviewNote || "仅留存原工单归档，不入公共库",
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", params.candidate.id);
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  // Publish approved candidate into live public.rag_knowledge_chunks!
  const finalTitle = (
    params.editedQuestion || params.candidate.draftQuestion
  ).slice(0, 130);
  const finalContent = params.editedAnswer || params.candidate.draftAnswer;

  const { data: chunk, error: chunkErr } = await supabase
    .from("rag_knowledge_chunks")
    .insert({
      source_type: "approved_expert_qa",
      ref_id: params.candidate.ticketNo || params.candidate.sourceTicketId,
      title: `专家审定问答：${finalTitle}`,
      content_text: finalContent,
      related_pest_id: params.candidate.proposedPestId || null,
      recommended_video_id: params.candidate.recommendedVideoId || null,
      is_active: true,
    })
    .select("id")
    .single();

  if (chunkErr || !chunk) {
    return {
      ok: false,
      error: chunkErr?.message || "写入正式知识库失败（需主审专家权限）",
    };
  }

  const { error: updErr } = await supabase
    .from("knowledge_candidates")
    .update({
      draft_question: finalTitle,
      draft_answer: finalContent,
      review_status: "published",
      reviewer_id: params.reviewerId,
      review_note: params.reviewNote || "主审专家核验药剂与间隔期合规，准予入库",
      published_chunk_id: chunk.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", params.candidate.id);

  return updErr ? { ok: false, error: updErr.message } : { ok: true };
}
