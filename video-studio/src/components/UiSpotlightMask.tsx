import React from "react";
import {
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CALM_SPRING, COLORS, EXPO_OUT, FONTS } from "../theme";
import { HarvestIntervalModal } from "./HarvestIntervalModal";

export interface UiSpotlightMaskProps {
  /** "report" = single TeaGuard report UI spotlight; "stitch8" = 8-screen Stitch canvas + manifest.json mapping */
  mode?: "report" | "stitch8";
  totalFrames?: number;
  /** Optional frame when "4–7天" option is tapped inside the pre-check modal before switching to report */
  harvestSelectFrame?: number;
  /** Optional frame when report enters and spotlight locks onto the top red guardrail box (defaults to 4) */
  firstTargetFrame?: number;
  /** Frame when report spotlight shifts from Red Guardrail -> Green Compliant Plan, or Stitch share card opens */
  secondTargetFrame?: number;
  /** Optional frame when Copy / Duplicate highlight triggers in stitch8 mode */
  copyClickFrame?: number;
}

const STITCH_SCREENS = [
  { id: "01 首页问诊", src: "assets/01-diagnosis-home.png" },
  { id: "02 合规处方", src: "assets/02-diagnosis-report.png" },
  { id: "03 病虫图鉴", src: "assets/03-encyclopedia-list.png" },
  { id: "04 病虫详情", src: "assets/04-pest-detail-drawer.png" },
  { id: "05 我的记录", src: "assets/05-profile-records.png" },
  { id: "06 专家会诊", src: "assets/06-expert-consult-drawer.png" },
  { id: "07 三角色门禁", src: "assets/07-auth-gate-modal.png" },
  { id: "08 专家工作台", src: "assets/08-expert-workbench-modal.png" },
];

/**
 * Independent Scenario Component: UiSpotlightMask (v2.5)
 * - Dedicated strictly to existing Mobile/Web UI explanation (never mixed with zoom)
 * - Supports "stitch8" mode to display all 8 Stitch screens with manifest.json spotlight callout
 */
export const UiSpotlightMask: React.FC<UiSpotlightMaskProps> = ({
  mode = "report",
  totalFrames = 240,
  harvestSelectFrame,
  firstTargetFrame,
  secondTargetFrame = 86,
  copyClickFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (mode === "stitch8") {
    const enter = spring({ frame, fps, config: CALM_SPRING });
    const shareFrame = secondTargetFrame ?? Math.round(totalFrames * 0.45);
    const isShareOpen = frame >= shareFrame;
    const activeIdx = isShareOpen ? 7 : 1;

    const shareCardSpring = isShareOpen
      ? spring({
          frame: frame - shareFrame,
          fps,
          config: CALM_SPRING,
        })
      : 0;

    const clickFrame = copyClickFrame ?? shareFrame + 28;
    const isCopied = frame >= clickFrame;
    const clickDt = frame - clickFrame;
    const btnScale =
      clickDt >= 0 && clickDt <= 12
        ? interpolate(clickDt, [0, 4, 12], [1, 0.94, 1], {
            extrapolateRight: "clamp",
            easing: EXPO_OUT,
          })
        : 1;
    const showClickRing = clickDt >= 0 && clickDt <= 20;
    const ringScale = showClickRing
      ? interpolate(clickDt, [0, 18], [0.55, 1.9], {
          extrapolateRight: "clamp",
          easing: EXPO_OUT,
        })
      : 1;
    const ringOpacity = showClickRing
      ? interpolate(clickDt, [0, 4, 20], [0, 0.85, 0], {
          extrapolateRight: "clamp",
        })
      : 0;

    const manifestPulse = !isShareOpen
      ? 0.55 + 0.45 * Math.sin(frame * 0.18)
      : 0;

    return (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          backgroundColor: COLORS.bgParchment,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
          padding: "76px 86px 218px",
          fontFamily: FONTS.sans,
        }}
      >
        {/* Left: Crisp 4x2 Stitch 8-Screen Gallery */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 186px)",
            gap: 16,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 14}px)`,
          }}
        >
          {STITCH_SCREENS.map((item, idx) => {
            const isHighlighted = idx === activeIdx;
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    width: 186,
                    height: 304,
                    borderRadius: 16,
                    overflow: "hidden",
                    backgroundColor: "#FFFFFF",
                    border: isHighlighted
                      ? `3px solid ${COLORS.accentWarm}`
                      : `1px solid ${COLORS.outlineVariant}`,
                    boxShadow: isHighlighted
                      ? "0 12px 28px rgba(217, 119, 6, 0.24)"
                      : "none",
                    opacity: isHighlighted ? 1 : 0.64,
                  }}
                >
                  <Img
                    src={staticFile(item.src)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "top center",
                    }}
                  />
                </div>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 14,
                    fontWeight: isHighlighted ? 700 : 500,
                    color: isHighlighted ? COLORS.accentPrimary : COLORS.textMuted,
                    textAlign: "center",
                  }}
                >
                  {item.id}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: manifest.json 1:1 Binding Explanation Card */}
        <div
          style={{
            width: 580,
            backgroundColor: "#FFFFFF",
            borderRadius: 20,
            padding: "32px 36px",
            border: !isShareOpen
              ? `2px solid ${COLORS.accentWarm}`
              : `1px solid ${COLORS.outlineVariant}`,
            borderLeft: `3px solid ${COLORS.accentPrimary}`,
            opacity: enter,
            transform: `translateY(${(1 - enter) * 14}px)`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.displaySerif,
              fontSize: 36,
              fontWeight: 700,
              color: COLORS.textPrimary,
              marginBottom: 14,
              lineHeight: 1.28,
            }}
          >
            8 屏画布先定稿，manifest 一一绑定组件
          </div>
          <div
            style={{
              fontSize: 20,
              color: COLORS.textMuted,
              lineHeight: 1.6,
              marginBottom: 20,
            }}
          >
            不在代码里边写边瞎改布局。每个 Stitch 页面通过 screenId 与 React 组件 1:1 对应，局部迭代绝不误伤其他页面。
          </div>
          <div
            style={{
              backgroundColor: !isShareOpen ? "#FFFBEB" : "#F8FAFC",
              border: !isShareOpen
                ? `2px solid rgba(217, 119, 6, ${0.45 + 0.45 * manifestPulse})`
                : `1px solid ${COLORS.outlineVariant}`,
              borderRadius: 12,
              padding: "16px 20px",
              fontFamily: FONTS.mono,
              fontSize: 17,
              lineHeight: 1.75,
              color: COLORS.textPrimary,
            }}
          >
            <div>{`"02-report": {`}</div>
            <div style={{ paddingLeft: 18, color: COLORS.accentPrimary, fontWeight: 700 }}>
              {`"screenId": "1007344580160577371/02",`}
            </div>
            <div style={{ paddingLeft: 18 }}>
              {`"component": "src/components/DiagnosisReport.tsx"`}
            </div>
            <div>{`}`}</div>
          </div>
        </div>

        {/* Lower-Middle Minimalist Share Link Card (strictly above >=115px bottom subtitle safe zone) */}
        {isShareOpen && (
          <div
            style={{
              position: "absolute",
              bottom: 132,
              left: "50%",
              transform: `translate3d(-50%, ${(1 - shareCardSpring) * 20}px, 0)`,
              opacity: shareCardSpring,
              backgroundColor: "#FFFFFF",
              borderRadius: 16,
              border: "1px solid rgba(27, 38, 27, 0.14)",
              borderLeft: `3px solid ${COLORS.accentPrimary}`,
              padding: "14px 22px",
              display: "flex",
              alignItems: "center",
              gap: 20,
              boxShadow: "0 14px 36px rgba(27, 38, 27, 0.12)",
              zIndex: 30,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 700,
                color: "#1B261B",
                letterSpacing: "-0.01em",
                whiteSpace: "nowrap",
              }}
            >
              stitch.google.com/projects/1007344580160577371
            </div>

            <div
              style={{
                position: "relative",
                borderRadius: 10,
                padding: "10px 18px",
                backgroundColor: isCopied ? "#2D5A27" : "#F7F5EF",
                border: isCopied
                  ? "1px solid #2D5A27"
                  : "1px solid rgba(27, 38, 27, 0.16)",
                color: isCopied ? "#FFFFFF" : "#1B261B",
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 700,
                whiteSpace: "nowrap",
                transform: `scale(${btnScale})`,
              }}
            >
              {isCopied ? "✓ Copied · Duplicate" : "Copy / Duplicate"}
              {showClickRing && (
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
                    transform: `scale(${ringScale})`,
                    opacity: ringOpacity,
                    pointerEvents: "none",
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Default "report" mode
  const hasPreModal =
    harvestSelectFrame !== undefined && firstTargetFrame !== undefined;
  const firstTarget = firstTargetFrame ?? 4;
  const isPreModalPhase = hasPreModal && frame < firstTarget;

  const maskOp = interpolate(
    frame,
    [firstTarget, firstTarget + 12],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const shiftStart = Math.max(firstTarget + 16, secondTargetFrame - 4);
  const shiftEnd = secondTargetFrame + 10;

  const boxTop = interpolate(frame, [shiftStart, shiftEnd], [274, 546], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });
  const boxHeight = interpolate(frame, [shiftStart, shiftEnd], [166, 152], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EXPO_OUT,
  });

  const isSecondTarget = frame >= secondTargetFrame;
  const calloutPop = spring({
    frame: isPreModalPhase
      ? frame
      : isSecondTarget
        ? frame - secondTargetFrame
        : Math.max(0, frame - firstTarget),
    fps,
    config: CALM_SPRING,
  });

  const activeAccent = isPreModalPhase
    ? COLORS.accentPrimary
    : isSecondTarget
      ? COLORS.accentPrimary
      : COLORS.accentDanger;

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
        gap: 72,
        padding: "56px 100px 128px",
        fontFamily: FONTS.sans,
      }}
    >
      <div
        style={{
          position: "relative",
          width: 368,
          height: 760,
          borderRadius: 34,
          overflow: "hidden",
          boxShadow: "0 20px 50px rgba(27,38,27,0.14)",
          border: "4px solid #1B261B",
          backgroundColor: "#FFFFFF",
        }}
      >
        {hasPreModal && frame < firstTarget + 10 && (
          <div style={{ position: "absolute", inset: 0 }}>
            <Img
              src={staticFile("assets/04-pest-detail-drawer.png")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top center",
              }}
            />
            <HarvestIntervalModal
              enterFrame={0}
              selectedOption="4–7天"
              selectFrame={harvestSelectFrame}
              exitFrame={firstTarget}
            />
          </div>
        )}

        {(!hasPreModal || frame >= firstTarget) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: hasPreModal
                ? `translate3d(${interpolate(
                    frame,
                    [firstTarget, firstTarget + 12],
                    [368, 0],
                    {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EXPO_OUT,
                    }
                  )}px, 0, 0)`
                : undefined,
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

            <div
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                top: boxTop,
                height: boxHeight,
                borderRadius: 12,
                border: `2px solid ${COLORS.accentWarm}`,
                boxShadow: `0 0 0 9999px rgba(27, 38, 27, ${0.5 * maskOp})`,
                opacity: maskOp,
                pointerEvents: "none",
              }}
            />
          </div>
        )}
      </div>

      <div
        style={{
          width: 680,
          backgroundColor: "#FFFFFF",
          borderRadius: 20,
          padding: "36px 40px",
          border: `1px solid ${COLORS.outlineVariant}`,
          borderLeft: `3px solid ${activeAccent}`,
          transform: `translateY(${(1 - calloutPop) * 14}px)`,
          opacity: calloutPop,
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
          {isPreModalPhase
            ? "关键前提确认：距采茶 4–7 天"
            : isSecondTarget
              ? "物理诱控 + 生物制剂，安全间隔 0 天"
              : "距采茶 4–7 天，代码级拦截化学农药"}
        </div>

        <div
          style={{
            fontSize: 22,
            color: COLORS.textMuted,
            lineHeight: 1.6,
          }}
        >
          {isPreModalPhase
            ? "选中「4–7 天」采茶窗口后，系统立即触发农残规则引擎校验，禁止化学农药进入处方。"
            : isSecondTarget
              ? "聚光灯遮罩压暗无关界面噪音，不晃动、不乱缩放，视线自然落到合规农事建议。"
              : "大模型只负责视觉初诊；红线规则由编译期知识库与确定性引擎硬兜底。"}
        </div>
      </div>
    </div>
  );
};
