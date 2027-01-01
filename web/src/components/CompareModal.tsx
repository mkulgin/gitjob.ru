"use client";

import { useEffect } from "react";
import {
  Vacancy,
  formatSalary,
  formatWorkFormat,
  formatContractBadge,
  getVacancyGeoKind,
  safeExternalUrl,
  timeAgo,
} from "@/lib/api";
import { AbroadBadge } from "@/components/CountryFlag";

const GRADE_LABELS: Record<string, string> = {
  intern: "Стажёр",
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  lead: "Lead / Head",
};
function formatGrade(g?: string | null): string | null {
  if (!g || g === "unknown") return null;
  return GRADE_LABELS[g.toLowerCase()] || g;
}


export function CompareBar({
  items,
  onOpen,
  onRemove,
  onClear,
}: {
  items: Vacancy[];
  onOpen: () => void;
  onRemove: (id: number) => void;
  onClear: () => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[94vw] sm:max-w-2xl w-auto rounded-2xl border border-neutral-300 bg-white/95 backdrop-blur shadow-xl px-3.5 py-2.5 flex flex-wrap items-center gap-2.5">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 whitespace-nowrap">
        <span>⇄ Сравнение:</span>
        <span className="font-mono">{items.length}/3</span>
      </div>
      <div className="hidden sm:flex items-center gap-1.5 max-w-xs overflow-hidden">
        {items.map((v) => (
          <span
            key={v.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 text-[11px] text-neutral-800 max-w-[130px]"
          >
            <span className="truncate">{v.title}</span>
            <button
              type="button"
              onClick={() => onRemove(v.id)}
              className="text-neutral-500 hover:text-black cursor-pointer"
              aria-label={`Убрать ${v.title} из сравнения`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={onOpen}
        disabled={items.length < 2}
        className="h-8 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
      >
        {items.length < 2 ? "Выберите ещё 1" : "Сравнить рядом →"}
      </button>
      <button
        type="button"
        onClick={onClear}
        className="text-xs text-neutral-500 hover:text-black px-1 cursor-pointer"
        title="Очистить список сравнения"
      >
        Сбросить
      </button>
    </div>
  );
}

export default function CompareModal({
  items,
  onClose,
  onRemove,
  onOpenVacancy,
}: {
  items: Vacancy[];
  onClose: () => void;
  onRemove: (id: number) => void;
  onOpenVacancy: (v: Vacancy) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (items.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Сравнение вакансий"
    >
      <div
        className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-neutral-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-neutral-950">
              Сравнение вакансий ({items.length})
            </h2>
            <p className="text-xs text-neutral-500">
              Условия, вилка, оформление, локация и стек бок о бок
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-neutral-300 text-sm hover:border-neutral-900 cursor-pointer"
            aria-label="Закрыть сравнение"
          >
            ✕
          </button>
        </div>

        <div className="overflow-auto p-4 sm:p-6">
          <div className={`grid gap-4 ${items.length === 2 ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-3"}`}>
            {items.map((v) => {
              const sal = formatSalary(v);
              const wf = formatWorkFormat(v.work_format);
              const grade = formatGrade(v.grade);
              const applyHref = safeExternalUrl(v.apply_url);
              const ci = (v as Vacancy & { company_info?: { matched?: boolean; is_it_accredited?: boolean; reg_year?: number | null; revenue_mln?: number | null } | null }).company_info;
              return (
                <div
                  key={v.id}
                  className="rounded-xl border border-neutral-200 bg-neutral-50/40 p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVacancy(v);
                      }}
                      className="text-left text-sm sm:text-base font-bold text-neutral-950 hover:underline underline-offset-4 cursor-pointer"
                    >
                      {v.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(v.id)}
                      className="text-xs text-neutral-400 hover:text-black shrink-0 cursor-pointer"
                      title="Убрать из сравнения"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Компания</span>
                      <span className="font-medium text-neutral-900 text-right truncate">
                        {v.company || "Не указана"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Зарплата</span>
                      <span className="font-mono font-semibold text-neutral-950 text-right">
                        {sal
                          ? sal
                          : v.market_salary_hint
                          ? `~${Math.round(v.market_salary_hint.p25 / 1000)}-${Math.round(v.market_salary_hint.p75 / 1000)}к ₽ (рынок)`
                          : "Не указана"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Формат</span>
                      <span className="text-neutral-900">{wf || "Не указан"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Локация</span>
                      <span className="inline-flex items-center gap-1 text-neutral-900 text-right">
                        <AbroadBadge geoKind={getVacancyGeoKind(v)} countryCode={v.country_code} compact />
                        <span>{v.location || "Удалённо / РФ"}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Оформление</span>
                      <span className="text-neutral-900 text-right">
                        {(v.contract_types && v.contract_types.length > 0)
                          ? v.contract_types.map(formatContractBadge).join(", ")
                          : "Не указано"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Уровень</span>
                      <span className="text-neutral-900">{grade || "Не указан"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-1.5">
                      <span className="text-neutral-500">Проверка ФНС</span>
                      <span className="text-right text-neutral-900">
                        {ci?.matched
                          ? [
                              ci.is_it_accredited ? "ИТ-аккр." : "ФНС ОК",
                              ci.reg_year ? `с ${ci.reg_year} г.` : "",
                              ci.revenue_mln ? `${ci.revenue_mln} млн ₽` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : v.source_kind === "career_site"
                          ? "Сайт компании"
                          : "Из Telegram"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pb-1">
                      <span className="text-neutral-500">Опубликовано</span>
                      <span className="font-mono text-neutral-700">{timeAgo(v.published_at)}</span>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-700 leading-relaxed line-clamp-4">
                    {v.task_summary}
                  </p>

                  {v.tags && v.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {v.tags.slice(0, 6).map((t) => (
                        <span
                          key={t}
                          className="px-1.5 py-0.5 rounded bg-white border border-neutral-200 text-[11px] font-mono text-neutral-700"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVacancy(v);
                      }}
                      className="flex-1 h-8 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-900 hover:border-neutral-900 cursor-pointer"
                    >
                      Подробнее
                    </button>
                    {applyHref && (
                      <a
                        href={applyHref}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                        className="flex-1 h-8 rounded-lg bg-neutral-950 text-white text-xs font-semibold flex items-center justify-center hover:bg-neutral-800"
                      >
                        Откликнуться ↗
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
