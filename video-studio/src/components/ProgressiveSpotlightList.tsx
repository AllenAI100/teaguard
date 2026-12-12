import React from "react";
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../theme";

export interface SpotlightItem {
  badge: string;
  title: string;
  subtitle: string;
  revealFrame: number;
}

interface ProgressiveSpotlightListProps {
  heading: string;
  phoneImage: string;
  items: SpotlightItem[];
}

/**
 * Component #2: ProgressiveSpotlightList (v2.0 TeaGuard Paper BG 1 #F7F5EF + Plan A LXGW WenKai headline)
 */
export const ProgressiveSpotlightList: React.FC<ProgressiveSpotlightListProps> = ({
  heading,
  phoneImage,
  items,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120 },
  });
  const phoneFloat = Math.sin(frame / 22) * 4;

  let latestActiveIdx = -1;
  items.forEach((item, idx) => {
    if (frame >= item.revealFrame) latestActiveIdx = idx;
  });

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
        padding: "78px 110px 124px",
        gap: 92,
        fontFamily: FONTS.sans,
      }}
    >
      {/* Left: Real TeaGuard Phone Preview */}
      <div
        style={{
          flex: "0 0 360px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `translateY(${(1 - phoneEnter) * 28 + phoneFloat}px) scale(${0.94 + phoneEnter * 0.06})`,
          opacity: phoneEnter,
        }}
      >
        <div
          style={{
            width: 332,
            height: 684,
            borderRadius: 34,
            overflow: "hidden",
            border: "5px solid #1B261B",
            boxShadow: "0 20px 54px rgba(27,38,27,0.14)",
            backgroundColor: COLORS.bgPaper,
          }}
        >
          <Img
            src={staticFile(phoneImage)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top center",
            }}
          />
        </div>
      </div>

      {/* Right: Dashed Placeholders -> Active Spotlight -> 35% Dimmed */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.displaySerif,
            fontSize: FONTS.headlinePx,
            fontWeight: 700,
            color: COLORS.textPrimary,
            letterSpacing: "-0.01em",
            marginBottom: 8,
          }}
        >
          {heading}
        </div>

        {items.map((item, idx) => {
          const isRevealed = frame >= item.revealFrame;
          const isCurrent = idx === latestActiveIdx;
          const nextItem = items[idx + 1];

          const revealSpring = isRevealed
            ? spring({
                frame: frame - item.revealFrame,
                fps,
                config: { damping: 20, stiffness: 190 },
              })
            : 0;

          const dimProgress =
            nextItem && frame >= nextItem.revealFrame
              ? interpolate(
                  frame - nextItem.revealFrame,
                  [0, 8],
                  [1, COLORS.dimmedOpacity],
                  { extrapolateRight: "clamp" }
                )
              : 1;

          const cardOpacity = isRevealed ? revealSpring * dimProgress : 1;

          return (
            <div
              key={item.badge}
              style={{
                minHeight: 132,
                borderRadius: 20,
                padding: "24px 30px",
                display: "flex",
                alignItems: "center",
                gap: 24,
                border: !isRevealed
                  ? `1.5px dashed ${COLORS.outline}`
                  : isCurrent
                  ? `2px solid ${COLORS.accentPrimary}`
                  : `1px solid ${COLORS.outlineVariant}`,
                backgroundColor: isRevealed
                  ? COLORS.surfaceCard
                  : "rgba(255,255,255,0.45)",
                boxShadow:
                  isRevealed && isCurrent
                    ? "0 12px 32px rgba(45, 90, 39, 0.10)"
                    : "none",
                transform: isRevealed
                  ? `translateX(${(1 - revealSpring) * 16}px) scale(${isCurrent ? 1.015 : 1})`
                  : "none",
                opacity: cardOpacity,
              }}
            >
              {isRevealed && (
                <>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 14,
                      backgroundColor: isCurrent
                        ? COLORS.accentPrimary
                        : COLORS.accentPrimarySoft,
                      color: isCurrent ? "#FFFFFF" : COLORS.accentPrimary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONTS.mono,
                      fontWeight: 700,
                      fontSize: 22,
                      flexShrink: 0,
                    }}
                  >
                    {item.badge}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div
                      style={{
                        fontSize: FONTS.cardTitlePx,
                        fontWeight: 700,
                        color: COLORS.textPrimary,
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontSize: 21,
                        color: COLORS.textMuted,
                        lineHeight: 1.45,
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
