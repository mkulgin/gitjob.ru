"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FitQuizQuestion, PartnerCourse, Vacancy } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";

const SKILL_MATRIX_KEY = "gitjob_skill_matrix_v1";

type SkillLevel = "yes" | "partial" | "no";

interface Criterion {
  id: string;
  skillKey: string; // persisted in localStorage for tech/english criteria
  persist: boolean;
  label: string;
  sub?: string;
}

const GRADE_LABELS: Record<string, string> = {
  intern: "Стажёр (Intern)",
  junior: "Junior (0-1.5 года)",
  middle: "Middle (2-4 года)",
  senior: "Senior (4+ лет)",
  lead: "Lead / Principal",
};

const FORMAT_LABELS: Record<string, string> = {
  office: "Офис",
  hybrid: "Гибрид",
};

function loadSkillMatrix(): Record<string, SkillLevel> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SKILL_MATRIX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as Record<string, SkillLevel>;
  } catch {}
  return {};
}

function saveSkillMatrix(m: Record<string, SkillLevel>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SKILL_MATRIX_KEY, JSON.stringify(m));
  } catch {}
}

function buildCriteria(v: Vacancy): Criterion[] {
  const list: Criterion[] = [];
  const seen = new Set<string>();

  for (const rawTag of (v.tags || []).slice(0, 5)) {
    const t = rawTag.trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      id: `tag:${key}`,
      skillKey: key,
      persist: true,
      label: t,
      sub: "Ключевой стек",
    });
  }

  if (v.grade && v.grade !== "any" && GRADE_LABELS[v.grade]) {
    list.push({
      id: `grade:${v.grade}`,
      skillKey: `grade:${v.grade}`,
      persist: false,
      label: `Уровень: ${GRADE_LABELS[v.grade]}`,
      sub: "Опыт и самостоятельность",
    });
  }

  if (v.is_english) {
    list.push({
      id: "lang:english",
      skillKey: "english",
      persist: true,
      label: "Английский язык (рабочий)",
      sub: "Документация и общение",
    });
  }

  if (v.work_format && FORMAT_LABELS[v.work_format]) {
    const loc = v.location ? ` · ${v.location}` : "";
    list.push({
      id: `fmt:${v.work_format}`,
      skillKey: `fmt:${v.work_format}`,
      persist: false,
      label: `Формат: ${FORMAT_LABELS[v.work_format]}${loc}`,
      sub: "Готовность к формату",
    });
  }

  if (list.length === 0) {
    list.push({
      id: `role:${v.role_category}`,
      skillKey: v.role_category || "it",
      persist: true,
      label: `Профильный опыт (${v.role_category || "IT"})`,
      sub: "Задачи роли",
    });
  }

  return list;
}

export default function VacancyFitQuiz({
  vacancy,
  onSearchSkills,
}: {
  vacancy: Vacancy;
  onSearchSkills?: (query: string) => void;
}) {
  const criteria = useMemo(() => buildCriteria(vacancy), [vacancy]);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"checklist" | "blitz">("checklist");

  // Checklist state
  const [answers, setAnswers] = useState<Record<string, SkillLevel>>({});
  const [prefilledCount, setPrefilledCount] = useState(0);
  const checklistTrackedRef = useRef(false);

  // Blitz state
  const [questions, setQuestions] = useState<FitQuizQuestion[]>(
    Array.isArray(vacancy.fit_quiz) ? vacancy.fit_quiz : []
  );
  const [blitzLoading, setBlitzLoading] = useState(false);
  const [blitzErr, setBlitzErr] = useState<string | null>(null);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzAnswers, setBlitzAnswers] = useState<Record<number, number>>({});
  const blitzTrackedRef = useRef(false);

  // Stage 2 scaffold: partner courses (only shown when backend returns 38-FZ-labeled courses)
  const [courses, setCourses] = useState<PartnerCourse[]>([]);
  const lastCourseSkillsRef = useRef("");

  // Reset when switching vacancy in modal
  useEffect(() => {
    setOpen(false);
    setTab("checklist");
    setQuestions(Array.isArray(vacancy.fit_quiz) ? vacancy.fit_quiz : []);
    setBlitzErr(null);
    setBlitzIdx(0);
    setBlitzAnswers({});
    setCourses([]);
    lastCourseSkillsRef.current = "";
    checklistTrackedRef.current = false;
    blitzTrackedRef.current = false;

    const matrix = loadSkillMatrix();
    const init: Record<string, SkillLevel> = {};
    let pre = 0;
    for (const c of criteria) {
      if (c.persist && matrix[c.skillKey]) {
        init[c.id] = matrix[c.skillKey];
        pre += 1;
      }
    }
    setAnswers(init);
    setPrefilledCount(pre);
  }, [vacancy.id, vacancy.fit_quiz, criteria]);

  const setAnswer = (c: Criterion, val: SkillLevel) => {
    setAnswers((prev) => ({ ...prev, [c.id]: val }));
    if (c.persist) {
      const m = loadSkillMatrix();
      m[c.skillKey] = val;
      saveSkillMatrix(m);
    }
  };

  // Checklist score calculation
  const answeredCount = criteria.filter((c) => Boolean(answers[c.id])).length;
  const allChecklistDone = answeredCount === criteria.length && criteria.length > 0;
  const checklistPct = useMemo(() => {
    if (!answeredCount) return 0;
    let sum = 0;
    for (const c of criteria) {
      const a = answers[c.id];
      if (a === "yes") sum += 1;
      else if (a === "partial") sum += 0.5;
    }
    return Math.round((sum / criteria.length) * 100);
  }, [answers, answeredCount, criteria]);

  const checklistGaps = useMemo(
    () =>
      criteria
        .filter((c) => c.persist && (answers[c.id] === "no" || answers[c.id] === "partial"))
        .map((c) => c.skillKey),
    [answers, criteria]
  );

  const checklistStrengths = useMemo(
    () => criteria.filter((c) => c.persist && answers[c.id] === "yes").map((c) => c.skillKey),
    [answers, criteria]
  );

  // Blitz score calculation
  const blitzAnsweredCount = Object.keys(blitzAnswers).length;
  const blitzDone = questions.length > 0 && blitzAnsweredCount === questions.length;
  const blitzCorrectCount = useMemo(() => {
    let ok = 0;
    questions.forEach((q, idx) => {
      if (blitzAnswers[idx] === q.correct) ok += 1;
    });
    return ok;
  }, [questions, blitzAnswers]);

  const blitzGaps = useMemo(() => {
    const g: string[] = [];
    questions.forEach((q, idx) => {
      if (blitzAnswers[idx] !== undefined && blitzAnswers[idx] !== q.correct && q.skill) {
        g.push(q.skill.toLowerCase());
      }
    });
    return g;
  }, [questions, blitzAnswers]);

  const allGapSkills = useMemo(() => {
    const s = new Set<string>([...checklistGaps, ...blitzGaps]);
    return Array.from(s).slice(0, 6);
  }, [checklistGaps, blitzGaps]);

  // Track checklist completion & gaps once per vacancy
  useEffect(() => {
    if (!open || !allChecklistDone || checklistTrackedRef.current) return;
    checklistTrackedRef.current = true;
    const bucket = checklistPct >= 80 ? "high" : checklistPct >= 55 ? "mid" : "low";
    uxTrack("fit_quiz_complete", {
      label: bucket,
      val: checklistPct,
      meta: { gaps: checklistGaps.length, vid: vacancy.id },
    });
    for (const g of checklistGaps.slice(0, 4)) {
      uxTrack("fit_quiz_gap", { label: g, meta: { src: "checklist" } });
    }
  }, [open, allChecklistDone, checklistPct, checklistGaps, vacancy.id]);

  // Track blitz completion & failed skills once per vacancy
  useEffect(() => {
    if (!open || !blitzDone || blitzTrackedRef.current) return;
    blitzTrackedRef.current = true;
    uxTrack("fit_blitz_complete", {
      label: `${blitzCorrectCount}/${questions.length}`,
      val: Math.round((blitzCorrectCount / Math.max(1, questions.length)) * 100),
      meta: { vid: vacancy.id },
    });
    for (const g of blitzGaps) {
      uxTrack("fit_quiz_gap", { label: g, meta: { src: "blitz" } });
    }
  }, [open, blitzDone, blitzCorrectCount, questions.length, blitzGaps, vacancy.id]);

  // Stage 2 scaffold: fetch partner courses only if user has gaps and match < 80%
  useEffect(() => {
    if (!open) return;
    const shouldCheck = (allChecklistDone && checklistPct < 80) || (blitzDone && blitzGaps.length > 0);
    if (!shouldCheck || allGapSkills.length === 0) {
      setCourses([]);
      return;
    }
    const key = `${allGapSkills.join(",")}|${vacancy.grade || ""}`;
    if (key === lastCourseSkillsRef.current) return;
    lastCourseSkillsRef.current = key;

    const params = new URLSearchParams({ skills: allGapSkills.join(",") });
    if (vacancy.grade && vacancy.grade !== "any") params.set("grade", vacancy.grade);
    fetch(`/api/courses/recommend?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { courses: [] }))
      .then((d) => {
        const items: PartnerCourse[] = Array.isArray(d?.courses) ? d.courses : [];
        setCourses(items);
        if (items.length > 0) {
          uxTrack("partner_course_view", {
            label: items.map((c) => c.id).join(","),
            val: items.length,
          });
        }
      })
      .catch(() => {});
  }, [open, allChecklistDone, checklistPct, blitzDone, blitzGaps.length, allGapSkills, vacancy.grade]);

  const loadBlitz = async () => {
    setTab("blitz");
    uxTrack("fit_blitz_start", { label: String(vacancy.id) });
    if (questions.length > 0 || blitzLoading) return;
    setBlitzLoading(true);
    setBlitzErr(null);
    try {
      const r = await fetch(`/api/vacancies/${vacancy.id}/fit-quiz`, { method: "POST" });
      const d = await r.json();
      if (!r.ok) {
        setBlitzErr(d?.detail || "Не удалось загрузить блиц, попробуйте позже.");
      } else if (Array.isArray(d?.questions) && d.questions.length > 0) {
        setQuestions(d.questions);
      } else {
        setBlitzErr("Для этой короткой вакансии блиц-кейсы недоступны - воспользуйтесь чек-листом навыков.");
      }
    } catch {
      setBlitzErr("Сбой сети при загрузке блица.");
    } finally {
      setBlitzLoading(false);
    }
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      uxTrack("fit_quiz_open", {
        label: vacancy.role_category || "other",
        meta: { vid: vacancy.id, has_blitz: vacancy.has_fit_quiz ? 1 : 0 },
      });
    }
  };

  const verdict = useMemo(() => {
    if (checklistPct >= 80) {
      return {
        tone: "border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/30 dark:text-emerald-100",
        badge: "bg-emerald-600 text-white",
        title: "Отличное совпадение",
        text: "Ключевые требования закрыты - можно смело откликаться и готовиться к техническому интервью.",
      };
    }
    if (checklistPct >= 55) {
      return {
        tone: "border-sky-200 bg-sky-50/70 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/30 dark:text-sky-100",
        badge: "bg-sky-600 text-white",
        title: "Хороший шанс",
        text: "Основная база есть. 1-2 пробела часто добираются на испытательном сроке - стоит откликнуться и освежить детали.",
      };
    }
    if (checklistPct >= 30) {
      return {
        tone: "border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-100",
        badge: "bg-amber-600 text-white",
        title: "Роль на вырост",
        text: "Есть база, но не хватает нескольких важных пунктов из требований. Проверьте пробелы перед откликом.",
      };
    }
    return {
      tone: "border-neutral-200 bg-neutral-50 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-100",
      badge: "bg-neutral-700 text-white",
      title: "Пока не ваш стек",
      text: "Требования заметно расходятся с отмеченным опытом - возможно, быстрее найти релевантную роль по вашему стеку.",
    };
  }, [checklistPct]);

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 overflow-hidden">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-[#C2410C] shrink-0" aria-hidden="true"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
              Подхожу ли я? (15 сек)
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 leading-snug">
              Чек-лист навыков и 3 инженерных кейса
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {allChecklistDone && (
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
              {checklistPct}%
            </span>
          )}
          <span className="text-xs font-medium px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-900">
            {open ? "Свернуть" : "Пройти"}
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t border-neutral-200 dark:border-neutral-800 p-4 space-y-4">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-800/80">
            <button
              type="button"
              onClick={() => setTab("checklist")}
              className={`flex-1 text-xs font-medium py-1.5 px-2.5 rounded-md transition-colors cursor-pointer ${
                tab === "checklist"
                  ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              }`}
            >
              1. Чек-лист ({answeredCount}/{criteria.length})
            </button>
            <button
              type="button"
              onClick={loadBlitz}
              className={`flex-1 text-xs font-medium py-1.5 px-2.5 rounded-md transition-colors cursor-pointer ${
                tab === "blitz"
                  ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-xs"
                  : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
              }`}
            >
              2. Инженерный блиц {blitzDone ? `(${blitzCorrectCount}/${questions.length})` : "(3 кейса)"}
            </button>
          </div>

          {/* TAB 1: Skill Checklist */}
          {tab === "checklist" && (
            <div className="space-y-3">
              {prefilledCount > 0 && (
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Подтянуто навыков из прошлых проверок: {prefilledCount} (хранится только в вашем браузере).
                </div>
              )}

              <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80 border border-neutral-200 dark:border-neutral-800 rounded-lg overflow-hidden">
                {criteria.map((c) => {
                  const val = answers[c.id];
                  return (
                    <div
                      key={c.id}
                      className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-white dark:bg-neutral-900/40"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                          {c.label}
                        </div>
                        {c.sub && (
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            {c.sub}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {(
                          [
                            ["yes", "Знаю", "bg-emerald-600 text-white border-emerald-600"],
                            ["partial", "Базово", "bg-amber-500 text-white border-amber-500"],
                            ["no", "Нет", "bg-neutral-700 text-white border-neutral-700 dark:bg-neutral-600 dark:border-neutral-600"],
                          ] as const
                        ).map(([lvl, label, activeCls]) => {
                          const active = val === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setAnswer(c, lvl)}
                              className={`text-xs px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                                active
                                  ? activeCls
                                  : "border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Checklist verdict */}
              {allChecklistDone && (
                <div className={`rounded-lg border p-3.5 space-y-2.5 ${verdict.tone}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold">{verdict.title}</div>
                    <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-full ${verdict.badge}`}>
                      {checklistPct}%
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">{verdict.text}</p>

                  {checklistGaps.length > 0 && (
                    <div className="text-xs">
                      <span className="font-medium">Что подтянуть: </span>
                      <span className="font-mono">{checklistGaps.join(", ")}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={loadBlitz}
                      className="text-xs font-medium px-3 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      Проверить себя на 3 кейсах →
                    </button>
                    {checklistPct < 55 && checklistStrengths.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const q = checklistStrengths[0];
                          if (onSearchSkills) onSearchSkills(q);
                          else window.location.href = `/?q=${encodeURIComponent(q)}`;
                        }}
                        className="text-xs font-medium px-3 py-1.5 rounded-md border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        Вакансии с {checklistStrengths[0]} →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Non-trivial Engineering Blitz */}
          {tab === "blitz" && (
            <div className="space-y-3">
              {blitzLoading && (
                <div className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  Готовим 3 практических инженерных кейса по этой вакансии...
                </div>
              )}

              {blitzErr && !blitzLoading && (
                <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
                  {blitzErr}
                </div>
              )}

              {!blitzLoading && questions.length > 0 && (
                <>
                  {/* Step indicator */}
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span>
                      Кейс {Math.min(blitzIdx + 1, questions.length)} из {questions.length}
                      {questions[blitzIdx]?.skill ? ` · #${questions[blitzIdx].skill}` : ""}
                    </span>
                    <div className="flex items-center gap-1">
                      {questions.map((_, i) => {
                        const ans = blitzAnswers[i];
                        const isCur = i === blitzIdx;
                        const dotCls =
                          ans === undefined
                            ? isCur
                              ? "bg-neutral-900 dark:bg-white"
                              : "bg-neutral-300 dark:bg-neutral-700"
                            : ans === questions[i].correct
                            ? "bg-emerald-500"
                            : "bg-rose-500";
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setBlitzIdx(i)}
                            aria-label={`Вопрос ${i + 1}`}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              isCur ? "w-5" : "w-2"
                            } ${dotCls}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Active question card */}
                  {(() => {
                    const q = questions[blitzIdx];
                    if (!q) return null;
                    const chosen = blitzAnswers[blitzIdx];
                    const answered = chosen !== undefined;
                    return (
                      <div className="space-y-2.5">
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 leading-snug">
                          {q.q}
                        </div>
                        <div className="space-y-1.5">
                          {q.options.map((opt, oi) => {
                            let cls =
                              "border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/80 text-neutral-800 dark:text-neutral-200";
                            if (answered) {
                              if (oi === q.correct) {
                                cls =
                                  "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 font-medium";
                              } else if (oi === chosen) {
                                cls =
                                  "border-rose-400 bg-rose-50/80 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100";
                              } else {
                                cls =
                                  "border-neutral-200/70 dark:border-neutral-800 text-neutral-400 dark:text-neutral-500";
                              }
                            }
                            return (
                              <button
                                key={oi}
                                type="button"
                                disabled={answered}
                                onClick={() =>
                                  setBlitzAnswers((prev) => ({ ...prev, [blitzIdx]: oi }))
                                }
                                className={`w-full text-left text-xs sm:text-sm px-3 py-2 rounded-lg border transition-colors ${
                                  answered ? "cursor-default" : "cursor-pointer"
                                } ${cls}`}
                              >
                                <span className="font-mono text-[11px] opacity-60 mr-2">
                                  {String.fromCharCode(65 + oi)}.
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {answered && (
                          <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-3 text-xs text-neutral-700 dark:text-neutral-200 space-y-2">
                            <div>
                              <span className="font-semibold">
                                {chosen === q.correct ? "Верно. " : "Разбор: "}
                              </span>
                              {q.why}
                            </div>
                            {blitzIdx < questions.length - 1 && (
                              <button
                                type="button"
                                onClick={() => setBlitzIdx((i) => Math.min(questions.length - 1, i + 1))}
                                className="text-xs font-medium px-3 py-1 rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 cursor-pointer"
                              >
                                Следующий кейс →
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Blitz final summary */}
                  {blitzDone && (
                    <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/50 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          Итог блица: {blitzCorrectCount} из {questions.length}
                        </div>
                        <span
                          className={`text-xs font-mono font-semibold px-2 py-0.5 rounded-full ${
                            blitzCorrectCount === questions.length
                              ? "bg-emerald-600 text-white"
                              : blitzCorrectCount >= 2
                              ? "bg-sky-600 text-white"
                              : "bg-amber-600 text-white"
                          }`}
                        >
                          {blitzCorrectCount === questions.length
                            ? "Уверенный уровень"
                            : blitzCorrectCount >= 2
                            ? "Хорошая база"
                            : "Есть пробелы"}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-300">
                        {blitzCorrectCount === questions.length
                          ? "Вы уверенно ориентируетесь в практических задачах этой роли - смело отправляйте отклик."
                          : blitzGaps.length > 0
                          ? `Стоит освежить перед собеседованием: ${blitzGaps.join(", ")}.`
                          : "Хороший результат - можно переходить к отклику и шпаргалке к собесу."}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Stage 2 scaffold: Native partner course cards (strictly 38-FZ labeled, hidden when catalog is empty) */}
          {courses.length > 0 && (
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
              <div className="text-xs font-medium text-neutral-600 dark:text-neutral-300">
                📚 Где закрыть отмеченные пробелы
              </div>
              <div className="grid gap-2">
                {courses.map((c) => (
                  <a
                    key={c.id}
                    href={c.affiliate_url}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() =>
                      uxTrack("partner_course_click", {
                        label: c.id,
                        meta: { skills: c.matched_skills.join(",") },
                      })
                    }
                    className="block rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-neutral-800/40 p-3 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                          {c.title}
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                          {c.provider}
                          {c.duration ? ` · ${c.duration}` : ""}
                          {c.matched_skills.length > 0 ? ` · под пробел: ${c.matched_skills.join(", ")}` : ""}
                        </div>
                        {c.benefit && (
                          <div className="text-[11px] text-neutral-600 dark:text-neutral-300 mt-1">
                            {c.benefit}
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200 shrink-0">
                        Программа ↗
                      </span>
                    </div>
                    <div className="mt-2 text-[10px] text-neutral-400 dark:text-neutral-500">
                      Реклама · {c.advertiser_name} · ИНН {c.advertiser_inn} · erid: {c.erid}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
