import type { Metadata } from "next";
import Link from "next/link";
import ExternalFavicon from "@/components/ExternalFavicon";
import { API_INTERNAL } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Кто сейчас активно нанимает в IT | gitjob.ru",
  description: "Рейтинг компаний с наибольшим числом открытых IT-вакансий за последние 30 дней с данными ЕГРЮЛ и прямыми ссылками.",
  alternates: { canonical: "https://gitjob.ru/hiring-now" },
  openGraph: { title: "Кто сейчас активно нанимает в IT | gitjob.ru", description: "Рейтинг компаний с наибольшим числом открытых IT-вакансий за последние 30 дней.", url: "https://gitjob.ru/hiring-now", siteName: "gitjob.ru", type: "website", images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }] },
};

interface HiringCompany {
  name: string;
  slug: string;
  vacancies_count: number;
  company_type: string | null;
  is_it_accredited: boolean;
  is_it_okved: boolean;
  reg_year: number | null;
  employee_count: number | null;
  website_url: string | null;
  site_summary: string | null;
}

export default async function HiringNowPage() {
  let companies: HiringCompany[] = [];
  try {
    const res = await fetch(`${API_INTERNAL}/api/companies?days=30&limit=60`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      companies = d.companies || [];
    }
  } catch {}

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">← Все вакансии</Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 mt-2">
          Кто сейчас активно нанимает в IT
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Компании с наибольшим числом свежих IT-вакансий на gitjob.ru за последние 30 дней.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {companies.map((c) => {
          const isSocialHost = c.website_url && /(?:linkedin\.com|t\.me|hh\.ru|habr\.com)/i.test(c.website_url);
          const cleanSummary =
            c.site_summary && !/нет информации о компании|в переданном тексте/i.test(c.site_summary)
              ? c.site_summary
              : null;
          const metaItems: { key: string; text: string; accent?: boolean }[] = [];
          if (c.company_type) metaItems.push({ key: "type", text: c.company_type });
          if (c.is_it_accredited) metaItems.push({ key: "accr", text: "ИТ-аккредитация", accent: true });
          if (c.reg_year) metaItems.push({ key: "year", text: `с ${c.reg_year} г.` });
          if (c.employee_count != null && c.employee_count > 0) {
            metaItems.push({ key: "emp", text: `~${c.employee_count} сотр.` });
          }
          return (
            <Link
              key={c.slug}
              href={`/company/${c.slug}`}
              className="block p-4 rounded-xl border border-neutral-200 hover:border-neutral-900 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {c.website_url && !isSocialHost && <ExternalFavicon url={c.website_url} size={18} />}
                  <span className="font-semibold text-neutral-950 truncate">{c.name}</span>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-900 font-mono text-xs font-semibold shrink-0">
                  {c.vacancies_count} вак.
                </span>
              </div>
              {metaItems.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-600">
                  {metaItems.map((m, idx) => (
                    <span key={m.key} className={m.accent ? "text-emerald-800 font-medium" : undefined}>
                      {idx > 0 ? "· " : ""}{m.text}
                    </span>
                  ))}
                </div>
              )}
              {cleanSummary && <p className="text-xs text-neutral-700 line-clamp-2">{cleanSummary}</p>}
            </Link>
          );
        })}
      </div>

      <section className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-neutral-950">
            Вашей компании нет в списке или вы ищете разработчиков в команду?
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Подключите карьерный сайт компании бесплатно - gitjob.ru сам будет подтягивать свежие IT-вакансии и вести отклики прямо к вам.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/for-companies"
            className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
          >
            Подключить сайт →
          </Link>
          <Link
            href="/post"
            className="px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-xs font-medium hover:border-neutral-900 transition-colors"
          >
            Опубликовать 1 вакансию
          </Link>
        </div>
      </section>
    </div>
  );
}
