import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { API_INTERNAL, safeJsonLd, formatSalary, formatWorkFormat, type Vacancy } from "@/lib/api";
import { IT_GLOSSARY, getCategoryLabel } from "@/lib/itGlossary";

export const dynamic = "force-dynamic";

function findTerm(slug: string) {
  return IT_GLOSSARY.find((item) => item.slug === slug);
}

async function fetchMatchingVacancies(q: string): Promise<{ total: number; items: Vacancy[] }> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/vacancies?q=${encodeURIComponent(q)}&limit=8`, { cache: "no-store" });
    if (!res.ok) return { total: 0, items: [] };
    const data = await res.json();
    return { total: data.total ?? 0, items: data.items ?? [] };
  } catch {
    return { total: 0, items: [] };
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = findTerm(slug);
  if (!entry) return { title: "Термин не найден | GitJob.ru", robots: { index: false, follow: false } };

  const title = `Что такое ${entry.term} в IT: простое объяснение и вакансии | GitJob.ru`;
  const desc = `${entry.term} - ${entry.short} Подробное объяснение простыми словами и актуальные IT-вакансии с этим требованием.`;
  const url = `https://gitjob.ru/glossary/${entry.slug}`;

  return {
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: "GitJob.ru",
      type: "article",
      images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
    },
  };
}

export default async function GlossaryTermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = findTerm(slug);
  if (!entry) notFound();

  const searchQ = entry.searchQuery || entry.term.split(" / ")[0];
  const { total, items } = await fetchMatchingVacancies(searchQ);
  const categoryLabel = getCategoryLabel(entry.category);
  const related = IT_GLOSSARY.filter((x) => x.category === entry.category && x.slug !== entry.slug).slice(0, 8);

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Словарь IT-терминов", item: "https://gitjob.ru/glossary" },
      { "@type": "ListItem", position: 3, name: entry.term, item: `https://gitjob.ru/glossary/${entry.slug}` },
    ],
  };

  const definedTermLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: entry.term,
    description: `${entry.short} ${entry.detail}`,
    url: `https://gitjob.ru/glossary/${entry.slug}`,
    inDefinedTermSet: "https://gitjob.ru/glossary",
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Что такое ${entry.term} простыми словами?`,
        acceptedAnswer: { "@type": "Answer", text: `${entry.short} ${entry.detail}` },
      },
      {
        "@type": "Question",
        name: `В каких IT-вакансиях встречается ${entry.term}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: total > 0
            ? `Сейчас на GitJob.ru открыто ${total} актуальных IT-вакансий, где упоминается ${entry.term} (категория «${categoryLabel}»).`
            : `Термин ${entry.term} относится к категории «${categoryLabel}» и регулярно встречается в требованиях профильных IT-команд.`,
        },
      },
    ],
  };

  return (
    <div className="max-w-3xl space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(definedTermLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }} />

      <header className="space-y-2.5 border-b border-neutral-200 pb-5">
        <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
          <Link href="/" className="hover:text-black underline underline-offset-4">Вакансии</Link>
          <span>/</span>
          <Link href="/glossary" className="hover:text-black underline underline-offset-4">Словарь IT-терминов</Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">{entry.term}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            Что такое {entry.term}
          </h1>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-neutral-100 text-neutral-600">
            {categoryLabel}
          </span>
        </div>

        {entry.aliases && entry.aliases.length > 1 && (
          <div className="text-xs font-mono text-neutral-500">
            Также встречается как: {entry.aliases.filter((a) => a !== entry.term).join(" · ")}
          </div>
        )}
      </header>

      <article className="rounded-xl border border-neutral-200 bg-white p-5 space-y-3">
        <p className="text-base font-semibold text-neutral-950 leading-snug">{entry.short}</p>
        <p className="text-sm text-neutral-700 leading-relaxed">{entry.detail}</p>
      </article>

      {/* Live vacancies using this term */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-950">
            Вакансии с «{searchQ}» {total > 0 ? `(${total})` : ""}
          </h2>
          <Link
            href={`/?q=${encodeURIComponent(searchQ)}`}
            className="text-xs font-medium text-neutral-900 hover:underline underline-offset-4"
          >
            Искать в ленте →
          </Link>
        </div>

        {items.length > 0 ? (
          <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
            {items.map((v) => {
              const sal = formatSalary(v);
              const wf = formatWorkFormat(v.work_format);
              return (
                <Link key={v.id} href={`/vacancy/${v.id}`} className="block p-3.5 hover:bg-neutral-50 transition-colors">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-neutral-950">{v.title}</span>
                    {sal && <span className="font-mono text-xs sm:text-sm font-semibold text-neutral-900">{sal}</span>}
                  </div>
                  <div className="text-xs text-neutral-500 mt-0.5 flex flex-wrap gap-x-1.5">
                    <span>{v.company || "Прямой работодатель"}</span>
                    {wf && <span>· {wf}</span>}
                    {v.location && <span>· {v.location}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs sm:text-sm text-neutral-600 flex flex-wrap items-center justify-between gap-2">
            <span>Сейчас в активной ленте нет вакансий с точным упоминанием «{searchQ}».</span>
            <Link href="/" className="font-medium text-neutral-950 hover:underline underline-offset-4">
              Смотреть все вакансии →
            </Link>
          </div>
        )}
      </section>

      {/* Related glossary terms */}
      {related.length > 0 && (
        <section className="pt-3 border-t border-neutral-200 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Другие термины из раздела «{categoryLabel}»
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/glossary/${r.slug}`}
                className="px-2.5 py-1 rounded-md border border-neutral-200 bg-white text-xs text-neutral-700 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
              >
                {r.term}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
