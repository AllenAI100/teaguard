import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../theme";

export interface ChapterItem {
  index: string;
  label: string;
  startFrame: number;
}

interface TopChapterBarProps {
  chapters: ChapterItem[];
  totalChapters: string;
  hideBreadcrumb?: boolean;
  darkBg?: boolean;
}

/**
 * Component #1: TopChapterBar (v2.4 Dynamic Contrast Edition)
 * - Adapts progress track & breadcrumb contrast automatically when deep-tea BG 3 (#214228) is active
 */
export const TopChapterBar: React.FC<TopChapterBarProps> = ({
  chapters,
  totalChapters,
  hideBreadcrumb = false,
  darkBg = false,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progressPct = interpolate(frame, [0, durationInFrames - 1], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let active = chapters[0];
  for (const ch of chapters) {
    if (frame >= ch.startFrame) {
      active = ch;
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: "100%",
          height: 3,
          backgroundColor: darkBg
            ? "rgba(250, 249, 246, 0.16)"
            : "rgba(27, 38, 27, 0.08)",
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: "100%",
            backgroundColor: darkBg ? "#A7C9AD" : COLORS.accentPrimary,
          }}
        />
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "18px 36px",
          fontFamily: FONTS.sans,
          fontSize: FONTS.chapterLabelPx,
          letterSpacing: "0.02em",
          opacity: hideBreadcrumb ? 0 : 1,
        }}
      >
        <span
          style={{
            fontFamily: FONTS.mono,
            fontWeight: 700,
            color: darkBg ? "#A7C9AD" : COLORS.accentPrimary,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {active.index} / {totalChapters}
        </span>
        <span
          style={{
            color: darkBg ? "rgba(250, 249, 246, 0.82)" : COLORS.textMuted,
            fontWeight: 500,
          }}
        >
          {active.label}
        </span>
      </div>
    </div>
  );
};
