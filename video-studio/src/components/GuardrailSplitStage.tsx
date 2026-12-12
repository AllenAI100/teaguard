import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, FONTS } from "../theme";

export interface GuardrailSplitStageProps {
  /** Frame when left card triggers the mobile red-shield guardrail intercept */
  interceptFrame: number;
  /** Frame when right card locks the red highlight onto guardrail.ts and outputs [GUARDRAIL INTERCEPTED] */
  codeLockFrame: number;
}

const GUARDRAIL_CODE = [
  { n: 1, text: "// daysToHarvest <= 7 => throw InterceptError()", color: "#94A3B8" },
  { n: 2, text: "export function checkHarvestGuardrail(daysToHarvest: number) {", color: "#E2E8F0" },
  { n: 3, text: "  if (daysToHarvest <= 7) {", color: "#FCA5A5", bold: true },
  { n: 4, text: '    throw new InterceptError("PHI_REDLINE_BLOCK");', color: "#FCA5A5", bold: true },
  { n: 5, text: "  }", color: "#E2E8F0" },
  { n: 6, text: "  return allowPrescription();", color: "#6EE7B7" },
  { n: 7, text: "}", color: "#E2E8F0" },
];

export const GuardrailSplitStage: React.FC<GuardrailSplitStageProps> = ({
  interceptFrame,
  codeLockFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = spring({
    frame,
    fps,
    config: CALM_SPRING,
  });

  const leftCardIn = spring({
    frame,
    fps,
    config: CALM_SPRING,
  });

  const rightCardIn = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: CALM_SPRING,
  });

  const isIntercepted = frame >= interceptFrame;
  const isCodeLocked = frame >= codeLockFrame;

  const alertPop = isIntercepted
    ? spring({
        frame: frame - interceptFrame,
        fps,
        config: CALM_SPRING,
      })
    : 0;

  const logPop = isCodeLocked
    ? spring({
        frame: frame - codeLockFrame,
        fps,
        config: CALM_SPRING,
      })
    : 0;

  const shieldPulse = isIntercepted
    ? 0.65 + 0.35 * Math.sin((frame - interceptFrame) * 0.45)
    : 0;

  const codePulse = isCodeLocked
    ? 0.65 + 0.35 * Math.sin((frame - codeLockFrame) * 0.45)
    : 0;

  const redBoxOp = isCodeLocked
    ? interpolate(frame, [codeLockFrame, codeLockFrame + 8], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgObsidian,
        padding: "86px 86px 128px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * 10}px)`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.displaySerif,
            fontSize: 44,
            fontWeight: 700,
            color: "#F8FAFC",
          }}
        >
          确定性安全护栏 · AI 看图理解，代码硬兜底
        </div>
        <div
          style={{
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "rgba(220, 38, 38, 0.16)",
            border: "1px solid rgba(248, 113, 113, 0.45)",
            color: "#FCA5A5",
            fontFamily: FONTS.mono,
            fontSize: 17,
            fontWeight: 700,
          }}
        >
          DETERMINISTIC GUARDRAIL
        </div>
      </div>

      {/* Dual Card Stage */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "stretch",
          gap: 36,
          flex: 1,
          marginTop: 28,
        }}
      >
        {/* Left Card: Real Mobile Guardrail Intercept */}
        <div
          style={{
            flex: 1,
            backgroundColor: COLORS.bgObsidianCard,
            borderRadius: 20,
            border: isIntercepted
              ? "2px solid #DC2626"
              : "1px solid rgba(248, 250, 252, 0.12)",
            padding: "28px 30px",
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 28,
            opacity: leftCardIn,
            transform: `translateY(${(1 - leftCardIn) * 16}px)`,
          }}
        >
          {/* Crisp Mobile Preview with Pulsing Red Guardrail Box */}
          <div
            style={{
              position: "relative",
              width: 248,
              height: 500,
              borderRadius: 28,
              overflow: "hidden",
              border: "3px solid #334155",
              backgroundColor: "#FFFFFF",
              flexShrink: 0,
            }}
          >
            <Img
              src={staticFile("assets/02-diagnosis-report.png")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top center",
              }}
            />

            {isIntercepted && (
              <div
                style={{
                  position: "absolute",
                  left: 10,
                  right: 10,
                  top: 178,
                  height: 112,
                  borderRadius: 10,
                  border: `2.5px solid rgba(239, 68, 68, ${shieldPulse})`,
                  backgroundColor: `rgba(220, 38, 38, ${0.14 * shieldPulse})`,
                  pointerEvents: "none",
                }}
              />
            )}
          </div>

          {/* Right Status + Red Shield + Intercept Alert Card */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              height: "100%",
              padding: "10px 0",
            }}
          >
            <div>
              {/* Top Status Badge + Pulsing Shield */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 22,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    backgroundColor: isIntercepted
                      ? `rgba(220, 38, 38, ${0.18 + 0.14 * shieldPulse})`
                      : "rgba(52, 211, 153, 0.14)",
                    border: isIntercepted
                      ? `1.5px solid rgba(248, 113, 113, ${shieldPulse})`
                      : "1px solid rgba(52, 211, 153, 0.35)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 2L4 5.5V11.5C4 16.5 7.4 21 12 22.5C16.6 21 20 16.5 20 11.5V5.5L12 2Z"
                      stroke={isIntercepted ? "#EF4444" : "#34D399"}
                      strokeWidth="2"
                      fill={
                        isIntercepted
                          ? `rgba(239, 68, 68, ${0.22 * shieldPulse})`
                          : "rgba(52, 211, 153, 0.15)"
                      }
                    />
                    {isIntercepted ? (
                      <path
                        d="M9.5 9.5L14.5 14.5M14.5 9.5L9.5 14.5"
                        stroke="#FCA5A5"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    ) : (
                      <path
                        d="M8.5 12.2L10.8 14.5L15.5 9.8"
                        stroke="#6EE7B7"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: isIntercepted ? "#FCA5A5" : "#6EE7B7",
                      marginBottom: 4,
                    }}
                  >
                    {isIntercepted ? "红线规则实时触发" : "AI 视觉初诊：茶小绿叶蝉"}
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      color: "#F8FAFC",
                    }}
                  >
                    {isIntercepted ? "农残安全间隔硬拦截" : "前置识别病虫特征"}
                  </div>
                </div>
              </div>

              {/* Intercept Alert Card */}
              {isIntercepted ? (
                <div
                  style={{
                    backgroundColor: "rgba(220, 38, 38, 0.16)",
                    border: "1px solid rgba(248, 113, 113, 0.35)",
                    borderLeft: "4px solid #DC2626",
                    borderRadius: 12,
                    padding: "20px 22px",
                    opacity: alertPop,
                    transform: `translateY(${(1 - alertPop) * 14}px)`,
                  }}
                >
                  <div
                    style={{
                      fontSize: 21,
                      fontWeight: 700,
                      color: "#FECACA",
                      lineHeight: 1.65,
                    }}
                  >
                    ⚠️ 农残拦截：距采茶 4 天严禁化学农药！已强行阻断 AI 处方并硬切换物理/生物方案
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(248, 250, 252, 0.10)",
                    borderLeft: "4px solid #34D399",
                    borderRadius: 12,
                    padding: "20px 22px",
                    fontSize: 19,
                    color: "#CBD5E1",
                    lineHeight: 1.65,
                  }}
                >
                  大模型完成病叶图像辨认并读取「距采茶 4 天」窗口，准备进入安全处方校验。
                </div>
              )}
            </div>

            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 16,
                color: isIntercepted ? "#FCA5A5" : "#94A3B8",
                paddingTop: 14,
                borderTop: "1px solid rgba(248, 250, 252, 0.08)",
              }}
            >
              {isIntercepted
                ? "STATUS: BLOCKED_CHEMICAL_PESTICIDE -> SAFE_BIO_FALLBACK"
                : "STEP 1: VISION_DIAGNOSIS_READY"}
            </div>
          </div>
        </div>

        {/* Right Card: guardrail.ts Core Code + Red Console Log */}
        <div
          style={{
            flex: 1.05,
            backgroundColor: COLORS.bgObsidianCard,
            borderRadius: 20,
            border: isCodeLocked
              ? "2px solid #EF4444"
              : "1px solid rgba(248, 250, 252, 0.12)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            opacity: rightCardIn,
            transform: `translateY(${(1 - rightCardIn) * 16}px)`,
          }}
        >
          <div>
            {/* Dark IDE Title Bar */}
            <div
              style={{
                height: 52,
                backgroundColor: "#151A24",
                borderBottom: "1px solid rgba(248, 250, 252, 0.10)",
                display: "flex",
                alignItems: "center",
                padding: "0 22px",
                gap: 10,
              }}
            >
              <span style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#EF4444" }} />
              <span style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#F59E0B" }} />
              <span style={{ width: 11, height: 11, borderRadius: "50%", backgroundColor: "#10B981" }} />
              <span
                style={{
                  marginLeft: 12,
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  fontWeight: 600,
                  color: "#E2E8F0",
                  backgroundColor: "rgba(255,255,255,0.06)",
                  padding: "4px 12px",
                  borderRadius: 8,
                }}
              >
                src/lib/guardrail.ts
              </span>
            </div>

            {/* 20px JetBrains Mono Code Block */}
            <div
              style={{
                position: "relative",
                padding: "28px 30px",
                fontFamily: FONTS.mono,
                fontSize: 20,
                lineHeight: 2.1,
              }}
            >
              {GUARDRAIL_CODE.map((line) => (
                <div key={line.n} style={{ display: "flex", gap: 20 }}>
                  <span
                    style={{
                      width: 24,
                      textAlign: "right",
                      color: "#64748B",
                      userSelect: "none",
                    }}
                  >
                    {line.n}
                  </span>
                  <span
                    style={{
                      color: line.color,
                      fontWeight: line.bold ? 700 : 500,
                      whiteSpace: "pre",
                    }}
                  >
                    {line.text}
                  </span>
                </div>
              ))}

              {/* Flashing Red Box on lines 3-4 (daysToHarvest <= 7 / throw new InterceptError) */}
              {isCodeLocked && (
                <div
                  style={{
                    position: "absolute",
                    left: 64,
                    right: 24,
                    top: 28 + 2 * 42 - 2,
                    height: 88,
                    borderRadius: 10,
                    border: `2.5px solid rgba(239, 68, 68, ${codePulse})`,
                    backgroundColor: `rgba(220, 38, 38, ${0.12 * codePulse})`,
                    opacity: redBoxOp,
                    pointerEvents: "none",
                  }}
                />
              )}
            </div>
          </div>

          {/* Red Console Log Output */}
          <div style={{ padding: "0 30px 28px" }}>
            {isCodeLocked ? (
              <div
                style={{
                  backgroundColor: "rgba(220, 38, 38, 0.16)",
                  border: "1px solid rgba(248, 113, 113, 0.30)",
                  borderLeft: "3px solid #EF4444",
                  borderRadius: 12,
                  padding: "16px 20px",
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#FCA5A5",
                  opacity: logPop,
                  transform: `translateY(${(1 - logPop) * 12}px)`,
                }}
              >
                [GUARDRAIL INTERCEPTED] daysToHarvest &lt;= 7 =&gt; throw InterceptError()
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid rgba(248, 250, 252, 0.08)",
                  borderRadius: 12,
                  padding: "16px 20px",
                  fontFamily: FONTS.mono,
                  fontSize: 17,
                  color: "#94A3B8",
                }}
              >
                waiting for deterministic guardrail assertion...
              </div>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
