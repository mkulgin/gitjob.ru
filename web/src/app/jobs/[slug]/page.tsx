import { safeJsonLd } from "@/lib/api";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FeedClient from "@/components/FeedClient";
import TrackedBotLink from "@/components/TrackedBotLink";
import { API_INTERNAL, HubResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

async function fetchHub(slug: string): Promise<HubResponse | null> {
  const res = await fetch(`${API_INTERNAL}/api/hubs/${slug}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  return await res.json();
}

function buildHubFilterUrl(filters?: Record<string, string>): string {
  if (!filters || Object.keys(filters).length === 0) return "/";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v) qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `/?${s}` : "/";
}

function buildHubTgUrl(filters?: Record<string, string>): string {
  const keyMap: Record<string, string> = {
    role: "r",
    format: "f",
    employment: "e",
    contract: "ct",
    tag: "t",
    grade: "g",
    city: "c",
    country: "cn",
    min_salary: "ms",
    with_salary: "s",
    source_kind: "k",
    q: "q",
  };
  const payload: Record<string, string> = {};
  for (const [k, v] of Object.entries(filters || {})) {
    const shortK = keyMap[k];
    if (shortK && v) payload[shortK] = v;
  }
  if (Object.keys(payload).length === 0) {
    return "https://t.me/gitjobru_bot?start=f_e30";
  }
  try {
    const b64 = Buffer.from(JSON.stringify(payload), "utf-8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    if (b64.length <= 60) return `https://t.me/gitjobru_bot?start=f_${b64}`;
  } catch {}
  const qs = new URLSearchParams(payload);
  return `/api/bot/subscribe?${qs.toString()}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hub = await fetchHub(slug);
  if (!hub) return { title: "Страница не найдена | GitJob.ru", robots: { index: false, follow: false } };
  const medK = hub.stats?.median_rub ? Math.round(hub.stats.median_rub / 1000) : null;
  const liveSuffix = hub.total > 0
    ? medK
      ? ` (${hub.total} свежих, медиана ${medK} тыс. ₽)`
      : ` (${hub.total} свежих)`
    : "";
  const curYear = new Date().getFullYear();
  const title = `${hub.h1} в ${curYear}${liveSuffix} | GitJob.ru`;
  return {
    title,
    description: hub.seo_description,
    robots: hub.indexable ? { index: true, follow: true } : { index: false, follow: true },
    alternates: { canonical: `https://gitjob.ru/jobs/${hub.slug}` },
    openGraph: {
      title,
      description: hub.seo_description,
      url: `https://gitjob.ru/jobs/${hub.slug}`,
      siteName: "GitJob.ru",
      type: "website",
      images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
    },
  };
}

export default async function HubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hub = await fetchHub(slug);
  if (!hub) notFound();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Все подборки", item: "https://gitjob.ru/jobs" },
      { "@type": "ListItem", position: 3, name: hub.h1, item: `https://gitjob.ru/jobs/${hub.slug}` },
    ],
  };

  const itemListLd =
    hub.items.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: hub.h1,
          numberOfItems: hub.items.length,
          itemListElement: hub.items.slice(0, 30).map((v, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: `https://gitjob.ru/vacancy/${v.id}`,
            name: v.title,
          })),
        }
      : null;

  const filterHref = buildHubFilterUrl(hub.filters);
  const tgHref = buildHubTgUrl(hub.filters);
  const directCount = hub.stats.direct_count ?? 0;
  const medK = hub.stats?.median_rub ? Math.round(hub.stats.median_rub / 1000) : null;
  const hubFaq = [
    {
      q: `Сколько сейчас актуальных предложений в подборке «${hub.h1}»?`,
      a: `На данный момент в подборке ${hub.total} свежих IT-вакансий без дублей. Из них ${hub.stats?.remote_count ?? 0} доступны в удалённом формате, а ${directCount} собраны напрямую с карьерных сайтов работодателей.`,
    },
    {
      q: `Какая медианная зарплата в подборке «${hub.h1}»?`,
      a: medK
        ? `Медиана по вакансиям с открытой вилкой в этой подборке составляет ${medK} тыс. ₽ в месяц. Полную разбивку по грейдам можно посмотреть в калькуляторе зарплат на GitJob.ru.`
        : `Часть работодателей указывает вилку на собеседовании. Для ориентира можно сравнить медианные вилки по направлениям в калькуляторе зарплат GitJob.ru.`,
    },
    {
      q: `Как быстро обновляется эта подборка?`,
      a: `Лента GitJob.ru обновляется каждые несколько минут из 400+ прямых карьерных сайтов компаний и профильных IT-каналов. Можно подписаться на эту выборку в Telegram-боте @gitjobru_bot.`,
    },
  ];
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: hubFaq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      {itemListLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListLd) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }} />

      <header className="mb-6 pb-5 border-b border-neutral-200 space-y-4">
        <nav aria-label="Хлебные крошки" className="text-xs text-neutral-500 flex flex-wrap items-center gap-1.5">
          <Link href="/" className="hover:text-black underline underline-offset-4">Главная</Link>
          <span aria-hidden="true">/</span>
          <Link href="/jobs" className="hover:text-black underline underline-offset-4">Все подборки</Link>
          <span aria-hidden="true">/</span>
          <span className="text-neutral-800">{hub.h1}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
              {hub.h1}
            </h1>
            <p className="text-neutral-600 text-sm sm:text-base leading-relaxed">
              {hub.seo_description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <TrackedBotLink
              href={tgHref}
              trackLabel={`hub_page_tg:${hub.slug}`}
              className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
              title="Получать новые вакансии из этой подборки в @gitjobru_bot"
            >
              🔔 Подписаться в TG
            </TrackedBotLink>
            <Link
              href={filterHref}
              className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 transition-colors"
            >
              Уточнить фильтры ↗
            </Link>
          </div>
        </div>

        {/* Clean KPI tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5">
            <div className="text-[11px] text-neutral-500">Актуально сейчас</div>
            <div className="text-lg font-bold font-mono text-neutral-950 mt-0.5">{hub.total}</div>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5">
            <div className="text-[11px] text-neutral-500">Удалённо</div>
            <div className="text-lg font-bold font-mono text-neutral-950 mt-0.5">
              {hub.stats.remote_count}
              {hub.total > 0 && (
                <span className="text-xs font-normal text-neutral-500 ml-1">
                  ({Math.round((hub.stats.remote_count * 100) / hub.total)}%)
                </span>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5">
            <div className="text-[11px] text-neutral-500">С сайтов компаний</div>
            <div className="text-lg font-bold font-mono text-neutral-950 mt-0.5">{directCount}</div>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5">
            <div className="text-[11px] text-neutral-500">Медианная вилка</div>
            <div className="text-lg font-bold font-mono text-neutral-950 mt-0.5">
              {hub.stats.median_rub ? `${Math.round(hub.stats.median_rub / 1000)}к ₽` : "по запросу"}
            </div>
          </div>
        </div>

        {/* Quick related pills right below KPIs for fast navigation */}
        {hub.related_hubs && hub.related_hubs.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-neutral-500 mr-1">Срезы:</span>
            {hub.related_hubs.slice(0, 7).map((rh) => (
              <Link
                key={rh.slug}
                href={`/jobs/${rh.slug}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-lg border border-neutral-200 bg-white hover:border-neutral-900 text-neutral-800 transition-colors"
              >
                <span>{rh.h1}</span>
                {typeof rh.count === "number" && (
                  <span className="font-mono text-[11px] text-neutral-400">{rh.count}</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </header>

      <FeedClient initialItems={hub.items} initialTotal={hub.total} fixedHub />

      <section className="mt-10 pt-6 border-t border-neutral-200 space-y-4">
        {hub.related_hubs && hub.related_hubs.length > 0 && (
          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500 mb-3">
              Смежные подборки
            </h2>
            <div className="flex flex-wrap gap-2">
              {hub.related_hubs.map((rh) => (
                <Link
                  key={rh.slug}
                  href={`/jobs/${rh.slug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border border-neutral-300 hover:border-neutral-900 text-neutral-900 transition-colors"
                >
                  <span>{rh.h1}</span>
                  {typeof rh.count === "number" && (
                    <span className="font-mono text-xs text-neutral-500">{rh.count}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-neutral-600">
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            <Link href="/jobs" className="font-medium text-neutral-900 hover:underline underline-offset-4">
              Все подборки IT-вакансий →
            </Link>
            <Link href="/pulse" className="hover:text-black underline underline-offset-4">
              Пульс рынка →
            </Link>
            <Link href="/salary" className="hover:text-black underline underline-offset-4">
              Калькулятор вилок →
            </Link>
            <Link href="/hiring-now" className="hover:text-black underline underline-offset-4">
              Кто активно нанимает →
            </Link>
          </div>
          {hub.total > 60 && (
            <Link href={filterHref} className="font-semibold text-neutral-950 hover:underline underline-offset-4">
              Показать все {hub.total} вакансий →
            </Link>
          )}
        </div>

        <details className="pt-2 border-t border-neutral-200/70 text-xs text-neutral-600">
          <summary className="cursor-pointer select-none font-medium text-neutral-700 hover:text-neutral-950">
            Частые вопросы по подборке «{hub.h1}»
          </summary>
          <div className="mt-2.5 space-y-2.5">
            {hubFaq.map((f) => (
              <div key={f.q}>
                <div className="font-medium text-neutral-900">{f.q}</div>
                <p className="mt-0.5 text-neutral-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </details>
      </section>
    </div>
  );
}
