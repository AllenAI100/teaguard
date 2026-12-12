import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, EXPO_OUT, FONTS } from "../theme";

export interface IdeCodeLine {
  n: number;
  text: string;
  color: string;
  bold?: boolean;
}

export interface IdeZoomStageProps {
  filePath?: string;
  codeLines?: IdeCodeLine[];
  /** 0-based index into codeLines for red highlight box */
  highlightLineIndex?: number;
  /** Number of consecutive lines covered by the red highlight box (defaults to 1) */
  highlightLineCount?: number;
  /** Default true for 45s demo compatibility; pass false mid-episode */
  showRepoPill?: boolean;
  /** Optional frame when 1.42x zoom-in starts (defaults to 20) */
  zoomStartFrame?: number;
  /** Frame when zoom starts pulling back (defaults to 130 for 45s demo) */
  zoomHoldEndFrame?: number;
}

const DEFAULT_CODE_LINES: IdeCodeLine[] = [
  { n: 1, text: "# TeaGuard UI System Rules (.agents/rules/ui-system.md)", color: "#2D5A27", bold: true },
  { n: 2, text: "", color: "#1B261B" },
  { n: 3, text: "## 1. 动手前先收口（每页仅 1 个实心主按钮）", color: "#1B261B", bold: true },
  { n: 4, text: "- 主操作：实心茶山深绿 bg-tea-deep (#2D5A27)", color: "#556455" },
  { n: 5, text: "- 严禁面向用户暴露 RAG / VLM / EXIF 等研发黑话", color: "#556455" },
  { n: 6, text: "", color: "#1B261B" },
  { n: 7, text: "## 2. 色彩与材质（告别 AI 塑料感）", color: "#1B261B", bold: true },
  { n: 8, text: "- 严禁毛玻璃 (backdrop-blur-*)、严禁渐变光晕球、严禁静止投影", color: "#991B1B", bold: true },
  { n: 9, text: "- 仅用 3 级圆角家族：20px / 12px / rounded-full", color: "#556455" },
  { n: 10, text: "- 正文字阶锁定 16px / 14px / 13px（严禁 10px 蚂蚁字）", color: "#556455" },
];

/**
 * Independent Scenario Component: IdeZoomStage (v2.5 Parameterized)
 * - Dedicated strictly to Code / Rules / Prompt close-ups
 * - Light-theme 24px IDE, unified EXPO_OUT 1.42x zoom, 2x cursor, red line highlight box
 */
export const IdeZoomStage: React.FC<IdeZoomStageProps> = ({
  filePath = ".agents/rules/ui-system.md",
  codeLines = DEFAULT_CODE_LINES,
  highlightLineIndex = 7,
  highlightLineCount = 1,
  showRepoPill = true,
  zoomStartFrame,
  zoomHoldEndFrame = 130,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const hasCustomZoom = zoomStartFrame !== undefined;
  const zoomInStart = hasCustomZoom ? zoomStartFrame : 20;
  const zoomInEnd = hasCustomZoom ? zoomStartFrame + 14 : 48;
  const cursorStart = hasCustomZoom ? Math.max(0, zoomStartFrame - 16) : 0;
  const cursorEnd = hasCustomZoom ? zoomStartFrame + 10 : 32;
  const redBoxStart = hasCustomZoom ? zoomStartFrame + 4 : 38;
  const redBoxEnd = hasCustomZoom ? zoomStartFrame + 14 : 50;

  const holdEnd = hasCustomZoom
    ? Math.max(zoomInEnd + 16, zoomHoldEndFrame)
    : Math.max(60, zoomHoldEndFrame);
  const zoomOutEnd = holdEnd + (hasCustomZoom ? 16 : 24);

  const zoom = interpolate(frame, [zoomInStart, zoomInEnd, holdEnd, zoomOutEnd], [1.0, 1.42, 1.42, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });
  const panX = interpolate(frame, [zoomInStart, zoomInEnd, holdEnd, zoomOutEnd], [0, 155, 155, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });

  // Compute target red box top inside the 42px-padded 48px-line-height code container
  const redBoxTop = 42 + highlightLineIndex * 48 - 4;
  const redBoxHeight = 52 + Math.max(0, highlightLineCount - 1) * 48;
  const targetPanY = highlightLineIndex >= 6 ? -102 : highlightLineIndex <= 3 ? 65 : -20;

  const panY = interpolate(frame, [zoomInStart, zoomInEnd, holdEnd, zoomOutEnd], [0, targetPanY, targetPanY, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });

  const targetCursorY = Math.min(620, 54 + redBoxTop + 44);
  const cursorX = interpolate(frame, [cursorStart, cursorEnd], [900, 620], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });
  const cursorY = interpolate(frame, [cursorStart, cursorEnd], [630, targetCursorY], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });

  const redBoxOp = interpolate(frame, [redBoxStart, redBoxEnd, holdEnd - 4, holdEnd + 8], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pillStart = zoomOutEnd - 10;
  const urlPillSpring =
    showRepoPill && frame >= pillStart
      ? spring({
          frame: frame - pillStart,
          fps,
          config: CALM_SPRING,
        })
      : 0;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: COLORS.bgPaper,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        fontFamily: FONTS.sans,
      }}
    >
      <div
        style={{
          width: 1460,
          height: 720,
          marginBottom: 56,
          borderRadius: 20,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 20px 56px rgba(15,23,42,0.11)",
          border: `1px solid ${COLORS.outlineVariant}`,
          overflow: "hidden",
          position: "relative",
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: "center center",
        }}
      >
        <div
          style={{
            height: 54,
            backgroundColor: "#F1F5F9",
            borderBottom: `1px solid ${COLORS.outlineVariant}`,
            display: "flex",
            alignItems: "center",
            padding: "0 22px",
            gap: 10,
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#CBD5E1" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#CBD5E1" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#CBD5E1" }} />
          <span
            style={{
              marginLeft: 16,
              fontFamily: FONTS.mono,
              fontSize: 17,
              color: COLORS.textPrimary,
              backgroundColor: "#FFFFFF",
              padding: "5px 14px",
              borderRadius: 8,
              border: `1px solid ${COLORS.outlineVariant}`,
            }}
          >
            {filePath}
          </span>
        </div>

        <div
          style={{
            padding: "42px 54px",
            fontFamily: FONTS.mono,
            fontSize: 24,
            lineHeight: 2.0,
            position: "relative",
          }}
        >
          {codeLines.map((line) => (
            <div key={line.n} style={{ display: "flex", gap: 28 }}>
              <span
                style={{
                  width: 34,
                  textAlign: "right",
                  color: "#94A3B8",
                  userSelect: "none",
                }}
              >
                {line.n}
              </span>
              <span
                style={{
                  color: line.color,
                  fontWeight: line.bold ? 700 : 500,
                }}
              >
                {line.text || "\u00A0"}
              </span>
            </div>
          ))}

          <div
            style={{
              position: "absolute",
              left: 104,
              top: redBoxTop,
              width: 1120,
              height: redBoxHeight,
              borderRadius: 8,
              border: `2.5px solid ${COLORS.accentDanger}`,
              backgroundColor: "rgba(220, 38, 38, 0.05)",
              opacity: redBoxOp,
            }}
          />
        </div>

        <svg
          width="46"
          height="46"
          viewBox="0 0 28 28"
          style={{
            position: "absolute",
            left: cursorX,
            top: cursorY,
            filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.22))",
            pointerEvents: "none",
          }}
        >
          <path
            d="M4 3L21 15L13.5 16.5L16.5 23.5L13 25L10 18L4 22.5V3Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {urlPillSpring > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: 130,
            transform: `scale(${0.94 + urlPillSpring * 0.06})`,
            opacity: urlPillSpring,
            backgroundColor: COLORS.accentPrimary,
            color: "#FFFFFF",
            fontFamily: FONTS.mono,
            fontSize: 32,
            fontWeight: 700,
            padding: "16px 38px",
            borderRadius: 12,
            boxShadow: "0 16px 40px rgba(30, 70, 41, 0.28)",
          }}
        >
          https://github.com/AllenAI100/teaguard
        </div>
      )}
    </div>
  );
};
