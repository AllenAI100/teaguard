import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { NAV, repoUrl } from "./nav";
import { renderMarkdown, type Heading } from "./markdown";

export type SourceRef = {
  label: string;
  path: string;
  href: string;
};

export type Doc = {
  slug: string;
  title: string;
  description: string;
  order: number;
  nav: string;
  href: string;
  sources: SourceRef[];
  html: string;
  headings: Heading[];
};

const CONTENT_DIR = path.join(process.cwd(), "content");

function asString(value: unknown, file: string, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${file} 缺少字符串字段 ${field}`);
  }
  return value.trim();
}

function readSources(value: unknown, file: string): SourceRef[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${file} 的 sources 至少要有一条仓库依据`);
  }
  return value.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new Error(`${file} 的 sources[${index}] 格式不对`);
    }
    const record = item as Record<string, unknown>;
    const label = asString(record.label, file, `sources[${index}].label`);
    const filePath = asString(record.path, file, `sources[${index}].path`);
    return { label, path: filePath, href: repoUrl(filePath) };
  });
}

function readDocFile(fileName: string): Doc {
  const fullPath = path.join(CONTENT_DIR, fileName);
  const raw = fs.readFileSync(fullPath, "utf8");
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const slug = fileName.replace(/\.mdx$/, "");
  const href = asString(data.href, fileName, "href");
  const navItem = NAV.find((item) => item.slug === slug);
  if (!navItem || navItem.href !== href) {
    throw new Error(`${fileName} 的 href 与侧栏不一致：${href}`);
  }
  const rendered = renderMarkdown(parsed.content);
  return {
    slug,
    title: asString(data.title, fileName, "title"),
    description: asString(data.description, fileName, "description"),
    order: Number(data.order),
    nav: asString(data.nav, fileName, "nav"),
    href,
    sources: readSources(data.sources, fileName),
    html: rendered.html,
    headings: rendered.headings,
  };
}

let cache: Doc[] | null = null;

export function listDocs(): Doc[] {
  if (cache) return cache;
  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((name) => name.endsWith(".mdx"))
    .sort();
  const docs = files.map(readDocFile);
  const expected = NAV.filter((item) => item.slug).map((item) => item.slug);
  const actual = docs.map((doc) => doc.slug).sort();
  const missing = expected.filter((slug) => slug && !actual.includes(slug));
  if (missing.length > 0) {
    throw new Error(`缺少框架长文：${missing.join(", ")}`);
  }
  cache = docs.sort((a, b) => a.order - b.order);
  return cache;
}

export function getDoc(slug: string): Doc | undefined {
  return listDocs().find((doc) => doc.slug === slug);
}

export function listFrameworkDocs(): Doc[] {
  return listDocs().filter((doc) => doc.slug !== "overview");
}
