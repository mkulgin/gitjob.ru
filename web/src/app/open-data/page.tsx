import type { Metadata } from "next";
import Link from "next/link";
import { API_INTERNAL } from "@/lib/api";
import OpenDataClient from "./OpenDataClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Открытые данные IT-рынка РФ (CSV, JSON, SVG-бейджи) | gitjob.ru",
  description:
    "Бесплатный обновляемый датасет IT-зарплат, доли удалёнки и спроса на технологии в РФ по прямым вакансиям без агентств (CC BY 4.0) + живые SVG-бейджи.",
  alternates: { canonical: "https://gitjob.ru/open-data" },
  openGraph: {
    title: "Открытые данные IT-рынка РФ | gitjob.ru",
    description:
      "Живая статистика зарплат, грейдов и стеков в CSV/JSON (CC BY 4.0) и встраиваемые SVG-бейджи для статей, сайтов и GitHub README.",
    url: "https://gitjob.ru/open-data",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

interface OpenDataSummary {
  updated_at: string;
  totals: {
    active_vacancies: number;
    with_salary: number;
    with_salary_pct: number;
    remote_count: number;
    remote_pct: number;
    direct_employers_pct: number;
    median_salary_rub: number | null;
  };
  by_role: Array<{
    role: string;
    count: number;
    remote_pct: number;
    with_salary: number;
    median_rub: number | null;
    p25_rub: number | null;
    p75_rub: number | null;
  }>;
  top_skills: Array<{
    skill: string;
    count: number;
    share_pct: number;
    median_rub: number | null;
  }>;
}

async function fetchOpenData(): Promise<OpenDataSummary | null> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/open-data/summary.json`, {
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function fmtRub(v: number | null): string {
  if (!v) return "—";
  return `${Math.round(v / 1000).toLocaleString("ru-RU")}к ₽`;
}

export default async function OpenDataPage() {
  const data = await fetchOpenData();

  const datasetLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Открытые данные IT-рынка РФ: зарплаты, удалёнка и спрос на навыки (gitjob.ru)",
    description:
      "Ежедневно обновляемый агрегированный датасет прямых IT-вакансий в России и СНГ без кадровых агентств: медианы зарплат по ролям и навыкам, доля удалёнки, география. Без персональных данных.",
    url: "https://gitjob.ru/open-data",
    license: "https://creativecommons.org/licenses/by/4.0/",
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: "gitjob.ru",
      url: "https://gitjob.ru",
    },
    distribution: [
      {
        "@type": "DataDownload",
        encodingFormat: "application/json",
        contentUrl: "https://gitjob.ru/api/open-data/summary.json",
      },
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: "https://gitjob.ru/api/open-data/roles.csv",
      },
      {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: "https://gitjob.ru/api/open-data/skills.csv",
      },
    ],
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetLd) }}
      />

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
          <Link href="/" className="hover:text-black underline underline-offset-4">Главная</Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">Открытые данные</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
            CC BY 4.0 · 0 ПДн
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          Открытые данные IT-рынка РФ и живые бейджи
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 max-w-3xl leading-relaxed">
          Агрегированная статистика по прямым IT-вакансиям без агентств: медианы зарплат, доля удалёнки, спрос на технологии.
          Можно бесплатно использовать в статьях, исследованиях, ботах, дипломах и пет-проектах - достаточно указать ссылку на{" "}
          <a href="https://gitjob.ru/open-data" className="text-neutral-950 font-medium underline underline-offset-4">
            gitjob.ru
          </a>.
        </p>
      </header>

      {data && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4">
            <div className="text-xs text-neutral-500">Активных вакансий</div>
            <div className="text-2xl font-bold text-neutral-950 mt-1">
              {data.totals.active_vacancies.toLocaleString("ru-RU")}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4">
            <div className="text-xs text-neutral-500">Медиана зарплат</div>
            <div className="text-2xl font-bold text-neutral-950 mt-1">
              {fmtRub(data.totals.median_salary_rub)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4">
            <div className="text-xs text-neutral-500">Доля удалёнки</div>
            <div className="text-2xl font-bold text-neutral-950 mt-1">
              {data.totals.remote_pct}%
            </div>
          </div>
          <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4">
            <div className="text-xs text-neutral-500">Указана вилка</div>
            <div className="text-2xl font-bold text-neutral-950 mt-1">
              {data.totals.with_salary_pct}%
            </div>
          </div>
        </section>
      )}

      {/* Download buttons */}
      <section className="rounded-2xl border border-[#E7E1D6] bg-[#FAF8F4] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-neutral-950">Скачать свежий срез (обновляется каждые 10 минут)</h2>
          {data?.updated_at && (
            <span className="text-xs text-neutral-500">Обновлено: {data.updated_at.slice(0, 16).replace("T", " ")} UTC</span>
          )}
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <a
            href="/api/open-data/summary.json"
            target="_blank"
            rel="noopener"
            className="rounded-xl border border-[#D8D0C3] bg-white p-4 hover:border-neutral-900 transition-colors block"
          >
            <div className="text-sm font-semibold text-neutral-950">summary.json ↗</div>
            <div className="text-xs text-neutral-600 mt-1">Полный агрегированный срез: роли, грейды, топ-30 навыков, города (CORS *)</div>
          </a>
          <a
            href="/api/open-data/roles.csv"
            download="gitjob-it-roles.csv"
            className="rounded-xl border border-[#D8D0C3] bg-white p-4 hover:border-neutral-900 transition-colors block"
          >
            <div className="text-sm font-semibold text-neutral-950">roles.csv ↓</div>
            <div className="text-xs text-neutral-600 mt-1">Таблица по IT-ролям: кол-во вакансий, % удалёнки, медиана, P25 и P75</div>
          </a>
          <a
            href="/api/open-data/skills.csv"
            download="gitjob-it-skills.csv"
            className="rounded-xl border border-[#D8D0C3] bg-white p-4 hover:border-neutral-900 transition-colors block"
          >
            <div className="text-sm font-semibold text-neutral-950">skills.csv ↓</div>
            <div className="text-xs text-neutral-600 mt-1">Топ-30 технологий: частота в вакансиях, доля рынка и медианная зарплата</div>
          </a>
        </div>
      </section>

      <OpenDataClient />

      {data && data.by_role.length > 0 && (
        <section className="rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <h2 className="text-lg font-semibold text-neutral-950">Предпросмотр таблицы по ролям</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7E1D6] text-xs text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Роль</th>
                  <th className="py-2 px-3 font-medium">Вакансий</th>
                  <th className="py-2 px-3 font-medium">Удалёнка</th>
                  <th className="py-2 px-3 font-medium">Медиана</th>
                  <th className="py-2 pl-3 font-medium">P25 – P75</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE4]">
                {data.by_role.slice(0, 12).map((r) => (
                  <tr key={r.role} className="hover:bg-[#FAF8F4]">
                    <td className="py-2 pr-4 font-medium text-neutral-900">{r.role}</td>
                    <td className="py-2 px-3 text-neutral-700">{r.count}</td>
                    <td className="py-2 px-3 text-neutral-700">{r.remote_pct}%</td>
                    <td className="py-2 px-3 font-medium text-neutral-900">{fmtRub(r.median_rub)}</td>
                    <td className="py-2 pl-3 text-neutral-600">
                      {r.p25_rub && r.p75_rub ? `${fmtRub(r.p25_rub)} – ${fmtRub(r.p75_rub)}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-neutral-500">
            Данные собираются автоматически из открытых источников. При публикации результатов укажите:{" "}
            <span className="text-neutral-800 font-medium">Источник: gitjob.ru (https://gitjob.ru/open-data)</span>.
          </p>
        </section>
      )}
    </div>
  );
}
