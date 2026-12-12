import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, EXPO_OUT, FONTS } from "../theme";

interface FlowNode {
  id: string;
  stepNum: string;
  title: string;
  detail: string;
  accentLight: string;
  accentObsidian: string;
  x: number;
  y: number;
  activeFrac: number;
}

const NODES: FlowNode[] = [
  {
    id: "design",
    stepNum: "01",
    title: ".stitch/DESIGN.md",
    detail: "宣纸底色 · 茶山深绿 · 三档正文字阶白纸黑字锁死",
    accentLight: COLORS.accentPrimary,
    accentObsidian: COLORS.accentEmerald,
    x: 165,
    y: 260,
    activeFrac: 0.05,
  },
  {
    id: "stitch",
    stepNum: "02",
    title: "Google Stitch 8 屏",
    detail: "manifest.json 1:1 映射 screenId ↔ React 组件",
    accentLight: COLORS.accentPrimary,
    accentObsidian: COLORS.accentEmerald,
    x: 565,
    y: 440,
    activeFrac: 0.28,
  },
  {
    id: "rules",
    stepNum: "03",
    title: ".agents/rules/ui-system.md",
    detail: "单一主按钮 · 禁毛玻璃 · 3 级圆角 · 禁露技术黑话",
    accentLight: COLORS.accentPrimary,
    accentObsidian: COLORS.accentEmerald,
    x: 965,
    y: 260,
    activeFrac: 0.52,
  },
  {
    id: "eval",
    stepNum: "04",
    title: "npm run eval:offline",
    detail: "23 黄金病例 + 13 目标农残护栏矩阵 · 2 秒自动验货",
    accentLight: COLORS.accentDanger,
    accentObsidian: "#F87171",
    x: 1365,
    y: 440,
    activeFrac: 0.74,
  },
];

export interface PerspectiveFlowCanvasProps {
  theme?: "obsidian" | "light";
  totalFrames?: number;
}

/**
 * Flat 2D Editorial Flow Canvas (v2.5 Obsidian & Light Dual-Theme)
 * - Supports "obsidian" mode (#12161E subtle grid + #1A202C cards + #34D399 vector lines)
 * - Strictly 2D flat editorial plane (zero 3D tilt, zero duplicate progress bar)
 */
export const PerspectiveFlowCanvas: React.FC<PerspectiveFlowCanvasProps> = ({
  theme = "light",
  totalFrames = 300,
}) => {
  const frame = useCurrentFrame();
  const isObsidian = theme === "obsidian";

  const p = frame / Math.max(120, totalFrames);

  const camScale = interpolate(
    p,
    [0, 0.12, 0.3, 0.55, 0.76, 0.95],
    [1.0, 1.07, 1.08, 1.08, 1.07, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    }
  );

  const camX = interpolate(
    p,
    [0, 0.12, 0.3, 0.55, 0.76, 0.95],
    [0, 85, 35, -35, -85, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    }
  );

  const camY = interpolate(
    p,
    [0, 0.12, 0.3, 0.55, 0.76, 0.95],
    [0, 22, -18, 22, -18, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    }
  );

  const renderCurve = (from: FlowNode, to: FlowNode, revealFrac: number) => {
    const x1 = from.x + 350;
    const y1 = from.y + 84;
    const x2 = to.x;
    const y2 = to.y + 84;
    const mx = (x1 + x2) / 2;
    const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
    const revealFrame = revealFrac * totalFrames;
    const progress = interpolate(frame, [revealFrame, revealFrame + 26], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    });
    const pathLen = 460;
    return (
      <g key={`${from.id}-${to.id}`}>
        <path
          d={d}
          fill="none"
          stroke={isObsidian ? "rgba(248,250,252,0.14)" : "rgba(27,38,27,0.10)"}
          strokeWidth={2.5}
          strokeDasharray="5 5"
        />
        <path
          d={d}
          fill="none"
          stroke={isObsidian ? COLORS.accentEmerald : COLORS.accentPrimary}
          strokeWidth={3}
          strokeDasharray={pathLen}
          strokeDashoffset={pathLen * (1 - progress)}
        />
      </g>
    );
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: isObsidian ? COLORS.bgObsidian : COLORS.bgParchment,
        position: "relative",
        overflow: "hidden",
        fontFamily: FONTS.sans,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: -80,
          backgroundImage: isObsidian
            ? "linear-gradient(rgba(52,211,153,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(52,211,153,0.06) 1px, transparent 1px)"
            : "linear-gradient(rgba(45,90,39,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(45,90,39,0.045) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />

      <div
        style={{
          width: 1920,
          height: 1080,
          position: "relative",
          transform: `translate3d(${camX}px, ${camY}px, 0) scale(${camScale})`,
          transformOrigin: "center center",
        }}
      >
        <svg
          width={1920}
          height={1080}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        >
          {renderCurve(NODES[0], NODES[1], 0.22)}
          {renderCurve(NODES[1], NODES[2], 0.46)}
          {renderCurve(NODES[2], NODES[3], 0.68)}
        </svg>

        {NODES.map((node, i) => {
          const activeFrame = node.activeFrac * totalFrames;
          const nextFrame = (NODES[i + 1]?.activeFrac ?? 99) * totalFrames;
          const active = frame >= activeFrame;
          const isFocused = active && frame < nextFrame;
          const opacity = !active ? 0.35 : isFocused ? 1 : 0.72;
          const accent = isObsidian ? node.accentObsidian : node.accentLight;

          return (
            <div
              key={node.id}
              style={{
                position: "absolute",
                left: node.x,
                top: node.y,
                width: 350,
                minHeight: 168,
                borderRadius: 20,
                padding: "24px 26px",
                backgroundColor: isObsidian
                  ? COLORS.bgObsidianCard
                  : COLORS.surfaceCard,
                border: isFocused
                  ? `2px solid ${accent}`
                  : isObsidian
                    ? "1px solid rgba(248, 250, 252, 0.12)"
                    : `1px solid ${COLORS.outlineVariant}`,
                borderLeft: `3px solid ${accent}`,
                boxShadow: isFocused
                  ? isObsidian
                    ? "0 18px 44px rgba(0,0,0,0.42)"
                    : "0 14px 36px rgba(27,38,27,0.09)"
                  : "none",
                opacity,
                transform: `scale(${isFocused ? 1.03 : 1})`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    color: accent,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {node.stepNum}
                </span>
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: isObsidian ? "#F8FAFC" : COLORS.textPrimary,
                    fontFamily: FONTS.mono,
                  }}
                >
                  {node.title}
                </span>
              </div>
              <div
                style={{
                  fontSize: 18,
                  color: isObsidian ? "#CBD5E1" : COLORS.textMuted,
                  lineHeight: 1.5,
                }}
              >
                {node.detail}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
