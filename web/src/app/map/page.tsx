import type { Metadata } from "next";
import Link from "next/link";
import RussiaVacancyMap, { MapApiResponse } from "@/components/RussiaVacancyMap";
import { API_INTERNAL, safeJsonLd } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Живая карта IT-вакансий России ${new Date().getFullYear()} | GitJob.ru`,
  description:
    "Интерактивная карта свежих IT-вакансий по городам России в реальном времени: Москва, Санкт-Петербург, Новосибирск, Екатеринбург, Казань, Владивосток и удалёнка. Медианы зарплат, тултипы и мгновенные уведомления.",
  alternates: { canonical: "https://gitjob.ru/map" },
  openGraph: {
    title: "Живая карта IT-вакансий России | GitJob.ru",
    description:
      "Смотрите в реальном времени, где прямо сейчас появляются свежие IT-вакансии по всей России, сравнивайте медианы зарплат и подписывайтесь на нужный город.",
    url: "https://gitjob.ru/map",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

async function fetchInitialMap(): Promise<MapApiResponse> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/map`, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch {}
  return {
    generated_at: new Date().toISOString(),
    totals: { total_ru: 0, cities_count: 0, fresh_24h: 0, fresh_2h: 0, median_rub: null },
    cities: [],
    remote_ru: { count: 0, fresh_24h: 0, median_rub: null, recent: [] },
    live_feed: [],
  };
}

export default async function RussiaMapPage() {
  const initialData = await fetchInitialMap();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Карта вакансий России", item: "https://gitjob.ru/map" },
    ],
  };

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />

      <header className="space-y-2 pb-4 border-b border-neutral-200">
        <nav aria-label="Хлебные крошки" className="text-xs text-neutral-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-black underline underline-offset-4">Главная</Link>
          <span>/</span>
          <span className="text-neutral-800">Карта вакансий</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
              Живая карта IT-вакансий России
            </h1>
            <p className="text-sm text-neutral-600 mt-1 max-w-2xl">
              Смотрите, в каких городах прямо сейчас выходят свежие IT-вакансии. Наведите на город для сводки и медианы зарплат или кликните, чтобы открыть список и подписаться в Telegram.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center h-9 px-3.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 transition-colors"
          >
            ← К ленте вакансий
          </Link>
        </div>
      </header>

      <RussiaVacancyMap initialData={initialData} />
    </div>
  );
}
