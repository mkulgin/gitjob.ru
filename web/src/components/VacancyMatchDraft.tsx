"use client";

import { useEffect, useState } from "react";

const PROFILE_KEY = "gitjob_my_profile";

interface MatchResult {
  match_pct: number;
  strengths: string[];
  gaps: string[];
  tg_draft: string;
  hr_questions?: string[];
}

interface VacancyHints {
  salary_from?: number | null;
  salary_to?: number | null;
  contract_types?: string[];
  work_format?: string;
  employment_type?: string;
  details?: string;
  company?: string | null;
}

function buildQuickHrQuestions(v?: VacancyHints): string[] {
  const qs: string[] = [];
  const low = (v?.details || "").toLowerCase();
  if (!v?.salary_from && !v?.salary_to) {
    qs.push("Какая ориентировочная вилка на руки по этой роли и есть ли квартальные/годовые премии?");
  }
  if (!v?.contract_types || v.contract_types.length === 0) {
    qs.push("Как оформляете сотрудничество (ТК РФ, ГПХ, ИП или зарубежный контракт)?");
  }
  if (!low.includes("этап") && !low.includes("собеседован") && !low.includes("лайвкод")) {
    qs.push("Сколько этапов отбора и есть ли лайвкодинг или тестовое задание?");
  }
  if (v?.work_format === "remote" || v?.work_format === "unknown") {
    qs.push("По какому часовому поясу живёт команда и нужна ли привязка к локации в РФ?");
  }
  if (qs.length < 3) {
    qs.push("Какие главные задачи ждут в первые 3 месяца и как устроена команда разработки?");
  }
  return qs.slice(0, 4);
}

export default function VacancyMatchDraft({ vacancyId, vacancy }: { vacancyId: number; vacancy?: VacancyHints }) {
  const quickQuestions = buildQuickHrQuestions(vacancy);
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<MatchResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRes(null);
    setErr(null);
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      if (saved) setAbout(saved);
    } catch {}
  }, [vacancyId]);

  const run = async () => {
    if (about.trim().length < 20) {
      setErr("Напишите хотя бы 2–3 предложения о своём опыте и стеке");
      return;
    }
    try { localStorage.setItem(PROFILE_KEY, about); } catch {}
    setErr(null);
    setLoading(true);
    try {
      const r = await fetch(`/api/vacancies/${vacancyId}/check-match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ about }),
      });
      const d = await r.json();
      if (!r.ok) setErr(d.detail || "Не удалось проверить мэтч");
      else setRes(d);
    } catch {
      setErr("Ошибка сети");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4 shadow-2xs text-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-[#FFF7ED] border border-[#FDBA74]/70 text-[#C2410C] inline-flex items-center justify-center shrink-0 mt-0.5"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-[#1C1917] group-hover:text-[#C2410C] transition-colors">
              Проверить мой мэтч и сделать черновик отклика в TG
            </div>
            <div className="text-xs text-[#78716C] mt-0.5">
              Сверим ваш опыт с требованиями и соберём короткое сообщение рекрутеру
            </div>
          </div>
        </div>
        <span className="text-xs font-medium text-[#57534E] px-2.5 py-1 rounded-lg bg-[#F7F4EE] border border-[#E7E1D6] group-hover:border-[#C2410C] group-hover:text-[#9A3412] transition-colors shrink-0">
          {open ? "Свернуть ▴" : "Открыть ▾"}
        </span>
      </button>

      {open && (
        <div className="mt-3.5 space-y-3 pt-3.5 border-t border-[#E7E1D6]">
          <div>
            <label htmlFor={`about-${vacancyId}`} className="block text-xs text-[#57534E] mb-1">
              Коротко о себе (сохраняется только в вашем браузере):
            </label>
            <textarea
              id={`about-${vacancyId}`}
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Например: Backend-разработчик, 4 года Python/FastAPI, PostgreSQL, Docker, опыт в финтехе..."
              className="w-full p-2.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-xs sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#C2410C] focus:bg-white"
            />
          </div>
          {err && <p className="text-xs text-red-700">{err}</p>}
          <button
            type="button"
            onClick={run}
            disabled={loading}
            className="px-4 h-9 rounded-xl bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer transition-colors"
          >
            {loading ? "Анализируем (2–3 сек)…" : "Проверить мэтч и написать черновик"}
          </button>

          {res && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-bold">
                  Совпадение: {res.match_pct}%
                </span>
              </div>
              {res.strengths.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="font-semibold text-neutral-800">Сильные совпадения:</div>
                  <ul className="list-disc pl-4 text-neutral-700 space-y-0.5">
                    {res.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {res.gaps.length > 0 && (
                <div className="text-xs space-y-1">
                  <div className="font-semibold text-neutral-800">Что стоит уточнить / подтянуть:</div>
                  <ul className="list-disc pl-4 text-neutral-700 space-y-0.5">
                    {res.gaps.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </div>
              )}
              {res.tg_draft && (
                <div className="rounded-lg border border-neutral-200 bg-white p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900">Черновик сообщения в Telegram</span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(res.tg_draft);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        } catch {}
                      }}
                      className="px-2.5 py-1 rounded-md border border-neutral-300 text-xs text-neutral-800 hover:border-neutral-900 cursor-pointer"
                    >
                      {copied ? "Скопировано ✓" : "Скопировать"}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-800 whitespace-pre-line leading-relaxed">{res.tg_draft}</p>
                </div>
              )}
            </div>
          )}

          {(res?.hr_questions && res.hr_questions.length > 0 ? res.hr_questions : quickQuestions).length > 0 && (
            <div className="rounded-lg border border-neutral-200 bg-white p-3 space-y-1.5">
              <div className="text-xs font-semibold text-neutral-900">
                Что уточнить у HR на первом созвоне
              </div>
              <ul className="list-disc pl-4 text-xs text-neutral-700 space-y-1">
                {(res?.hr_questions && res.hr_questions.length > 0 ? res.hr_questions : quickQuestions).map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
