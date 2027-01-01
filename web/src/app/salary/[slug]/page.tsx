import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { API_INTERNAL, safeJsonLd } from "@/lib/api";
import { getSalaryPage, SALARY_PAGES, type SalaryPageDef } from "@/lib/salaryPages";

export const dynamic = "force-dynamic";

interface SalaryTopVacancy {
  id: number;
  title: string;
  company: string | null;
  work_format: string | null;
  location: string | null;
  salary_from: number | null;
  salary_to: number | null;
  salary_currency: string | null;
  rub_est: number;
}

interface SalaryCalcData {
  total_vacancies: number;
  with_salary_count: number;
  remote_pct: number;
  p25_rub: number | null;
  median_rub: number | null;
  p75_rub: number | null;
  top_vacancies: SalaryTopVacancy[];
}

function fmtRub(n: number | null | undefined): string {
  if (!n || n <= 0) return "н/д";
  return `${Math.round(n / 1000).toLocaleString("ru-RU")} тыс. ₽`;
}

function fmtRubCompact(n: number | null | undefined): string {
  if (!n || n <= 0) return "н/д";
  return `${Math.round(n / 1000).toLocaleString("ru-RU")}к ₽`;
}

function fmtRubFull(n: number | null | undefined): string {
  if (!n || n <= 0) return "н/д";
  return `${Math.round(n).toLocaleString("ru-RU")} ₽`;
}

function fmtVacSalary(v: SalaryTopVacancy): string {
  const cur = (v.salary_currency || "RUB").toUpperCase();
  const sym = cur === "USD" ? "$" : cur === "EUR" ? "€" : cur === "KZT" ? "₸" : cur === "BYN" ? "BYN" : "₽";
  const f = v.salary_from ? v.salary_from.toLocaleString("ru-RU") : null;
  const t = v.salary_to ? v.salary_to.toLocaleString("ru-RU") : null;
  if (f && t && f !== t) return `${f} - ${t} ${sym}`;
  if (f) return `от ${f} ${sym}`;
  if (t) return `до ${t} ${sym}`;
  return fmtRubFull(v.rub_est);
}

async function fetchSalaryCalc(def: SalaryPageDef, grade?: string): Promise<SalaryCalcData | null> {
  const qs = new URLSearchParams();
  if (def.role) qs.set("role", def.role);
  if (def.tag) qs.set("tags", def.tag);
  if (grade) qs.set("grade", grade);
  try {
    const res = await fetch(`${API_INTERNAL}/api/salary-calc?${qs.toString()}`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const def = getSalaryPage(slug);
  if (!def) return { title: "Страница не найдена | GitJob.ru", robots: { index: false, follow: false } };

  const curYear = new Date().getFullYear();
  const overall = await fetchSalaryCalc(def);
  const medStr = overall?.median_rub ? `, медиана ${fmtRub(overall.median_rub)}` : "";
  const title = `Зарплата ${def.genitive} в ${curYear} году${medStr} | GitJob.ru`;
  const desc = overall && overall.total_vacancies > 0
    ? `Реальная зарплата ${def.genitive} в России и СНГ по ${overall.total_vacancies} живым вакансиям за 30 дней: 25% ${fmtRub(overall.p25_rub)}, медиана ${fmtRub(overall.median_rub)}, 75% ${fmtRub(overall.p75_rub)}, удалёнка ${overall.remote_pct}%.`
    : `Живая статистика зарплат ${def.genitive} по реальным IT-вакансиям за 30 дней на GitJob.ru.`;

  const url = `https://gitjob.ru/salary/${def.slug}`;
  return {
    title,
    description: desc,
    alternates: { canonical: url },
    robots: overall && overall.total_vacancies >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: "GitJob.ru",
      type: "website",
      images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
    },
  };
}

export default async function SalaryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const def = getSalaryPage(slug);
  if (!def) notFound();

  const [overall, jun, mid, sen, lead] = await Promise.all([
    fetchSalaryCalc(def),
    fetchSalaryCalc(def, "junior"),
    fetchSalaryCalc(def, "middle"),
    fetchSalaryCalc(def, "senior"),
    fetchSalaryCalc(def, "lead"),
  ]);

  const gradeRows = [
    { label: "Junior", data: jun },
    { label: "Middle", data: mid },
    { label: "Senior", data: sen },
    { label: "Lead / Principal", data: lead },
  ].filter((g) => g.data && g.data.total_vacancies > 0);

  const curYear = new Date().getFullYear();
  const faqItems = [
    {
      q: `Какая медианная зарплата у ${def.genitive} в ${curYear} году?`,
      a: overall?.median_rub
        ? `По данным ${overall.total_vacancies} живых вакансий на GitJob.ru за последние 30 дней (${overall.with_salary_count} с открытой вилкой), медианная зарплата ${def.genitive} составляет ${fmtRubFull(overall.median_rub)}. Рабочий коридор рынка (25%-75%): от ${fmtRubFull(overall.p25_rub)} до ${fmtRubFull(overall.p75_rub)}.`
        : `Зарплатная вилка зависит от грейда, стека и формата работы. Вы можете сравнить актуальные открытые вилки на калькуляторе GitJob.ru.`,
    },
    {
      q: `Как часто для ${def.genitive} доступна удалённая работа?`,
      a: overall
        ? `Среди активных вакансий за последние 30 дней доля удалённого формата составляет ${overall.remote_pct}%. Остальные позиции предлагают гибридный график или работу в офисе.`
        : `Значительная часть IT-вакансий на GitJob.ru доступна в удалённом и гибридном форматах.`,
    },
    {
      q: `Откуда берутся данные о зарплатах на GitJob.ru?`,
      a: `Мы не используем устаревшие анкеты и опросы. Статистика рассчитывается автоматически из реальных вакансий прямых работодателей и профильных IT-сообществ за последние 30 дней с пересчётом валютных вилок в рубли по текущему курсу.`,
    },
  ];

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Зарплаты в IT", item: "https://gitjob.ru/salary" },
      { "@type": "ListItem", position: 3, name: def.label, item: `https://gitjob.ru/salary/${def.slug}` },
    ],
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const otherPages = SALARY_PAGES.filter((p) => p.slug !== def.slug).slice(0, 14);

  return (
    <div className="max-w-3xl space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }} />

      <header className="space-y-2 border-b border-neutral-200 pb-5">
        <nav aria-label="Хлебные крошки" className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
          <Link href="/" className="hover:text-black underline underline-offset-4">Вакансии</Link>
          <span>/</span>
          <Link href="/salary" className="hover:text-black underline underline-offset-4">Зарплаты в IT</Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">{def.label}</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          Зарплата {def.genitive} в {curYear} году
        </h1>
        <p className="text-sm text-neutral-600">
          Живой срез рынка по реальным вакансиям за последние 30 дней ({overall?.total_vacancies ?? 0} вакансий, из них {overall?.with_salary_count ?? 0} с открытой вилкой).
        </p>
      </header>

      {/* KPI Cards (clickable into filtered feed) */}
      {(() => {
        const makeFeedHref = (extra: Record<string, string>) => {
          const qs = new URLSearchParams();
          if (def.role) qs.set("role", def.role);
          if (def.tag) qs.set("tag", def.tag);
          for (const [k, v] of Object.entries(extra)) {
            if (v) qs.set(k, v);
          }
          return `/?${qs.toString()}`;
        };
        const p25Href = makeFeedHref({ with_salary: "1" });
        const medHref = makeFeedHref(
          overall?.median_rub && overall.median_rub > 0
            ? { with_salary: "1", min_salary: String(Math.round(overall.median_rub)) }
            : { with_salary: "1" }
        );
        const p75Href = makeFeedHref(
          overall?.p75_rub && overall.p75_rub > 0
            ? { with_salary: "1", min_salary: String(Math.round(overall.p75_rub)) }
            : { with_salary: "1" }
        );
        const remoteHref = makeFeedHref({ format: "remote" });

        return (
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              href={p25Href}
              className="group rounded-xl border border-neutral-200 bg-white p-3.5 hover:border-neutral-900 active:scale-[0.99] transition-all block"
            >
              <div className="text-xs text-neutral-500">Нижняя граница (25%)</div>
              <div className="mt-1 text-lg font-bold font-mono text-neutral-950">{fmtRub(overall?.p25_rub)}</div>
              <div className="mt-1.5 text-[11px] text-neutral-500 group-hover:text-neutral-950 transition-colors">
                Вакансии с вилкой →
              </div>
            </Link>
            <Link
              href={medHref}
              className="group rounded-xl border border-neutral-900 bg-neutral-950 text-white p-3.5 hover:bg-neutral-900 active:scale-[0.99] transition-all block"
            >
              <div className="text-xs text-neutral-300">Медиана рынка</div>
              <div className="mt-1 text-lg font-bold font-mono text-amber-300">{fmtRub(overall?.median_rub)}</div>
              <div className="mt-1.5 text-[11px] text-neutral-300 group-hover:text-amber-200 transition-colors">
                Смотреть от медианы →
              </div>
            </Link>
            <Link
              href={p75Href}
              className="group rounded-xl border border-neutral-200 bg-white p-3.5 hover:border-neutral-900 active:scale-[0.99] transition-all block"
            >
              <div className="text-xs text-neutral-500">Верхняя граница (75%)</div>
              <div className="mt-1 text-lg font-bold font-mono text-neutral-950">{fmtRub(overall?.p75_rub)}</div>
              <div className="mt-1.5 text-[11px] text-neutral-500 group-hover:text-neutral-950 transition-colors">
                Топ-вилки →
              </div>
            </Link>
            <Link
              href={remoteHref}
              className="group rounded-xl border border-neutral-200 bg-white p-3.5 hover:border-neutral-900 active:scale-[0.99] transition-all block"
            >
              <div className="text-xs text-neutral-500">Доля удалёнки</div>
              <div className="mt-1 text-lg font-bold font-mono text-neutral-950">{overall?.remote_pct ?? 0}%</div>
              <div className="mt-1.5 text-[11px] text-neutral-500 group-hover:text-neutral-950 transition-colors">
                Удалённые →
              </div>
            </Link>
          </section>
        );
      })()}

      {/* Grade Breakdown */}
      {gradeRows.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-base font-bold text-neutral-950">Вилки по грейдам</h2>
          <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 text-xs text-neutral-500 border-b border-neutral-200">
                <tr>
                  <th className="py-2.5 px-3.5 font-medium">Грейд</th>
                  <th className="py-2.5 px-3 font-medium text-right">25%</th>
                  <th className="py-2.5 px-3 font-medium text-right">Медиана</th>
                  <th className="py-2.5 px-3 font-medium text-right">75%</th>
                  <th className="py-2.5 px-3.5 font-medium text-right">Вакансий</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-mono text-xs sm:text-sm">
                {gradeRows.map((g) => (
                  <tr key={g.label} className="hover:bg-neutral-50/70">
                    <td className="py-2.5 px-3 font-sans font-medium text-neutral-900 whitespace-nowrap">{g.label}</td>
                    <td className="py-2.5 px-2.5 text-right text-neutral-600 whitespace-nowrap">{fmtRubCompact(g.data?.p25_rub)}</td>
                    <td className="py-2.5 px-2.5 text-right font-semibold text-neutral-950 whitespace-nowrap">{fmtRubCompact(g.data?.median_rub)}</td>
                    <td className="py-2.5 px-2.5 text-right text-neutral-600 whitespace-nowrap">{fmtRubCompact(g.data?.p75_rub)}</td>
                    <td className="py-2.5 px-3 text-right text-neutral-500 whitespace-nowrap">{g.data?.total_vacancies ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Top Vacancies */}
      {overall && overall.top_vacancies && overall.top_vacancies.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-neutral-950">Свежие вакансии с высокой вилкой</h2>
            <Link href={`/jobs/${def.hubSlug}`} className="text-xs font-medium text-neutral-900 hover:underline underline-offset-4">
              Все вакансии ({overall.total_vacancies}) →
            </Link>
          </div>
          <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
            {overall.top_vacancies.slice(0, 6).map((v) => (
              <Link key={v.id} href={`/vacancy/${v.id}`} className="flex flex-wrap items-baseline justify-between gap-2 p-3.5 hover:bg-neutral-50 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-neutral-950 truncate">{v.title}</div>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    {v.company || "Прямой работодатель"}
                    {v.work_format === "remote" ? " · Удалённо" : v.work_format === "hybrid" ? " · Гибрид" : v.location ? ` · ${v.location}` : ""}
                  </div>
                </div>
                <span className="font-mono text-xs sm:text-sm font-semibold text-emerald-700 shrink-0">
                  {fmtVacSalary(v)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Compact CTA */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Link
          href={`/jobs/${def.hubSlug}`}
          className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
        >
          Открыть вакансии {def.label} →
        </Link>
        <Link
          href="/salary"
          className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-800 text-xs font-medium hover:border-neutral-900 transition-colors"
        >
          Открыть интерактивный калькулятор
        </Link>
      </div>

      {/* Subtle collapsible FAQ */}
      <section className="pt-4 border-t border-neutral-200 space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Частые вопросы</h2>
        <div className="space-y-1.5">
          {faqItems.map((item) => (
            <details key={item.q} className="rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm">
              <summary className="font-medium text-neutral-900 cursor-pointer select-none">{item.q}</summary>
              <p className="mt-2 text-neutral-600 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Internal links to other salary pages */}
      <section className="pt-2 space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Зарплаты по другим направлениям</h2>
        <div className="flex flex-wrap gap-1.5">
          {otherPages.map((p) => (
            <Link
              key={p.slug}
              href={`/salary/${p.slug}`}
              className="px-2.5 py-1 rounded-md border border-neutral-200 text-xs text-neutral-700 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
            >
              {p.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
