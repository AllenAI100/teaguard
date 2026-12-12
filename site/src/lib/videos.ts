export type Episode = {
  id: string;
  title: string;
  summary: string;
  git: string;
  files: string[];
};

export const EPISODES: Episode[] = [
  {
    id: "EP 00",
    title: "总览",
    summary: "用 Antigravity 与 Google Stitch 从 0 做出一套可运行的应用，并保留设计、规则和评测。",
    git: "main",
    files: ["README.md"],
  },
  {
    id: "EP 01",
    title: "需求与原型",
    summary: "先写渐进式 PRD，再跑出 v0.1 的最小问诊闭环。",
    git: "v0.1.0 / v0.2.0",
    files: ["docs/PRD-v0.2.md", "docs/CHANGELOG.md"],
  },
  {
    id: "EP 02",
    title: "Google Stitch 设计",
    summary: "用 DESIGN.md 统一审美，导出 8 屏，并用 manifest.json 把画布和 React 组件对上。",
    git: "00b6701 / d7be391",
    files: [".stitch/DESIGN.md", ".stitch/manifest.json"],
  },
  {
    id: "EP 03",
    title: "Antigravity 规则",
    summary: "用 .agents/rules 和 Skills 把界面约束写进仓库，避免后续改动把风格改散。",
    git: "5758835",
    files: [".agents/rules/ui-system.md", ".agents/skills/"],
  },
  {
    id: "EP 04",
    title: "全栈与安全护栏",
    summary: "Supabase 持久化，加上问诊双护栏和编译期知识引擎。",
    git: "v0.4.0 → v0.5.0",
    files: [
      "src/lib/decisionEngine.ts",
      "src/lib/sagWikiEngine.ts",
      "supabase/migrations/",
    ],
  },
  {
    id: "EP 05",
    title: "模板复用与上线",
    summary: "带走设计规范、规则、映射表和离线评测思路，换到下一个项目。",
    git: "v0.5.0 / main",
    files: ["docs/REUSE-PROMPT.md", "CONTRIBUTING.md", "scripts/eval-offline.mjs"],
  },
];

export const VIDEO_GUIDE =
  "https://github.com/AllenAI100/teaguard/blob/main/docs/VIDEO-GUIDE.md";
