import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { IdeZoomStage } from "../components/IdeZoomStage";
import {
  MobileSimulatorStage,
  SimulatorScreenStep,
} from "../components/MobileSimulatorStage";
import { SingleFocusQuote } from "../components/SingleFocusQuote";
import { SubtitleCue, SubtitlePill } from "../components/SubtitlePill";
import { TerminalCliStage } from "../components/TerminalCliStage";
import { ChapterItem, TopChapterBar } from "../components/TopChapterBar";
import { CALM_SPRING, COLORS, EXPO_OUT, FONTS, GlobalFonts } from "../theme";

const CHAPTERS: ChapterItem[] = [
  { index: "01", label: "工程约束破局", startFrame: 0 },
  { index: "02", label: "实机交互闭环", startFrame: 180 },
  { index: "03", label: "离线安全验货", startFrame: 600 },
  { index: "04", label: "规则与代码开源", startFrame: 990 },
];

const SUBTITLES: SubtitleCue[] = [
  { startFrame: 8, endFrame: 72, text: "茶园卫士 · Antigravity + Stitch 开源实战" },
  { startFrame: 80, endFrame: 174, text: "AI 告别塑料感，关键在 4 份工程约束" },
  { startFrame: 192, endFrame: 264, text: "首页只留一个主按钮，茶农零门槛上手" },
  { startFrame: 272, endFrame: 365, text: "点击拍叶上传，顺滑切入农事风控处方" },
  { startFrame: 372, endFrame: 472, text: "距采茶 4–7 天，红线规则硬拦截化药" },
  { startFrame: 478, endFrame: 590, text: "自动切换 0 天安全间隔的生物防治方案" },
  { startFrame: 615, endFrame: 705, text: "改完代码不用猜，跑一遍离线回归评测" },
  { startFrame: 712, endFrame: 825, text: "23 份黄金病例全绿通过，2 秒自动验货" },
  { startFrame: 832, endFrame: 978, text: "大模型负责理解，确定性引擎兜底安全红线" },
  { startFrame: 1004, endFrame: 1125, text: "把防塑料感铁律写进 ui-system.md" },
  { startFrame: 1132, endFrame: 1235, text: "1.42x 推镜聚焦红线条款，改十次不跑偏" },
  { startFrame: 1242, endFrame: 1340, text: "全部源码与 8 屏 Stitch 设计稿 MIT 开源" },
];

const SIMULATOR_SCREENS: SimulatorScreenStep[] = [
  {
    src: "assets/01-diagnosis-home.png",
    enterFrame: 0,
    noteTitle: "第 1 步 · 极简收口的拍叶入口",
    noteBody:
      "整屏只留「立即拍摄选图」一个主操作入口，隐藏所有底层技术术语，降低田间误触。",
  },
  {
    src: "assets/02-diagnosis-report.png",
    enterFrame: 96,
    scrollFromY: 0,
    scrollToY: -155,
    scrollStartFrame: 175,
    scrollEndFrame: 270,
    noteTitle: "第 2 步 · 农残红线拦截与绿色替代",
    noteBody:
      "距采茶 4–7 天自动触发化药硬拦截，纵向展开 0 天安全间隔的物理诱控与生物制剂方案。",
  },
];

/**
 * Scene 1: Creative Editorial Brand Opener (0..75) -> SingleFocusQuote (75..180)
 */
const EditorialOpenerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < 75) {
    const enter = spring({ frame, fps, config: CALM_SPRING });
    const arcDraw = interpolate(frame, [4, 42], [280, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EXPO_OUT,
    });

    return (
      <AbsoluteFill
        style={{
          backgroundColor: COLORS.bgPaper,
          alignItems: "center",
          justifyContent: "center",
          fontFamily: FONTS.sans,
        }}
      >
        {/* Subtle editorial botanical hairline arc */}
        <svg
          width="520"
          height="520"
          viewBox="0 0 520 520"
          style={{ position: "absolute", opacity: 0.22, pointerEvents: "none" }}
        >
          <circle
            cx="260"
            cy="260"
            r="220"
            fill="none"
            stroke={COLORS.accentPrimary}
            strokeWidth="1.5"
            strokeDasharray="280"
            strokeDashoffset={arcDraw}
          />
        </svg>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            transform: `scale(${0.92 + enter * 0.08})`,
            opacity: enter,
          }}
        >
          <div
            style={{
              width: 108,
              height: 108,
              borderRadius: 24,
              overflow: "hidden",
              border: `1px solid ${COLORS.outlineVariant}`,
              boxShadow: "0 14px 34px rgba(45, 90, 39, 0.12)",
            }}
          >
            <Img
              src={staticFile("assets/teaguard_logo_framed_one_bud_one_leaf.jpg")}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              style={{
                fontFamily: FONTS.displaySerif,
                fontSize: 64,
                fontWeight: 700,
                color: COLORS.accentPrimary,
                lineHeight: 1.08,
              }}
            >
              茶园卫士 · TeaGuard
            </div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 500,
                color: COLORS.textMuted,
                letterSpacing: "0.06em",
              }}
            >
              OPEN SOURCE WORKFLOW · ANTIGRAVITY + STITCH
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <Sequence from={75} durationInFrames={105} layout="none">
      <SingleFocusQuote
        variant="obsidian"
        kicker="01 · WHY ENGINEERING RULES MATTER"
        quote="差距不在模型，而在 4 份工程约束"
        highlight="4 份工程约束"
        subtext="用确定性规则 + 统一工程规范，彻底告别一眼塑料感"
      />
    </Sequence>
  );
};

/**
 * EP00CreativeDemo (v2.3)
 * - Demonstrates Content-Driven Stage Selection + Mo.D 5-Dimension Pacing & SFX discipline:
 *   1. Opener + SingleFocusQuote (0-6s)
 *   2. MobileSimulatorStage: interactive tap + slide + vertical scroll (6-20s)
 *   3. TerminalCliStage: typed command + progressive PASS badges (20-33s)
 *   4. IdeZoomStage: 24px light IDE + 2x cursor + 1.42x EXPO_OUT zoom + repo CTA (33-45s)
 */
export const EP00CreativeDemo: React.FC = () => {
  const frame = useCurrentFrame();
  // Auto-hide top-left breadcrumb during IDE close-up zoom (frames 1008..1125)
  const hideBreadcrumb = frame >= 1008 && frame <= 1125;
  // Switch TopChapterBar to light-on-dark contrast during Obsidian pivot (75..180) and Obsidian Terminal (600..990)
  const isDeepBg = (frame >= 75 && frame < 180) || (frame >= 600 && frame < 990);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPaper }}>
      <GlobalFonts />

      {/* Continuous subtle (-24dB) warm ambient BGM */}
      <Sequence from={0} durationInFrames={1350}>
        <Audio src={staticFile("audio/bgm_full_45s.wav")} volume={1} />
      </Sequence>

      {/* Frame-synced Micro-SFX (>= 1.2s spacing between cues) */}
      <Sequence from={0} durationInFrames={45}>
        <Audio src={staticFile("audio/chime_soft.wav")} volume={0.75} />
      </Sequence>
      <Sequence from={82} durationInFrames={12}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.75} />
      </Sequence>

      {/* Simulator tap & slide cues */}
      <Sequence from={240} durationInFrames={12}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.78} />
      </Sequence>
      <Sequence from={278} durationInFrames={18}>
        <Audio src={staticFile("audio/whoosh_air.wav")} volume={0.62} />
      </Sequence>

      {/* Terminal progressive PASS & summary cues */}
      <Sequence from={666} durationInFrames={12}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.75} />
      </Sequence>
      <Sequence from={720} durationInFrames={12}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.78} />
      </Sequence>
      <Sequence from={765} durationInFrames={12}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.82} />
      </Sequence>

      {/* IDE 1.42x zoom, red box & repo CTA cues */}
      <Sequence from={1008} durationInFrames={18}>
        <Audio src={staticFile("audio/whoosh_air.wav")} volume={0.65} />
      </Sequence>
      <Sequence from={1048} durationInFrames={12}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.82} />
      </Sequence>
      <Sequence from={1145} durationInFrames={45}>
        <Audio src={staticFile("audio/chime_soft.wav")} volume={0.75} />
      </Sequence>

      {/* Visual Sequences (45s = 1350 frames @ 30fps) */}
      <Sequence from={0} durationInFrames={180}>
        <EditorialOpenerScene />
      </Sequence>

      <Sequence from={180} durationInFrames={420}>
        <MobileSimulatorStage
          mode="interactive"
          screens={SIMULATOR_SCREENS}
          taps={[{ frame: 60, x: 184, y: 365 }]}
        />
      </Sequence>

      <Sequence from={600} durationInFrames={390}>
        <TerminalCliStage
          windowTitle="zsh — ~/TeaGuardian"
          promptPrefix="teaguard %"
          command="npm run eval:offline"
          typeStartFrame={12}
          typeEndFrame={48}
          lines={[
            { revealFrame: 56, text: "> teaguard@0.5.0 eval:offline", tone: "muted" },
            { revealFrame: 70, text: "编译 13 类茶园病虫害知识库与安全间隔矩阵...", tone: "default", badge: "DONE" },
            { revealFrame: 92, text: "校验采茶前 4–7 天化学农药硬拦截用例 (9 组)...", tone: "success", badge: "PASS" },
            { revealFrame: 120, text: "校验 23 份黄金病例离线回归测试...", tone: "success", badge: "23 / 23" },
          ]}
          summaryBanner={{
            revealFrame: 165,
            title: "23 / 23 黄金病例全绿通过 · 0 农残红线漏拦",
            detail: "确定性护栏耗时 1.82s 完成本地回归验货，无需消耗大模型 Token",
            tone: "success",
          }}
        />
      </Sequence>

      <Sequence from={990} durationInFrames={360}>
        <IdeZoomStage />
      </Sequence>

      {/* Persistent Global Overlays */}
      <TopChapterBar
        chapters={CHAPTERS}
        totalChapters="04"
        hideBreadcrumb={hideBreadcrumb}
        darkBg={isDeepBg}
      />
      <SubtitlePill cues={SUBTITLES} />
    </AbsoluteFill>
  );
};
