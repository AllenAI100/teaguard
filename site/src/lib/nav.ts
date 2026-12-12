export type NavItem = {
  href: string;
  label: string;
  slug: string | null;
};

export const NAV: NavItem[] = [
  { href: "/", label: "总览", slug: "overview" },
  { href: "/framework/design", label: "设计与规则", slug: "design" },
  { href: "/framework/decision", label: "问诊决策", slug: "decision" },
  { href: "/framework/knowledge", label: "知识与评测", slug: "knowledge" },
  { href: "/framework/data", label: "数据与权限", slug: "data" },
  { href: "/framework/seams", label: "四个接缝", slug: "seams" },
  { href: "/framework/evolution", label: "版本演进", slug: "evolution" },
  { href: "/videos", label: "视频课", slug: null },
];

export const REPO_HOME = "https://github.com/AllenAI100/teaguard";
export const DEMO_HOME = "https://teaguard-rust.vercel.app";

export function repoUrl(filePath: string): string {
  const directory = filePath.endsWith("/");
  const clean = filePath.replace(/^\.?\//, "").replace(/\/$/, "");
  const kind = directory ? "tree" : "blob";
  return `${REPO_HOME}/${kind}/main/${clean}`;
}
