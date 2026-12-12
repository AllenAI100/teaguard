import React from "react";
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, EXPO_OUT, FONTS, GlobalFonts } from "../theme";
import { HarvestIntervalModal } from "./HarvestIntervalModal";

export interface SimulatorCodeFill {
  code: string;
  startFrame: number;
  endFrame: number;
  topPx?: number;
  leftPx?: number;
  widthPx?: number;
  heightPx?: number;
}

export interface SimulatorScreenStep {
  src: string;
  enterFrame: number;
  scrollFromY?: number;
  scrollToY?: number;
  scrollStartFrame?: number;
  scrollEndFrame?: number;
  noteTitle?: string;
  noteBody?: string;
  codeFill?: SimulatorCodeFill;
}

export interface SimulatorTapCue {
  frame: number;
  /** Relative coordinates inside the 368x756 phone screen */
  x: number;
  y: number;
  /** Ripple duration in frames (defaults to 24) */
  durationFrames?: number;
}

export interface MobileSimulatorStageProps {
  mode?: "interactive" | "compare";
  screens?: SimulatorScreenStep[];
  taps?: SimulatorTapCue[];
  harvestModal?: {
    enterFrame: number;
    noteTitle?: string;
    noteBody?: string;
  };
  comparePair?: {
    leftLabel: string;
    leftSrc: string;
    leftTone?: "danger" | "muted";
    rightLabel: string;
    rightSrc: string;
  };
}

const DEFAULT_SCREENS: SimulatorScreenStep[] = [
  {
    src: "assets/01-diagnosis-home.png",
    enterFrame: 0,
    noteTitle: "第 1 步 · 拍叶上传与农事上下文",
    noteBody:
      "面向茶农极简收口：整屏只留「立即拍摄选图」一个主操作入口，零技术术语干扰。",
  },
  {
    src: "assets/02-diagnosis-report.png",
    enterFrame: 78,
    scrollFromY: 0,
    scrollToY: -135,
    scrollStartFrame: 108,
    scrollEndFrame: 162,
    noteTitle: "第 2 步 · 农残红线拦截与合规处方",
    noteBody:
      "点击触发平滑推屏切换，纵向浏览处方详情，自动置顶采茶安全间隔与生物防治替代方案。",
  },
];

const DEFAULT_TAPS: SimulatorTapCue[] = [{ frame: 60, x: 184, y: 365 }];

/**
 * Scenario Component: MobileSimulatorStage (v2.2)
 * - Dedicated to App UI interactions: touch tap ripple, smooth vertical scroll, multi-screen step slide, or A/B dual-phone comparison
 * - Strictly keeps outer camera static while internal UI moves (single-motion rule)
 */
export const MobileSimulatorStage: React.FC<MobileSimulatorStageProps> = ({
  mode = "interactive",
  screens = DEFAULT_SCREENS,
  taps = DEFAULT_TAPS,
  harvestModal,
  comparePair,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (mode === "compare" && comparePair) {
    const inSpring = spring({ frame, fps, config: CALM_SPRING });
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: COLORS.bgParchment,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 96,
          padding: "56px 100px 128px",
          fontFamily: FONTS.sans,
        }}
      >
        <GlobalFonts />
        {[
          {
            label: comparePair.leftLabel,
            src: comparePair.leftSrc,
            accent:
              comparePair.leftTone === "danger"
                ? COLORS.accentDanger
                : COLORS.textMuted,
          },
          {
            label: comparePair.rightLabel,
            src: comparePair.rightSrc,
            accent: COLORS.accentPrimary,
          },
        ].map((side) => (
          <div
            key={side.label}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
              opacity: inSpring,
              transform: `translateY(${(1 - inSpring) * 16}px)`,
            }}
          >
            <div
              style={{
                backgroundColor: COLORS.surfaceCard,
                padding: "8px 20px",
                borderRadius: 12,
                border: `1px solid ${COLORS.outlineVariant}`,
                borderLeft: `3px solid ${side.accent}`,
                fontSize: 20,
                fontWeight: 700,
                color: COLORS.textPrimary,
              }}
            >
              {side.label}
            </div>
            <div
              style={{
                width: 356,
                height: 720,
                borderRadius: 34,
                overflow: "hidden",
                border: "4px solid #1B261B",
                backgroundColor: "#FFFFFF",
                boxShadow: "0 18px 46px rgba(27,38,27,0.12)",
              }}
            >
              <Img
                src={staticFile(side.src)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "top center",
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  let activeIdx = 0;
  screens.forEach((s, idx) => {
    if (frame >= s.enterFrame) activeIdx = idx;
  });
  const activeStep = screens[activeIdx];
  const isModalOpen = Boolean(harvestModal && frame >= harvestModal.enterFrame);
  const displayNoteTitle = isModalOpen && harvestModal?.noteTitle
    ? harvestModal.noteTitle
    : activeStep.noteTitle;
  const displayNoteBody = isModalOpen && harvestModal?.noteBody
    ? harvestModal.noteBody
    : activeStep.noteBody;
  const notePop = spring({
    frame: Math.max(
      0,
      frame - (isModalOpen && harvestModal ? harvestModal.enterFrame : activeStep.enterFrame)
    ),
    fps,
    config: CALM_SPRING,
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: COLORS.bgParchment,
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 76,
        padding: "56px 100px 128px",
        fontFamily: FONTS.sans,
      }}
    >
      <GlobalFonts />

      {/* Mobile Simulator Hardware Frame */}
      <div
        style={{
          position: "relative",
          width: 368,
          height: 756,
          borderRadius: 34,
          overflow: "hidden",
          border: "4px solid #1B261B",
          backgroundColor: "#FFFFFF",
          boxShadow: "0 20px 52px rgba(27, 38, 27, 0.13)",
          flexShrink: 0,
        }}
      >
        {screens.map((step, idx) => {
          if (frame < step.enterFrame && idx > 0) return null;

          const slideX =
            idx === 0
              ? 0
              : interpolate(
                  frame,
                  [step.enterFrame, step.enterFrame + 20],
                  [368, 0],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EXPO_OUT,
                  }
                );

          const scrollY =
            step.scrollStartFrame !== undefined &&
            step.scrollEndFrame !== undefined
              ? interpolate(
                  frame,
                  [step.scrollStartFrame, step.scrollEndFrame],
                  [step.scrollFromY ?? 0, step.scrollToY ?? -120],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EXPO_OUT,
                  }
                )
              : 0;

          return (
            <div
              key={`${idx}-${step.src}`}
              style={{
                position: "absolute",
                inset: 0,
                transform: `translate3d(${slideX}px, 0, 0)`,
                backgroundColor: "#FFFFFF",
                overflow: "hidden",
              }}
            >
              <Img
                src={staticFile(step.src)}
                style={{
                  width: "100%",
                  height: "auto",
                  minHeight: "100%",
                  transform: `translate3d(0, ${scrollY}px, 0)`,
                }}
              />
              {step.codeFill && (() => {
                const fill = step.codeFill;
                const typedLen = Math.floor(
                  interpolate(
                    frame,
                    [fill.startFrame, Math.max(fill.startFrame + 1, fill.endFrame)],
                    [0, fill.code.length],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                  )
                );
                const visibleCode = fill.code.slice(0, typedLen);
                const isTyping = frame >= fill.startFrame && frame <= fill.endFrame + 8;
                return (
                  <div
                    style={{
                      position: "absolute",
                      top: fill.topPx ?? 455,
                      left: fill.leftPx ?? 48,
                      width: fill.widthPx ?? 196,
                      height: fill.heightPx ?? 44,
                      borderRadius: 10,
                      backgroundColor: "#FFFFFF",
                      border: isTyping
                        ? `2px solid ${COLORS.accentPrimary}`
                        : "1px solid rgba(27, 38, 27, 0.14)",
                      display: "flex",
                      alignItems: "center",
                      padding: "0 12px",
                      fontFamily: FONTS.mono,
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      color: typedLen > 0 ? "#1B261B" : "#94A3B8",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {typedLen > 0 ? visibleCode : "输入演示码"}
                    {isTyping && Math.floor(frame / 8) % 2 === 0 && (
                      <span
                        style={{
                          display: "inline-block",
                          width: 2,
                          height: 18,
                          marginLeft: 2,
                          backgroundColor: COLORS.accentPrimary,
                        }}
                      />
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })}

        {/* Optional Harvest Interval Pre-Check Modal */}
        {harvestModal && (
          <HarvestIntervalModal enterFrame={harvestModal.enterFrame} />
        )}

        {/* Simulated Touch Tap Ripple Indicator */}
        {taps.map((tap, idx) => {
          const dt = frame - tap.frame;
          const tapDur = tap.durationFrames ?? 24;
          if (dt < 0 || dt > tapDur) return null;
          const ringScale = interpolate(dt, [0, Math.max(2, tapDur - 2)], [0.45, 2.1], {
            extrapolateRight: "clamp",
            easing: EXPO_OUT,
          });
          const ringOp = interpolate(dt, [0, Math.min(6, tapDur / 3), tapDur], [0, 0.85, 0], {
            extrapolateRight: "clamp",
          });
          const dotOp = interpolate(dt, [0, Math.min(4, tapDur / 4), Math.max(5, Math.round(tapDur * 0.75))], [0, 0.95, 0], {
            extrapolateRight: "clamp",
          });

          return (
            <React.Fragment key={`tap-${idx}`}>
              <div
                style={{
                  position: "absolute",
                  zIndex: 30,
                  left: tap.x - 28,
                  top: tap.y - 28,
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  border: `3px solid ${COLORS.accentPrimary}`,
                  backgroundColor: "rgba(45, 90, 39, 0.16)",
                  transform: `scale(${ringScale})`,
                  opacity: ringOp,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  zIndex: 30,
                  left: tap.x - 10,
                  top: tap.y - 10,
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  backgroundColor: COLORS.accentPrimary,
                  opacity: dotOp,
                  pointerEvents: "none",
                }}
              />
            </React.Fragment>
          );
        })}
      </div>

      {/* Synchronized Narrative Context Card */}
      {displayNoteTitle && (
        <div
          style={{
            width: 680,
            backgroundColor: COLORS.surfaceCard,
            borderRadius: 20,
            padding: "36px 40px",
            border: `1px solid ${COLORS.outlineVariant}`,
            borderLeft: `3px solid ${COLORS.accentPrimary}`,
            opacity: notePop,
            transform: `translateY(${(1 - notePop) * 14}px)`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.displaySerif,
              fontSize: 38,
              fontWeight: 700,
              color: COLORS.textPrimary,
              marginBottom: 16,
              lineHeight: 1.28,
            }}
          >
            {displayNoteTitle}
          </div>
          {displayNoteBody && (
            <div
              style={{
                fontSize: 22,
                color: COLORS.textMuted,
                lineHeight: 1.6,
              }}
            >
              {displayNoteBody}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
