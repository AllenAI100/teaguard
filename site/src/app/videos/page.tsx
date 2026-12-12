import type { Metadata } from "next";
import { repoUrl } from "@/lib/nav";
import { EPISODES, VIDEO_GUIDE } from "@/lib/videos";

export const metadata: Metadata = {
  title: "视频课",
  description: "EP 00 到 EP 05 的目录占位。视频尚未发布，主题和仓库节点已经对齐。",
};

function episodeAnchor(id: string): string {
  return id.toLowerCase().replace(/\s+/g, "-");
}

export default function VideosPage() {
  return (
    <article>
      <header className="max-w-[40rem]">
        <h1 className="font-serif text-[44px] font-normal leading-[1.1] md:text-[56px]">视频课</h1>
        <p className="mt-5 text-[17px] leading-8 text-tea-ink-muted">
          六期目录先占位。每期对应仓库里的一个阶段，视频和口播稿还没有发布。伴学地图写在{" "}
          <a href={VIDEO_GUIDE} className="text-tea-deep hover:text-tea-deep-hover" target="_blank" rel="noreferrer">
            docs/VIDEO-GUIDE.md
          </a>
          。
        </p>
      </header>
      <ol className="mt-12 grid gap-4 md:grid-cols-2">
        {EPISODES.map((episode) => (
          <li
            key={episode.id}
            id={episodeAnchor(episode.id)}
            className="scroll-mt-24 rounded-[20px] border border-tea-ink/10 bg-white px-5 py-5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[26px] font-normal leading-snug">
                {episode.id}
                <span className="mt-1 block text-[18px] text-tea-ink-muted">{episode.title}</span>
              </h2>
              <span className="shrink-0 text-[13px] text-tea-deep">未发布</span>
            </div>
            <p className="mt-3 text-[15px] leading-7 text-tea-ink">{episode.summary}</p>
            <p className="mt-4 text-[13px] text-tea-ink-muted">Git 节点 {episode.git}</p>
            <ul className="mt-2 space-y-1">
              {episode.files.map((file) => (
                <li key={file}>
                  <a
                    href={repoUrl(file)}
                    className="text-[13px] text-tea-deep hover:text-tea-deep-hover"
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
