"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RoleComparator from "@/components/RoleComparator";
import { ROLES, formatSalary, formatWorkFormat } from "@/lib/api";

interface CalcResp {
  total_vacancies: number;
  with_salary_count: number;
  remote_pct: number;
  p25_rub: number | null;
  median_rub: number | null;
  p75_rub: number | null;
  top_vacancies: {
    id: number;
    title: string;
    company: string | null;
    work_format: string;
    location: string | null;
    salary_from: number | null;
    salary_to: number | null;
    salary_currency: string | null;
    rub_est: number;
  }[];
}

const GRADES = [
  { v: "", l: "Любой грейд" },
  { v: "junior", l: "Junior" },
  { v: "middle", l: "Middle" },
  { v: "senior", l: "Senior" },
  { v: "lead", l: "Lead" },
];

export default function SalaryCalcClient() {
  const [role, setRole] = useState("backend");
  const [grade, setGrade] = useState("middle");
  const [tags, setTags] = useState("");
  const [mySalary, setMySalary] = useState("");
  const [data, setData] = useState<CalcResp | null>(null);
  const [loading, setLoading] = useState(false);

  const load = (r: string, g: string, t: string) => {
    setLoading(true);
    const qs = new URLSearchParams({ role: r });
    if (g) qs.set("grade", g);
    if (t.trim()) qs.set("tags", t.trim());
    fetch(`/api/salary-calc?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => { if (d) setData(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(() => load(role, grade, tags), 200);
    return () => clearTimeout(timer);
  }, [role, grade, tags]);

  const fmt = (n: number | null) => (n ? `${Math.round(n / 1000).toLocaleString("ru-RU")}к ₽` : "—");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl border border-neutral-200 bg-neutral-50/60">
        <div>
          <label htmlFor="sc-role" className="block text-xs font-medium text-neutral-700 mb-1">Направление</label>
          <select
            id="sc-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            {ROLES.filter((x) => x.value).map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sc-grade" className="block text-xs font-medium text-neutral-700 mb-1">Уровень</label>
          <select
            id="sc-grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            {GRADES.map((g) => <option key={g.v || "any"} value={g.v}>{g.l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="sc-tags" className="block text-xs font-medium text-neutral-700 mb-1">Теги стека (до 3, через запятую)</label>
          <input
            id="sc-tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="python, go, react"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          />
        </div>
      </div>

      {loading && !data && <div className="text-sm text-neutral-600">Считаем вилки по живым вакансиям…</div>}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl border border-neutral-200 bg-white flex flex-col justify-between">
              <div className="text-xs text-neutral-600">25-й перцентиль (нижний рынок)</div>
              <div className="text-2xl font-mono font-bold text-neutral-900 mt-2">{fmt(data.p25_rub)}</div>
            </div>
            <div className="p-4 rounded-xl border-2 border-neutral-950 bg-white flex flex-col justify-between">
              <div className="text-xs font-medium text-neutral-700">Медиана рынка</div>
              <div className="text-2xl sm:text-3xl font-mono font-bold text-neutral-950 mt-2">{fmt(data.median_rub)}</div>
            </div>
            <div className="p-4 rounded-xl border border-neutral-200 bg-white flex flex-col justify-between">
              <div className="text-xs text-neutral-600">75-й перцентиль (верхний рынок)</div>
              <div className="text-2xl font-mono font-bold text-emerald-800 mt-2">{fmt(data.p75_rub)}</div>
            </div>
          </div>

          {/* Personal salary market percentile check */}
          {data.median_rub && data.p25_rub && data.p75_rub && (() => {
            const myVal = Number(mySalary.replace(/\D+/g, ""));
            const validMy = Number.isFinite(myVal) && myVal >= 20000 && myVal <= 10_000_000 ? myVal : 0;
            const roleLabel = ROLES.find((r) => r.value === role)?.label || role;
            const gradeLabel = GRADES.find((g) => g.v === grade)?.l || "";
            let pct = 50;
            let verdict = "";
            let tone = "text-[#1C1917]";
            let annualGap = 0;
            if (validMy > 0) {
              if (validMy <= data.p25_rub) {
                pct = Math.max(5, Math.round(25 * (validMy / data.p25_rub)));
                annualGap = (data.median_rub - validMy) * 12;
                verdict = `Ниже медианы на ${Math.round((data.median_rub - validMy) / 1000)}к ₽/мес (≈ ${Math.round(annualGap / 1000).toLocaleString("ru-RU")}к ₽/год)`;
                tone = "text-[#C2410C]";
              } else if (validMy <= data.median_rub) {
                pct = Math.round(25 + 25 * ((validMy - data.p25_rub) / Math.max(1, data.median_rub - data.p25_rub)));
                annualGap = (data.median_rub - validMy) * 12;
                verdict = annualGap > 60000
                  ? `Чуть ниже медианы на ${Math.round((data.median_rub - validMy) / 1000)}к ₽/мес (≈ ${Math.round(annualGap / 1000).toLocaleString("ru-RU")}к ₽/год)`
                  : "Точно в медиане рынка";
                tone = "text-[#9A3412]";
              } else if (validMy <= data.p75_rub) {
                pct = Math.round(50 + 25 * ((validMy - data.median_rub) / Math.max(1, data.p75_rub - data.median_rub)));
                verdict = `Выше медианы на +${Math.round((validMy - data.median_rub) / 1000)}к ₽/мес (топ-${100 - pct}% рынка)`;
                tone = "text-[#15803D]";
              } else {
                pct = Math.min(98, Math.round(75 + 20 * Math.min(1, (validMy - data.p75_rub) / Math.max(1, data.p75_rub * 0.5))));
                verdict = `Вы в топ-${100 - pct}% рынка 🚀 (+${Math.round((validMy - data.median_rub) / 1000)}к ₽ к медиане)`;
                tone = "text-[#15803D]";
              }
            }
            const shareTxt = validMy > 0
              ? `Проверил свою зарплату (${gradeLabel ? gradeLabel + " " : ""}${roleLabel}) по живым вакансиям на GitJob.ru: ${verdict}. Проверь свой перцентиль рынка:`
              : `Живые зарплатные вилки ${roleLabel} за 30 дней на GitJob.ru: медиана ${fmt(data.median_rub)}`;
            return (
              <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#1C1917]">В каком я % рынка?</div>
                    <div className="text-xs text-[#78716C]">Введите текущую зарплату в ₽/мес (локально, никуда не отправляется)</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={mySalary}
                      onChange={(e) => setMySalary(e.target.value)}
                      placeholder="Например, 220000"
                      aria-label="Ваша текущая зарплата в рублях"
                      className="w-40 h-9 px-3 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] font-mono text-sm text-[#1C1917] focus:outline-none focus:border-[#C2410C] focus:bg-white"
                    />
                    <span className="text-xs text-[#78716C]">₽/мес</span>
                  </div>
                </div>
                {validMy > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="relative h-2.5 rounded-full bg-[#F7F4EE] border border-[#E7E1D6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C2410C] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className={`text-sm font-bold ${tone}`}>{verdict}</div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={`https://t.me/share/url?url=${encodeURIComponent("https://gitjob.ru/salary")}&text=${encodeURIComponent(shareTxt)}`}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="inline-flex items-center h-8 px-3 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors"
                        >
                          Поделиться в TG ↗
                        </a>
                        <a
                          href={`/card/worth?role=${encodeURIComponent(roleLabel)}&grade=${encodeURIComponent(gradeLabel)}&pct=${pct}&med=${encodeURIComponent(fmt(data.median_rub))}&verdict=${encodeURIComponent(verdict.replace(" 🚀", ""))}`}
                          download="gitjob-salary-worth.png"
                          className="inline-flex items-center h-8 px-3 rounded-lg border border-[#D6CFC2] bg-white hover:border-[#1C1917] text-[#1C1917] text-xs font-medium transition-colors"
                        >
                          Карточка PNG ↓
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
            <span>
              Выборка: <strong className="text-neutral-950">{data.total_vacancies}</strong> вакансий за 30 дн. ({data.with_salary_count} с вилкой · {data.remote_pct}% удалёнка)
            </span>
            <Link
              href={`/?role=${encodeURIComponent(role)}${grade ? `&grade=${encodeURIComponent(grade)}` : ""}&with_salary=1`}
              className="px-3.5 py-2 rounded-lg bg-neutral-950 text-white font-medium hover:bg-neutral-800 transition-colors"
            >
              Показать все вакансии с вилкой →
            </Link>
          </div>

          {data.top_vacancies.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-base font-bold text-neutral-950">Вакансии выше медианы</h2>
              <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
                {data.top_vacancies.map((v) => (
                  <Link key={v.id} href={`/vacancy/${v.id}`} className="block p-4 hover:bg-neutral-50 transition-colors">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-neutral-950">{v.title}</span>
                      <span className="font-mono text-sm font-bold text-emerald-800">
                        {formatSalary(v as never) || `≈ ${Math.round(v.rub_est / 1000)}к ₽`}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-600 mt-0.5">
                      {[v.company, formatWorkFormat(v.work_format), v.location].filter(Boolean).join(" · ")}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      <RoleComparator />
    </div>
  );
}
