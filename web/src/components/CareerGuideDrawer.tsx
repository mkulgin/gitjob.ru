"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

interface RoleStat {
  role: string;
  label: string;
  slug: string;
  count: number;
  share_pct: number;
  remote_pct: number;
  junior_count: number;
  median_rub: number | null;
}

interface InsightsData {
  total_vacancies: number;
  updated_at: string;
  highlights: {
    top_demand: RoleStat | null;
    top_salary: RoleStat | null;
    top_junior: RoleStat | null;
  };
  roles: RoleStat[];
  top_tags: { tag: string; count: number }[];
}

export default function CareerGuideDrawer() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    if (!data) {
      setLoading(true);
      fetch("/api/insights")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setData(d);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, data]);

  const maxCount = data?.roles?.[0]?.count || 1;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center px-2 h-8 rounded-lg text-xs md:text-[13px] font-medium text-neutral-700 hover:text-black hover:bg-neutral-100 whitespace-nowrap cursor-pointer transition-colors"
        title="На кого сейчас лучше учиться в IT - на основе живых вакансий"
      >
        Кем стать?
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/40 flex justify-end"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog" aria-modal="true" aria-labelledby="career-guide-title" className="w-full max-w-2xl bg-white h-full overflow-y-auto p-5 pb-12 sm:p-10 sm:border-l sm:border-black text-sm text-neutral-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-black/15">
              <div>
                <h2 id="career-guide-title" className="text-xl sm:text-2xl font-bold tracking-tight text-black">
                  На кого учиться в IT?
                </h2>
                <p className="text-xs font-mono text-neutral-500 mt-1">
                  {data
                    ? `Живой срез по ${data.total_vacancies} актуальным вакансиям · обновляется автоматически`
                    : "Считаем живую статистику рынка…"}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="text-2xl leading-none px-2 text-neutral-500 hover:text-black cursor-pointer"
                aria-label="Закрыть"
              >
                ×
              </button>
            </div>

            {loading && !data && (
              <div className="py-12 text-center font-mono text-xs text-neutral-400">
                Собираем данные по рынку…
              </div>
            )}

            {data && (
              <div className="space-y-7">
                {/* 3 Key Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {data.highlights.top_demand && (
                    <Link
                      href={`/jobs/${data.highlights.top_demand.slug}`}
                      onClick={() => setOpen(false)}
                      className="p-3.5 rounded-lg border border-neutral-300 hover:border-neutral-900 transition-colors block"
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
                        Максимум спроса
                      </div>
                      <div className="font-semibold text-black leading-snug">
                        {data.highlights.top_demand.label}
                      </div>
                      <div className="text-xs font-mono text-emerald-700 mt-1">
                        {data.highlights.top_demand.count} задач ({data.highlights.top_demand.share_pct}%)
                      </div>
                    </Link>
                  )}

                  {data.highlights.top_salary && (
                    <Link
                      href={`/jobs/${data.highlights.top_salary.slug}`}
                      onClick={() => setOpen(false)}
                      className="p-3.5 rounded-lg border border-neutral-300 hover:border-neutral-900 transition-colors block"
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
                        Выше медиана вилок
                      </div>
                      <div className="font-semibold text-black leading-snug">
                        {data.highlights.top_salary.label}
                      </div>
                      <div className="text-xs font-mono text-black mt-1">
                        ~{data.highlights.top_salary.median_rub?.toLocaleString("ru-RU")} ₽
                      </div>
                    </Link>
                  )}

                  {data.highlights.top_junior && (
                    <Link
                      href={`/jobs/${data.highlights.top_junior.slug}`}
                      onClick={() => setOpen(false)}
                      className="p-3.5 rounded-lg border border-neutral-300 hover:border-neutral-900 transition-colors block"
                    >
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
                        Проще стартовать
                      </div>
                      <div className="font-semibold text-black leading-snug">
                        {data.highlights.top_junior.label}
                      </div>
                      <div className="text-xs font-mono text-neutral-600 mt-1">
                        {data.highlights.top_junior.remote_pct}% удалённо
                      </div>
                    </Link>
                  )}
                </div>

                {/* Role demand bars */}
                <section>
                  <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-3">
                    Кого ищут чаще всего прямо сейчас
                  </h3>
                  <div className="space-y-3">
                    {data.roles.map((r) => (
                      <Link
                        key={r.role}
                        href={`/jobs/${r.slug}`}
                        onClick={() => setOpen(false)}
                        className="block group"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                          <span className="font-medium text-black group-hover:underline underline-offset-2">
                            {r.label}
                          </span>
                          <span className="font-mono text-neutral-500 shrink-0">
                            <strong className="text-black">{r.count}</strong> · {r.share_pct}%
                            {r.median_rub ? ` · ~${Math.round(r.median_rub / 1000)}к ₽` : ""}
                            {r.remote_pct > 0 ? ` · ${r.remote_pct}% удал.` : ""}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-black/10 overflow-hidden">
                          <div
                            className="h-full bg-black transition-all"
                            style={{ width: `${Math.max(4, Math.round((r.count / maxCount) * 100))}%` }}
                          />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>

                {/* Top skills */}
                {data.top_tags.length > 0 && (
                  <section>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-black font-semibold mb-3">
                      Топ навыков, которые чаще всего требуют в задачах
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {data.top_tags.map((t) => (
                        <Link
                          key={t.tag}
                          href={`/?tag=${encodeURIComponent(t.tag)}`}
                          onClick={() => setOpen(false)}
                          className="px-2.5 py-1 rounded-md border border-neutral-300 text-xs font-mono text-neutral-900 hover:border-neutral-900 transition-colors"
                        >
                          #{t.tag} <span className="text-neutral-400">{t.count}</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}

                <p className="text-xs text-neutral-400 pt-3 border-t border-black/10 leading-relaxed">
                  Рекомендация строится автоматически на основе реальных открытых вакансий в ленте gitjob.ru без рекламы курсов. Нажмите на любое направление или навык, чтобы посмотреть живые задачи и требования.
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
