"use client";

import { useState } from "react";

interface PrepQuestion {
  q: string;
  expect: string;
}

interface PrepData {
  vacancy_id: number;
  questions: PrepQuestion[];
  prep_tips: string[];
  salary_benchmark?: {
    sample_size: number;
    p25: number;
    median: number;
    p75: number;
    role: string;
    grade: string;
  } | null;
  cached?: boolean;
}

function fmtK(v: number): string {
  return `${Math.round(v / 1000)}к ₽`;
}

export default function VacancyPrepCard({ vacancyId }: { vacancyId: number }) {
  const [data, setData] = useState<PrepData | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const loadPrep = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(`/api/vacancies/${vacancyId}/interview-prep`, { method: "POST" });
      const d = await r.json();
      if (!r.ok) {
        setErr(d.detail || "Не удалось собрать шпаргалку, попробуйте позже.");
      } else {
        setData(d);
      }
    } catch {
      setErr("Сетевая ошибка при загрузке шпаргалки.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E7E1D6] bg-white p-4 sm:p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] inline-flex items-center justify-center shrink-0 mt-0.5"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Подготовка к собеседованию и торг по вилке
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              5 технических вопросов по стеку и задачам этой вакансии + ориентир рынка для обсуждения зарплаты
            </p>
          </div>
        </div>
        {!data && (
          <button
            type="button"
            onClick={loadPrep}
            disabled={loading}
            className="px-3.5 h-9 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] text-xs font-semibold hover:bg-[#DCFCE7] hover:border-[#15803D] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            {loading ? "Готовим вопросы..." : "Открыть шпаргалку"}
          </button>
        )}
      </div>

      {err && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {err}
        </div>
      )}

      {data && (
        <div className="space-y-3 pt-1">
          {data.salary_benchmark && (
            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-950">
              <div className="font-semibold">
                Ориентир для торга ({data.salary_benchmark.sample_size} свежих вилок по роли):
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-emerald-900">
                <span>25% рынка: <strong>{fmtK(data.salary_benchmark.p25)}</strong></span>
                <span>Медиана: <strong>{fmtK(data.salary_benchmark.median)}</strong></span>
                <span>75% рынка: <strong>{fmtK(data.salary_benchmark.p75)}</strong></span>
              </div>
            </div>
          )}

          {data.questions.length > 0 && (
            <div className="space-y-1.5">
              {data.questions.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={idx} className="rounded-lg border border-neutral-200 bg-neutral-50/50">
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 text-xs sm:text-sm font-medium text-neutral-900 cursor-pointer"
                    >
                      <span>{idx + 1}. {item.q}</span>
                      <span className="text-neutral-400 shrink-0">{isOpen ? "▴" : "▾"}</span>
                    </button>
                    {isOpen && item.expect && (
                      <div className="px-3 pb-2.5 pt-0.5 text-xs text-neutral-600 leading-relaxed border-t border-neutral-200/60">
                        <span className="font-medium text-neutral-800">На что опереться: </span>
                        {item.expect}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {data.prep_tips.length > 0 && (
            <div className="rounded-lg border border-neutral-200/80 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-700 space-y-1">
              <div className="font-semibold text-neutral-900">Что повторить перед созвоном:</div>
              <ul className="list-disc pl-4 space-y-0.5">
                {data.prep_tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
