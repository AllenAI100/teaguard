import { NextRequest, NextResponse } from "next/server";
import { GUANGXI_REGIONS } from "@/data/guangxiData";
import { RegionInfo } from "@/types/tea";

export const dynamic = "force-dynamic";

const COUNTY_COORDS: Record<string, { lat: number; lon: number }> = {
  sanjiang: { lat: 25.783, lon: 109.607 }, // 广西·三江侗族自治县
  zhaoping: { lat: 24.169, lon: 110.811 }, // 广西·贺州昭平县
  lingyun: { lat: 24.347, lon: 106.561 }, // 广西·百色凌云县
  hengzhou: { lat: 22.681, lon: 109.261 }, // 广西·南宁横州市
};

interface CachedWeather {
  expiresAt: number;
  payload: {
    source: "live" | "fallback";
    updatedAt: string;
    region: RegionInfo;
    maxRainMm: number;
  };
}

const weatherCache = new Map<string, CachedWeather>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function describeRainLevel(maxProb: number, maxRainMm: number): {
  summary: string;
  rainAlert: boolean;
  sprayAdvice: string;
  guardrailText: string;
} {
  if (maxRainMm >= 6 || maxProb >= 75) {
    return {
      summary: "未来48h中雨",
      rainAlert: true,
      sprayAdvice: "不宜喷药",
      guardrailText: "未来 48 小时有中雨，今日严禁叶面喷雾",
    };
  }
  if (maxRainMm >= 1.5 || maxProb >= 50) {
    return {
      summary: "未来48h阵雨",
      rainAlert: true,
      sprayAdvice: "不宜喷药",
      guardrailText: "未来 48 小时有阵雨，今日严禁叶面喷雾",
    };
  }
  if (maxProb >= 30) {
    return {
      summary: "多云间阴",
      rainAlert: false,
      sprayAdvice: "适宜农事",
      guardrailText: "未来 48 小时无明显降雨，建议傍晚 16:30 后规范作业",
    };
  }
  return {
    summary: "晴转多云",
    rainAlert: false,
    sprayAdvice: "适宜农事",
    guardrailText: "未来 48 小时天气晴好无雨，可按建议时段规范作业",
  };
}

export async function GET(request: NextRequest) {
  const regionId = request.nextUrl.searchParams.get("regionId") || "sanjiang";
  const baseRegion =
    GUANGXI_REGIONS.find((r) => r.id === regionId) ?? GUANGXI_REGIONS[0];
  const coords = COUNTY_COORDS[baseRegion.id] ?? COUNTY_COORDS.sanjiang;

  const cached = weatherCache.get(baseRegion.id);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload);
  }

  const nowStr = new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Shanghai",
  });

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation&forecast_days=2&timezone=Asia%2FShanghai`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      hourly?: {
        temperature_2m?: number[];
        relative_humidity_2m?: number[];
        precipitation_probability?: number[];
        precipitation?: number[];
      };
    };

    const temps = data.hourly?.temperature_2m ?? [];
    const hums = data.hourly?.relative_humidity_2m ?? [];
    const probs = data.hourly?.precipitation_probability ?? [];
    const rains = data.hourly?.precipitation ?? [];

    if (temps.length === 0 || probs.length === 0) {
      throw new Error("Incomplete Open-Meteo payload");
    }

    const minTemp = Math.round(Math.min(...temps));
    const maxTemp = Math.round(Math.max(...temps));
    const avgHum = Math.round(
      hums.reduce((acc, v) => acc + v, 0) / Math.max(hums.length, 1)
    );
    const maxProb = Math.round(Math.max(...probs));
    const maxRainMm = Number(Math.max(...rains, 0).toFixed(1));

    const { summary, rainAlert, sprayAdvice, guardrailText } =
      describeRainLevel(maxProb, maxRainMm);

    const liveRegion: RegionInfo = {
      ...baseRegion,
      weatherSummary: summary,
      rainfallProb: maxProb,
      rainAlert,
      sprayAdvice,
      weatherGuardrailText: guardrailText,
      weatherCapsule: `${summary} · 降雨概率 ${maxProb}% · ${sprayAdvice}`,
      tempRange: `${minTemp}°C ~ ${maxTemp}°C`,
      humidity: `${avgHum}%`,
    };

    const payload: CachedWeather["payload"] = {
      source: "live",
      updatedAt: nowStr,
      region: liveRegion,
      maxRainMm,
    };

    weatherCache.set(baseRegion.id, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });

    return NextResponse.json(payload);
  } catch {
    // Graceful fallback to deterministic county weather when offline or blocked
    const fallbackPayload: CachedWeather["payload"] = {
      source: "fallback",
      updatedAt: nowStr,
      region: baseRegion,
      maxRainMm: baseRegion.rainAlert ? 8.5 : 0.2,
    };
    return NextResponse.json(fallbackPayload);
  } finally {
    clearTimeout(timer);
  }
}
