import type { Doc } from "@/lib/content";

export function Article({ doc }: { doc: Doc }) {
  const sections = doc.headings.filter((heading) => heading.depth === 2);

  return (
    <article className="mx-auto max-w-reading">
      <header>
        <h1 className="font-serif text-[40px] font-normal leading-[1.15] text-tea-ink md:text-[52px]">
          {doc.title}
        </h1>
        <p className="mt-5 text-[17px] leading-8 text-tea-ink-muted">{doc.description}</p>
      </header>
      {sections.length > 0 ? (
        <nav aria-label="本页" className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
          {sections.map((heading) => (
            <a
              key={heading.id}
              href={`#${heading.id}`}
              className="text-[14px] text-tea-ink-muted transition-colors duration-200 hover:text-tea-deep"
            >
              {heading.text}
            </a>
          ))}
        </nav>
      ) : null}
      <div className="doc mt-10" dangerouslySetInnerHTML={{ __html: doc.html }} />
      <section className="mt-16 border-t border-tea-ink/10 pt-6">
        <h2 className="text-[13px] font-medium tracking-wide text-tea-ink-muted">依据</h2>
        <ul className="mt-3 space-y-2">
          {doc.sources.map((source) => (
            <li key={source.path}>
              <a
                href={source.href}
                className="text-[14px] text-tea-deep hover:text-tea-deep-hover"
                target="_blank"
                rel="noreferrer"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
