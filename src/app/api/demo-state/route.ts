import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  addDemoTeaPlot,
  createDemoExpertTicket,
  getUserDemoBundle,
  GUEST_DEMO_USER_ID,
  saveDemoRecord,
  simulateDemoExpertReply,
  toggleDemoRecordAdopted,
} from "@/lib/demoStore";
import {
  DiagnosisRecord,
  ExpertConsultTicket,
  TeaPlot,
} from "@/types/tea";

export const dynamic = "force-dynamic";

const DEMO_SESSION_COOKIE = "tg_demo_session";

async function resolveSessionUserId(): Promise<string> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (!raw) return GUEST_DEMO_USER_ID;

    const parsed = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8")
    ) as { id?: string };
    if (parsed?.id && String(parsed.id).trim()) {
      return String(parsed.id).trim();
    }
    return GUEST_DEMO_USER_ID;
  } catch {
    return GUEST_DEMO_USER_ID;
  }
}

export async function GET() {
  try {
    const userId = await resolveSessionUserId();
    const bundle = getUserDemoBundle(userId);
    return NextResponse.json({
      ok: true,
      userId,
      plots: bundle.plots,
      records: bundle.records,
      tickets: bundle.tickets,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "读取本地演示数据失败",
      },
      { status: 500 }
    );
  }
}

type DemoStateAction =
  | "save_record"
  | "toggle_adopted"
  | "add_plot"
  | "create_ticket"
  | "simulate_expert_reply";

export async function POST(request: NextRequest) {
  try {
    const userId = await resolveSessionUserId();
    const body = (await request.json()) as {
      action?: DemoStateAction;
      record?: DiagnosisRecord;
      recordId?: string;
      id?: string;
      adopted?: boolean;
      plot?: Partial<TeaPlot>;
      regionId?: string;
      name?: string;
      areaMu?: string;
      terrainNote?: string;
      isOrganicCertified?: boolean;
      ticket?: Partial<ExpertConsultTicket> & { question?: string };
      ticketId?: string;
      reply?: ExpertConsultTicket["expertReply"];
      questionSummary?: string;
      question?: string;
      aiTop1PestId?: string;
      harvestLabel?: string;
      regionLabel?: string;
      plotName?: string;
      weatherNote?: string;
      mediaImage?: string;
      mediaVideoUrl?: string;
      aiVisualTags?: string[];
    };

    switch (body.action) {
      case "save_record": {
        if (!body.record || !body.record.confirmedName || !body.record.report) {
          return NextResponse.json(
            { ok: false, error: "缺少完整的问诊处方记录" },
            { status: 400 }
          );
        }
        const { record, records } = saveDemoRecord(userId, body.record);
        return NextResponse.json({
          ok: true,
          userId,
          record,
          records,
        });
      }

      case "toggle_adopted": {
        const recordId = (body.recordId || body.id || "").trim();
        if (!recordId) {
          return NextResponse.json(
            { ok: false, error: "缺少处方记录 ID" },
            { status: 400 }
          );
        }
        const { record, records } = toggleDemoRecordAdopted(
          userId,
          recordId,
          body.adopted
        );
        return NextResponse.json({
          ok: true,
          userId,
          record,
          records,
        });
      }

      case "add_plot": {
        const plotSource = body.plot || body;
        const plotName = (plotSource.name || "").trim();
        if (!plotName) {
          return NextResponse.json(
            { ok: false, error: "请填写茶园片区名称" },
            { status: 400 }
          );
        }
        const { plot, plots } = addDemoTeaPlot(userId, {
          id: plotSource.id,
          regionId: plotSource.regionId || body.regionId || "sanjiang",
          name: plotName,
          areaMu: plotSource.areaMu || body.areaMu || "6 亩",
          terrainNote: plotSource.terrainNote || body.terrainNote,
          isOrganicCertified: Boolean(
            plotSource.isOrganicCertified ?? body.isOrganicCertified
          ),
        });
        return NextResponse.json({
          ok: true,
          userId,
          plot,
          plots,
        });
      }

      case "create_ticket": {
        const ticketSource = body.ticket || {
          id: body.id,
          questionSummary: body.questionSummary,
          question: body.question,
          aiTop1PestId: body.aiTop1PestId,
          harvestLabel: body.harvestLabel,
          regionLabel: body.regionLabel,
          plotName: body.plotName,
          weatherNote: body.weatherNote,
          mediaImage: body.mediaImage,
          mediaVideoUrl: body.mediaVideoUrl,
          aiVisualTags: body.aiVisualTags,
          isOrganicPlot: body.isOrganicCertified,
        };
        const { ticket, tickets } = createDemoExpertTicket(
          userId,
          ticketSource
        );
        return NextResponse.json({
          ok: true,
          userId,
          ticket,
          tickets,
        });
      }

      case "simulate_expert_reply": {
        const ticketId = (body.ticketId || body.id || "").trim();
        const { ticket, tickets } = simulateDemoExpertReply(
          userId,
          ticketId,
          body.reply
        );
        if (!ticket) {
          return NextResponse.json(
            { ok: false, error: "未找到对应的专家求助单" },
            { status: 404 }
          );
        }
        return NextResponse.json({
          ok: true,
          userId,
          ticket,
          reply: ticket.expertReply,
          tickets,
        });
      }

      default:
        return NextResponse.json(
          { ok: false, error: "不支持的操作类型" },
          { status: 400 }
        );
    }
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "保存本地演示数据失败",
      },
      { status: 500 }
    );
  }
}
