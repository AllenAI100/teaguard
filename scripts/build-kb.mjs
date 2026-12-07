#!/usr/bin/env node
/**
 * TeaGuard Knowledge Base Compiler (`npm run kb:build`)
 *
 * Compiles the Git-versioned knowledge sources under `knowledge/`:
 *   - `knowledge/registry/pesticides.json`
 *   - `knowledge/registry/incompatibilities.json`
 *   - `knowledge/wiki/**\/*.md`
 * into a single deterministic, versioned JSON bundle:
 *   - `src/data/generated/kb-bundle.json`
 *
 * Because the bundle is statically imported by the runtime engine, `/api/rag`
 * has zero runtime dependency on Supabase or local filesystem scans.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PESTICIDES_PATH = path.resolve(ROOT, "knowledge/registry/pesticides.json");
const INCOMPAT_PATH = path.resolve(ROOT, "knowledge/registry/incompatibilities.json");
const WIKI_ROOT = path.resolve(ROOT, "knowledge/wiki");
const OUT_PATH = path.resolve(ROOT, "src/data/generated/kb-bundle.json");

const VALID_AGENT_CATEGORIES = new Set([
  "microbial",
  "botanical",
  "mineral",
  "chemical",
  "banned",
]);
const VALID_ARTICLE_TYPES = new Set([
  "pest_wiki",
  "disorder_wiki",
  "expert_playbook",
]);
const VALID_RISK_LEVELS = new Set(["strictly_forbidden", "interval_required"]);

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      out.push(full);
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

function parseMarkdownArticle(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return null;

  const meta = {};
  for (const line of m[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim();
    if (val.startsWith("[") && val.endsWith("]")) {
      try {
        meta[key] = JSON.parse(val);
      } catch {
        meta[key] = [];
      }
    } else {
      const cleaned = val.replace(/^["']|["']$/g, "");
      meta[key] = cleaned === "null" ? null : cleaned;
    }
  }

  const body = m[2];
  const extractSection = (heading, nextHeading) => {
    const start = body.indexOf(heading);
    if (start === -1) return "";
    const contentStart = start + heading.length;
    const end = nextHeading ? body.indexOf(nextHeading, contentStart) : body.length;
    return body.slice(contentStart, end === -1 ? body.length : end).trim();
  };

  return {
    slug: String(meta.slug || ""),
    article_type: String(meta.article_type || "pest_wiki"),
    title: String(meta.title || ""),
    pest_id: meta.pest_id ? String(meta.pest_id) : null,
    colloquial_aliases: Array.isArray(meta.aliases) ? meta.aliases.map(String) : [],
    backlinks: Array.isArray(meta.backlinks) ? meta.backlinks.map(String) : [],
    standard_citation: String(
      meta.standard_citation || "《茶树病虫害绿色防控技术规程》"
    ),
    expert_source: String(meta.expert_source || "广西茶产业农艺师一线经验"),
    recommended_video_id: meta.recommended_video_id
      ? String(meta.recommended_video_id)
      : null,
    summary_tldr: extractSection("## 一句话速认结论", "## 植保标准依据"),
    standard_section: extractSection("## 植保标准依据", "## 农艺师实战经验"),
    expert_section: extractSection("## 农艺师实战经验", "## 误判与用药避坑警示"),
    pitfall_warning: extractSection("## 误判与用药避坑警示"),
  };
}

function main() {
  const errors = [];

  // 1. Load & validate pesticide registry
  const pesticides = JSON.parse(fs.readFileSync(PESTICIDES_PATH, "utf8"));
  const agentIds = new Set();
  for (const row of pesticides) {
    if (!row.agent_id || !row.standard_name) {
      errors.push(`pesticides.json: missing agent_id or standard_name`);
      continue;
    }
    if (agentIds.has(row.agent_id)) {
      errors.push(`pesticides.json: duplicate agent_id "${row.agent_id}"`);
    }
    agentIds.add(row.agent_id);
    if (!VALID_AGENT_CATEGORIES.has(row.agent_category)) {
      errors.push(`pesticides.json: invalid category "${row.agent_category}" on "${row.agent_id}"`);
    }
  }

  // 2. Load & validate incompatibilities
  const incompatibilities = JSON.parse(fs.readFileSync(INCOMPAT_PATH, "utf8"));
  for (const row of incompatibilities) {
    if (!agentIds.has(row.agent_a_id)) {
      errors.push(`incompatibilities.json: unknown agent_a_id "${row.agent_a_id}"`);
    }
    if (!VALID_RISK_LEVELS.has(row.risk_level)) {
      errors.push(`incompatibilities.json: invalid risk_level "${row.risk_level}"`);
    }
  }

  // 3. Load & validate wiki markdown articles
  const wikiFiles = collectMarkdownFiles(WIKI_ROOT);
  const wikiArticles = [];
  const slugSet = new Set();

  for (const file of wikiFiles) {
    const rel = path.relative(ROOT, file);
    const parsed = parseMarkdownArticle(fs.readFileSync(file, "utf8"));
    if (!parsed || !parsed.slug) {
      errors.push(`${rel}: failed to parse frontmatter/slug`);
      continue;
    }
    if (slugSet.has(parsed.slug)) {
      errors.push(`${rel}: duplicate slug "${parsed.slug}"`);
    }
    if (!VALID_ARTICLE_TYPES.has(parsed.article_type)) {
      errors.push(`${rel}: invalid article_type "${parsed.article_type}"`);
    }
    if (
      !parsed.summary_tldr ||
      !parsed.standard_section ||
      !parsed.expert_section ||
      !parsed.pitfall_warning
    ) {
      errors.push(`${rel}: one or more required 4 sections are empty`);
    }
    slugSet.add(parsed.slug);
    wikiArticles.push(parsed);
  }

  // Sort articles deterministically by slug
  wikiArticles.sort((a, b) => a.slug.localeCompare(b.slug));

  // Verify backlinks
  for (const art of wikiArticles) {
    for (const bl of art.backlinks) {
      if (!slugSet.has(bl)) {
        errors.push(`wiki/${art.slug}: broken backlink "${bl}"`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`❌ KB build failed with ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  // 4. Compute deterministic content hash
  const payload = {
    pesticides,
    incompatibilities,
    wikiArticles,
  };
  const contentHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")
    .slice(0, 12);

  const bundle = {
    schemaVersion: 1,
    version: `kb-${contentHash}`,
    contentHash,
    stats: {
      pesticides: pesticides.length,
      incompatibilities: incompatibilities.length,
      wikiArticles: wikiArticles.length,
    },
    ...payload,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(bundle, null, 2) + "\n", "utf8");

  console.log(
    `✅ Compiled KB bundle -> ${path.relative(ROOT, OUT_PATH)} (version=${bundle.version}, wiki=${wikiArticles.length}, pesticides=${pesticides.length}, incompat=${incompatibilities.length})`
  );
}

main();
