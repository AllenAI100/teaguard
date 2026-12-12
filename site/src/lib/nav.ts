export const REPO_HOME = "https://github.com/AllenAI100/teaguard";
export const DEMO_HOME = "https://teaguard-rust.vercel.app";

export const LAYER_SLUGS = ["design", "decision", "knowledge", "data"] as const;

export function repoUrl(filePath: string): string {
  const directory = filePath.endsWith("/");
  const clean = filePath.replace(/^\.?\//, "").replace(/\/$/, "");
  const kind = directory ? "tree" : "blob";
  return `${REPO_HOME}/${kind}/main/${clean}`;
}
