"use client";

import { useEffect, useState } from "react";

const COMPARE_ROLES = [
  { id: "backend", label: "Backend" },
  { id: "frontend", label: "Frontend" },
  { id: "fullstack", label: "Fullstack" },
  { id: "devops", label: "DevOps / SRE" },
  { id: "qa", label: "QA" },
  { id: "data_ml", label: "Data / AI" },
  { id: "mobile", label: "Mobile" },
  { id: "product", label: "Product" },
  { id: "project", label: "Project" },
  { id: "1c", label: "1С" },
  { id: "analytics", label: "Аналитика" },
  { id: "security", label: "ИБ" },
  { id: "design", label: "Дизайн" },
];

interface RoleStat {
  count: number;
  p25: number | null;
  median: number | null;
  p75: number | null;
}

function fmtK(v: number | null | undefined): string {
  if (!v) return "нет данных";
  return `${Math.round(v / 1000)}к ₽`;
}

export default function RoleComparator() {
  const [roleA, setRoleA] = useState("backend");
  const [roleB, setRoleB] = useState("devops");
  const [statA, setStatA] = useState<RoleStat | null>(null);
  const [statB, setStatB] = useState<RoleStat | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/salary-calc?role=${encodeURIComponent(roleA)}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/salary-calc?role=${encodeURIComponent(roleB)}`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([a, b]) => {
        if (!active) return;
        const pick = (d: Record<string, unknown> | null): RoleStat | null => {
          if (!d) return null;
          const o = d as Record<string, number>;
          return {
            count: Number(o.with_salary_count || o.count || 0),
            p25: o.p25_rub ? Number(o.p25_rub) : null,
            median: o.median_rub ? Number(o.median_rub) : null,
            p75: o.p75_rub ? Number(o.p75_rub) : null,
          };
        };
        setStatA(pick(a));
        setStatB(pick(b));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [roleA, roleB]);

  const labelA = COMPARE_ROLES.find((r) => r.id === roleA)?.label || roleA;
  const labelB = COMPARE_ROLES.find((r) => r.id === roleB)?.label || roleB;
  const diff =
    statA?.median && statB?.median
      ? Math.round(((statA.median - statB.median) / statB.median) * 100)
      : null;

  const shareText = () => {
    const txt = `Зарплаты в IT на gitjob.ru: ${labelA} (медиана ${fmtK(statA?.median)}) vs ${labelB} (медиана ${fmtK(statB?.median)}) - https://gitjob.ru/salary`;
    navigator.clipboard?.writeText(txt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <section className="mt-8 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-neutral-950">⚔️ Сравнение двух направлений</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Реальные вилки за последние 30 дней по базе gitjob.ru
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={shareText}
            className="px-3 h-8 rounded-lg border border-neutral-300 text-xs font-medium text-neutral-800 hover:bg-neutral-50 cursor-pointer"
          >
            {copied ? "✓ Скопировано" : "Поделиться"}
          </button>
          <a
            href="/card/versus"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 h-8 inline-flex items-center rounded-lg bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800"
          >
            Карточка PNG ↗
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { val: roleA, set: setRoleA, stat: statA, id: "cmp-a", title: "Направление A" },
          { val: roleB, set: setRoleB, stat: statB, id: "cmp-b", title: "Направление B" },
        ].map((side) => (
          <div key={side.id} className="rounded-lg border border-neutral-200 bg-neutral-50/60 p-3.5 space-y-2">
            <label htmlFor={side.id} className="block text-[11px] font-medium text-neutral-500 uppercase tracking-wide">
              {side.title}
            </label>
            <select
              id={side.id}
              value={side.val}
              onChange={(e) => side.set(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-neutral-300 bg-white text-sm font-medium text-neutral-950"
            >
              {COMPARE_ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            {side.stat ? (
              <div className="pt-1 space-y-1 text-xs text-neutral-700">
                <div className="text-xl font-bold font-mono text-neutral-950">
                  {fmtK(side.stat.median)}
                </div>
                <div>Коридор 25%-75%: <strong>{fmtK(side.stat.p25)} - {fmtK(side.stat.p75)}</strong></div>
                <div className="text-neutral-500">Выборка: {side.stat.count} вилок</div>
              </div>
            ) : (
              <div className="text-xs text-neutral-400">Загрузка...</div>
            )}
          </div>
        ))}
      </div>

      {diff !== null && (
        <div className="text-xs text-neutral-700 rounded-lg bg-neutral-100/80 px-3.5 py-2">
          {diff === 0
            ? `Медианы ${labelA} и ${labelB} сейчас совпадают.`
            : diff > 0
            ? `Медиана ${labelA} сейчас выше ${labelB} на +${diff}%.`
            : `Медиана ${labelB} сейчас выше ${labelA} на +${Math.abs(diff)}%.`}
        </div>
      )}
    </section>
  );
}
