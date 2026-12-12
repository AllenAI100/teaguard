import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONTS } from "../theme";

export interface SubtitleCue {
  startFrame: number;
  endFrame: number;
  text: string;
}

/**
 * Gary-style crisp single-line bottom caption pill (8-16 chars per cue)
 */
export const SubtitlePill: React.FC<{ cues: SubtitleCue[] }> = ({ cues }) => {
  const frame = useCurrentFrame();
  const active = cues.find((c) => frame >= c.startFrame && frame < c.endFrame);
  if (!active) return null;

  const local = frame - active.startFrame;
  const remaining = active.endFrame - frame;
  const opacity = Math.min(
    interpolate(local, [0, 5], [0, 1], { extrapolateRight: "clamp" }),
    interpolate(remaining, [0, 4], [0, 1], { extrapolateRight: "clamp" })
  );
  const translateY = interpolate(local, [0, 6], [6, 0], {
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 44,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        zIndex: 60,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          backgroundColor: COLORS.subtitleBg,
          color: "#FFFFFF",
          fontFamily: FONTS.sans,
          fontSize: FONTS.subtitlePx,
          fontWeight: 600,
          padding: "10px 26px",
          borderRadius: 12,
          letterSpacing: "0.02em",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 8px 28px rgba(0,0,0,0.35)",
          whiteSpace: "nowrap",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
