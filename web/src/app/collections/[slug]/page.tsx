import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { API_INTERNAL, Vacancy, formatSalary, formatWorkFormat, getVacancyGeoKind, timeAgo } from "@/lib/api";
import { AbroadBadge } from "@/components/CountryFlag";

export const dynamic = "force-dynamic";

const ALL_COLLS: [string, string][] = [
  ["remote-350k", "Удалёнка от 350к+"],
  ["ai-llm", "AI / LLM / ML"],
  ["foreign-currency", "Валютные ($ / €)"],
  ["junior-intern", "Junior и стажировки"],
  ["direct-employers", "Прямые сайты компаний"],
  ["fintech", "Финтех и банки"],
  ["it-accredited", "ИТ-аккредитация"],
  ["relocation", "Релокация и мир"],
  ["1c-erp", "1С и ERP"],
  ["tk-rf", "По ТК РФ"],
  ["ip-gph-sz", "ИП / ГПХ / СЗ"],
  ["remote-300k", "Удалёнка 300к+"],
];

interface CollectionData {
  slug: string;
  h1: string;
  title: string;
  description: string;
  total: number;
  items: Vacancy[];
}

async function fetchCollection(slug: string): Promise<CollectionData | null> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/collections/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchCollection(slug);
  if (!data) return { title: "Подборка не найдена | gitjob.ru", robots: { index: false, follow: false } };
  const url = `https://gitjob.ru/collections/${data.slug}`;
  return {
    title: data.title,
    description: data.description,
    alternates: { canonical: url },
    openGraph: { title: data.title, description: data.description, url, siteName: "gitjob.ru", type: "website", images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }] },
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await fetchCollection(slug);
  if (!data) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">← Все вакансии</Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 mt-2">{data.h1}</h1>
        <p className="text-sm text-neutral-600 mt-1">{data.description}</p>
        <div className="flex flex-wrap gap-1.5 mt-4">
          {ALL_COLLS.map(([s, lbl]) => (
            <Link
              key={s}
              href={`/collections/${s}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                s === slug ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
              }`}
            >
              {lbl}
            </Link>
          ))}
        </div>
      </div>

      <div className="text-xs text-neutral-600">Актуальных в подборке: <strong className="text-neutral-950">{data.total}</strong></div>

      <div className="divide-y divide-neutral-200/80 border border-neutral-200 rounded-xl overflow-hidden">
        {data.items.map((v, idx) => {
          const sal = formatSalary(v);
          const wf = formatWorkFormat(v.work_format);
          return (
            <Link key={v.id} href={`/vacancy/${v.id}`} className={`block p-4 sm:p-5 transition-colors ${idx % 2 === 1 ? "feed-row-alt" : "feed-row-base"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="inline-flex flex-wrap items-center gap-1.5 text-base sm:text-[17.5px] font-bold text-neutral-950"><span>{v.title}</span><AbroadBadge geoKind={getVacancyGeoKind(v)} countryCode={v.country_code} /></span>
                {sal && <span className="font-mono text-sm font-semibold text-neutral-900">{sal}</span>}
              </div>
              <div className="text-xs text-neutral-600 mt-1.5">
                {[v.company, wf, v.location, timeAgo(v.published_at)].filter(Boolean).join(" · ")}
              </div>
              <p className="text-[15px] leading-[1.6] text-neutral-700 mt-2 line-clamp-2">{v.task_summary}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
