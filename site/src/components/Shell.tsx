"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_HOME, NAV, REPO_HOME } from "@/lib/nav";

function NavLinks({ onDark }: { onDark?: boolean }) {
  const pathname = usePathname();
  return (
    <>
      {NAV.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              onDark
                ? `shrink-0 rounded-full px-3 py-1.5 text-[13px] transition-colors duration-200 ${
                    active
                      ? "bg-tea-deep text-white"
                      : "bg-white text-tea-ink-muted"
                  }`
                : `block border-l-2 py-1.5 pl-3 text-[14px] transition-colors duration-200 ${
                    active
                      ? "border-tea-deep font-medium text-tea-deep"
                      : "border-transparent text-tea-ink-muted hover:text-tea-ink"
                  }`
            }
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-tea-paper text-tea-ink">
      <header className="border-b border-tea-ink/10 bg-tea-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-8">
          <Link href="/" className="min-w-0">
            <span className="font-serif text-[22px] leading-none text-tea-deep">茶园卫士</span>
            <span className="mt-1 block text-[13px] text-tea-ink-muted">技术框架</span>
          </Link>
          <div className="flex shrink-0 items-center gap-4 text-[14px]">
            <a
              href={DEMO_HOME}
              className="text-tea-deep hover:text-tea-deep-hover"
              target="_blank"
              rel="noreferrer"
            >
              在线 Demo
            </a>
            <a
              href={REPO_HOME}
              className="text-tea-deep hover:text-tea-deep-hover"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl md:px-4">
        <aside className="hidden w-52 shrink-0 md:block">
          <nav aria-label="章节" className="sticky top-8 py-10 pr-4">
            <NavLinks />
          </nav>
        </aside>
        <div className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
          <nav
            aria-label="章节"
            className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 md:hidden"
          >
            <NavLinks onDark />
          </nav>
          <div className="mx-auto max-w-reading">{children}</div>
          <footer className="mx-auto mt-16 max-w-reading border-t border-tea-ink/10 pt-6 text-[13px] leading-6 text-tea-ink-muted">
            站内药剂、安全间隔期与混配规则只用于说明安全护栏怎么写。实际施药以农业农村部现行法规、当地农技部门和农药标签为准。
          </footer>
        </div>
      </div>
    </div>
  );
}
