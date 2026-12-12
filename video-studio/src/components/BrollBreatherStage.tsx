import React from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, EXPO_OUT, FONTS } from "../theme";

export type BrollBreatherMode = "video" | "pestMacro" | "stitchPan";

export interface BrollBreatherStageProps {
  mode: BrollBreatherMode;
  /** Used when mode === "video" */
  videoSrc?: string;
  startFromFrame?: number;
  badgeText?: string;
  captionTitle?: string;
  captionSub?: string;
  /** Used for smooth pan / zoom spans across component duration */
  durationInFrames?: number;
}

const PEST_SAMPLES = [
  {
    src: "assets/broll/tea_leafhopper_damage.jpg",
    title: "茶小绿叶蝉",
    desc: "嫩叶焦边发黄 · 芽头长不大",
    highlight: true,
    tag: "高频问诊",
  },
  {
    src: "assets/broll/tea_blister_blight.jpg",
    title: "茶饼病",
    desc: "叶背白粉鼓包 · 雨季高发",
    highlight: false,
    tag: "对照图鉴",
  },
  {
    src: "assets/broll/tea_anthracnose_leaf.jpg",
    title: "茶炭疽病",
    desc: "叶缘褐色病斑 · 潮湿传播",
    highlight: false,
    tag: "对照图鉴",
  },
];

const STITCH_8_SCREENS = [
  { src: "assets/01-diagnosis-home.png", label: "01 首页问诊" },
  { src: "assets/02-diagnosis-report.png", label: "02 农残处方" },
  { src: "assets/03-encyclopedia-list.png", label: "03 病虫图鉴" },
  { src: "assets/04-pest-detail-drawer.png", label: "04 病症抽屉" },
  { src: "assets/05-profile-records.png", label: "05 茶园档案" },
  { src: "assets/06-expert-consult-drawer.png", label: "06 专家会诊" },
  { src: "assets/07-auth-gate-modal.png", label: "07 身份切换" },
  { src: "assets/08-expert-workbench-modal.png", label: "08 专家审单" },
];

export const BrollBreatherStage: React.FC<BrollBreatherStageProps> = ({
  mode,
  videoSrc = "assets/broll/broll_01_teagarden.mp4",
  startFromFrame = 0,
  badgeText = "真实工作流实景",
  captionTitle = "从代码约束到实机交付",
  captionSub,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (mode === "video") {
    const scale = interpolate(
      frame,
      [0, Math.max(durationInFrames - 1, 1)],
      [1.0, 1.05],
      { extrapolateRight: "clamp" }
    );
    const cardIn = spring({
      frame: Math.max(0, frame - 4),
      fps,
      config: { damping: 20, stiffness: 185 },
    });

    return (
      <AbsoluteFill style={{ backgroundColor: "#0F172A", overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `scale(${scale})`,
            transformOrigin: "center center",
          }}
        >
          <OffthreadVideo
            muted
            src={staticFile(videoSrc)}
            startFrom={startFromFrame}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </div>

        {/* Subtle top & bottom gradient scrims so TopChapterBar & SubtitlePill remain sharp */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(15,23,42,0.52) 0%, rgba(15,23,42,0.06) 24%, rgba(15,23,42,0.08) 68%, rgba(15,23,42,0.68) 100%)",
          }}
        />

        {/* Editorial badge card strictly above the >=115px bottom caption safe zone */}
        <div
          style={{
            position: "absolute",
            left: 88,
            bottom: 135,
            backgroundColor: "#12161E",
            border: "1px solid rgba(255,255,255,0.14)",
            borderLeft: "4px solid #34D399",
            borderRadius: 14,
            padding: "18px 26px",
            maxWidth: 640,
            opacity: cardIn,
            transform: `translateY(${(1 - cardIn) * 18}px)`,
            fontFamily: FONTS.sans,
          }}
        >
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: "#34D399",
              letterSpacing: "0.06em",
              marginBottom: 6,
            }}
          >
            {badgeText}
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "#F8FAFC",
              lineHeight: 1.32,
            }}
          >
            {captionTitle}
          </div>
          {captionSub ? (
            <div
              style={{
                fontSize: 18,
                color: "rgba(248, 250, 252, 0.78)",
                marginTop: 6,
              }}
            >
              {captionSub}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  if (mode === "pestMacro") {
    const headIn = spring({
      frame,
      fps,
      config: { damping: 20, stiffness: 180 },
    });
    const zoom = interpolate(
      frame,
      [0, Math.max(durationInFrames - 1, 1)],
      [1.0, 1.045],
      { extrapolateRight: "clamp" }
    );

    return (
      <AbsoluteFill
        style={{
          backgroundColor: COLORS.bgPaper,
          padding: "88px 88px 128px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          fontFamily: FONTS.sans,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.displaySerif,
            fontSize: 48,
            fontWeight: 700,
            color: COLORS.textPrimary,
            marginBottom: 36,
            opacity: headIn,
            transform: `translateY(${(1 - headIn) * 14}px)`,
          }}
        >
          茶园真实病叶样本 · 拍图即识别
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            gap: 32,
            alignItems: "stretch",
            width: "100%",
          }}
        >
          {PEST_SAMPLES.map((item, idx) => {
            const cardIn = spring({
              frame: Math.max(0, frame - idx * 4),
              fps,
              config: { damping: 18, stiffness: 190 },
            });
            return (
              <div
                key={item.title}
                style={{
                  flex: 1,
                  backgroundColor: "#FFFFFF",
                  borderRadius: 20,
                  border: item.highlight
                    ? "3px solid #2D5A27"
                    : "1px solid #E2E0D8",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  opacity: cardIn,
                  transform: `translateY(${(1 - cardIn) * 18}px) scale(${item.highlight ? 1.02 : 0.98})`,
                }}
              >
                <div
                  style={{
                    height: 390,
                    width: "100%",
                    overflow: "hidden",
                    position: "relative",
                    backgroundColor: "#1B261B",
                  }}
                >
                  <Img
                    src={staticFile(item.src)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: `scale(${item.highlight ? zoom : 1.0 + (zoom - 1.0) * 0.5})`,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: 16,
                      left: 16,
                      padding: "6px 14px",
                      borderRadius: 999,
                      backgroundColor: item.highlight ? "#2D5A27" : "#12161E",
                      color: "#FFFFFF",
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                  >
                    {item.tag}
                  </div>
                </div>
                <div style={{ padding: "22px 24px" }}>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 700,
                      color: item.highlight ? "#2D5A27" : COLORS.textPrimary,
                      marginBottom: 6,
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: 19, color: COLORS.textMuted }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  // mode === "stitchPan"
  const panX = interpolate(
    frame,
    [0, Math.max(durationInFrames - 1, 1)],
    [40, -680],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    }
  );
  const headIn = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 185 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgPaper,
        padding: "88px 0 128px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        overflow: "hidden",
        fontFamily: FONTS.sans,
      }}
    >
      <div
        style={{
          paddingLeft: 88,
          paddingRight: 88,
          marginBottom: 34,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          opacity: headIn,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.displaySerif,
            fontSize: 46,
            fontWeight: 700,
            color: COLORS.textPrimary,
          }}
        >
          Google Stitch 8 屏全览定稿（MIT 开源可一键 Remix）
        </div>
        <div
          style={{
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "#E8F3E8",
            border: "1px solid #2D5A27",
            color: "#2D5A27",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          8 Screens · 1:1 Synced
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "row",
          gap: 32,
          paddingLeft: 48,
          transform: `translateX(${panX}px)`,
        }}
      >
        {STITCH_8_SCREENS.map((screen, idx) => (
          <div
            key={screen.src}
            style={{
              width: 258,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                width: 240,
                height: 480,
                borderRadius: 24,
                overflow: "hidden",
                border: idx < 2 ? "3px solid #2D5A27" : "3px solid #1B261B",
                backgroundColor: "#FFFFFF",
                boxShadow: "0 14px 30px rgba(15, 23, 42, 0.10)",
              }}
            >
              <Img
                src={staticFile(screen.src)}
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
                fontSize: 18,
                fontWeight: 700,
                color: idx < 2 ? "#2D5A27" : COLORS.textPrimary,
              }}
            >
              {screen.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
