import type { Doc } from "@/lib/content";

export function Article({ doc }: { doc: Doc }) {
  const sections = doc.headings.filter((heading) => heading.depth === 2);

  return (
    <article>
      <header className="mb-8">
        <h1 className="font-serif text-[36px] font-normal leading-tight text-tea-ink md:text-[40px]">
          {doc.title}
        </h1>
        <p className="mt-4 text-[16px] leading-7 text-tea-ink-muted">{doc.description}</p>
      </header>
      {sections.length > 0 ? (
        <nav aria-label="本页" className="mb-10 border-l-2 border-tea-deep/30 pl-4">
          <ul className="space-y-1.5">
            {sections.map((heading) => (
              <li key={heading.id}>
                <a href={`#${heading.id}`} className="text-[14px] text-tea-deep hover:text-tea-deep-hover">
                  {heading.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="doc" dangerouslySetInnerHTML={{ __html: doc.html }} />
      <section className="mt-12 border-t border-tea-ink/10 pt-6">
        <h2 className="font-serif text-[22px] font-normal text-tea-ink">依据</h2>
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
