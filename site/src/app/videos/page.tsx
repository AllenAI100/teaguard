import type { Metadata } from "next";
import { repoUrl } from "@/lib/nav";
import { EPISODES, VIDEO_GUIDE } from "@/lib/videos";

export const metadata: Metadata = {
  title: "视频课",
  description: "EP 00 到 EP 05 的目录占位。视频尚未发布，主题和仓库节点已经对齐。",
};

export default function VideosPage() {
  return (
    <article>
      <header className="mb-8">
        <h1 className="font-serif text-[36px] font-normal leading-tight md:text-[40px]">视频课</h1>
        <p className="mt-4 text-[16px] leading-7 text-tea-ink-muted">
          六期目录先占位。每期对应仓库里的一个阶段，视频和口播稿还没有发布。伴学地图写在{" "}
          <a href={VIDEO_GUIDE} className="text-tea-deep" target="_blank" rel="noreferrer">
            docs/VIDEO-GUIDE.md
          </a>
          。
        </p>
      </header>
      <ol className="space-y-4">
        {EPISODES.map((episode) => (
          <li key={episode.id} className="rounded-[20px] border border-tea-ink/10 bg-white px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-[22px] font-normal">
                {episode.id} · {episode.title}
              </h2>
              <span className="rounded-full bg-tea-bud px-2.5 py-0.5 text-[13px] text-tea-deep">
                未发布
              </span>
            </div>
            <p className="mt-2 text-[15px] leading-7 text-tea-ink">{episode.summary}</p>
            <p className="mt-3 text-[13px] text-tea-ink-muted">Git 节点：{episode.git}</p>
            <ul className="mt-2 space-y-1">
              {episode.files.map((file) => (
                <li key={file}>
                  <a
                    href={repoUrl(file)}
                    className="text-[13px] text-tea-deep"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {file}
                  </a>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </article>
  );
}
