import type { Metadata } from "next";
import Link from "next/link";
import { API_INTERNAL, safeJsonLd } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Все подборки IT-вакансий по направлениям, стеку, городам и оформлению - GitJob.ru",
  description:
    "Удобный каталог живых подборок IT-вакансий на GitJob.ru: Backend, Frontend, DevOps, QA, Data/AI, 1С, удалёнка, ТК РФ, ИП, прямые сайты компаний, города РФ и СНГ.",
  alternates: { canonical: "https://gitjob.ru/jobs" },
  openGraph: {
    title: "Каталог подборок IT-вакансий - GitJob.ru",
    description: "Все направления, технологии, способы оформления и города в одном каталоге с актуальными счётчиками вакансий.",
    url: "https://gitjob.ru/jobs",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

interface HubSummary {
  slug: string;
  h1: string;
  count: number;
  indexable: boolean;
  group: string;
}

async function getHubs(): Promise<HubSummary[]> {
  try {
    const r = await fetch(`${API_INTERNAL}/api/hubs`, { cache: "no-store" });
    if (!r.ok) return [];
    const d = await r.json();
    return d.hubs || [];
  } catch {
    return [];
  }
}

const SECTIONS: { key: string; title: string; desc: string; limit?: number }[] = [
  { key: "role", title: "По направлениям", desc: "Основные IT-специализации и управленческие роли" },
  { key: "format", title: "По формату и способу оформления", desc: "Удалёнка, прямые сайты компаний, ТК РФ, ИП, самозанятость, ГПХ, B2B и стажировки" },
  { key: "geo", title: "По городам и странам", desc: "Крупные города РФ, страны СНГ и вакансии с релокацией" },
  { key: "tag", title: "По технологиям и стеку", desc: "Языки программирования, базы данных, облака и инфраструктура" },
  { key: "grade", title: "По уровню", desc: "Подборки по грейду: от Junior до Lead" },
  { key: "combo", title: "Популярные комбинации", desc: "Самые активные сочетания роли, города, грейда и удалёнки", limit: 24 },
];

export default async function JobsDirectoryPage() {
  const hubs = await getHubs();
  const live = hubs.filter((h) => h.count > 0);
  const indexableCount = hubs.filter((h) => h.indexable).length;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Все подборки IT-вакансий", item: "https://gitjob.ru/jobs" },
    ],
  };

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />

      <header className="space-y-2 border-b border-neutral-200 pb-5">
        <nav aria-label="Хлебные крошки" className="text-xs text-neutral-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-black underline underline-offset-4">Главная</Link>
          <span aria-hidden="true">/</span>
          <span className="text-neutral-800">Все подборки</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
              Подборки IT-вакансий
            </h1>
            <p className="text-sm text-neutral-600 mt-1 max-w-2xl">
              {indexableCount} живых тематических разделов с реальными счётчиками вакансий, медианными вилками и проверкой работодателей по ФНС.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/pulse"
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900"
            >
              Пульс рынка →
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800"
            >
              Общая лента с фильтрами
            </Link>
          </div>
        </div>
      </header>

      <div className="space-y-7">
        {SECTIONS.map((sec) => {
          const items = live
            .filter((h) => h.group === sec.key)
            .sort((a, b) => b.count - a.count)
            .slice(0, sec.limit || 60);
          if (items.length === 0) return null;
          return (
            <section key={sec.key} className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-neutral-950">{sec.title}</h2>
                <p className="text-xs text-neutral-500 mt-0.5">{sec.desc}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {items.map((h) => (
                  <Link
                    key={h.slug}
                    href={`/jobs/${h.slug}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-sm hover:border-neutral-900 hover:bg-neutral-50/70 transition-colors"
                  >
                    <span className="font-medium text-neutral-900 truncate">{h.h1}</span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 shrink-0">
                      {h.count}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="space-y-0.5">
          <div className="font-semibold text-neutral-950">Тематические спецподборки</div>
          <p className="text-xs text-neutral-600">От 350к ₽ удалённо, AI/LLM, зарубежные в валюте, аккредитованные ИТ-компании.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/collections/remote-350k" className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:border-neutral-900 text-neutral-900">От 350к удалённо</Link>
          <Link href="/collections/it-accredited" className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:border-neutral-900 text-neutral-900">ИТ-аккредитация</Link>
          <Link href="/collections/direct-employers" className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:border-neutral-900 text-neutral-900">Прямой найм</Link>
          <Link href="/collections/relocation" className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:border-neutral-900 text-neutral-900">Релокация</Link>
        </div>
      </section>
    </div>
  );
}
