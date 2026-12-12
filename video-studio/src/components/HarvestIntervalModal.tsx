import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, EXPO_OUT, FONTS } from "../theme";

export interface HarvestIntervalModalProps {
  /** Frame when the bottom-sheet slides up (0 = starts already open) */
  enterFrame?: number;
  /** Option label to select (e.g. "4–7天") */
  selectedOption?: string;
  /** Frame when the option highlight and tap ripple trigger */
  selectFrame?: number;
  /** Optional frame when the modal starts sliding/fading out */
  exitFrame?: number;
}

const HARVEST_OPTIONS = [
  { label: "3天内", hint: "极高风险窗口" },
  { label: "4–7天", hint: "禁化学农药" },
  { label: "7–14天", hint: "限低残留药剂" },
  { label: "15天以上", hint: "常规安全窗口" },
];

/**
 * In-phone bottom-sheet modal for harvest interval pre-check ("距离采茶还有几天？").
 * Follows TeaGuard ui-system rules: crisp white surface, 20px top radius, 12px option pills,
 * #2D5A27 selected state, zero backdrop-blur.
 */
export const HarvestIntervalModal: React.FC<HarvestIntervalModalProps> = ({
  enterFrame = 0,
  selectedOption,
  selectFrame,
  exitFrame,
}) => {
  const frame = useCurrentFrame();

  if (frame < enterFrame) return null;
  if (exitFrame !== undefined && frame >= exitFrame + 10) return null;

  const enterProgress =
    enterFrame > 0
      ? interpolate(frame, [enterFrame, enterFrame + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EXPO_OUT,
        })
      : 1;

  const exitProgress =
    exitFrame !== undefined && frame >= exitFrame
      ? interpolate(frame, [exitFrame, exitFrame + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EXPO_OUT,
        })
      : 0;

  const slideY =
    (1 - enterProgress) * 320 + exitProgress * 320;
  const backdropOpacity = Math.min(enterProgress, 1 - exitProgress);

  const isSelectedActive =
    Boolean(selectedOption) &&
    (selectFrame === undefined || frame >= selectFrame);

  const tapDt =
    selectFrame !== undefined && selectedOption ? frame - selectFrame : -1;
  const showTap = tapDt >= 0 && tapDt <= 20;
  const tapRingScale = showTap
    ? interpolate(tapDt, [0, 18], [0.45, 2.0], {
        extrapolateRight: "clamp",
        easing: EXPO_OUT,
      })
    : 1;
  const tapRingOpacity = showTap
    ? interpolate(tapDt, [0, 5, 20], [0, 0.85, 0], {
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 20,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        pointerEvents: "none",
      }}
    >
      {/* Solid translucent scrim (zero backdrop-blur) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: `rgba(27, 38, 27, ${0.42 * backdropOpacity})`,
        }}
      />

      {/* Bottom Sheet */}
      <div
        style={{
          position: "relative",
          backgroundColor: "#FFFFFF",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          borderTop: "1px solid rgba(27, 38, 27, 0.10)",
          padding: "20px 18px 26px",
          transform: `translate3d(0, ${slideY}px, 0)`,
          opacity: backdropOpacity,
          fontFamily: FONTS.sans,
        }}
      >
        {/* Drag Handle */}
        <div
          style={{
            width: 36,
            height: 4,
            borderRadius: 999,
            backgroundColor: "rgba(27, 38, 27, 0.16)",
            margin: "0 auto 14px",
          }}
        />

        {/* Header */}
        <div
          style={{
            borderLeft: `3px solid ${COLORS.accentPrimary}`,
            paddingLeft: 10,
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.displaySerif,
              fontSize: 19,
              fontWeight: 700,
              color: "#1B261B",
              lineHeight: 1.3,
              marginBottom: 4,
            }}
          >
            距离采茶还有几天？
          </div>
          <div
            style={{
              fontSize: 13,
              color: "#556455",
              lineHeight: 1.45,
            }}
          >
            关键前提追问 · 决定农残安全间隔红线
          </div>
        </div>

        {/* 2x2 Option Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            marginBottom: 14,
          }}
        >
          {HARVEST_OPTIONS.map((opt) => {
            const active = isSelectedActive && selectedOption === opt.label;
            return (
              <div
                key={opt.label}
                style={{
                  position: "relative",
                  borderRadius: 12,
                  padding: "11px 12px",
                  backgroundColor: active ? "#2D5A27" : "#F7F5EF",
                  border: active
                    ? "1px solid #2D5A27"
                    : "1px solid rgba(27, 38, 27, 0.10)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: active ? "#FFFFFF" : "#1B261B",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {opt.label}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: active ? "rgba(255,255,255,0.85)" : "#556455",
                  }}
                >
                  {opt.hint}
                </div>

                {showTap && selectedOption === opt.label && (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "50%",
                      width: 44,
                      height: 44,
                      marginLeft: -22,
                      marginTop: -22,
                      borderRadius: "50%",
                      border: `3px solid ${COLORS.accentPrimary}`,
                      backgroundColor: "rgba(45, 90, 39, 0.20)",
                      transform: `scale(${tapRingScale})`,
                      opacity: tapRingOpacity,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Single Solid Primary CTA */}
        <div
          style={{
            height: 44,
            borderRadius: 12,
            backgroundColor: "#2D5A27",
            color: "#FFFFFF",
            fontSize: 14,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          确认并生成安全处方
        </div>
      </div>
    </div>
  );
};
