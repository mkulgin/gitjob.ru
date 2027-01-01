import type { Metadata } from "next";
import Link from "next/link";
import { AbroadBadge } from "@/components/CountryFlag";
import { notFound } from "next/navigation";
import VacancyCompanyCard from "@/components/VacancyCompanyCard";
import VacancyTrustPassport from "@/components/VacancyTrustPassport";
import VacancyShareActions from "@/components/VacancyShareActions";
import VacancyMobileStickyBar from "@/components/VacancyMobileStickyBar";
import TrackedBotLink from "@/components/TrackedBotLink";
import VacancyMatchDraft from "@/components/VacancyMatchDraft";
import VacancyPrepCard from "@/components/VacancyPrepCard";
import VacancyFitQuiz from "@/components/VacancyFitQuiz";
import VacancyAskBotButton from "@/components/VacancyAskBotButton";
import StructuredDetails from "@/components/StructuredDetails";
import GlossaryText from "@/components/GlossaryText";
import VacancyLocationMap from "@/components/VacancyLocationMap";
import { buildJobPostingJsonLd } from "@/lib/jobPostingSchema";
import {
  API_INTERNAL,
  ROLE_TO_HUB,
  ROLES,
  Vacancy,
  formatSalary,
  formatWorkFormat,
  formatContractBadge,
  formatContractLabel,
  isForeignVacancy,
  getVacancyGeoKind,
  foreignCountryLabel,
  safeJsonLd,
  slugifyCompany,
  tagToHubSlug,
  timeAgo,
  formatSourcePublishedLabel,
} from "@/lib/api";
import { safeExternalUrl } from "@/lib/api";

export const dynamic = "force-dynamic";

async function fetchVacancy(id: string): Promise<Vacancy | null> {
  if (!/^\d+$/.test(id)) return null;
  try {
    const res = await fetch(`${API_INTERNAL}/api/vacancies/${id}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const v = await fetchVacancy(id);
  if (!v) {
    return {
      title: "Вакансия не найдена | gitjob.ru",
      robots: { index: false, follow: false },
    };
  }
  const sal = formatSalary(v);
  const wf = formatWorkFormat(v.work_format);
  const metaParts = [v.company, wf, sal].filter(Boolean).join(" · ");
  const title = metaParts ? `${v.title} (${metaParts}) | gitjob.ru` : `${v.title} | gitjob.ru`;
  const descPrefixBits = [
    sal ? `Вилка ${sal}` : null,
    wf || null,
    v.company_info?.inn ? "Проверено по ФНС" : v.source_kind === "career_site" ? "Прямой найм" : null,
  ].filter(Boolean);
  const seoDescription = descPrefixBits.length > 0
    ? `${descPrefixBits.join(" · ")}. ${v.task_summary}`.slice(0, 175)
    : v.task_summary;
  const url = `https://gitjob.ru/vacancy/${v.id}`;
  const ogImg = `https://gitjob.ru/card/${v.id}.png`;

  return {
    title,
    description: seoDescription,
    alternates: { canonical: url },
    robots: v.is_archived ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      title,
      description: seoDescription,
      url,
      siteName: "gitjob.ru",
      type: "article",
      images: [{ url: ogImg, width: 1080, height: 1350, alt: v.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: v.task_summary,
      images: [ogImg],
    },
  };
}

export default async function VacancyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const v = await fetchVacancy(id);
  if (!v) notFound();

  const sal = formatSalary(v);
  const wf = formatWorkFormat(v.work_format);
  const hub = ROLE_TO_HUB[v.role_category];

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "gitjob.ru", item: "https://gitjob.ru" },
      ...(hub
        ? [{ "@type": "ListItem", position: 2, name: hub.label, item: `https://gitjob.ru/jobs/${hub.slug}` }]
        : []),
      {
        "@type": "ListItem",
        position: hub ? 3 : 2,
        name: v.title,
        item: `https://gitjob.ru/vacancy/${v.id}`,
      },
    ],
  };

  const jobPostingLd = !v.is_archived ? buildJobPostingJsonLd(v) : null;

  return (
    <div className="space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      {jobPostingLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jobPostingLd) }} />
      )}

      <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        <Link href="/" className="hover:text-black underline underline-offset-4">
          ← Все вакансии
        </Link>
        {hub && (
          <>
            <span>/</span>
            <Link href={`/jobs/${hub.slug}`} className="hover:text-black underline underline-offset-4">
              {hub.label}
            </Link>
          </>
        )}
      </nav>

      {v.is_archived && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Вакансия в архиве (опубликована более 30 дней назад) - позиция может быть уже закрыта. Ниже собрали свежие похожие предложения.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
      <article className="bg-white rounded-2xl border border-[#E7E1D6] p-5 sm:p-7 shadow-2xs space-y-6 min-w-0">
        <header className="space-y-3 border-b border-[#E7E1D6] pb-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
            {v.source_kind === "career_site" ? (
              <Link
                href="/?source_kind=career_site"
                rel="nofollow"
                title="Показать все вакансии с сайтов компаний"
                className="border border-neutral-300 rounded px-2 py-0.5 font-medium text-neutral-800 hover:border-neutral-900 hover:bg-neutral-50 transition-colors"
              >
                С сайта компании
              </Link>
            ) : (
              <Link
                href="/?source_kind=telegram"
                rel="nofollow"
                title="Показать все вакансии из Telegram"
                className="border border-neutral-200 rounded px-2 py-0.5 text-neutral-600 hover:border-neutral-900 hover:text-black hover:bg-neutral-50 transition-colors"
              >
                Из Telegram
              </Link>
            )}
            {v.grade && v.grade !== "any" && (() => {
              const GRADE_LABELS: Record<string, string> = {
                intern: "Стажировка",
                internship: "Стажировка",
                junior: "Junior",
                middle: "Middle",
                senior: "Senior",
                lead: "Lead",
                staff: "Staff",
              };
              const gradeParam = v.grade.toLowerCase() === "internship" ? "intern" : v.grade.toLowerCase();
              const gradeLabel = GRADE_LABELS[v.grade.toLowerCase()] || v.grade;
              return (
                <Link
                  href={`/?grade=${encodeURIComponent(gradeParam)}`}
                  rel="nofollow"
                  title={`Показать все вакансии уровня ${gradeLabel}`}
                  className="border border-neutral-300 bg-neutral-50 rounded px-2 py-0.5 font-medium text-neutral-800 hover:border-neutral-900 hover:bg-neutral-100 transition-colors"
                >
                  {gradeLabel}
                </Link>
              );
            })()}
            {v.employment_type === "freelance" && (
              <Link
                href="/?employment=freelance"
                rel="nofollow"
                title="Показать все разовые заказы"
                className="border border-neutral-900 rounded px-2 py-0.5 font-semibold text-neutral-900 hover:bg-neutral-900 hover:text-white transition-colors"
              >
                Разовый заказ
              </Link>
            )}
            {(v.contract_types || []).map((ct) => (
              <Link
                key={ct}
                href={`/?contract=${encodeURIComponent(ct)}`}
                rel="nofollow"
                className="border border-neutral-300 bg-neutral-50 rounded px-2 py-0.5 font-medium text-neutral-800 hover:border-neutral-900 hover:bg-neutral-100 transition-colors"
                title={`Показать все вакансии: ${formatContractLabel(ct)}`}
              >
                {formatContractBadge(ct)}
              </Link>
            ))}
            {v.employment_type === "parttime" && (
              <Link
                href="/?employment=parttime"
                rel="nofollow"
                title="Показать все вакансии Part-time"
                className="border border-neutral-300 rounded px-2 py-0.5 text-neutral-700 hover:border-neutral-900 hover:text-black hover:bg-neutral-50 transition-colors"
              >
                Part-time
              </Link>
            )}
            {v.is_english && (
              <span className="border border-neutral-300 rounded px-2 py-0.5 text-neutral-800">EN</span>
            )}
            <AbroadBadge geoKind={getVacancyGeoKind(v)} countryCode={v.country_code} />
            <span suppressHydrationWarning className="ml-auto text-neutral-500" title={formatSourcePublishedLabel(v)}>{timeAgo(v.published_at)}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            {v.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-neutral-700">
            {v.company && <Link href={`/company/${slugifyCompany(v.company)}`} className="font-semibold text-neutral-900 hover:underline underline-offset-4">{v.company}</Link>}
            {v.company && wf && <span className="text-neutral-400">·</span>}
            {wf && (v.work_format ? (
              <Link
                href={`/?format=${encodeURIComponent(v.work_format)}`}
                rel="nofollow"
                title={`Показать все вакансии: ${wf}`}
                className="hover:text-black hover:underline underline-offset-4 transition-colors"
              >
                {wf}
              </Link>
            ) : (
              <span>{wf}</span>
            ))}
            {(v.company || wf) && v.location && v.location.toLowerCase() !== "удалённо" && <span className="text-neutral-400">·</span>}
            {v.location && v.location.toLowerCase() !== "удалённо" && (() => {
              const primaryCity = v.location.split(/[,/]/)[0]?.trim() || v.location.trim();
              return (
                <Link
                  href={`/?city=${encodeURIComponent(primaryCity)}`}
                  rel="nofollow"
                  title={`Показать вакансии: ${primaryCity}`}
                  className="hover:text-black hover:underline underline-offset-4 transition-colors"
                >
                  {v.location}
                </Link>
              );
            })()}
            {(v.company || wf || (v.location && v.location.toLowerCase() !== "удалённо")) && sal && <span className="text-neutral-400">·</span>}
            {sal && <span className="font-mono font-bold text-neutral-950">{sal}</span>}
          </div>
          {formatSourcePublishedLabel(v) && (
            <div suppressHydrationWarning className="text-xs text-neutral-500 flex flex-wrap items-center gap-1.5">
              <span>🕒 {formatSourcePublishedLabel(v)}</span>
              <span className="text-neutral-300">·</span>
              <span className="font-mono text-neutral-600">{timeAgo(v.published_at)}</span>
            </div>
          )}
        </header>

        {!sal && v.salary_benchmark && (
          <div
            data-testid="salary-benchmark"
            className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-4 py-3 text-sm text-neutral-800 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="space-y-0.5">
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-900/80">
                Ориентир рынка по базе gitjob
              </div>
              <div>
                Вилка не указана · для{" "}
                <strong className="font-semibold text-neutral-950">
                  {v.salary_benchmark.scope === "role_grade" && v.salary_benchmark.grade && v.salary_benchmark.grade !== "any"
                    ? `${v.salary_benchmark.grade.charAt(0).toUpperCase() + v.salary_benchmark.grade.slice(1)} ${ROLES.find((r) => r.value === v.salary_benchmark?.role_category)?.label || v.salary_benchmark.role_category}`
                    : ROLES.find((r) => r.value === v.salary_benchmark?.role_category)?.label || v.salary_benchmark.role_category}
                </strong>{" "}
                медиана{" "}
                <strong className="font-mono font-bold text-emerald-950">
                  ~{v.salary_benchmark.median.toLocaleString("ru-RU")} ₽
                </strong>{" "}
                <span className="text-neutral-600">
                  (коридор {Math.round(v.salary_benchmark.p25 / 1000)}-{Math.round(v.salary_benchmark.p75 / 1000)}к ₽, по {v.salary_benchmark.sample_size} свежим вакансиям)
                </span>
              </div>
            </div>
            <Link
              href="/salary"
              className="text-xs font-medium text-emerald-900 hover:text-black underline underline-offset-4 shrink-0"
            >
              Все вилки рынка →
            </Link>
          </div>
        )}

        <section className="space-y-2.5">
          <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">Суть задачи</h2>
          <p className="text-[16.5px] sm:text-[17.5px] leading-[1.68] text-neutral-900"><GlossaryText text={v.task_summary} /></p>
        </section>

        <VacancyTrustPassport vacancy={v} companyInfo={v.company_info ?? null} />

        {v.company && (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#company-fns"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 text-xs font-medium text-emerald-900 hover:bg-emerald-100/80 transition-colors"
            >
              <span>{v.company_info?.inn ? "🏛 Проверена по ФНС · сигналы стабильности ↓" : "🏢 Карточка компании и статистика найма ↓"}</span>
            </a>
          </div>
        )}

        {v.details && (
          <section className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">Подробности</h2>
            <StructuredDetails text={v.details} withTopBorder={false} />
          </section>
        )}

        {v.tags && v.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {v.tags.map((t) => {
              const hubSlug = tagToHubSlug(t);
              return (
                <Link
                  key={t}
                  href={hubSlug ? `/jobs/${hubSlug}` : `/?tag=${encodeURIComponent(t)}`}
                  rel={hubSlug ? undefined : "nofollow"}
                  className="px-2.5 py-1 text-xs rounded-md border border-neutral-200 text-neutral-700 hover:border-black hover:text-black transition-colors"
                >
                  #{t}
                </Link>
              );
            })}
          </div>
        )}

        {(() => {
          const hasVacancyExact = Boolean(v.office_address);
          const ci = v.company_info;
          const hasCompanyOffice = Boolean(
            !hasVacancyExact &&
            ci?.site_office_address &&
            ci?.site_office_lat != null &&
            ci?.site_office_lon != null
          );
          const showMap = hasVacancyExact || hasCompanyOffice || v.geo_lat != null || Boolean(v.metro);
          if (!showMap) return null;
          return (
            <VacancyLocationMap
              vacancyId={v.id}
              location={v.location}
              countryCode={v.country_code}
              officeAddress={hasCompanyOffice ? ci?.site_office_address : v.office_address}
              geoLat={hasCompanyOffice ? ci?.site_office_lat : v.geo_lat}
              geoLon={hasCompanyOffice ? ci?.site_office_lon : v.geo_lon}
              metro={hasCompanyOffice ? (ci?.site_office_metro || v.metro) : v.metro}
              isForeign={isForeignVacancy(v)}
              isApproximate={hasCompanyOffice}
              workFormat={v.work_format}
              officeCity={hasCompanyOffice ? ci?.site_office_city : null}
              sourceUrl={hasCompanyOffice ? ci?.site_office_source_url : null}
            />
          );
        })()}

        {v.company && (
          <div id="company-fns" className="scroll-mt-20">
            <VacancyCompanyCard company={v.company} vacancyId={v.id} sourceKind={v.source_kind} contactPosts30d={v.contact_posts_30d} contactEntity={v.contact_entity} initialInfo={v.company_info ?? null} />
          </div>
        )}

        <VacancyFitQuiz vacancy={v} />
        <VacancyAskBotButton vacancyId={v.id} />
        <VacancyPrepCard vacancyId={v.id} />
          <VacancyMatchDraft vacancyId={v.id} vacancy={v} />

        <VacancyShareActions
          id={v.id}
          title={v.title}
          company={v.company}
          applyUrl={v.apply_url}
          contact={v.contact}
          sourceUrl={v.source_url}
          sourceKind={v.source_kind}
          roleCategory={v.role_category}
          roleLabel={hub?.label || null}
          workFormat={v.work_format}
        />

        <p className="text-[11px] text-neutral-400 pt-2">
          Постоянная ссылка на карточку вакансии и проверку работодателя:{" "}
          <a href={`https://gitjob.ru/vacancy/${v.id}`} className="underline underline-offset-2 hover:text-neutral-600">
            https://gitjob.ru/vacancy/{v.id}
          </a>
        </p>
      </article>

      {/* Right sticky action & summary sidebar (always visible on first screen on desktop) */}
      <aside className="lg:sticky lg:top-24 space-y-4">
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-5 shadow-2xs space-y-4">
          {sal ? (
            <div className="space-y-0.5">
              <div className="text-[11px] uppercase tracking-wider font-medium text-[#78716C]">
                Зарплата в вакансии
              </div>
              <div className="text-xl sm:text-2xl font-mono font-bold text-[#15803D] leading-tight">
                {sal}
              </div>
            </div>
          ) : v.salary_benchmark ? (
            <div className="space-y-0.5">
              <div className="text-[11px] uppercase tracking-wider font-medium text-[#78716C]">
                Ориентир рынка (медиана)
              </div>
              <div className="text-xl font-mono font-bold text-[#1C1917] leading-tight">
                ~{v.salary_benchmark.median.toLocaleString("ru-RU")} ₽
              </div>
              <div className="text-xs text-[#78716C]">
                коридор {Math.round(v.salary_benchmark.p25 / 1000)}–{Math.round(v.salary_benchmark.p75 / 1000)}к ₽
              </div>
            </div>
          ) : (
            <div className="text-sm font-medium text-[#57534E]">
              Вилка не указана (обсуждается с кандидатом)
            </div>
          )}

          {(() => {
            const rawContact = (v.contact || "").trim();
            const contactHref = rawContact
              ? rawContact.startsWith("@")
                ? `https://t.me/${rawContact.slice(1)}`
                : rawContact.includes("@") && !rawContact.startsWith("http")
                  ? `mailto:${rawContact}`
                  : safeExternalUrl(rawContact)
              : null;
            const primaryHref = safeExternalUrl(v.apply_url) || contactHref || safeExternalUrl(v.source_url);
            const primaryLabel =
              v.source_kind === "career_site"
                ? "Откликнуться на сайте компании ↗"
                : rawContact && rawContact.startsWith("@")
                  ? `Написать ${rawContact} ↗`
                  : "Откликнуться на вакансию ↗";
            return primaryHref ? (
              <a
                href={primaryHref}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="flex items-center justify-center w-full py-3 px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm text-center shadow-xs transition-colors"
              >
                {primaryLabel}
              </a>
            ) : null;
          })()}

          <dl className="space-y-2 pt-3 border-t border-[#E7E1D6] text-xs">
            {v.company && (
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#78716C] shrink-0">Компания</dt>
                <dd className="text-right font-medium text-[#1C1917]">{v.company}</dd>
              </div>
            )}
            {wf && (
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#78716C] shrink-0">Формат</dt>
                <dd className="text-right text-[#1C1917]">{wf}</dd>
              </div>
            )}
            {v.location && v.location.toLowerCase() !== "удалённо" && (
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#78716C] shrink-0">Локация</dt>
                <dd className="text-right text-[#1C1917]">{v.location}</dd>
              </div>
            )}
            <div className="flex items-start justify-between gap-2">
              <dt className="text-[#78716C] shrink-0">Источник</dt>
              <dd className="text-right text-[#1C1917]">
                {v.source_kind === "career_site" ? "Прямой сайт компании" : "Telegram"}
              </dd>
            </div>
            {v.company_info?.inn && (
              <div className="flex items-start justify-between gap-2">
                <dt className="text-[#78716C] shrink-0">Проверка ФНС</dt>
                <dd className="text-right">
                  <a href="#company-fns" className="font-medium text-[#15803D] hover:underline underline-offset-2">
                    ИНН {v.company_info.inn} ↓
                  </a>
                </dd>
              </div>
            )}
            {v.company_info?.is_it_accredited && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] font-medium text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                  ИТ-аккредитация Минцифры
                </span>
              </div>
            )}
          </dl>
        </div>

        {(() => {
          const payload: Record<string, string> = {};
          if (v.role_category && v.role_category !== "other") payload.r = v.role_category;
          if (v.work_format === "remote") payload.f = "remote";
          let tgRoleHref = "https://t.me/gitjobru_bot?start=f_e30";
          if (Object.keys(payload).length > 0) {
            const b64 = Buffer.from(JSON.stringify(payload), "utf-8")
              .toString("base64")
              .replace(/\+/g, "-")
              .replace(/\//g, "_")
              .replace(/=+$/, "");
            if (b64.length <= 60) tgRoleHref = `https://t.me/gitjobru_bot?start=f_${b64}`;
          }
          const labelText = [hub?.label, v.work_format === "remote" ? "удалённо" : null].filter(Boolean).join(" · ");
          return (
            <div className="rounded-2xl bg-[#FFF7ED]/80 border border-[#FDBA74]/70 p-4 text-xs text-[#44403C] space-y-2.5">
              <div className="font-semibold text-[#9A3412]">
                Свежие вакансии без лишнего шума
              </div>
              <p className="leading-relaxed text-[#57534E]">
                Пришлём новые прямые вакансии{labelText ? ` (${labelText})` : ""} в Telegram сразу после выхода.
              </p>
              <TrackedBotLink
                href={tgRoleHref}
                trackLabel="vacancy_sidebar_tg"
                className="inline-flex items-center justify-center w-full py-2 px-3 rounded-lg bg-white border border-[#FDBA74] text-[#9A3412] font-semibold hover:bg-[#FFEDD5] transition-colors"
              >
                Подписаться в @gitjobru_bot →
              </TrackedBotLink>
            </div>
          );
        })()}
      </aside>
      </div>

      {v.similar && v.similar.length > 0 && (
        <section className="pt-6 border-t border-neutral-200 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Похожие свежие вакансии</h2>
            {hub && (
              <Link href={`/jobs/${hub.slug}`} className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">
                Все вакансии {hub.label} →
              </Link>
            )}
          </div>
          <div className="divide-y divide-neutral-200/80 border border-neutral-200 rounded-xl overflow-hidden">
            {v.similar.map((sim, idx) => {
              const simSal = formatSalary(sim);
              const simWf = formatWorkFormat(sim.work_format);
              return (
                <Link
                  key={sim.id}
                  href={`/vacancy/${sim.id}`}
                  className={`block p-4 sm:p-5 transition-colors ${idx % 2 === 1 ? "feed-row-alt" : "feed-row-base"}`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-neutral-950">{sim.title}</span>
                    {simSal && <span className="text-sm font-mono font-semibold text-neutral-900">{simSal}</span>}
                  </div>
                  <div className="text-xs text-neutral-600 mt-1">
                    {[sim.company, simWf, sim.location].filter(Boolean).join(" · ")}
                  </div>
                  <p className="text-sm text-neutral-700 mt-1.5 line-clamp-2">{sim.task_summary}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      {/* Mobile sticky apply + FNS jump bar */}
      {(() => {
        const tgContact = v.contact && v.contact.startsWith("@") ? `https://t.me/${v.contact.slice(1)}` : null;
        const safeApply = safeExternalUrl(v.apply_url);
        const safeSource = safeExternalUrl(v.source_url) || `https://gitjob.ru/vacancy/${v.id}`;
        const primaryHref = safeApply || tgContact || safeSource;
        const primaryLabel = safeApply
          ? "Откликнуться ↗"
          : tgContact
            ? `Написать ${v.contact} ↗`
            : v.source_kind === "career_site"
              ? "Сайт компании ↗"
              : "Открыть в TG ↗";
        const topLine = sal || wf || v.company || "Прямой найм";
        const bPayload: Record<string, string> = {};
        if (v.role_category && v.role_category !== "other") bPayload.r = v.role_category;
        if (v.work_format === "remote") bPayload.f = "remote";
        let roleBotHref = "https://t.me/gitjobru_bot?start=f_e30";
        if (Object.keys(bPayload).length > 0) {
          const b64 = Buffer.from(JSON.stringify(bPayload), "utf-8")
            .toString("base64")
            .replace(/\+/g, "-")
            .replace(/\//g, "_")
            .replace(/=+$/, "");
          if (b64.length <= 60) roleBotHref = `https://t.me/gitjobru_bot?start=f_${b64}`;
        }
        return (
          <VacancyMobileStickyBar
            vacancyId={v.id}
            primaryHref={primaryHref}
            primaryLabel={primaryLabel}
            topLine={topLine}
            hasCompany={Boolean(v.company)}
            hasInn={Boolean(v.company_info?.inn)}
            roleBotHref={roleBotHref}
          />
        );
      })()}
    </div>
  );
}
