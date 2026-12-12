import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CALM_SPRING, COLORS, EXPO_OUT, FONTS } from "../theme";

interface SingleFocusQuoteProps {
  quote: string;
  highlight?: string;
  subtext?: string;
  kicker?: string;
  /** "light" = #F8FAFC studio white, "obsidian" = #12161E dark slate, "deepTea" = #1E4629 deep tea */
  variant?: "light" | "obsidian" | "deepTea";
  /** Optional bottom CTA URL/command pill rendered cleanly above the 115px caption safe zone */
  ctaPill?: string;
}

/**
 * Gucha Pillar 01: One Clear Focal Point (v2.5 High-Contrast Tech Studio)
 */
export const SingleFocusQuote: React.FC<SingleFocusQuoteProps> = ({
  quote,
  highlight,
  subtext,
  kicker,
  variant = "light",
  ctaPill,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isDark = variant === "obsidian" || variant === "deepTea";
  const bg =
    variant === "obsidian"
      ? COLORS.bgObsidian
      : variant === "deepTea"
        ? COLORS.bgDeepTea
        : COLORS.bgPaper;
  const textMain = isDark ? "#F8FAFC" : COLORS.textPrimary;
  const textSub = isDark ? "rgba(248, 250, 252, 0.74)" : COLORS.textMuted;
  const accentText =
    variant === "obsidian"
      ? COLORS.accentEmerald
      : variant === "deepTea"
        ? "#FCD34D"
        : COLORS.accentPrimary;
  const underlineColor =
    variant === "obsidian"
      ? "rgba(52, 211, 153, 0.35)"
      : variant === "deepTea"
        ? "rgba(252, 211, 77, 0.36)"
        : "rgba(30, 70, 41, 0.28)";

  const reveal = spring({
    frame,
    fps,
    config: CALM_SPRING,
  });

  const underlinePct = interpolate(frame, [10, 28], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });

  const parts =
    highlight && quote.includes(highlight) ? quote.split(highlight) : null;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 140px 88px",
        textAlign: "center",
      }}
    >
      {kicker && (
        <div
          style={{
            marginBottom: 20,
            fontFamily: FONTS.mono,
            fontSize: 18,
            fontWeight: 600,
            letterSpacing: "0.14em",
            color:
              variant === "obsidian"
                ? COLORS.accentEmerald
                : variant === "deepTea"
                  ? "#A7C9AD"
                  : COLORS.accentPrimary,
            opacity: reveal * 0.9,
            transform: `translateY(${(1 - reveal) * 10}px)`,
          }}
        >
          {kicker}
        </div>
      )}

      <div
        style={{
          fontFamily: FONTS.displaySerif,
          fontSize: 64,
          fontWeight: 700,
          color: textMain,
          lineHeight: 1.35,
          opacity: reveal,
          transform: `translateY(${(1 - reveal) * 16}px)`,
        }}
      >
        {parts ? (
          <>
            {parts[0]}
            <span
              style={{
                color: accentText,
                position: "relative",
                display: "inline-block",
              }}
            >
              {highlight}
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 2,
                  width: `${underlinePct}%`,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: underlineColor,
                }}
              />
            </span>
            {parts.slice(1).join(highlight)}
          </>
        ) : (
          quote
        )}
      </div>

      {subtext && (
        <div
          style={{
            marginTop: 26,
            fontFamily: FONTS.sans,
            fontSize: 24,
            fontWeight: 500,
            color: textSub,
            opacity: reveal * 0.92,
          }}
        >
          {subtext}
        </div>
      )}

      {ctaPill && (
        <div
          style={{
            marginTop: 38,
            backgroundColor: "#FAF9F6",
            color: COLORS.bgDeepTea,
            fontFamily: FONTS.mono,
            fontSize: 28,
            fontWeight: 700,
            padding: "16px 38px",
            borderRadius: 12,
            boxShadow: "0 14px 36px rgba(0, 0, 0, 0.22)",
            opacity: reveal,
            transform: `translateY(${(1 - reveal) * 12}px)`,
          }}
        >
          {ctaPill}
        </div>
      )}
    </div>
  );
};
