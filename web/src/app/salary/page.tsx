import type { Metadata } from "next";
import Link from "next/link";
import SalaryCalcClient from "@/components/SalaryCalcClient";
import SalaryTaxCalc from "@/components/SalaryTaxCalc";
import { SALARY_PAGES } from "@/lib/salaryPages";

export const metadata: Metadata = {
  title: "Сколько я стою в IT? Живой калькулятор зарплатных вилок | gitjob.ru",
  description: "Реальные зарплатные вилки в IT (25% / медиана / 75%) по живым вакансиям за 30 дней с разбивкой по ролям, грейдам и стеку.",
  alternates: { canonical: "https://gitjob.ru/salary" },
  openGraph: {
    title: "Сколько я стою в IT? Живой калькулятор вилок | gitjob.ru",
    description: "Реальные 25% / медиана / 75% по живым IT-вакансиям за 30 дней.",
    url: "https://gitjob.ru/salary",
    siteName: "gitjob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function SalaryPage() {
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">← Все вакансии</Link>
          <Link href="/guess" className="text-xs font-medium text-[#C2410C] hover:text-[#9A3412] underline underline-offset-4">
            Угадай зарплату по стеку (игра) →
          </Link>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 mt-2">
          Сколько я стою в IT?
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Живой калькулятор вилок на основе актуальных вакансий за последние 30 дней (без устаревших опросов).
        </p>
      </div>
      <SalaryCalcClient />
      <SalaryTaxCalc />
      <section className="pt-4 border-t border-neutral-200 space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Обзоры зарплат по направлениям и технологиям
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {SALARY_PAGES.map((p) => (
            <Link
              key={p.slug}
              href={`/salary/${p.slug}`}
              className="px-2.5 py-1 rounded-md border border-neutral-200 bg-white text-xs text-neutral-700 hover:border-neutral-900 hover:text-neutral-950 transition-colors"
            >
              {p.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
