"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { findGlossaryEntry } from "@/lib/itGlossary";

export interface RoleStat {
  role: string;
  label: string;
  slug: string;
  count: number;
  share_pct: number;
  remote_pct: number;
  junior_count: number;
  median_rub: number | null;
  top_tags?: string[];
}

export interface InsightsData {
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

type InterestGroup = "all" | "code" | "data" | "infra" | "mgmt" | "design";
type PriorityKey = "demand" | "junior" | "salary" | "remote";

const INTEREST_OPTIONS: { id: InterestGroup; label: string; roles: string[] }[] = [
  { id: "all", label: "Любое", roles: [] },
  { id: "code", label: "Код и архитектура", roles: ["backend", "frontend", "fullstack", "mobile", "architecture", "1c", "gamedev", "qa"] },
  { id: "data", label: "Данные и AI", roles: ["data_ml", "analytics"] },
  { id: "infra", label: "Инфраструктура и ИБ", roles: ["devops", "security", "support"] },
  { id: "mgmt", label: "Продукт и управление", roles: ["product", "project", "management"] },
  { id: "design", label: "Дизайн и UX", roles: ["design"] },
];

const PRIORITY_OPTIONS: { id: PriorityKey; label: string }[] = [
  { id: "junior", label: "Проще войти (больше Junior)" },
  { id: "remote", label: "Максимум удалёнки" },
  { id: "salary", label: "Выше зарплата" },
  { id: "demand", label: "Больше всего вакансий" },
];

const SORT_OPTIONS: { id: PriorityKey; label: string }[] = [
  { id: "demand", label: "По спросу" },
  { id: "salary", label: "По зарплате" },
  { id: "junior", label: "Джунам и стажёрам" },
  { id: "remote", label: "По % удалёнки" },
];

function sortRoles(list: RoleStat[], by: PriorityKey): RoleStat[] {
  const copy = [...list];
  if (by === "salary") {
    copy.sort((a, b) => (b.median_rub || 0) - (a.median_rub || 0) || b.count - a.count);
  } else if (by === "junior") {
    copy.sort((a, b) => b.junior_count - a.junior_count || b.count - a.count);
  } else if (by === "remote") {
    copy.sort((a, b) => b.remote_pct - a.remote_pct || b.count - a.count);
  } else {
    copy.sort((a, b) => b.count - a.count);
  }
  return copy;
}

export default function CareerClient({ data }: { data: InsightsData }) {
  const [interest, setInterest] = useState<InterestGroup>("all");
  const [priority, setPriority] = useState<PriorityKey>("junior");
  const [tableSort, setTableSort] = useState<PriorityKey>("demand");

  const pickedRoles = useMemo(() => {
    const grp = INTEREST_OPTIONS.find((x) => x.id === interest);
    const filtered =
      grp && grp.roles.length > 0
        ? data.roles.filter((r) => grp.roles.includes(r.role))
        : data.roles;
    return sortRoles(filtered, priority).slice(0, 3);
  }, [data.roles, interest, priority]);

  const sortedAll = useMemo(() => sortRoles(data.roles, tableSort), [data.roles, tableSort]);
  const maxVal = useMemo(() => {
    if (tableSort === "salary") return Math.max(1, ...sortedAll.map((r) => r.median_rub || 0));
    if (tableSort === "junior") return Math.max(1, ...sortedAll.map((r) => r.junior_count));
    if (tableSort === "remote") return 100;
    return Math.max(1, ...sortedAll.map((r) => r.count));
  }, [sortedAll, tableSort]);

  return (
    <div className="space-y-10">
      {/* 3 Key Market Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {data.highlights.top_demand && (
          <Link
            href={`/jobs/${data.highlights.top_demand.slug}`}
            className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-neutral-900 dark:hover:border-neutral-500 transition-colors block"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
              Максимум спроса
            </div>
            <div className="text-base font-semibold text-neutral-950 dark:text-neutral-100 leading-snug">
              {data.highlights.top_demand.label}
            </div>
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mt-1.5">
              {data.highlights.top_demand.count} вакансий ({data.highlights.top_demand.share_pct}% рынка)
            </div>
          </Link>
        )}

        {data.highlights.top_salary && (
          <Link
            href={`/salary/${data.highlights.top_salary.slug}`}
            className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-neutral-900 dark:hover:border-neutral-500 transition-colors block"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
              Самые высокие вилки
            </div>
            <div className="text-base font-semibold text-neutral-950 dark:text-neutral-100 leading-snug">
              {data.highlights.top_salary.label}
            </div>
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mt-1.5">
              медиана ~{Math.round((data.highlights.top_salary.median_rub || 0) / 1000)}к ₽ · {data.highlights.top_salary.count} вак.
            </div>
          </Link>
        )}

        {data.highlights.top_junior && (
          <Link
            href={`/?role=${data.highlights.top_junior.role}&grade=entry`}
            className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-neutral-900 dark:hover:border-neutral-500 transition-colors block"
          >
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1">
              Проще войти новичку
            </div>
            <div className="text-base font-semibold text-neutral-950 dark:text-neutral-100 leading-snug">
              {data.highlights.top_junior.label}
            </div>
            <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400 mt-1.5">
              {data.highlights.top_junior.junior_count} вакансий Junior и стажировок
            </div>
          </Link>
        )}
      </section>

      {/* 2-click Career Picker */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-neutral-950 dark:text-neutral-100">
            Быстрый подбор направления (2 клика)
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Выберите, что вам ближе и что важнее на старте - покажем топ-3 направления по живым цифрам рынка.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1.5">
              1. Что ближе по духу?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInterest(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    interest === opt.id
                      ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white"
                      : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1.5">
              2. Что важнее сейчас?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPriority(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    priority === opt.id
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {pickedRoles.map((r, idx) => (
            <div
              key={r.role}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
                    #{idx + 1} рекомендация
                  </span>
                  {r.median_rub ? (
                    <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      ~{Math.round(r.median_rub / 1000)}к ₽
                    </span>
                  ) : null}
                </div>
                <div className="text-sm font-bold text-neutral-950 dark:text-neutral-100">
                  {r.label}
                </div>
                <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-0.5 font-mono">
                  <div>Вакансий сейчас: <strong className="text-neutral-900 dark:text-neutral-100">{r.count}</strong> ({r.share_pct}%)</div>
                  <div>Джунам и стажёрам: <strong className="text-neutral-900 dark:text-neutral-100">{r.junior_count}</strong></div>
                  <div>Удалёнка: <strong className="text-neutral-900 dark:text-neutral-100">{r.remote_pct}%</strong></div>
                </div>
                {r.top_tags && r.top_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {r.top_tags.map((t) => (
                      <span
                        key={t}
                        className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <Link
                  href={`/jobs/${r.slug}`}
                  className="flex-1 text-center text-xs font-medium py-1.5 px-2.5 rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                >
                  Вакансии →
                </Link>
                <Link
                  href={`/salary/${r.slug}`}
                  className="text-xs font-medium py-1.5 px-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-900 dark:hover:border-neutral-400 transition-colors"
                >
                  Вилки
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sortable Ranking of All 17 IT Directions */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-950 dark:text-neutral-100">
              Сравнение всех 17 направлений IT
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Нажмите на направление для просмотра живых вакансий или перейдите сразу к вилкам и стажировкам.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SORT_OPTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setTableSort(s.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                  tableSort === s.id
                    ? "bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white"
                    : "bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-neutral-400"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-neutral-100 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-neutral-900/50">
          {sortedAll.map((r) => {
            const val =
              tableSort === "salary"
                ? r.median_rub || 0
                : tableSort === "junior"
                ? r.junior_count
                : tableSort === "remote"
                ? r.remote_pct
                : r.count;
            const pctWidth = Math.max(3, Math.round((val / maxVal) * 100));
            return (
              <div key={r.role} className="p-3.5 sm:px-5 sm:py-4 space-y-2 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Link
                      href={`/jobs/${r.slug}`}
                      className="text-sm font-semibold text-neutral-950 dark:text-neutral-100 hover:underline underline-offset-2"
                    >
                      {r.label}
                    </Link>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-neutral-500 dark:text-neutral-400">
                    <span>
                      <strong className="text-neutral-900 dark:text-neutral-100">{r.count}</strong> вак. ({r.share_pct}%)
                    </span>
                    {r.median_rub ? (
                      <Link href={`/salary/${r.slug}`} className="text-emerald-700 dark:text-emerald-400 hover:underline">
                        ~{Math.round(r.median_rub / 1000)}к ₽
                      </Link>
                    ) : null}
                    {r.junior_count > 0 && (
                      <Link href={`/?role=${r.role}&grade=entry`} className="hover:underline">
                        {r.junior_count} junior
                      </Link>
                    )}
                    {r.remote_pct > 0 && <span>{r.remote_pct}% удал.</span>}
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-neutral-900 dark:bg-emerald-500 transition-all"
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top In-Demand Skills with Glossary links */}
      {data.top_tags.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-950 dark:text-neutral-100">
              Топ востребованных навыков прямо сейчас
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Нажмите на технологию, чтобы открыть вакансии, или на «?», чтобы прочитать простое объяснение в словаре IT-терминов.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.top_tags.map((t) => {
              const gEntry = findGlossaryEntry(t.tag);
              return (
                <span
                  key={t.tag}
                  className="inline-flex items-center rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-mono overflow-hidden"
                >
                  <Link
                    href={`/?tag=${encodeURIComponent(t.tag)}`}
                    className="px-2.5 py-1.5 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    #{t.tag} <span className="text-neutral-400">{t.count}</span>
                  </Link>
                  {gEntry && (
                    <Link
                      href={`/glossary/${gEntry.slug}`}
                      title={`Что такое ${gEntry.term}?`}
                      className="px-2 py-1.5 border-l border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      ?
                    </Link>
                  )}
                </span>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
