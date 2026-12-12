"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_HOME, REPO_HOME } from "@/lib/nav";

const LINKS = [
  { href: "/#notes", label: "文章", path: "/#notes" },
  { href: "/videos", label: "视频", path: "/videos" },
  { href: DEMO_HOME, label: "在线 Demo", path: "" },
  { href: REPO_HOME, label: "GitHub", path: "" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-tea-paper text-tea-ink">
      <header className="sticky top-0 z-10 border-b border-tea-ink/10 bg-tea-paper">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-4">
          <Link href="/" className="font-serif text-[22px] leading-none text-tea-deep">
            茶园卫士
          </Link>
          <nav aria-label="站点" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px]">
            {LINKS.map((item) => {
              const external = item.href.startsWith("http");
              const notesHref = pathname === "/" ? "#notes" : "/#notes";
              const href = item.label === "文章" ? notesHref : item.href;
              const active = item.path !== "" && pathname === item.path;
              const className = active
                ? "text-tea-deep"
                : "text-tea-ink-muted transition-colors duration-200 hover:text-tea-ink";
              if (external) {
                return (
                  <a key={item.label} href={href} className={className} target="_blank" rel="noreferrer">
                    {item.label}
                  </a>
                );
              }
              return (
                <Link key={item.label} href={href} className={className} aria-current={active ? "page" : undefined}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[960px] px-6 py-14 md:py-20">{children}</main>
      <footer className="mx-auto max-w-[960px] px-6 pb-12 text-[13px] leading-6 text-tea-ink-muted">
        站内药剂、安全间隔期与混配规则只用于说明安全护栏怎么写。实际施药以农业农村部现行法规、当地农技部门和农药标签为准。
      </footer>
    </div>
  );
}
