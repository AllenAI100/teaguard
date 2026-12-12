import Link from "next/link";
import { listDocs } from "@/lib/content";
import { DEMO_HOME, LAYER_SLUGS } from "@/lib/nav";
import { EPISODES } from "@/lib/videos";

function episodeAnchor(id: string): string {
  return id.toLowerCase().replace(/\s+/g, "-");
}

export function Cover() {
  const docs = listDocs();
  const first = docs[0];
  const layers = LAYER_SLUGS.map((slug) => docs.find((doc) => doc.slug === slug)).filter(
    (doc): doc is NonNullable<typeof doc> => Boolean(doc),
  );

  return (
    <div>
      <header className="max-w-[40rem]">
        <h1 className="font-serif text-[52px] font-normal leading-[1.05] tracking-tight text-tea-ink md:text-[68px]">
          茶园卫士
        </h1>
        <p className="mt-3 font-serif text-[22px] text-tea-ink-muted md:text-[26px]">TeaGuard</p>
        <p className="mt-8 text-[18px] leading-8 text-tea-ink">
          模型负责看和说，确定性代码守住农残与气象红线。
        </p>
        <p className="mt-4 text-[14px] leading-6 text-tea-ink-muted">
          开源 MIT
          <span className="px-2 text-tea-ink/30">·</span>
          本地不用 Key
          <span className="px-2 text-tea-ink/30">·</span>
          <a href={DEMO_HOME} className="text-tea-deep hover:text-tea-deep-hover" target="_blank" rel="noreferrer">
            在线 Demo
          </a>
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {first ? (
            <Link
              href={first.href}
              className="rounded-full bg-tea-deep px-5 py-2.5 text-[15px] text-white transition-colors duration-200 hover:bg-tea-deep-hover"
            >
              从第一篇读起
            </Link>
          ) : null}
          <a
            href={DEMO_HOME}
            className="rounded-full border border-tea-ink/15 bg-white px-5 py-2.5 text-[15px] text-tea-ink transition-colors duration-200 hover:border-tea-deep/40"
            target="_blank"
            rel="noreferrer"
          >
            在线 Demo
          </a>
        </div>
      </header>

      <section id="notes" className="mt-20 scroll-mt-24">
        <h2 className="font-serif text-[32px] font-normal leading-tight md:text-[36px]">先读这几篇</h2>
        <p className="mt-3 max-w-[36rem] text-[15px] leading-7 text-tea-ink-muted">
          按写作顺序排列。新的一篇会接在后面。
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {docs.map((doc, index) => (
            <li key={doc.slug}>
              <Link
                href={doc.href}
                className="block h-full rounded-[20px] border border-tea-ink/10 bg-white px-5 py-5 transition-colors duration-200 hover:border-tea-deep/35"
              >
                <span className="text-[13px] tabular-nums text-tea-ink-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="mt-2 block font-serif text-[24px] leading-snug text-tea-ink">{doc.title}</span>
                <span className="mt-2 block text-[14px] leading-6 text-tea-ink-muted">{doc.description}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-20">
        <h2 className="font-serif text-[32px] font-normal leading-tight md:text-[36px]">四层框架</h2>
        <p className="mt-3 max-w-[36rem] text-[15px] leading-7 text-tea-ink-muted">
          设计规则、问诊决策、知识评测、数据权限。每一层单独成篇。
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {layers.map((doc) => (
            <li key={doc.slug}>
              <Link
                href={doc.href}
                className="block h-full rounded-[20px] border border-tea-ink/10 bg-white px-5 py-5 transition-colors duration-200 hover:border-tea-deep/35"
              >
                <span className="font-serif text-[24px] text-tea-ink">{doc.nav}</span>
                <span className="mt-2 block text-[14px] leading-6 text-tea-ink-muted">{doc.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-serif text-[32px] font-normal leading-tight md:text-[36px]">视频课</h2>
          <Link href="/videos" className="text-[14px] text-tea-deep hover:text-tea-deep-hover">
            查看全部
          </Link>
        </div>
        <p className="mt-3 max-w-[36rem] text-[15px] leading-7 text-tea-ink-muted">
          EP 00 到 EP 05 先占目录。视频还没有发布。
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EPISODES.map((episode) => (
            <li key={episode.id}>
              <Link
                href={`/videos#${episodeAnchor(episode.id)}`}
                className="flex h-full items-baseline justify-between gap-3 rounded-[20px] border border-tea-ink/10 bg-white px-4 py-4 transition-colors duration-200 hover:border-tea-deep/35"
              >
                <span className="font-serif text-[20px] text-tea-ink">
                  {episode.id}
                  <span className="mt-1 block text-[15px] text-tea-ink-muted">{episode.title}</span>
                </span>
                <span className="shrink-0 text-[13px] text-tea-deep">未发布</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
