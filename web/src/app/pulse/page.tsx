import type { Metadata } from "next";
import Link from "next/link";
import { API_INTERNAL, ROLES, ROLE_TO_HUB, formatContractLabel, safeJsonLd, tagToHubSlug } from "@/lib/api";
import PulseShareKit from "@/components/PulseShareKit";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Пульс IT-рынка: кого ищут, сколько платят и кто нанимает - GitJob.ru",
  description:
    "Обновляемая аналитика русскоязычного IT-рынка по базе GitJob.ru: кого ищут чаще и реже, медианные зарплаты, джуны vs сеньоры, удалёнка vs офис, лидеры найма и готовая презентация из 6 PNG-слайдов для соцсетей.",
  alternates: { canonical: "https://gitjob.ru/pulse" },
  openGraph: {
    title: "Пульс IT-рынка - GitJob.ru",
    description: "Кого ищут, сколько платят, кто нанимает чаще и реже + готовые PNG-слайды для соцсетей.",
    url: "https://gitjob.ru/pulse",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/card/deck/cover", width: 1080, height: 1350 }],
  },
};

interface PulseData {
  updated_at: string;
  total_active: number;
  added_24h: number;
  added_7d: number;
  direct_share_pct: number;
  remote_share_pct: number;
  with_salary_pct: number;
  median_rub: number | null;
  daily_trend: { date: string; label: string; total: number; direct: number; telegram: number }[];
  by_role: {
    role: string;
    count: number;
    share_pct?: number;
    median_rub: number | null;
    p25_rub?: number | null;
    p75_rub?: number | null;
    remote_pct: number;
    delta_7d_pct?: number | null;
  }[];
  least_demanded_roles?: { role: string; count: number; share_pct?: number; median_rub: number | null }[];
  highest_paid_roles?: { role: string; count: number; median_rub: number | null; p25_rub?: number | null; p75_rub?: number | null }[];
  by_grade?: { grade: string; count: number; share_pct: number; median_rub: number | null; remote_pct: number }[];
  by_format?: { format: string; count: number; share_pct: number; median_rub: number | null }[];
  by_contract: { code: string; count: number }[];
  top_companies: { name: string; slug: string; count: number; remote_pct?: number; median_rub?: number | null }[];
  company_hiring_tiers?: {
    active_companies_total: number;
    mass_hiring_count: number;
    mid_hiring_count: number;
    spot_hiring_count: number;
    rare_gem_companies?: { name: string; slug: string; count: number; max_rub: number }[];
  };
  top_tags: { tag: string; count: number; median_rub: number | null }[];
  highest_paid_tags?: { tag: string; count: number; median_rub: number | null }[];
  headline_facts?: string[];
}

const GRADE_LABELS: Record<string, string> = {
  intern: "Стажёр",
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  lead: "Lead",
};

const FORMAT_LABELS: Record<string, string> = {
  remote: "Удалёнка",
  hybrid: "Гибрид",
  office: "Офис",
};

async function getPulse(): Promise<PulseData | null> {
  try {
    const r = await fetch(`${API_INTERNAL}/api/market-pulse`, { cache: "no-store" });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

function fmtRub(n: number | null | undefined): string {
  if (!n) return "-";
  return `${Math.round(n / 1000)}к ₽`;
}

export default async function MarketPulsePage() {
  const data = await getPulse();
  const roleLabel = (code: string) => ROLES.find((r) => r.value === code)?.label || code;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Пульс IT-рынка", item: "https://gitjob.ru/pulse" },
    ],
  };

  if (!data) {
    return (
      <div className="py-10 text-sm text-neutral-600">
        Не удалось загрузить статистику рынка. Попробуйте обновить страницу через минуту.
      </div>
    );
  }

  const maxDay = Math.max(...data.daily_trend.map((d) => d.total), 10);
  const maxContract = Math.max(...data.by_contract.map((c) => c.count), 1);
  const grades = data.by_grade || [];
  const maxGrade = Math.max(...grades.map((g) => g.share_pct), 1);
  const formats = data.by_format || [];
  const rareRoles = data.least_demanded_roles || [];
  const tiers = data.company_hiring_tiers;

  const topRole = data.by_role[0];
  const topPaidRole = (data.highest_paid_roles || [])[0] || topRole;
  const rarestRole = rareRoles[0];

  const shareSummary = {
    totalActive: data.total_active,
    added7d: data.added_7d,
    medianRub: data.median_rub,
    remotePct: data.remote_share_pct,
    directPct: data.direct_share_pct,
    withSalaryPct: data.with_salary_pct,
    topRoleLabel: topRole ? roleLabel(topRole.role) : "Backend",
    topRoleCount: topRole?.count || 0,
    topPaidRoleLabel: topPaidRole ? roleLabel(topPaidRole.role) : "Backend",
    topPaidRoleMedian: topPaidRole?.median_rub || null,
    rareRoleLabel: rarestRole ? roleLabel(rarestRole.role) : "Поддержка",
    rareRoleCount: rarestRole?.count || 0,
    topCompaniesNames: data.top_companies.map((c) => c.name),
    facts: data.headline_facts || [],
  };

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />

      <header className="space-y-2 border-b border-neutral-200 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            Пульс IT-рынка
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="#share-kit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              Презентация для соцсетей (6 PNG) ↓
            </a>
            <a
              href="/card/deck/cover"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 transition-colors"
            >
              Открыть обложку PNG ↗
            </a>
          </div>
        </div>
        <p className="text-sm text-neutral-600 max-w-3xl">
          Живой срез по {data.total_active} активным IT-вакансиям на GitJob.ru за последние 30 дней:
          кого ищут чаще и реже, сколько платят по ролям и грейдам, удалёнка vs офис и кто нанимает активнее всех.
          Обновляется автоматически.
        </p>
      </header>

      {/* KPI cards */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
          <div className="text-xs text-neutral-500">Активных вакансий</div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-neutral-950 mt-1">{data.total_active}</div>
          <div className="text-xs text-emerald-700 mt-0.5">+{data.added_24h} за 24ч · +{data.added_7d} за 7д</div>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
          <div className="text-xs text-neutral-500">Медиана по рынку</div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-neutral-950 mt-1">{fmtRub(data.median_rub)}</div>
          <div className="text-xs text-neutral-500 mt-0.5">по открытым вилкам</div>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
          <div className="text-xs text-neutral-500">Прямые сайты и ATS</div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-neutral-950 mt-1">{data.direct_share_pct}%</div>
          <div className="text-xs text-neutral-500 mt-0.5">без посредников</div>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-3.5">
          <div className="text-xs text-neutral-500">Доля удалёнки</div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-neutral-950 mt-1">{data.remote_share_pct}%</div>
          <div className="text-xs text-neutral-500 mt-0.5">полностью remote</div>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-3.5 col-span-2 sm:col-span-1">
          <div className="text-xs text-neutral-500">С открытой вилкой</div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-neutral-950 mt-1">{data.with_salary_pct}%</div>
          <div className="text-xs text-neutral-500 mt-0.5">указана зарплата</div>
        </div>
      </section>

      {/* Headline facts strip */}
      {data.headline_facts && data.headline_facts.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-900">
            Главные факты IT-рынка прямо сейчас
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-neutral-900">
            {data.headline_facts.map((fact, idx) => (
              <li key={idx} className="flex items-start gap-2 rounded-lg bg-white/80 border border-amber-200/70 px-3 py-2">
                <span className="font-mono text-xs font-bold text-amber-700 mt-0.5">0{idx + 1}</span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Viral Share Kit: 6 dynamic PNG slides + ready post copy */}
      <PulseShareKit summary={shareSummary} />

      {/* Grades + Work Formats */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Кого ищут по грейдам</h2>
            <span className="text-xs text-neutral-500">доля и медиана</span>
          </div>
          <div className="space-y-3">
            {grades.map((g) => {
              const pct = Math.max(6, Math.round((g.share_pct / maxGrade) * 100));
              const isJun = g.grade === "intern" || g.grade === "junior";
              return (
                <Link key={g.grade} href={`/?grade=${g.grade}`} className="block group">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-neutral-900 group-hover:underline underline-offset-4">
                      {GRADE_LABELS[g.grade] || g.grade}
                    </span>
                    <div className="flex items-center gap-3 font-mono">
                      <span className="text-neutral-500">{g.share_pct}% ({g.count})</span>
                      <span className="font-semibold text-emerald-700">{fmtRub(g.median_rub)}</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isJun ? "bg-rose-500" : "bg-neutral-900"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Удалёнка vs Гибрид vs Офис</h2>
            <span className="text-xs text-neutral-500">доля и медиана вилок</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {formats.map((f) => (
              <Link
                key={f.format}
                href={`/?format=${f.format}`}
                className="rounded-lg border border-neutral-200 bg-neutral-50 hover:border-neutral-900 p-3 flex flex-col justify-between transition-colors"
              >
                <span className="text-xs text-neutral-600 font-medium">{FORMAT_LABELS[f.format] || f.format}</span>
                <span className="text-2xl font-bold font-mono text-neutral-950 mt-1">{f.share_pct}%</span>
                <span className="text-sm font-bold font-mono text-emerald-700 mt-1">{fmtRub(f.median_rub)}</span>
                <span className="text-[11px] text-neutral-500 mt-0.5">{f.count} вак.</span>
              </Link>
            ))}
          </div>

          {rareRoles.length > 0 && (
            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <div className="text-xs font-bold text-rose-700">Кого ищут реже всего (нишевые направления)</div>
              <div className="flex flex-wrap gap-1.5">
                {rareRoles.map((r) => (
                  <Link
                    key={r.role}
                    href={ROLE_TO_HUB[r.role] ? `/jobs/${ROLE_TO_HUB[r.role]}` : `/?role=${r.role}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50/70 text-xs text-rose-950 hover:border-rose-400"
                  >
                    <span className="font-medium">{roleLabel(r.role)}</span>
                    <span className="font-mono text-rose-700">{r.count} вак.</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 14-day stacked bar chart */}
      <section className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-950">Новые вакансии по дням (14 дней)</h2>
          <div className="flex items-center gap-4 text-xs text-neutral-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-neutral-900 inline-block" /> Прямые сайты и ATS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> Telegram
            </span>
          </div>
        </div>
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 700 185" className="w-full min-w-[480px] h-auto" role="img" aria-label="Новые IT-вакансии по дням">
            {data.daily_trend.map((d, i) => {
              const barW = 34;
              const gap = 14;
              const x = 18 + i * (barW + gap);
              const maxH = 128;
              const directH = Math.round((d.direct / maxDay) * maxH);
              const tgH = Math.round((d.telegram / maxDay) * maxH);
              const totalH = directH + tgH;
              const yTop = 148 - totalH;
              return (
                <g key={d.date}>
                  {d.total > 0 && (
                    <text x={x + barW / 2} y={Math.max(12, yTop - 5)} textAnchor="middle" fontSize="11" fill="#525252">
                      {d.total}
                    </text>
                  )}
                  {tgH > 0 && (
                    <rect x={x} y={yTop} width={barW} height={tgH} rx="3" fill="#fbbf24" />
                  )}
                  {directH > 0 && (
                    <rect x={x} y={148 - directH} width={barW} height={directH} rx="3" fill="#171717" />
                  )}
                  <text x={x + barW / 2} y="168" textAnchor="middle" fontSize="11" fill="#737373">
                    {d.label}
                  </text>
                </g>
              );
            })}
            <line x1="12" y1="149" x2="688" y2="149" stroke="#e5e5e5" strokeWidth="1" />
          </svg>
        </div>
      </section>

      {/* Contract types + Top companies & hiring frequency */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Способы оформления</h2>
            <span className="text-xs text-neutral-500">где указано явно</span>
          </div>
          <div className="space-y-2.5">
            {data.by_contract.map((c) => {
              const pct = Math.max(4, Math.round((c.count / maxContract) * 100));
              return (
                <Link key={c.code} href={`/?contract=${c.code}`} className="block group">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-neutral-800 group-hover:text-black underline-offset-4 group-hover:underline">
                      {formatContractLabel(c.code)}
                    </span>
                    <span className="font-mono text-neutral-600">{c.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                    <div className="h-full rounded-full bg-neutral-900" style={{ width: `${pct}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>

          {tiers && (
            <div className="pt-3 border-t border-neutral-100 space-y-2.5">
              <div className="text-xs font-bold text-neutral-900">
                Частота найма среди {tiers.active_companies_total} активных компаний
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2">
                  <div className="text-base font-bold font-mono text-amber-950">{tiers.mass_hiring_count}</div>
                  <div className="text-[11px] text-amber-800">10+ вакансий</div>
                </div>
                <div className="rounded-lg bg-neutral-50 border border-neutral-200 p-2">
                  <div className="text-base font-bold font-mono text-neutral-900">{tiers.mid_hiring_count}</div>
                  <div className="text-[11px] text-neutral-600">3-9 вакансий</div>
                </div>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2">
                  <div className="text-base font-bold font-mono text-emerald-950">{tiers.spot_hiring_count}</div>
                  <div className="text-[11px] text-emerald-800">1-2 (точечно)</div>
                </div>
              </div>
              {tiers.rare_gem_companies && tiers.rare_gem_companies.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] text-neutral-500">Точечный найм (1-2 роли) с высокой вилкой:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {tiers.rare_gem_companies.map((rg) => (
                      <Link
                        key={rg.slug}
                        href={`/company/${rg.slug}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50/70 text-xs text-emerald-950 hover:border-emerald-500"
                      >
                        <span className="font-medium">{rg.name}</span>
                        <span className="font-mono text-emerald-700">{fmtRub(rg.max_rub)}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Кто нанимает чаще всего</h2>
            <Link href="/hiring-now" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">
              Весь рейтинг →
            </Link>
          </div>
          <div className="divide-y divide-neutral-100">
            {data.top_companies.map((c, idx) => (
              <Link
                key={c.slug}
                href={`/company/${c.slug}`}
                className="flex items-center justify-between gap-2 py-2 text-sm hover:bg-neutral-50 px-1 rounded transition-colors"
              >
                <span className="truncate font-medium text-neutral-900">
                  <span className="font-mono text-xs text-neutral-400 mr-2">{idx + 1}.</span>
                  {c.name}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {typeof c.remote_pct === "number" && (
                    <span className="text-[11px] text-neutral-500 hidden sm:inline">{c.remote_pct}% remote</span>
                  )}
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-neutral-100 text-neutral-800">
                    {c.count} вак.
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Roles breakdown */}
      <section className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-neutral-950">Направления, медианы, коридор p25-p75 и удалёнка</h2>
          <Link href="/salary" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">
            Калькулятор вилок →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-neutral-200 text-xs text-neutral-500">
              <tr>
                <th className="py-2 pr-3 font-medium">Направление</th>
                <th className="py-2 px-3 font-medium text-right">Вакансий</th>
                <th className="py-2 px-3 font-medium text-right">Медиана</th>
                <th className="py-2 px-3 font-medium text-right hidden sm:table-cell">Коридор p25-p75</th>
                <th className="py-2 pl-3 font-medium text-right">Удалёнка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.by_role.map((r) => {
                const hubSlug = ROLE_TO_HUB[r.role];
                const href = hubSlug ? `/jobs/${hubSlug}` : `/?role=${r.role}`;
                const rangeStr =
                  r.p25_rub && r.p75_rub
                    ? `${Math.round(r.p25_rub / 1000)}-${Math.round(r.p75_rub / 1000)}к ₽`
                    : "-";
                return (
                  <tr key={r.role} className="hover:bg-neutral-50">
                    <td className="py-2 pr-3">
                      <Link href={href} className="font-medium text-neutral-900 hover:underline underline-offset-4">
                        {roleLabel(r.role)}
                      </Link>
                      {typeof r.share_pct === "number" && (
                        <span className="ml-2 text-xs text-neutral-400 font-mono">{r.share_pct}%</span>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-right text-neutral-700">{r.count}</td>
                    <td className="py-2 px-3 font-mono text-right font-semibold text-neutral-950">{fmtRub(r.median_rub)}</td>
                    <td className="py-2 px-3 font-mono text-right text-neutral-500 hidden sm:table-cell">{rangeStr}</td>
                    <td className="py-2 pl-3 font-mono text-right text-neutral-600">{r.remote_pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top skills + Highest paid skills */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold text-neutral-950">Самые востребованные технологии</h2>
          <div className="flex flex-wrap gap-2">
            {data.top_tags.map((t) => {
              const hub = tagToHubSlug(t.tag);
              const href = hub ? `/jobs/${hub}` : `/?tag=${encodeURIComponent(t.tag)}`;
              return (
                <Link
                  key={t.tag}
                  href={href}
                  rel={hub ? undefined : "nofollow"}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:border-neutral-900 text-xs transition-colors"
                >
                  <span className="font-mono font-semibold text-neutral-900">#{t.tag}</span>
                  <span className="text-neutral-500">{t.count}</span>
                  {t.median_rub && <span className="text-emerald-700 font-mono">· {fmtRub(t.median_rub)}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        {data.highest_paid_tags && data.highest_paid_tags.length > 0 && (
          <div className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-neutral-950">Самые высокооплачиваемые навыки</h2>
            <div className="flex flex-wrap gap-2">
              {data.highest_paid_tags.map((t) => {
                const hub = tagToHubSlug(t.tag);
                const href = hub ? `/jobs/${hub}` : `/?tag=${encodeURIComponent(t.tag)}`;
                return (
                  <Link
                    key={t.tag}
                    href={href}
                    rel={hub ? undefined : "nofollow"}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 hover:border-emerald-600 text-xs transition-colors"
                  >
                    <span className="font-mono font-semibold text-neutral-900">#{t.tag}</span>
                    <span className="text-emerald-800 font-mono font-bold">{fmtRub(t.median_rub)}</span>
                    <span className="text-neutral-500">({t.count})</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* CTA strip */}
      <section className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="space-y-0.5">
          <div className="font-semibold text-neutral-950">Нанимаете в свою IT-команду?</div>
          <p className="text-xs text-neutral-600">
            Разместите прямую вакансию бесплатно или подключите карьерный сайт компании.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/post" className="px-3.5 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800">
            Разместить вакансию бесплатно
          </Link>
          <Link href="/for-companies" className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-xs font-medium hover:border-neutral-900">
            Подключить /careers
          </Link>
        </div>
      </section>
    </div>
  );
}
