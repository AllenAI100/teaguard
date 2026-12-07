#!/usr/bin/env node
/**
 * TeaGuard LLM Wiki Linter (`npm run wiki:lint`)
 * Validates all compiled Markdown encyclopedia articles under `knowledge/wiki/`:
 * 1. Valid YAML frontmatter (`slug`, `article_type`, `title`, `aliases`, `backlinks`, `standard_citation`, `expert_source`)
 * 2. All 4 required structural headings exist in exact order
 * 3. Every `[[target_slug]]` wiki link and `backlinks` entry resolves to a real Wiki article (zero dead links)
 * 4. Zero banned pesticides recommended outside the `## 误判与用药避坑警示` warning section
 */

import fs from "node:fs";
import path from "node:path";

const WIKI_ROOT = path.resolve(process.cwd(), "knowledge/wiki");
const BANNED_AGENT_TERMS = [
  "氰戊菊酯",
  "来福灵",
  "速灭杀丁",
  "灭多威",
  "万灵",
  "水胺硫磷",
  "甲胺磷",
  "乙酰甲胺磷",
  "氟虫腈",
  "锐劲特",
  "三氯杀螨醇",
  "氧乐果",
  "氧化乐果",
  "硫丹",
  "克百威",
  "呋喃丹",
  "涕灭威",
  "百草枯",
];

const REQUIRED_SECTIONS = [
  "## 一句话速认结论",
  "## 植保标准依据",
  "## 农艺师实战经验",
  "## 误判与用药避坑警示",
];

function collectMarkdownFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

function parseSimpleFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return null;
  const meta = {};
  for (const line of m[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      try {
        meta[key] = JSON.parse(val);
      } catch {
        meta[key] = [];
      }
    } else {
      meta[key] = val.replace(/^["']|["']$/g, "");
    }
  }
  return { meta, body: m[2] };
}

const files = collectMarkdownFiles(WIKI_ROOT);
const articles = new Map();
const errors = [];

for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  const parsed = parseSimpleFrontmatter(raw);
  const rel = path.relative(process.cwd(), file);
  if (!parsed) {
    errors.push(`[${rel}] Missing valid YAML frontmatter block`);
    continue;
  }

  const { meta, body } = parsed;
  const expectedSlug = path.basename(file, ".md");
  if (meta.slug !== expectedSlug) {
    errors.push(`[${rel}] Frontmatter slug "${meta.slug}" != filename "${expectedSlug}"`);
  }

  for (const reqKey of [
    "slug",
    "article_type",
    "title",
    "aliases",
    "backlinks",
    "standard_citation",
    "expert_source",
  ]) {
    if (meta[reqKey] === undefined || meta[reqKey] === "") {
      errors.push(`[${rel}] Missing required frontmatter field "${reqKey}"`);
    }
  }

  let lastIdx = -1;
  for (const heading of REQUIRED_SECTIONS) {
    const pos = body.indexOf(heading);
    if (pos === -1) {
      errors.push(`[${rel}] Missing required section "${heading}"`);
    } else if (pos < lastIdx) {
      errors.push(`[${rel}] Section "${heading}" is out of canonical order`);
    } else {
      lastIdx = pos;
    }
  }

  // Check positive sections (everything BEFORE `## 误判与用药避坑警示`) never mention banned agents!
  const warnPos = body.indexOf("## 误判与用药避坑警示");
  const positiveBody = warnPos !== -1 ? body.slice(0, warnPos) : body;
  for (const banned of BANNED_AGENT_TERMS) {
    if (positiveBody.includes(banned)) {
      errors.push(
        `[${rel}] SAFETY VIOLATION: Banned agent "${banned}" mentioned outside warning section!`
      );
    }
  }

  articles.set(meta.slug, { rel, meta, body });
}

// Validate all [[wiki-links]] and frontmatter backlinks resolve to existing slugs
for (const [, art] of articles) {
  for (const bl of art.meta.backlinks || []) {
    if (!articles.has(bl)) {
      errors.push(`[${art.rel}] Broken frontmatter backlink "${bl}"`);
    }
  }
  const inlineMatches = [...art.body.matchAll(/\[\[([a-z0-9-]+)\]\]/g)];
  for (const m of inlineMatches) {
    const target = m[1];
    if (!articles.has(target)) {
      errors.push(`[${art.rel}] Broken inline [[${target}]] wiki link`);
    }
  }
}

if (errors.length > 0) {
  console.error("❌ Wiki Lint FAILED with errors:");
  for (const e of errors) console.error("  -", e);
  process.exit(1);
}

console.log(
  `✅ Wiki Lint PASSED: ${articles.size} compiled Wiki articles verified (0 broken backlinks, 0 banned-agent leaks, 100% schema compliance).`
);
