"use client";

import type { CompanyInfoData } from "@/components/TrustBadge";
import { Vacancy, formatContractBadge } from "@/lib/api";

export default function VacancyTrustPassport({
  vacancy,
  companyInfo,
}: {
  vacancy: Vacancy;
  companyInfo?: CompanyInfoData | null;
}) {
  const pills: { label: string; title: string; tone?: "emerald" | "neutral" }[] = [];

  if (vacancy.source_kind === "career_site") {
    pills.push({
      label: "Прямой сайт компании",
      title: "Вакансия собрана напрямую с официального сайта или ATS компании",
      tone: "emerald",
    });
  }

  if (vacancy.salary_from || vacancy.salary_to) {
    const pct = vacancy.salary_vs_median_pct;
    const salLabel =
      typeof pct === "number" && pct >= 10
        ? `Вилка открыта (+${pct}% к медиане)`
        : "Вилка открыта";
    pills.push({
      label: salLabel,
      title: "Работодатель открыто указал зарплатные ожидания",
      tone: typeof pct === "number" && pct >= 10 ? "emerald" : "neutral",
    });
  }

  if (vacancy.contract_types && vacancy.contract_types.length > 0) {
    const ctStr = vacancy.contract_types.slice(0, 3).map(formatContractBadge).join(" / ");
    pills.push({
      label: `Оформление: ${ctStr}`,
      title: "В вакансии указан способ оформления",
      tone: "neutral",
    });
  }

  if (companyInfo?.is_it_accredited) {
    pills.push({
      label: "ИТ-аккредитация РФ",
      title: "Компания подтверждена в реестре аккредитованных ИТ-компаний",
      tone: "emerald",
    });
  }

  const hist = (companyInfo?.fns_extra?.history || [])
    .filter((h) => h && typeof h.revenue_mln === "number" && h.revenue_mln > 0)
    .sort((a, b) => (b.year || 0) - (a.year || 0));
  if (hist.length >= 2 && hist[0].revenue_mln && hist[1].revenue_mln) {
    const yoy = Math.round(((hist[0].revenue_mln - hist[1].revenue_mln) / hist[1].revenue_mln) * 100);
    if (yoy >= 5 && yoy <= 900) {
      pills.push({
        label: `Выручка +${yoy}% г/г (ФНС)`,
        title: `По данным ФНС за ${hist[0].year} г. относительно ${hist[1].year} г.`,
        tone: "emerald",
      });
    }
  }

  if (vacancy.contact_posts_30d === 1 && vacancy.contact_entity === "contact") {
    pills.push({
      label: "Редкий прямой контакт",
      title: "Этот контакт публиковал всего 1 вакансию за 30 дней - вероятно прямой нанимающий менеджер",
      tone: "neutral",
    });
  }

  if (pills.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2"
      aria-label="Факты прозрачности вакансии"
    >
      <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mr-1">
        Факты:
      </span>
      {pills.map((p, i) => (
        <span
          key={i}
          title={p.title}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium border ${
            p.tone === "emerald"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-neutral-200 bg-white text-neutral-800"
          }`}
        >
          <span aria-hidden="true">✓</span>
          <span>{p.label}</span>
        </span>
      ))}
    </div>
  );
}
