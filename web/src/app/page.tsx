import type { Metadata } from "next";
import FeedClient from "@/components/FeedClient";
import { API_INTERNAL, Vacancy } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "gitjob.ru - IT-вакансии и разовые заказы из Telegram и сайтов компаний",
  description:
    "Свежие IT-вакансии и разовые заказы без дублей и рекламы. Реальные задачи проекта, прямые ссылки на источники и проверка компаний по ФНС.",
  alternates: { canonical: "https://gitjob.ru" },
  openGraph: {
    title: "gitjob.ru - IT-вакансии и разовые заказы",
    description:
      "Свежие IT-вакансии и разовые заказы без дублей и рекламы. Реальные задачи проекта и проверка компаний по ФНС.",
    url: "https://gitjob.ru",
    siteName: "gitjob.ru",
    type: "website",
  },
};

type SearchParams = Record<string, string | string[] | undefined>;

function toSingleParams(sp: SearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp || {})) {
    if (typeof v === "string" && v) out[k] = v;
  }
  return out;
}

async function getInitialVacancies(params: Record<string, string>): Promise<{ total: number; items: Vacancy[]; corrected_query?: string | null }> {
  try {
    const qs = new URLSearchParams({ limit: "30" });
    for (const key of ["role", "tag", "format", "employment", "contract", "city", "country", "contact", "grade", "with_salary", "source_kind", "direct_only", "it_accredited", "no_frequent", "min_salary", "sort", "q"]) {
      if (params[key]) qs.set(key, params[key]);
    }
    const res = await fetch(`${API_INTERNAL}/api/vacancies?${qs.toString()}`, { cache: "no-store" });
    if (!res.ok) return { total: 0, items: [] };
    return await res.json();
  } catch {
    return { total: 0, items: [] };
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = toSingleParams(await searchParams);
  const data = await getInitialVacancies(sp);
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "gitjob.ru",
    url: "https://gitjob.ru",
    description:
      "Свежие IT-вакансии и разовые заказы без дублей и рекламы с проверкой компаний по ФНС.",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://gitjob.ru/?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }}
      />
      <FeedClient initialItems={data.items} initialTotal={data.total} initialCorrectedQuery={data.corrected_query ?? null} initialParams={sp} />
    </>
  );
}
