import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, CALM_SPRING, FONTS } from "../theme";

export interface DirectoryColumn {
  num: string;
  title: string;
  badgeColor?: string;
  rows: Array<{ label: string; tag: string }>;
  activeStartFrame: number;
  activeEndFrame: number;
}

interface ChapterDirectoryGridProps {
  heading: string;
  columns: DirectoryColumn[];
  /** "markDark" = Mark Tech Workshop matte charcoal + dark cards + warm amber 1.04x focus ring; "light" = crisp studio white */
  theme?: "markDark" | "light";
}

/**
 * Component #3: ChapterDirectoryGrid (Mark Tech Workshop Signature + Light Option)
 * - Default "markDark": Matte textured dark slate + 4 dark cards + warm amber 1.04x focus jump
 */
export const ChapterDirectoryGrid: React.FC<ChapterDirectoryGridProps> = ({
  heading,
  columns,
  theme = "markDark",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isDark = theme === "markDark";

  const headerIn = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 150 },
  });

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        backgroundColor: isDark ? "#131720" : COLORS.bgParchment,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "76px 80px 124px",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Subtle matte grain overlay for Mark Tech Workshop look */}
      {isDark && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            opacity: 0.045,
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.6) 0.7px, transparent 0.7px), radial-gradient(rgba(0,0,0,0.4) 0.7px, transparent 0.7px)",
            backgroundSize: "18px 18px",
            backgroundPosition: "0 0, 9px 9px",
          }}
        />
      )}

      <div
        style={{
          fontFamily: FONTS.displaySerif,
          fontSize: 56,
          fontWeight: 700,
          color: isDark ? "#F8FAFC" : COLORS.textPrimary,
          marginBottom: 46,
          letterSpacing: "0.02em",
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * 16}px)`,
        }}
      >
        {heading}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${columns.length}, 1fr)`,
          gap: 26,
          width: "100%",
          maxWidth: 1720,
        }}
      >
        {columns.map((col, idx) => {
          const isActive =
            frame >= col.activeStartFrame && frame < col.activeEndFrame;
          const activeSpring = isActive
            ? spring({
                frame: frame - col.activeStartFrame,
                fps,
                config: { damping: 16, stiffness: 200 },
              })
            : 0;

          const cardIn = spring({
            frame: Math.max(0, frame - idx * 4),
            fps,
            config: { damping: 20, stiffness: 150 },
          });

          const scale = 1 + activeSpring * 0.04;

          return (
            <div
              key={col.num}
              style={{
                backgroundColor: isDark ? "#1B212E" : COLORS.surfaceCard,
                borderRadius: 20,
                padding: "30px 26px",
                minHeight: 470,
                display: "flex",
                flexDirection: "column",
                border: isActive
                  ? isDark
                    ? "2px solid #F59E0B"
                    : `2px solid ${COLORS.accentPrimary}`
                  : isDark
                    ? "1px solid rgba(248, 250, 252, 0.10)"
                    : `1px solid ${COLORS.outlineVariant}`,
                boxShadow: isActive
                  ? isDark
                    ? "0 0 36px rgba(245, 158, 11, 0.24)"
                    : "0 16px 38px rgba(45, 90, 39, 0.10)"
                  : "none",
                transform: `translateY(${(1 - cardIn) * 20}px) scale(${scale})`,
                opacity: cardIn * (isActive ? 1 : 0.72),
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  paddingBottom: 20,
                  marginBottom: 22,
                  borderBottom: isDark
                    ? "1px solid rgba(248, 250, 252, 0.10)"
                    : `1px solid ${COLORS.outlineVariant}`,
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: isActive
                      ? isDark
                        ? "#F59E0B"
                        : COLORS.accentPrimary
                      : isDark
                        ? "rgba(248, 250, 252, 0.08)"
                        : col.badgeColor || COLORS.accentPrimarySoft,
                    color: isActive
                      ? isDark
                        ? "#131720"
                        : "#FFFFFF"
                      : isDark
                        ? "#E2E8F0"
                        : COLORS.accentPrimary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: FONTS.mono,
                    fontWeight: 700,
                    fontSize: 21,
                    flexShrink: 0,
                  }}
                >
                  {col.num}
                </div>
                <div
                  style={{
                    fontSize: 28,
                    fontWeight: 700,
                    color: isDark ? "#F8FAFC" : COLORS.textPrimary,
                  }}
                >
                  {col.title}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 24,
                }}
              >
                {col.rows.map((row) => (
                  <div
                    key={row.label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: isActive ? 600 : 500,
                        color: isDark
                          ? isActive
                            ? "#F8FAFC"
                            : "#94A3B8"
                          : isActive
                            ? COLORS.textPrimary
                            : COLORS.textMuted,
                      }}
                    >
                      {row.label}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 18,
                        fontWeight: 600,
                        color: isDark
                          ? isActive
                            ? "#FCD34D"
                            : "#94A3B8"
                          : COLORS.accentPrimary,
                        backgroundColor: isDark
                          ? isActive
                            ? "rgba(245, 158, 11, 0.16)"
                            : "rgba(248, 250, 252, 0.06)"
                          : COLORS.accentPrimarySoft,
                        padding: "3px 10px",
                        borderRadius: 8,
                        fontVariantNumeric: "tabular-nums",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
