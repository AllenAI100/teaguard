import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, FONTS, GlobalFonts } from "../theme";

export interface TerminalOutputLine {
  revealFrame: number;
  text: string;
  tone?: "default" | "muted" | "success" | "danger" | "warm";
  badge?: string;
}

export interface TerminalCliStageProps {
  theme?: "obsidian" | "light";
  windowTitle?: string;
  promptPrefix?: string;
  command?: string;
  typeStartFrame?: number;
  typeEndFrame?: number;
  lines?: TerminalOutputLine[];
  summaryBanner?: {
    revealFrame: number;
    title: string;
    detail: string;
    tone?: "success" | "danger";
  };
}

const DEFAULT_LINES: TerminalOutputLine[] = [
  {
    revealFrame: 52,
    text: "> teaguard@0.5.0 eval:offline",
    tone: "muted",
  },
  {
    revealFrame: 66,
    text: "编译 13 类茶园病虫害知识库与安全间隔矩阵...",
    tone: "default",
    badge: "DONE",
  },
  {
    revealFrame: 84,
    text: "校验采茶前 4–7 天化学农药硬拦截用例 (9 组)...",
    tone: "success",
    badge: "PASS",
  },
  {
    revealFrame: 120,
    text: "校验 23 份黄金病例离线回归测试...",
    tone: "success",
    badge: "23 / 23",
  },
];

/**
 * Scenario Component: TerminalCliStage (v2.5 Obsidian High-Contrast Default)
 * - Uses rich Deep Obsidian (#12161E / #1A202C) to stand out sharply after light UI segments
 */
export const TerminalCliStage: React.FC<TerminalCliStageProps> = ({
  theme = "obsidian",
  windowTitle = "zsh — ~/TeaGuardian",
  promptPrefix = "teaguard %",
  command = "npm run eval:offline",
  typeStartFrame = 10,
  typeEndFrame = 42,
  lines = DEFAULT_LINES,
  summaryBanner = {
    revealFrame: 136,
    title: "23 / 23 黄金病例全绿通过 · 0 农残红线漏拦",
    detail: "确定性护栏耗时 1.82s 完成本地回归验货，无需消耗大模型 Token",
    tone: "success",
  },
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isObsidian = theme === "obsidian";
  const stageBg = isObsidian ? COLORS.bgObsidian : COLORS.bgParchment;
  const winBg = isObsidian ? COLORS.bgObsidianCard : COLORS.surfaceCard;
  const winHeaderBg = isObsidian ? "#151A24" : COLORS.bgPaper;
  const winBorder = isObsidian
    ? "rgba(248, 250, 252, 0.12)"
    : COLORS.outlineVariant;

  const typedCount = Math.floor(
    interpolate(frame, [typeStartFrame, typeEndFrame], [0, command.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const visibleCommand = command.slice(0, typedCount);
  const showCursor =
    frame < typeEndFrame + 14 ? true : Math.floor(frame / 15) % 2 === 0;

  const toneColor = (tone: TerminalOutputLine["tone"]) => {
    if (isObsidian) {
      switch (tone) {
        case "muted":
          return "#94A3B8";
        case "success":
          return "#6EE7B7";
        case "danger":
          return "#FCA5A5";
        case "warm":
          return "#FCD34D";
        default:
          return "#E2E8F0";
      }
    }
    switch (tone) {
      case "muted":
        return COLORS.textMuted;
      case "success":
        return COLORS.accentPrimary;
      case "danger":
        return COLORS.accentDanger;
      case "warm":
        return COLORS.accentWarm;
      default:
        return COLORS.textPrimary;
    }
  };

  const bannerSpring =
    summaryBanner && frame >= summaryBanner.revealFrame
      ? spring({
          frame: frame - summaryBanner.revealFrame,
          fps,
          config: CALM_SPRING,
        })
      : 0;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: stageBg,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 120px 128px",
        fontFamily: FONTS.sans,
      }}
    >
      <GlobalFonts />

      <div
        style={{
          width: 1420,
          minHeight: 680,
          borderRadius: 20,
          backgroundColor: winBg,
          border: `1px solid ${winBorder}`,
          boxShadow: isObsidian
            ? "0 28px 70px rgba(0, 0, 0, 0.45)"
            : "0 20px 52px rgba(15, 23, 42, 0.10)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{
              height: 54,
              backgroundColor: winHeaderBg,
              borderBottom: `1px solid ${winBorder}`,
              display: "flex",
              alignItems: "center",
              padding: "0 24px",
              gap: 10,
            }}
          >
            <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: isObsidian ? "#EF4444" : "#E2E8F0" }} />
            <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: isObsidian ? "#F59E0B" : "#E2E8F0" }} />
            <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: isObsidian ? "#10B981" : "#E2E8F0" }} />
            <span
              style={{
                marginLeft: 14,
                fontFamily: FONTS.mono,
                fontSize: 17,
                fontWeight: 600,
                color: isObsidian ? "#94A3B8" : COLORS.textMuted,
              }}
            >
              {windowTitle}
            </span>
          </div>

          <div
            style={{
              padding: "40px 52px 24px",
              fontFamily: FONTS.mono,
              fontSize: 24,
              lineHeight: 1.9,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                marginBottom: 22,
              }}
            >
              <span
                style={{
                  color: isObsidian ? COLORS.accentEmerald : COLORS.accentPrimary,
                  fontWeight: 700,
                }}
              >
                {promptPrefix}
              </span>
              <span
                style={{
                  color: isObsidian ? "#F8FAFC" : COLORS.textPrimary,
                  fontWeight: 700,
                }}
              >
                {visibleCommand}
                {showCursor && (
                  <span
                    style={{
                      display: "inline-block",
                      width: 12,
                      height: 26,
                      marginLeft: 4,
                      verticalAlign: "text-bottom",
                      backgroundColor: isObsidian
                        ? COLORS.accentEmerald
                        : COLORS.accentPrimary,
                    }}
                  />
                )}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {lines.map((line, idx) => {
                if (frame < line.revealFrame) return null;
                const lineIn = spring({
                  frame: frame - line.revealFrame,
                  fps,
                  config: CALM_SPRING,
                });
                const isDanger = line.tone === "danger";

                return (
                  <div
                    key={`${idx}-${line.text}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 16px",
                      borderRadius: 10,
                      backgroundColor: isObsidian
                        ? line.tone === "success"
                          ? "rgba(52, 211, 153, 0.08)"
                          : isDanger
                            ? "rgba(248, 113, 113, 0.10)"
                            : "rgba(255, 255, 255, 0.03)"
                        : line.tone === "success"
                          ? "rgba(30, 70, 41, 0.05)"
                          : isDanger
                            ? "rgba(220, 38, 38, 0.05)"
                            : "transparent",
                      opacity: lineIn,
                      transform: `translateY(${(1 - lineIn) * 8}px)`,
                    }}
                  >
                    <span
                      style={{
                        color: toneColor(line.tone),
                        fontWeight:
                          line.tone === "success" || isDanger ? 600 : 500,
                      }}
                    >
                      {line.text}
                    </span>

                    {line.badge && (
                      <span
                        style={{
                          fontSize: 18,
                          fontWeight: 700,
                          padding: "3px 12px",
                          borderRadius: 8,
                          color: isObsidian
                            ? isDanger
                              ? "#FCA5A5"
                              : COLORS.accentEmerald
                            : isDanger
                              ? COLORS.accentDanger
                              : COLORS.accentPrimary,
                          backgroundColor: isObsidian
                            ? isDanger
                              ? "rgba(220, 38, 38, 0.22)"
                              : "rgba(52, 211, 153, 0.16)"
                            : isDanger
                              ? COLORS.accentDangerSoft
                              : COLORS.accentPrimarySoft,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {line.badge}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {summaryBanner && bannerSpring > 0 && (
          <div
            style={{
              margin: "0 52px 42px",
              padding: "20px 26px",
              borderRadius: 12,
              backgroundColor: isObsidian
                ? summaryBanner.tone === "danger"
                  ? "rgba(220, 38, 38, 0.16)"
                  : "rgba(52, 211, 153, 0.12)"
                : summaryBanner.tone === "danger"
                  ? COLORS.accentDangerSoft
                  : COLORS.accentPrimarySoft,
              borderLeft: `3px solid ${
                isObsidian
                  ? summaryBanner.tone === "danger"
                    ? "#F87171"
                    : COLORS.accentEmerald
                  : summaryBanner.tone === "danger"
                    ? COLORS.accentDanger
                    : COLORS.accentPrimary
              }`,
              opacity: bannerSpring,
              transform: `translateY(${(1 - bannerSpring) * 12}px)`,
            }}
          >
            <div
              style={{
                fontSize: 23,
                fontWeight: 700,
                color: isObsidian
                  ? summaryBanner.tone === "danger"
                    ? "#FCA5A5"
                    : COLORS.accentEmerald
                  : summaryBanner.tone === "danger"
                    ? COLORS.accentDanger
                    : COLORS.accentPrimary,
                marginBottom: 4,
              }}
            >
              {summaryBanner.title}
            </div>
            <div
              style={{
                fontSize: 19,
                color: isObsidian ? "#CBD5E1" : COLORS.textMuted,
              }}
            >
              {summaryBanner.detail}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
