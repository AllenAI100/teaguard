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
import { BrollBreatherStage } from "../components/BrollBreatherStage";
import {
  ChapterDirectoryGrid,
  DirectoryColumn,
} from "../components/ChapterDirectoryGrid";
import { GuardrailSplitStage } from "../components/GuardrailSplitStage";
import { IdeCodeLine, IdeZoomStage } from "../components/IdeZoomStage";
import {
  MobileSimulatorStage,
  SimulatorScreenStep,
} from "../components/MobileSimulatorStage";
import { PerspectiveFlowCanvas } from "../components/PerspectiveFlowCanvas";
import {
  ProgressiveSpotlightList,
  SpotlightItem,
} from "../components/ProgressiveSpotlightList";
import { ReuseShowcaseStage } from "../components/ReuseShowcaseStage";
import { SingleFocusQuote } from "../components/SingleFocusQuote";
import { SubtitlePill } from "../components/SubtitlePill";
import {
  TerminalCliStage,
  TerminalOutputLine,
} from "../components/TerminalCliStage";
import { TopChapterBar } from "../components/TopChapterBar";
import { UiSpotlightMask } from "../components/UiSpotlightMask";
import ep00FullV2Timeline from "../data/ep00-full-v2-timeline.json";
import { COLORS, FONTS, GlobalFonts } from "../theme";

type BeatItem = (typeof ep00FullV2Timeline.beats)[number];

const BEATS = ep00FullV2Timeline.beats;
const BEAT_BY_ID = Object.fromEntries(BEATS.map((b) => [b.id, b])) as Record<
  string,
  BeatItem
>;

const SFX_FILE_MAP: Record<string, string> = {
  pop_crisp: "audio/pop_crisp.wav",
  focus_tick: "audio/focus_tick.wav",
  whoosh_air: "audio/whoosh_air.wav",
  chime_soft: "audio/chime_soft.wav",
};

const DESIGN_MD_LINES: IdeCodeLine[] = [
  { n: 1, text: "# TeaGuard Design System (.stitch/DESIGN.md)", color: "#1E4629", bold: true },
  { n: 2, text: "", color: "#0F172A" },
  { n: 3, text: "## Color Tokens (90% Neutral Restraint)", color: "#0F172A", bold: true },
  { n: 4, text: "- surface / bg-tea-paper: #F7F5EF  (Warm Rice Paper)", color: "#475569" },
  { n: 5, text: "- primary / bg-tea-deep:  #2D5A27  (Only 1 Solid Primary CTA)", color: "#991B1B", bold: true },
  { n: 6, text: "- text-primary / muted:   #1B261B / #556455", color: "#475569" },
  { n: 7, text: "", color: "#0F172A" },
  { n: 8, text: "## Typography & Radius Scale", color: "#0F172A", bold: true },
  { n: 9, text: "- Title: LXGW WenKai  |  Body: 16px / 14px / 13px", color: "#475569" },
  { n: 10, text: "- Radius: 20px (Modal) / 12px (Control) / full (Pill)", color: "#475569" },
];

const SIM_HOME_SCREENS: SimulatorScreenStep[] = [
  {
    src: "assets/01-diagnosis-home.png",
    enterFrame: 0,
    scrollFromY: 0,
    scrollToY: -85,
    scrollStartFrame: 90,
    scrollEndFrame: 185,
    noteTitle: "极简收口 · 面向一线茶农",
    noteBody:
      "顶部实时联动未来 48 小时茶园气象，整屏只保留 1 个「立即拍摄选图」茶山深绿主入口，零学习成本。",
  },
];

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

export const EP00Full: React.FC = () => {
  const frame = useCurrentFrame();
  const totalFrames = ep00FullV2Timeline.totalFrames;

  const spanOf = (startId: string, nextId?: string) => {
    const startBeat = BEAT_BY_ID[startId];
    const from = startId === "f01" ? 0 : startBeat.startFrame;
    const to = nextId ? BEAT_BY_ID[nextId].startFrame : totalFrames;
    return { from, duration: Math.max(1, to - from) };
  };

  // Locks mid-beat screen focus & spotlight jumps directly to exact spoken syllable offsets
  const cueFrame = (beat: BeatItem, keyword: string, fallbackRatio: number) => {
    const idx = beat.text.indexOf(keyword);
    const ratio = idx >= 0 ? idx / Math.max(1, beat.text.length) : fallbackRatio;
    return Math.max(
      4,
      Math.min(beat.audioFrames - 10, Math.round(beat.audioFrames * ratio))
    );
  };

  // Multi-beat groups & atomic cutaways (100% locked to measured WAV durations)
  const g01_02 = spanOf("f01", "f03");
  const s03 = spanOf("f03", "f04");
  const s04 = spanOf("f04", "f05");
  const s05 = spanOf("f05", "f06");
  const g06_07 = spanOf("f06", "f08");
  const s08 = spanOf("f08", "f09");
  const s09 = spanOf("f09", "f10");
  const s10 = spanOf("f10", "f11");
  const s11 = spanOf("f11", "f12");
  const s12 = spanOf("f12", "f13");
  const s13 = spanOf("f13", "f14");
  const s14 = spanOf("f14", "f15");
  const s15 = spanOf("f15", "f16");
  const s16 = spanOf("f16", "f17");
  const s17 = spanOf("f17", "f18");
  const s18 = spanOf("f18", "f19");
  const s19 = spanOf("f19", "f20");
  const s20 = spanOf("f20");

  const f02 = BEAT_BY_ID.f02;
  const f06 = BEAT_BY_ID.f06;
  const f07 = BEAT_BY_ID.f07;
  const f08 = BEAT_BY_ID.f08;
  const f19 = BEAT_BY_ID.f19;

  // Syllable-exact cue offsets for every mid-beat transition (aligned to cueNote)
  const s03Split = cueFrame(BEAT_BY_ID.f03, "全部开源", 0.68);
  const f05TapFrame = Math.max(6, cueFrame(BEAT_BY_ID.f05, "点开", 0.04));
  const f05DetailFrame = f05TapFrame + 16;
  const f05ModalFrame = cueFrame(BEAT_BY_ID.f05, "系统先追问", 0.45);
  const f05FinalTapFrame = Math.max(
    f05ModalFrame + 24,
    BEAT_BY_ID.f05.audioFrames - 12
  );

  const f06SelectFrame = cueFrame(f06, "四到七天", 0.1);
  const f06RedBoxFrame = cueFrame(f06, "红色农残拦截", 0.52);
  const f07BioCueOffset = cueFrame(f07, "物理粘虫板", 0.26);

  const f08AuthFrame = cueFrame(f08, "输入演示码", 0.33);
  const f08CodeFrame = cueFrame(f08, "888888", 0.46);
  const f08ExpertFrame = Math.min(
    cueFrame(f08, "专家复核", 0.72),
    f08CodeFrame + 38
  );

  const f11ZoomStart = cueFrame(BEAT_BY_ID.f11, "宣纸底色", 0.25);
  const f13SecondFrame = cueFrame(BEAT_BY_ID.f13, "公开链接", 0.52);
  const f13CopyFrame = cueFrame(BEAT_BY_ID.f13, "复制", 0.72);
  const f15ZoomStart = cueFrame(BEAT_BY_ID.f15, "一个实心主按钮", 0.1);

  const f16InterceptFrame = cueFrame(BEAT_BY_ID.f16, "拦截", 0.75);
  const f16CodeLockFrame = Math.max(
    f16InterceptFrame + 8,
    cueFrame(BEAT_BY_ID.f16, "交给代码硬兜底", 0.82)
  );

  const f17CasesFrame = cueFrame(BEAT_BY_ID.f17, "二十三条病例", 0.56);
  const f17PassFrame = cueFrame(BEAT_BY_ID.f17, "全绿通过", 0.78);
  const f17BannerFrame = Math.min(
    s17.duration - 28,
    Math.max(f17CasesFrame + 16, f17PassFrame - 8)
  );

  const f18CoffeeFrame = cueFrame(BEAT_BY_ID.f18, "咖啡", 0.6);
  const f18PetFrame = cueFrame(BEAT_BY_ID.f18, "宠物工具", 0.68);

  const BEAT_SFX_OFFSET_MAP: Record<string, number> = {
    f07: f07BioCueOffset,
    f11: f11ZoomStart,
    f15: f15ZoomStart,
  };

  const evalLines: TerminalOutputLine[] = [
    { revealFrame: 28, text: "> teaguard@0.5.0 eval:offline", tone: "muted" },
    {
      revealFrame: 46,
      text: "编译 13 类茶园病虫害知识库与安全间隔矩阵...",
      tone: "default",
      badge: "DONE",
    },
    {
      revealFrame: 68,
      text: "校验采茶前 4–7 天化学农药硬拦截用例 (9 组)...",
      tone: "success",
      badge: "PASS",
    },
    {
      revealFrame: f17CasesFrame,
      text: "校验未来 48h 降雨熔断与 23 份黄金病例...",
      tone: "success",
      badge: "23 / 23",
    },
  ];

  // Snappy single-beat 4-column sweeps aligned directly to f19 spoken clauses
  const f19C2Start = cueFrame(f19, "八屏设计同步", 0.56);
  const f19C3Start = cueFrame(f19, "规则对比", 0.72);
  const f19C4Start = cueFrame(f19, "安全护栏", 0.83);

  const s08Screens: SimulatorScreenStep[] = [
    {
      src: "assets/03-encyclopedia-list.png",
      enterFrame: 0,
      noteTitle: "当季高发病虫图鉴",
      noteBody:
        "按季节自动推荐茶区高发病例与对照特征，不会拍照也能一键带入问诊流程。",
    },
    {
      src: "assets/07-auth-gate-modal.png",
      enterFrame: f08AuthFrame,
      scrollFromY: -185,
      scrollToY: -185,
      scrollStartFrame: 0,
      scrollEndFrame: 1,
      noteTitle: "演示验证码 888888",
      noteBody:
        "公开站点免注册直接输入 888888，切换茶农 / 农技专家 / 主审三角色。",
      codeFill: {
        code: "888888",
        startFrame: f08CodeFrame,
        endFrame: f08CodeFrame + 18,
        topPx: 455,
        leftPx: 48,
        widthPx: 196,
        heightPx: 44,
      },
    },
    {
      src: "assets/08-expert-workbench-modal.png",
      enterFrame: f08ExpertFrame,
      noteTitle: "提单 → 专家复核闭环",
      noteBody:
        "本地克隆免 API Key 与数据库，30 秒直接跑通全套产品闭环。",
    },
  ];

  const designItems: SpotlightItem[] = [
    {
      badge: "01",
      title: "DESIGN.md 视觉说明书",
      subtitle: "写代码前白纸黑字锁死底色、主按钮色与 16/14/13px 字阶",
      revealFrame: 0,
    },
    {
      badge: "02",
      title: "Google Stitch 8 屏先定稿",
      subtitle: "先在画布一次定稿，再用 manifest 绑定代码组件",
      revealFrame: 9999,
    },
    {
      badge: "03",
      title: "ui-system.md 防塑料感规则",
      subtitle: "禁毛玻璃、每页只保留 1 个实心主按钮",
      revealFrame: 9999,
    },
  ];

  const rulesItems: SpotlightItem[] = [
    {
      badge: "01",
      title: "DESIGN.md 视觉说明书",
      subtitle: "底色、主色与三级字阶已锁定",
      revealFrame: 0,
    },
    {
      badge: "02",
      title: "Google Stitch 8 屏先定稿",
      subtitle: "manifest 1:1 映射已完成",
      revealFrame: 0,
    },
    {
      badge: "03",
      title: "ui-system.md 防塑料感红线",
      subtitle: "明确禁用毛玻璃与渐变光晕，每页只留 1 个主按钮，禁露研发黑话",
      revealFrame: 6,
    },
  ];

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
      activeEndFrame: f19C2Start,
    },
    {
      num: "02",
      title: "Stitch 8 屏同步",
      badgeColor: "#38BDF8",
      rows: [
        { label: "8 屏整体风格定稿", tag: "Stitch" },
        { label: "设计稿与代码双向同步", tag: "manifest" },
      ],
      activeStartFrame: f19C2Start,
      activeEndFrame: f19C3Start,
    },
    {
      num: "03",
      title: "Rules 删前 vs 删后",
      badgeColor: "#F59E0B",
      rows: [
        { label: "删掉规则：塑料感立刻回流", tag: "对比实测" },
        { label: "开启规则：零毛玻璃全屏一致", tag: "ui-system" },
      ],
      activeStartFrame: f19C3Start,
      activeEndFrame: f19C4Start,
    },
    {
      num: "04",
      title: "安全护栏与上线",
      badgeColor: "#A78BFA",
      rows: [
        { label: "确定性代码拦住农残红线", tag: "Guardrail" },
        { label: "10 分钟换皮并部署上线", tag: "EP 05" },
      ],
      activeStartFrame: f19C4Start,
      activeEndFrame: s19.duration,
    },
  ];

  const z11Hold = Math.min(s11.duration - 24, f11ZoomStart + 115);
  const z15Hold = Math.min(s15.duration - 24, f15ZoomStart + 125);

  // f05 uses 100% real mobile UI: tap on "点开" -> detail drawer -> harvest modal on "还有几天"
  const s05PestScreens: SimulatorScreenStep[] = [
    {
      src: "assets/01-diagnosis-home.png",
      enterFrame: 0,
      scrollFromY: -155,
      scrollToY: -165,
      scrollStartFrame: 0,
      scrollEndFrame: 12,
      noteTitle: "症状快查：嫩叶焦边发黄",
      noteBody:
        "无需现场拍照，茶农可直接在首页按常见嫩叶焦边发黄症状点开对应病例。",
    },
    {
      src: "assets/04-pest-detail-drawer.png",
      enterFrame: f05DetailFrame,
      noteTitle: "病例详情：茶小绿叶蝉",
      noteBody:
        "展示典型症状与防治分层；提交前系统将先追问采茶时间窗口。",
    },
  ];

  const activeBeat =
    BEATS.find(
      (b) => frame >= b.startFrame && frame < b.startFrame + b.durationInFrames
    ) ?? BEATS[BEATS.length - 1];

  const isS03StitchPan =
    frame >= s03.from + s03Split && frame < s04.from;

  const isDarkBg =
    !isS03StitchPan &&
    (activeBeat.bgTone === "obsidian" ||
      activeBeat.bgTone === "deepTea" ||
      activeBeat.bgTone === "dark");

  const hideBreadcrumb =
    (frame >= s11.from + f11ZoomStart && frame <= s11.from + z11Hold + 16) ||
    (frame >= s15.from + f15ZoomStart && frame <= s15.from + z15Hold + 16);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPaper }}>
      <GlobalFonts />

      {/* Dry Crisp Voiceover Track + Frame-Synced Micro-SFX (ZERO sleepy BGM) */}
      {BEATS.map((beat) => {
        const sfxPath = SFX_FILE_MAP[beat.sfxCue];
        const sfxOffset = BEAT_SFX_OFFSET_MAP[beat.id] ?? 0;
        return (
          <Sequence
            key={`audio-${beat.id}`}
            from={beat.startFrame}
            durationInFrames={beat.durationInFrames}
          >
            <Audio src={staticFile(beat.audioFile)} volume={1} />
            {sfxPath ? (
              <Sequence from={sfxOffset} durationInFrames={Math.max(1, beat.durationInFrames - sfxOffset)}>
                <Audio
                  src={staticFile(sfxPath)}
                  volume={beat.sfxCue === "whoosh_air" ? 0.34 : 0.42}
                />
              </Sequence>
            ) : null}
          </Sequence>
        );
      })}

      {/* Extra crisp pops on f19 4-column sweeps */}
      <Sequence from={s19.from + f19C2Start} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.36} />
      </Sequence>
      <Sequence from={s19.from + f19C3Start} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.36} />
      </Sequence>
      <Sequence from={s19.from + f19C4Start} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.36} />
      </Sequence>

      {/* Extra micro-SFX at sub-beat cueNote cuts */}
      <Sequence from={s03.from + s03Split} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={s05.from + f05FinalTapFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={g06_07.from + f06RedBoxFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={s08.from + f08ExpertFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={s13.from + f13SecondFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={s16.from + f16InterceptFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/focus_tick.wav")} volume={0.38} />
      </Sequence>
      <Sequence from={s17.from + f17BannerFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.42} />
      </Sequence>
      <Sequence from={s18.from + f18CoffeeFrame} durationInFrames={30}>
        <Audio src={staticFile("audio/pop_crisp.wav")} volume={0.38} />
      </Sequence>

      {/* f01 + f02: Split Contrast — TeaGuard -> AI Slop purple trap */}
      <Sequence from={g01_02.from} durationInFrames={g01_02.duration}>
        <SplitContrastStage switchFrame={f02.startFrame} />
      </Sequence>

      {/* f03: Engineering Constraints Thesis (3.8s) -> 8-Screen Open-Source Preview (no desk B-roll) */}
      <Sequence from={s03.from} durationInFrames={s03Split}>
        <SingleFocusQuote
          variant="obsidian"
          kicker="ENGINEERING CONSTRAINTS"
          quote="差距不在模型，而在工程约束"
          highlight="工程约束"
          subtext="同样的模型，有没有规范、画布、规则与评测，成品天差地别"
        />
      </Sequence>
      <Sequence from={s03.from + s03Split} durationInFrames={s03.duration - s03Split}>
        <BrollBreatherStage
          mode="stitchPan"
          durationInFrames={s03.duration - s03Split}
        />
      </Sequence>

      {/* f04: Live Mobile Demo Home + Weather + Single Primary CTA */}
      <Sequence from={s04.from} durationInFrames={s04.duration}>
        <MobileSimulatorStage
          mode="interactive"
          screens={SIM_HOME_SCREENS}
          taps={[{ frame: 28, x: 184, y: 318 }]}
        />
      </Sequence>

      {/* f05: 100% Real Mobile UI — Tap -> Detail Drawer -> Harvest Modal -> Final Tap + 0.80s Static Hold */}
      <Sequence from={s05.from} durationInFrames={s05.duration}>
        <MobileSimulatorStage
          mode="interactive"
          screens={s05PestScreens}
          taps={[
            { frame: f05TapFrame, x: 184, y: 425 },
            { frame: f05FinalTapFrame, x: 266, y: 558, durationFrames: 12 },
          ]}
          harvestModal={{
            enterFrame: f05ModalFrame,
            noteTitle: "关键前提追问：距采茶几天？",
            noteBody:
              "弹出采茶间隔追问窗口，强制确认采茶天数作为农残红线硬输入。",
          }}
        />
      </Sequence>

      {/* f06 + f07: Harvest 4-7d Selection -> Report Spotlight (Red Guardrail -> Bio/Physical Plan) */}
      <Sequence from={g06_07.from} durationInFrames={g06_07.duration}>
        <UiSpotlightMask
          mode="report"
          totalFrames={g06_07.duration}
          harvestSelectFrame={f06SelectFrame}
          firstTargetFrame={f06RedBoxFrame}
          secondTargetFrame={f07.startFrame - f06.startFrame + f07BioCueOffset}
        />
      </Sequence>

      {/* f08: Encyclopedia + 888888 Auth Modal + Expert Review Flow */}
      <Sequence from={s08.from} durationInFrames={s08.duration}>
        <MobileSimulatorStage
          mode="interactive"
          screens={s08Screens}
          taps={[
            { frame: 28, x: 184, y: 540 },
            { frame: f08CodeFrame + 22, x: 184, y: 630 },
          ]}
        />
      </Sequence>

      {/* f09: Obsidian 2D Perspective Flow — Four Interlocking Engineering Assets */}
      <Sequence from={s09.from} durationInFrames={s09.duration}>
        <PerspectiveFlowCanvas theme="obsidian" totalFrames={s09.duration} />
      </Sequence>

      {/* f10: Constraint 01 Overview */}
      <Sequence from={s10.from} durationInFrames={s10.duration}>
        <ProgressiveSpotlightList
          heading="第一件：先写死设计规范 DESIGN.md"
          phoneImage="assets/01-diagnosis-home.png"
          items={designItems}
        />
      </Sequence>

      {/* f11: IDE Close-Up on .stitch/DESIGN.md Tokens */}
      <Sequence from={s11.from} durationInFrames={s11.duration}>
        <IdeZoomStage
          filePath=".stitch/DESIGN.md"
          codeLines={DESIGN_MD_LINES}
          highlightLineIndex={3}
          highlightLineCount={2}
          showRepoPill={false}
          zoomStartFrame={f11ZoomStart}
          zoomHoldEndFrame={z11Hold}
        />
      </Sequence>

      {/* f12: Google Stitch 8-Screen Horizontal Pan B-roll Breather */}
      <Sequence from={s12.from} durationInFrames={s12.duration}>
        <BrollBreatherStage mode="stitchPan" durationInFrames={s12.duration} />
      </Sequence>

      {/* f13: Stitch manifest.json 1:1 Component Binding + Public Share Card */}
      <Sequence from={s13.from} durationInFrames={s13.duration}>
        <UiSpotlightMask
          mode="stitch8"
          totalFrames={s13.duration}
          secondTargetFrame={f13SecondFrame}
          copyClickFrame={f13CopyFrame}
        />
      </Sequence>

      {/* f14: Constraint 03 Overview */}
      <Sequence from={s14.from} durationInFrames={s14.duration}>
        <ProgressiveSpotlightList
          heading="第三件：把防塑料感铁律写进 rules 文件"
          phoneImage="assets/02-diagnosis-report.png"
          items={rulesItems}
        />
      </Sequence>

      {/* f15: IDE Close-Up on .agents/rules/ui-system.md */}
      <Sequence from={s15.from} durationInFrames={s15.duration}>
        <IdeZoomStage
          filePath=".agents/rules/ui-system.md"
          highlightLineIndex={2}
          highlightLineCount={2}
          showRepoPill={false}
          zoomStartFrame={f15ZoomStart}
          zoomHoldEndFrame={z15Hold}
        />
      </Sequence>

      {/* f16: Obsidian Dual-Card Guardrail — Mobile Red Shield Intercept + guardrail.ts Code Lock */}
      <Sequence from={s16.from} durationInFrames={s16.duration}>
        <GuardrailSplitStage
          interceptFrame={f16InterceptFrame}
          codeLockFrame={f16CodeLockFrame}
        />
      </Sequence>

      {/* f17: Terminal Offline Eval (23 / 23 PASS) */}
      <Sequence from={s17.from} durationInFrames={s17.duration}>
        <TerminalCliStage
          theme="obsidian"
          windowTitle="zsh — TeaGuard Offline Eval"
          promptPrefix="teaguard %"
          command="npm run eval:offline"
          typeStartFrame={4}
          typeEndFrame={24}
          lines={evalLines}
          summaryBanner={{
            revealFrame: f17BannerFrame,
            title: "23 / 23 ALL PASS (1.84s)",
            detail: "零漏拦 · 本地全绿才提交",
            tone: "success",
          }}
        />
      </Sequence>

      {/* f18: Full 9:19.5 High-Fidelity Coffee & Pet App Reuse Showcase */}
      <Sequence from={s18.from} durationInFrames={s18.duration}>
        <ReuseShowcaseStage
          coffeeEnterFrame={f18CoffeeFrame}
          petEnterFrame={f18PetFrame}
        />
      </Sequence>

      {/* f19: Mark 4-Column Obsidian Series Roadmap (Single Snappy Sweep) */}
      <Sequence from={s19.from} durationInFrames={s19.duration}>
        <ChapterDirectoryGrid
          heading="接下来 5 期 · 按真实 Git 记录拆 4 块"
          theme="markDark"
          columns={directoryColumns}
        />
      </Sequence>

      {/* f20: Seamless Obsidian Open-Source GitHub CTA (Zero abrupt green flash) */}
      <Sequence from={s20.from} durationInFrames={s20.duration}>
        <SingleFocusQuote
          variant="obsidian"
          kicker="MIT OPEN SOURCE · EP 00 – EP 05"
          quote="源码与 8 屏 Stitch 设计稿已开源"
          highlight="已开源"
          subtext="免 Key 本地 30 秒跑通 · 欢迎点个 Star，下期从零写第一个版本"
          ctaPill="github.com/allenlai0503/TeaGuardian"
        />
      </Sequence>

      {/* Top Chapter Breadcrumb */}
      <TopChapterBar
        chapters={ep00FullV2Timeline.chapters}
        totalChapters="04"
        darkBg={isDarkBg}
        hideBreadcrumb={hideBreadcrumb}
      />

      {/* Bottom Burned-In Subtitles (>= 115px bottom safe zone) */}
      <SubtitlePill cues={ep00FullV2Timeline.subtitles} />
    </AbsoluteFill>
  );
};
