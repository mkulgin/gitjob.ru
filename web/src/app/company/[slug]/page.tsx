import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ExternalFavicon from "@/components/ExternalFavicon";
import CompanyWidgetSnippet from "@/components/CompanyWidgetSnippet";
import CompanyStabilitySignals from "@/components/CompanyStabilitySignals";
import CompanyAffiliatesGraph from "@/components/CompanyAffiliatesGraph";
import CompanyCourtsBlock from "@/components/CompanyCourtsBlock";
import Companyregistry_providerProfileBlock from "@/components/Companyregistry_providerProfileBlock";
import TrustBadge, { CompanyInfoData } from "@/components/TrustBadge";
import TrackedBotLink from "@/components/TrackedBotLink";
import { API_INTERNAL, safeExternalUrl, safeJsonLd, Vacancy, formatSalary, formatWorkFormat, timeAgo } from "@/lib/api";

export const dynamic = "force-dynamic";

interface CompanyPageData {
  name: string;
  slug: string;
  company: CompanyInfoData | null;
  total: number;
  stats?: {
    median_salary_rub: number | null;
    salary_samples: number;
    remote_pct: number;
    top_roles: string[];
    top_tags: string[];
  };
  items: Vacancy[];
}

async function fetchCompanyPage(slug: string): Promise<CompanyPageData | null> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/companies/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchCompanyPage(slug);
  if (!data) return { title: "Компания не найдена | gitjob.ru", robots: { index: false, follow: false } };
  const accTag = data.company?.is_it_accredited ? ", ИТ-аккредитация" : "";
  const innTag = data.company?.inn ? ` (ИНН ${data.company.inn})` : "";
  const curYear = new Date().getFullYear();
  const title = `IT-вакансии ${data.name}${innTag} в ${curYear} (${data.total})${accTag} - ЕГРЮЛ и условия | GitJob.ru`;
  const desc = data.company?.site_summary
    ? `${data.company.site_summary.slice(0, 150)} Открыто ${data.total} IT-вакансий, проверка ЕГРЮЛ ФНС и арбитража на GitJob.ru.`
    : `Актуальные IT-вакансии компании ${data.name}${innTag} в ${curYear} году: ${data.total} открытых позиций, проверка по ЕГРЮЛ ФНС, судам и прямые отклики.`;
  const url = `https://gitjob.ru/company/${data.slug}`;
  return {
    title,
    description: desc,
    alternates: { canonical: url },
    robots: data.total > 0 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title, description: desc, url, siteName: "gitjob.ru", type: "website", images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }] },
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await fetchCompanyPage(slug);
  if (!data) notFound();
  const c = data.company;
  const remoteCnt = data.items.filter((v) => v.work_format === "remote").length;
  const coFaq = [
    {
      q: `Сколько открытых IT-вакансий у ${data.name} сейчас?`,
      a: data.total > 0
        ? `Сейчас в ленте GitJob.ru опубликовано ${data.total} актуальных IT-вакансий компании ${data.name} (из них ${remoteCnt} с удалённым форматом работы).`
        : `За последние 30 дней активных вакансий ${data.name} в ленте не найдено. Вы можете подписаться на уведомления в Telegram-боте @gitjobru_bot.`,
    },
    {
      q: `Проверена ли компания ${data.name} по ЕГРЮЛ и есть ли ИТ-аккредитация?`,
      a: c?.matched && c.inn
        ? `Юридическое лицо ${c.legal_name || data.name} (ИНН ${c.inn}) найдено в открытых данных ЕГРЮЛ ФНС.${c.is_it_accredited ? " У компании подтверждена ИТ-аккредитация (проверить статус можно в реестре Минцифры на Госуслугах)." : ""}`
        : `Сведения о юрлице уточняются по открытым реестрам ФНС. Перед откликом рекомендуем сверять реквизиты на официальном сайте работодателя.`,
    },
  ];
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Кто сейчас нанимает", item: "https://gitjob.ru/hiring-now" },
      { "@type": "ListItem", position: 3, name: data.name, item: `https://gitjob.ru/company/${data.slug}` },
    ],
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: coFaq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const orgLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: data.name,
    url: `https://gitjob.ru/company/${data.slug}`,
  };
  if (c?.legal_name) orgLd.legalName = c.legal_name;
  if (c?.inn) orgLd.taxID = c.inn;
  if (c?.reg_year) orgLd.foundingDate = String(c.reg_year);
  if (c?.website_url && safeExternalUrl(c.website_url)) {
    orgLd.sameAs = [safeExternalUrl(c.website_url)];
  }
  if (c?.employee_count && c.employee_count > 0) {
    orgLd.numberOfEmployees = { "@type": "QuantitativeValue", value: c.employee_count };
  }
  if (c?.city) {
    orgLd.address = { "@type": "PostalAddress", addressLocality: c.city, addressCountry: "RU" };
  }

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(orgLd) }} />
      <nav aria-label="Хлебные крошки" className="flex items-center gap-2 text-xs text-neutral-600">
        <Link href="/" className="hover:text-black underline underline-offset-4">← Все вакансии</Link>
        <span>/</span>
        <Link href="/hiring-now" className="hover:text-black underline underline-offset-4">Кто сейчас нанимает</Link>
      </nav>

      <header className="space-y-3 border-b border-neutral-200 pb-5">
        <div className="flex flex-wrap items-center gap-3">
          {c?.website_url && <ExternalFavicon url={c.website_url} size={24} />}
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">{data.name}</h1>
          {c?.company_type && (
            <span className="px-2.5 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-xs">{c.company_type}</span>
          )}
          {c?.is_it_accredited && (
            <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              ИТ-аккредитация
            </span>
          )}
          <TrackedBotLink
            href={`https://t.me/gitjobru_bot?start=co_${encodeURIComponent(data.slug)}`}
            trackLabel="company_page_follow"
            className="sm:ml-auto inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors shrink-0"
          >
            🔔 Следить за вакансиями в TG
          </TrackedBotLink>
        </div>

        <TrustBadge companyInfo={c} sourceKind={data.items[0]?.source_kind} />
        <CompanyStabilitySignals company={c} />

        {c?.site_summary && <p className="text-sm sm:text-base text-neutral-800 leading-relaxed">{c.site_summary}</p>}

        {safeExternalUrl(c?.website_url) && (
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <a href={safeExternalUrl(c?.website_url)!} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1.5 text-neutral-800 hover:text-black underline underline-offset-4 font-medium">
              <ExternalFavicon url={c!.website_url!} size={14} /> Официальный сайт ↗
            </a>
            {c!.engineering_links && Object.entries(c!.engineering_links).map(([k, href]) => {
              const safeHref = safeExternalUrl(href);
              if (!safeHref) return null;
              return (
                <a key={k} href={safeHref} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={safeHref} size={14} /> {k === "careers" ? "Карьера" : k === "github" ? "GitHub" : k === "blog" ? "Техблог" : k === "docs" ? "Docs" : "Telegram"} ↗
                </a>
              );
            })}
          </div>
        )}

        {c?.matched && c.inn && (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5 text-xs text-neutral-700 space-y-1.5">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <span className="font-semibold text-neutral-900">{c.legal_name}</span>
              <span className="font-mono">ИНН {c.inn}</span>
              {c.reg_year && <span>Регистрация: {c.reg_year} г.</span>}
              {c.city && <span>{c.city}</span>}
              {c.employee_count != null && <span>Штат: ~{c.employee_count} чел.</span>}
              {c.revenue_mln != null && (
                <span>
                  Выручка: {c.revenue_mln >= 1000 ? `${(c.revenue_mln / 1000).toFixed(2)} млрд ₽` : `${Math.round(c.revenue_mln)} млн ₽`}
                </span>
              )}
            </div>
            {c.fns_extra?.parent_founders && c.fns_extra.parent_founders.length > 0 && (
              <div>
                <span className="text-neutral-500">Учредитель: </span>
                {c.fns_extra.parent_founders.map((f) => `${f.name}${f.share_pct ? ` (${f.share_pct}%)` : ""}`).join(", ")}
              </div>
            )}
            {c.fns_extra?.licenses_top && c.fns_extra.licenses_top.length > 0 && (
              <div className="text-neutral-600">
                <span className="text-neutral-500">Лицензии ({c.fns_extra.licenses_count || c.fns_extra.licenses_top.length}): </span>
                {c.fns_extra.licenses_top.join("; ")}
              </div>
            )}
            <CompanyAffiliatesGraph
              inn={c.inn}
              legalName={c.legal_name}
              initialParents={c.fns_extra?.parent_founders}
              initialAffiliates={c.fns_extra?.affiliates}
            />
            <CompanyCourtsBlock
              inn={c.inn}
              initialCourts={c.fns_extra?.courts}
            />
            <Companyregistry_providerProfileBlock
              inn={c.inn}
              initialFinances={c.fns_extra?.registry_provider_finances}
              initialEnforcements={c.fns_extra?.enforcements}
              initialRisks={c.fns_extra?.risks}
              initialInspections={c.fns_extra?.inspections}
              initialContracts={c.fns_extra?.contracts}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-neutral-200/70 text-[11px]">
              <span className="text-neutral-500">Проверить самостоятельно:</span>
              <Link href={`/check?q=${encodeURIComponent(c.inn)}`} className="underline decoration-dotted hover:text-black font-medium text-neutral-800">
                Полное досье и сравнение →
              </Link>
              <a href="https://www.gosuslugi.ru/itorgs" target="_blank" rel="nofollow noopener noreferrer" className="underline decoration-dotted hover:text-black">
                Реестр Минцифры ↗
              </a>
              <a href="https://kad.arbitr.ru/" target="_blank" rel="nofollow noopener noreferrer" className="underline decoration-dotted hover:text-black">
                Арбитраж (КАД) ↗
              </a>
            </div>
          </div>
        )}
              {data.stats && data.total > 0 && (
          <div className="rounded-xl border border-neutral-200 bg-white p-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-700">
            <div>
              <span className="text-neutral-500">Открыто сейчас: </span>
              <strong className="text-neutral-950 font-mono">{data.total}</strong>
            </div>
            <div>
              <span className="text-neutral-500">Удалёнка: </span>
              <strong className="text-neutral-950 font-mono">{data.stats.remote_pct}%</strong>
            </div>
            {data.stats.median_salary_rub && (
              <div>
                <span className="text-neutral-500">Медиана вилок: </span>
                <strong className="text-emerald-800 font-mono">
                  ~{Math.round(data.stats.median_salary_rub / 1000)} 000 ₽
                </strong>
                <span className="text-neutral-400 ml-1">({data.stats.salary_samples})</span>
              </div>
            )}
            {data.stats.top_tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-neutral-500 mr-0.5">Стек:</span>
                {data.stats.top_tags.slice(0, 6).map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded bg-neutral-100 font-mono text-[11px] text-neutral-800">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-950">Открытые IT-вакансии ({data.total})</h2>
        </div>
        {data.items.length === 0 ? (
          <p className="text-sm text-neutral-600">Сейчас у компании нет активных вакансий в ленте за последние 30 дней.</p>
        ) : (
          <div className="divide-y divide-neutral-200/80 border border-neutral-200 rounded-xl overflow-hidden">
            {data.items.map((v, idx) => {
              const sal = formatSalary(v);
              const wf = formatWorkFormat(v.work_format);
              return (
                <Link key={v.id} href={`/vacancy/${v.id}`} className={`block p-4 sm:p-5 transition-colors ${idx % 2 === 1 ? "feed-row-alt" : "feed-row-base"}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base sm:text-[17.5px] font-bold text-neutral-950">{v.title}</span>
                    {sal && <span className="font-mono text-sm font-semibold text-neutral-900">{sal}</span>}
                  </div>
                  <div className="text-xs text-neutral-600 mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    {wf && <span>{wf}</span>}
                    {wf && v.location && <span className="text-neutral-400">·</span>}
                    {v.location && <span>{v.location}</span>}
                    {(wf || v.location) && <span className="text-neutral-400">·</span>}
                    <span suppressHydrationWarning>{timeAgo(v.published_at)}</span>
                  </div>
                  <p className="text-[15px] leading-[1.6] text-neutral-700 mt-2 line-clamp-2">{v.task_summary}</p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-4 py-3 text-xs text-neutral-700 flex flex-wrap items-center justify-between gap-2">
        <span>Вы из команды <strong>{data.name}</strong>? Подключите официальный раздел вакансий к gitjob.ru бесплатно.</span>
        <Link href="/for-companies" className="font-medium text-neutral-950 hover:underline underline-offset-4 shrink-0">
          Подключить карьерный сайт →
        </Link>
      </div>

      <CompanyWidgetSnippet slug={data.slug} name={data.name} />

      <details className="pt-2 border-t border-neutral-200/70 text-xs text-neutral-600">
        <summary className="cursor-pointer select-none font-medium text-neutral-700 hover:text-neutral-950">
          Частые вопросы о найме в {data.name}
        </summary>
        <div className="mt-2.5 space-y-2.5">
          {coFaq.map((f) => (
            <div key={f.q}>
              <div className="font-medium text-neutral-900">{f.q}</div>
              <p className="mt-0.5 text-neutral-600 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
