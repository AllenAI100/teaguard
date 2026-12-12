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
import {
  ChapterDirectoryGrid,
  DirectoryColumn,
} from "../components/ChapterDirectoryGrid";
import { IdeZoomStage } from "../components/IdeZoomStage";
import {
  ProgressiveSpotlightList,
  SpotlightItem,
} from "../components/ProgressiveSpotlightList";
import { SubtitlePill } from "../components/SubtitlePill";
import { TerminalCliStage } from "../components/TerminalCliStage";
import { TopChapterBar } from "../components/TopChapterBar";
import { UiSpotlightMask } from "../components/UiSpotlightMask";
import ep00TightTimeline from "../data/ep00-tight-timeline.json";
import { COLORS, FONTS, GlobalFonts } from "../theme";

type BeatItem = (typeof ep00TightTimeline.beats)[number];

const BEATS = ep00TightTimeline.beats;
const BEAT_BY_ID = Object.fromEntries(BEATS.map((b) => [b.id, b])) as Record<
  string,
  BeatItem
>;

const SFX_FILE_MAP: Record<string, string> = {
  pop_crisp: "audio/pop_crisp.wav",
  focus_tick: "audio/focus_tick.wav",
  whoosh_air: "audio/whoosh_air.wav",
};

const SplitContrastStage: React.FC<{ switchFrame: number }> = ({
  switchFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const introRight = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 190 },
  });
  const introLeft = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 18, stiffness: 190 },
  });

  // On beat b02 startFrame, smoothly swing visual emphasis from TeaGuard (right) to AI Slop (left)
  const swing = spring({
    frame: Math.max(0, frame - switchFrame),
    fps,
    config: { damping: 18, stiffness: 200 },
  });

  const leftOpacity = interpolate(swing, [0, 1], [0.5, 1]) * introLeft;
  const leftScale = interpolate(swing, [0, 1], [0.95, 1.03]);
  const rightOpacity = interpolate(swing, [0, 1], [1, 0.58]) * introRight;
  const rightScale = interpolate(swing, [0, 1], [1.02, 0.96]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgPaper,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 56,
        padding: "88px 96px 124px",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Left: Typical AI Slop anti-example */}
      <div
        style={{
          width: 650,
          height: 590,
          borderRadius: 24,
          padding: 36,
          background:
            "linear-gradient(135deg, #2E1065 0%, #4C1D95 45%, #1E1B4B 100%)",
          border:
            swing > 0.5
              ? "3px solid #FB7185"
              : "2px solid rgba(225,29,72,0.45)",
          boxShadow:
            swing > 0.5
              ? "0 24px 64px rgba(225,29,72,0.30)"
              : "0 16px 40px rgba(76,29,149,0.16)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: leftOpacity,
          transform: `translateY(${(1 - introLeft) * 20}px) scale(${leftScale})`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "#E11D48",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 22,
          }}
        >
          ✕ 平时 AI 写出来的页面
        </div>
        <div
          style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            border: "1px solid rgba(255,255,255,0.28)",
            borderRadius: 28,
            padding: 28,
            color: "#E9D5FF",
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, marginBottom: 14 }}>
            AI 智能超级工作台
          </div>
          <div style={{ fontSize: 21, opacity: 0.9, lineHeight: 1.65 }}>
            一上来就套紫蓝渐变加毛玻璃 · 圆角和按钮互相打架 · 改两轮风格彻底乱掉
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
            <div
              style={{
                padding: "12px 24px",
                borderRadius: 999,
                background: "linear-gradient(90deg,#EC4899,#8B5CF6)",
                color: "#FFF",
                fontWeight: 700,
              }}
            >
              立即体验!
            </div>
            <div
              style={{
                padding: "12px 24px",
                borderRadius: 8,
                background: "linear-gradient(90deg,#06B6D4,#3B82F6)",
                color: "#FFF",
                fontWeight: 700,
              }}
            >
              配置 API Key
            </div>
          </div>
        </div>
        <div style={{ fontSize: 20, color: "#FECDD3", fontWeight: 600 }}>
          痛点：塑料感重 · 没法连续迭代
        </div>
      </div>

      {/* Right: TeaGuard Real Antigravity + Google Stitch Output */}
      <div
        style={{
          width: 750,
          height: 590,
          borderRadius: 24,
          padding: 36,
          backgroundColor: "#FFFFFF",
          border:
            swing < 0.5
              ? "3px solid #2D5A27"
              : "1px solid rgba(27,38,27,0.16)",
          boxShadow:
            swing < 0.5
              ? "0 24px 60px rgba(45,90,39,0.16)"
              : "0 12px 32px rgba(27,38,27,0.08)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: rightOpacity,
          transform: `translateY(${(1 - introRight) * 20}px) scale(${rightScale})`,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignSelf: "flex-start",
            padding: "8px 18px",
            borderRadius: 999,
            backgroundColor: "#2D5A27",
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 22,
          }}
        >
          ✓ 茶园卫士 · TeaGuard（MIT 开源）
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 22,
            alignItems: "center",
          }}
        >
          {[
            "assets/01-diagnosis-home.png",
            "assets/02-diagnosis-report.png",
            "assets/03-encyclopedia-list.png",
          ].map((src) => (
            <div
              key={src}
              style={{
                width: 200,
                height: 390,
                borderRadius: 22,
                overflow: "hidden",
                border: "3px solid #1B261B",
                boxShadow: "0 12px 28px rgba(27,38,27,0.16)",
                backgroundColor: "#FFFFFF",
              }}
            >
              <Img
                src={staticFile(src)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "top center",
                }}
              />
            </div>
          ))}
        </div>

        <div style={{ fontSize: 20, color: "#2D5A27", fontWeight: 700 }}>
          Antigravity + Google Stitch · 统一宣纸风格 · 农残红线护栏
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EP00TightSlice: React.FC = () => {
  const frame = useCurrentFrame();

  const b01 = BEAT_BY_ID.b01;
  const b02 = BEAT_BY_ID.b02;
  const b03 = BEAT_BY_ID.b03;
  const b04 = BEAT_BY_ID.b04;
  const b05 = BEAT_BY_ID.b05;
  const b06 = BEAT_BY_ID.b06;
  const b07 = BEAT_BY_ID.b07;
  const b08 = BEAT_BY_ID.b08;
  const b09 = BEAT_BY_ID.b09;
  const b10 = BEAT_BY_ID.b10;
  const b11 = BEAT_BY_ID.b11;
  const b12 = BEAT_BY_ID.b12;
  const totalFrames = ep00TightTimeline.totalFrames;

  // Group span calculations (100% locked to measured WAV durations)
  const g1Start = 0;
  const g1Dur = b03.startFrame;

  const g2Start = b03.startFrame;
  const g2Dur = b06.startFrame - b03.startFrame;

  const g3Start = b06.startFrame;
  const g3Dur = b09.startFrame - b06.startFrame;
  const b07Rel = b07.startFrame - b06.startFrame;
  const b07Col3Rel = b07Rel + Math.round(b07.audioFrames * 0.48);
  const b08Rel = b08.startFrame - b06.startFrame;

  const g4Start = b09.startFrame;
  const g4Dur = b11.startFrame - b09.startFrame;
  const b10Rel = b10.startFrame - b09.startFrame;

  const g5Start = b11.startFrame;
  const g5Dur = b12.startFrame - b11.startFrame;

  const g6Start = b12.startFrame;
  const g6Dur = totalFrames - b12.startFrame;
  const zoomHoldEnd = Math.max(85, Math.min(g6Dur - 65, 115));

  // Progressive 3-item constraint list synced to b03 -> b04 -> b05
  const constraintItems: SpotlightItem[] = [
    {
      badge: "01",
      title: "设计规范文件 DESIGN.md",
      subtitle: "把配色和字号直接写死，改多少轮都不跑偏",
      revealFrame: 0,
    },
    {
      badge: "02",
      title: "Google Stitch 8 屏先定稿",
      subtitle: "用 manifest 把每个设计稿一一对应到代码组件",
      revealFrame: b04.startFrame - b03.startFrame,
    },
    {
      badge: "03",
      title: "界面红线 rules 规则文件",
      subtitle: "明确禁用毛玻璃，每个页面只保留 1 个实心主按钮",
      revealFrame: b05.startFrame - b03.startFrame,
    },
  ];

  // Mark 4-col dark matrix synced to b06 -> b07(split) -> b08
  const directoryColumns: DirectoryColumn[] = [
    {
      num: "01",
      title: "需求与最小闭环",
      badgeColor: "#34D399",
      rows: [
        { label: "怎么划清需求边界", tag: "EP 01" },
        { label: "跑通第一个可用闭环", tag: "Commit #1" },
      ],
      activeStartFrame: 0,
      activeEndFrame: b07Rel,
    },
    {
      num: "02",
      title: "Stitch 8 屏设计",
      badgeColor: "#38BDF8",
      rows: [
        { label: "8 屏整体风格定稿", tag: "Stitch" },
        { label: "设计稿与代码双向同步", tag: "manifest" },
      ],
      activeStartFrame: b07Rel,
      activeEndFrame: b07Col3Rel,
    },
    {
      num: "03",
      title: "Rules 删前 vs 删后",
      badgeColor: "#F59E0B",
      rows: [
        { label: "删掉规则：塑料感立刻回流", tag: "对比实测" },
        { label: "开启规则：零毛玻璃全屏一致", tag: "ui-system" },
      ],
      activeStartFrame: b07Col3Rel,
      activeEndFrame: b08Rel,
    },
    {
      num: "04",
      title: "安全拦截与换皮",
      badgeColor: "#A78BFA",
      rows: [
        { label: "确定性代码拦住农残红线", tag: "Guardrail" },
        { label: "10 分钟换皮你自己的项目", tag: "MIT 模板" },
      ],
      activeStartFrame: b08Rel,
      activeEndFrame: g3Dur,
    },
  ];

  // Auto-invert top chapter bar strictly when dark obsidian backdrop is visible
  const isDarkBg =
    (frame >= g3Start && frame < g4Start) ||
    (frame >= g5Start && frame < g6Start);

  // Hide top-left breadcrumb during close-up IDE zoom so zero text overlap occurs
  const hideBreadcrumb =
    frame >= g6Start + 8 && frame <= g6Start + zoomHoldEnd + 18;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPaper }}>
      <GlobalFonts />

      {/* Dry Crisp Voiceover Track + Frame-Synced Micro-SFX (ZERO sleepy BGM) */}
      {BEATS.map((beat) => {
        const sfxPath = SFX_FILE_MAP[beat.sfxCue];
        return (
          <Sequence
            key={`audio-${beat.id}`}
            from={beat.startFrame}
            durationInFrames={beat.durationInFrames}
          >
            <Audio src={staticFile(beat.audioFile)} volume={1} />
            {sfxPath ? (
              <Audio
                src={staticFile(sfxPath)}
                volume={beat.sfxCue === "whoosh_air" ? 0.34 : 0.42}
              />
            ) : null}
          </Sequence>
        );
      })}

      {/* Extra crisp pop on b07 Column 3 switch ("以及删掉界面规则前后的实测对比") */}
      <Sequence from={g3Start + b07Col3Rel} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.42} />
      </Sequence>

      {/* Extra crisp pop on IDE Zoom Stage GitHub repo pill reveal */}
      <Sequence from={g6Start + zoomHoldEnd + 20} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.42} />
      </Sequence>

      {/* Stage 1 (b01 + b02): Split Contrast — TeaGuard (b01) -> AI Slop purple trap (b02) */}
      <Sequence from={g1Start} durationInFrames={g1Dur}>
        <SplitContrastStage switchFrame={b02.startFrame} />
      </Sequence>

      {/* Stage 2 (b03 + b04 + b05): 3 Core Engineering Constraints Checklist */}
      <Sequence from={g2Start} durationInFrames={g2Dur}>
        <ProgressiveSpotlightList
          heading="解决风格跑偏：仓库里的 3 个核心约束"
          phoneImage="assets/01-diagnosis-home.png"
          items={constraintItems}
        />
      </Sequence>

      {/* Stage 3 (b06 + b07 + b08): Mark 4-Column Obsidian Matrix */}
      <Sequence from={g3Start} durationInFrames={g3Dur}>
        <ChapterDirectoryGrid
          heading="6 期实战拆解 · 按真实 Git 提交分 4 块"
          theme="markDark"
          columns={directoryColumns}
        />
      </Sequence>

      {/* Stage 4 (b09 + b10): Live Report Red Guardrail -> Safe Bio/Physical Plan */}
      <Sequence from={g4Start} durationInFrames={g4Dur}>
        <UiSpotlightMask
          mode="report"
          totalFrames={g4Dur}
          secondTargetFrame={b10Rel}
        />
      </Sequence>

      {/* Stage 5 (b11): Obsidian Terminal Eval (2s · 23/23 PASS) */}
      <Sequence from={g5Start} durationInFrames={g5Dur}>
        <TerminalCliStage
          theme="obsidian"
          windowTitle="zsh — TeaGuard Offline Eval"
          promptPrefix="teaguard %"
          command="npm run eval:offline"
          typeStartFrame={4}
          typeEndFrame={32}
          lines={[
            {
              revealFrame: 42,
              text: "[eval] Loading 23 clinical tea pest cases...",
              tone: "muted",
            },
            {
              revealFrame: 70,
              text: "[guardrail] Pre-harvest window (4–7d) chemical block",
              tone: "default",
              badge: "VERIFIED",
            },
            {
              revealFrame: 98,
              text: "[eval] 23 / 23 cases passed guardrail & prescription checks",
              tone: "success",
              badge: "PASS",
            },
          ]}
          summaryBanner={{
            revealFrame: 120,
            title: "23 / 23 ALL PASS (1.84s)",
            detail: "零漏拦 · 离线全绿通过，才执行 git commit 提交",
            tone: "success",
          }}
        />
      </Sequence>

      {/* Stage 6 (b12): IDE Close-Up on Rules + Open-Source GitHub CTA */}
      <Sequence from={g6Start} durationInFrames={g6Dur}>
        <IdeZoomStage
          filePath=".agents/rules/ui-system.md"
          showRepoPill={true}
          zoomHoldEndFrame={zoomHoldEnd}
        />
      </Sequence>

      {/* Top Chapter Breadcrumb */}
      <TopChapterBar
        chapters={ep00TightTimeline.chapters}
        totalChapters="04"
        darkBg={isDarkBg}
        hideBreadcrumb={hideBreadcrumb}
      />

      {/* Bottom Burned-In Subtitles (>= 115px bottom clearance guaranteed) */}
      <SubtitlePill cues={ep00TightTimeline.subtitles} />
    </AbsoluteFill>
  );
};
