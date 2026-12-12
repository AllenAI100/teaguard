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
import { PerspectiveFlowCanvas } from "../components/PerspectiveFlowCanvas";
import {
  ProgressiveSpotlightList,
  SpotlightItem,
} from "../components/ProgressiveSpotlightList";
import { SubtitleCue, SubtitlePill } from "../components/SubtitlePill";
import { ChapterItem, TopChapterBar } from "../components/TopChapterBar";
import { UiSpotlightAndZoom } from "../components/UiSpotlightAndZoom";
import { COLORS, FONTS, GlobalFonts } from "../theme";

const CHAPTERS: ChapterItem[] = [
  { index: "01", label: "告别 AI 塑料感", startFrame: 0 },
  { index: "02", label: "三个真实解法", startFrame: 180 },
  { index: "03", label: "四件套工程链路", startFrame: 450 },
  { index: "04", label: "6 期伴学目录", startFrame: 750 },
  { index: "05", label: "护栏与代码铁律", startFrame: 1020 },
];

const SUBTITLES: SubtitleCue[] = [
  { startFrame: 12, endFrame: 74, text: "茶园卫士 · Antigravity + Stitch 开源实战" },
  { startFrame: 78, endFrame: 132, text: "为什么 AI 写的页面一眼就是塑料感？" },
  { startFrame: 132, endFrame: 178, text: "差距不在模型，而在 4 份工程约束文件" },
  { startFrame: 195, endFrame: 285, text: "第一：用 DESIGN.md 锁死全站审美规范" },
  { startFrame: 288, endFrame: 368, text: "第二：Stitch 8 屏先定稿，双向同步不跑偏" },
  { startFrame: 370, endFrame: 446, text: "第三：确定性护栏 + 离线评测守住红线" },
  { startFrame: 465, endFrame: 545, text: "从设计规范出发，让每一步都可验证" },
  { startFrame: 548, endFrame: 625, text: "8 屏画布通过 manifest.json 绑定组件" },
  { startFrame: 628, endFrame: 744, text: "改完代码跑离线评测，2 秒全绿验货" },
  { startFrame: 765, endFrame: 835, text: "接下来 6 期视频，按真实 Git 演进逐一拆透" },
  { startFrame: 838, endFrame: 910, text: "从 Stitch 双向同步到 UI 铁律对照实验" },
  { startFrame: 912, endFrame: 1014, text: "大结局现场 10 分钟换皮并免费上线" },
  { startFrame: 1032, endFrame: 1102, text: "采茶前 7 天，确定性规则硬拦截化药" },
  { startFrame: 1104, endFrame: 1168, text: "自动切换 0 天安全间隔的绿色方案" },
  { startFrame: 1184, endFrame: 1298, text: "把防塑料感铁律写进 ui-system.md" },
  { startFrame: 1300, endFrame: 1348, text: "全部源码与 8 屏设计稿已 MIT 开源" },
];

const SPOTLIGHT_ITEMS: SpotlightItem[] = [
  {
    badge: "01",
    title: "告别「AI 塑料感」",
    subtitle: "用 .stitch/DESIGN.md 锁死宣纸底色、字阶与 3 级圆角",
    revealFrame: 30,
  },
  {
    badge: "02",
    title: "绝不越改越乱",
    subtitle: "Google Stitch 8 屏定稿 + manifest.json 1:1 绑定组件",
    revealFrame: 110,
  },
  {
    badge: "03",
    title: "敢上线的商用护栏",
    subtitle: "大模型负责理解，确定性规则引擎 + eval:offline 兜底红线",
    revealFrame: 190,
  },
];

const DIRECTORY_COLUMNS: DirectoryColumn[] = [
  {
    num: "1",
    title: "需求与原型",
    badgeColor: "#E8F3E8",
    rows: [
      { label: "渐进式 PRD 写法", tag: "EP 01" },
      { label: "v0.1 最小闭环", tag: "v0.1.0" },
      { label: "Git 时光机拆解", tag: "v0.2.0" },
    ],
    activeStartFrame: 25,
    activeEndFrame: 85,
  },
  {
    num: "2",
    title: "Stitch 设计",
    badgeColor: "#E8F3E8",
    rows: [
      { label: "编写 DESIGN.md", tag: "EP 02" },
      { label: "8 屏一键 Remix", tag: "10s" },
      { label: "manifest 双向同步", tag: "1:1" },
    ],
    activeStartFrame: 85,
    activeEndFrame: 145,
  },
  {
    num: "3",
    title: "AI 铁律规则",
    badgeColor: "#E8F3E8",
    rows: [
      { label: "ui-system.md 红线", tag: "EP 03" },
      { label: "有/无规则对照实验", tag: "实测" },
      { label: "14 个实战 Skills", tag: "复用" },
    ],
    activeStartFrame: 145,
    activeEndFrame: 205,
  },
  {
    num: "4",
    title: "护栏与换皮",
    badgeColor: "#E8F3E8",
    rows: [
      { label: "确定性安全引擎", tag: "EP 04" },
      { label: "离线安全评测 CI", tag: "23 用例" },
      { label: "10 分钟换皮上线", tag: "EP 05" },
    ],
    activeStartFrame: 205,
    activeEndFrame: 270,
  },
];

/** Scene 1: Papaya clean brand intro (0..75) -> Anti-Slop Contrast (75..180) */
const IntroAndContrastScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < 75) {
    const logoSpring = spring({
      frame,
      fps,
      config: { damping: 16, stiffness: 140 },
    });
    const ringScale = interpolate(frame, [0, 65], [0.7, 1.45], {
      extrapolateRight: "clamp",
    });
    const ringOp = interpolate(frame, [0, 20, 65], [0, 0.35, 0], {
      extrapolateRight: "clamp",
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
        {/* Papaya-style subtle radiating concentric rings */}
        <div
          style={{
            position: "absolute",
            width: 340,
            height: 340,
            borderRadius: "50%",
            border: "2px solid rgba(45,90,39,0.22)",
            transform: `scale(${ringScale})`,
            opacity: ringOp,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 480,
            height: 480,
            borderRadius: "50%",
            border: "1.5px dashed rgba(45,90,39,0.16)",
            transform: `scale(${ringScale * 0.92})`,
            opacity: ringOp * 0.8,
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            transform: `scale(${0.86 + logoSpring * 0.14})`,
            opacity: logoSpring,
          }}
        >
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: 24,
              overflow: "hidden",
              boxShadow: "0 16px 40px rgba(45,90,39,0.18)",
              border: "1px solid rgba(45,90,39,0.12)",
            }}
          >
            <Img
              src={staticFile("assets/teaguard_logo_framed_one_bud_one_leaf.jpg")}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div
              style={{
                fontFamily: FONTS.displaySerif,
                fontSize: 64,
                fontWeight: 700,
                color: "#2D5A27",
                lineHeight: 1.05,
              }}
            >
              茶园卫士 · TeaGuard
            </div>
            <div
              style={{
                fontSize: 24,
                color: "#556455",
                fontWeight: 500,
                letterSpacing: "0.06em",
              }}
            >
              Antigravity + Google Stitch 高品质全栈开源实战
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // Contrast Split Card (frames 75..180)
  const local = frame - 75;
  const leftIn = spring({
    frame: local,
    fps,
    config: { damping: 18, stiffness: 170 },
  });
  const rightIn = spring({
    frame: Math.max(0, local - 24),
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgPaper,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 64,
        padding: "90px 100px 115px",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Left: Typical AI Slop anti-example (stands out sharply against warm paper) */}
      <div
        style={{
          width: 640,
          height: 620,
          borderRadius: 24,
          padding: 36,
          background:
            "linear-gradient(135deg, #2E1065 0%, #4C1D95 45%, #1E1B4B 100%)",
          border: "2px solid rgba(225,29,72,0.7)",
          boxShadow: "0 20px 55px rgba(76,29,149,0.22)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: leftIn * 0.94,
          transform: `translateY(${(1 - leftIn) * 28}px)`,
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
          ✕ 普通一句话 Prompt 生成
        </div>
        <div
          style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            border: "1px solid rgba(255,255,255,0.25)",
            borderRadius: 28,
            padding: 28,
            color: "#E9D5FF",
          }}
        >
          <div style={{ fontSize: 32, fontWeight: 800, marginBottom: 14 }}>
            ✨ AI 智能超级工作台 🚀
          </div>
          <div style={{ fontSize: 20, opacity: 0.85, lineHeight: 1.6 }}>
            满屏紫蓝霓虹渐变 · 廉价毛玻璃套盒 · 按钮圆角乱跳 · 改两次风格彻底崩坏
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 22 }}>
            <div style={{ padding: "12px 24px", borderRadius: 999, background: "linear-gradient(90deg,#EC4899,#8B5CF6)", color: "#FFF", fontWeight: 700 }}>
              立即体验!
            </div>
            <div style={{ padding: "12px 24px", borderRadius: 8, background: "linear-gradient(90deg,#06B6D4,#3B82F6)", color: "#FFF", fontWeight: 700 }}>
              配置 API Key
            </div>
          </div>
        </div>
        <div style={{ fontSize: 20, color: "#FCA5A5", fontWeight: 600 }}>
          痛点：视觉塑料感重 · 无护栏 · 无法维护
        </div>
      </div>

      {/* Right: Real TeaGuard Antigravity + Stitch Result */}
      <div
        style={{
          width: 760,
          height: 620,
          borderRadius: 24,
          padding: 36,
          backgroundColor: "#FFFFFF",
          border: "2px solid #2D5A27",
          boxShadow: "0 20px 55px rgba(45,90,39,0.12)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          opacity: rightIn,
          transform: `translateY(${(1 - rightIn) * 28}px) scale(${0.96 + rightIn * 0.04})`,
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
          ✓ Antigravity + Google Stitch 工程化成品
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 24,
            alignItems: "center",
          }}
        >
          {["assets/01-diagnosis-home.png", "assets/02-diagnosis-report.png", "assets/03-encyclopedia-list.png"].map(
            (src) => (
              <div
                key={src}
                style={{
                  width: 205,
                  height: 410,
                  borderRadius: 22,
                  overflow: "hidden",
                  border: "3px solid #1B261B",
                  boxShadow: "0 14px 32px rgba(27,38,27,0.18)",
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
            )
          )}
        </div>

        <div style={{ fontSize: 20, color: "#2D5A27", fontWeight: 700 }}>
          宣纸留白 · 8 屏统一规范 · 确定性农残护栏 · MIT 开源
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const EP00Sample: React.FC = () => {
  const frame = useCurrentFrame();
  // Auto-hide top-left breadcrumb during IDE close-up zoom (frames 1188..1318) so zero overlap
  const hideBreadcrumb = frame >= 1188 && frame <= 1318;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPaper }}>
      <GlobalFonts />

      {/* Continuous subtle (-24dB) warm ambient BGM tailored for AI narration */}
      <Sequence from={0} durationInFrames={1350}>
        <Audio src={staticFile("audio/bgm_full_45s.wav")} volume={1} />
      </Sequence>

      {/* Synchronized Micro-SFX Layer */}
      <Sequence from={0} durationInFrames={45}>
        <Audio src={staticFile("audio/chime_soft.wav")} volume={0.75} />
      </Sequence>
      <Sequence from={78} durationInFrames={15}>
        <Audio src={staticFile("audio/alert_low.wav")} volume={0.7} />
      </Sequence>
      <Sequence from={102} durationInFrames={10}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.8} />
      </Sequence>

      {/* Scene 2 Progressive Spotlight SFX */}
      {[210, 290, 370].map((f) => (
        <Sequence key={`s2-${f}`} from={f} durationInFrames={10}>
          <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.8} />
        </Sequence>
      ))}

      {/* Scene 3 3D Blueprint Camera Push SFX */}
      <Sequence from={462} durationInFrames={18}>
        <Audio src={staticFile("audio/whoosh_air.wav")} volume={0.7} />
      </Sequence>
      {[535, 605, 670].map((f) => (
        <Sequence key={`s3-${f}`} from={f} durationInFrames={10}>
          <Audio src={staticFile("audio/focus_tick.wav")} volume={0.75} />
        </Sequence>
      ))}

      {/* Scene 4 Mark Directory Card Focus Jump SFX */}
      {[775, 835, 895, 955].map((f) => (
        <Sequence key={`s4-${f}`} from={f} durationInFrames={10}>
          <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.82} />
        </Sequence>
      ))}

      {/* Scene 5 UI Spotlight & IDE Zoom SFX */}
      <Sequence from={1038} durationInFrames={10}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.8} />
      </Sequence>
      <Sequence from={1105} durationInFrames={10}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.8} />
      </Sequence>
      <Sequence from={1188} durationInFrames={18}>
        <Audio src={staticFile("audio/whoosh_air.wav")} volume={0.65} />
      </Sequence>
      <Sequence from={1206} durationInFrames={10}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.85} />
      </Sequence>
      <Sequence from={1308} durationInFrames={42}>
        <Audio src={staticFile("audio/chime_soft.wav")} volume={0.75} />
      </Sequence>

      {/* Visual Sequences (45s = 1350 frames @ 30fps) */}
      <Sequence from={0} durationInFrames={180}>
        <IntroAndContrastScene />
      </Sequence>

      <Sequence from={180} durationInFrames={270}>
        <ProgressiveSpotlightList
          heading="用工程约束，终结 AI 塑料感"
          phoneImage="assets/01-diagnosis-home.png"
          items={SPOTLIGHT_ITEMS}
        />
      </Sequence>

      <Sequence from={450} durationInFrames={300}>
        <PerspectiveFlowCanvas />
      </Sequence>

      <Sequence from={750} durationInFrames={270}>
        <ChapterDirectoryGrid
          heading="6 期实战视频目录"
          columns={DIRECTORY_COLUMNS}
        />
      </Sequence>

      <Sequence from={1020} durationInFrames={330}>
        <UiSpotlightAndZoom />
      </Sequence>

      {/* Persistent Global Overlays */}
      <TopChapterBar
        chapters={CHAPTERS}
        totalChapters="05"
        hideBreadcrumb={hideBreadcrumb}
      />
      <SubtitlePill cues={SUBTITLES} />
    </AbsoluteFill>
  );
};
