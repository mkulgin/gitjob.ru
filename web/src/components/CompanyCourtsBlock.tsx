"use client";

import { useState } from "react";
import type { FnsCourtsSummary } from "@/components/TrustBadge";

interface CourtsResponse extends FnsCourtsSummary {
  inn?: string;
  legal_name?: string | null;
  available?: boolean;
  reason?: string;
  cached?: boolean;
}

function fmtRubCompact(val: number | undefined | null): string {
  if (!val || val <= 0) return "0 ₽";
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)} млрд ₽`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)} млн ₽`;
  if (val >= 1_000) return `${Math.round(val / 1_000)} тыс. ₽`;
  return `${Math.round(val)} ₽`;
}

function fmtDateRu(iso: string): string {
  if (!iso || iso.length < 10) return iso || "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export default function CompanyCourtsBlock({
  inn,
  initialCourts,
}: {
  inn: string;
  initialCourts?: FnsCourtsSummary | null;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CourtsResponse | null>(
    initialCourts ? { ...initialCourts, available: true, cached: true } : null
  );
  const [loaded, setLoaded] = useState(Boolean(initialCourts));
  const [failedReason, setFailedReason] = useState<string | null>(null);

  const loadCourts = async () => {
    if (loaded || loading) return;
    setLoading(true);
    setFailedReason(null);
    try {
      const res = await fetch(`/api/company/courts?inn=${encodeURIComponent(inn)}`);
      if (res.ok) {
        const d: CourtsResponse = await res.json();
        if (d.available) {
          setData(d);
        } else {
          setFailedReason(d.reason || "unavailable");
        }
      } else {
        setFailedReason("http_error");
      }
    } catch {
      setFailedReason("network_error");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) {
      loadCourts();
    }
  };

  const riskLevel = data?.risk_level || "low";
  const badgeCls =
    riskLevel === "high"
      ? "bg-rose-50 border-rose-200 text-rose-800"
      : riskLevel === "medium"
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : "bg-emerald-50 border-emerald-200 text-emerald-800";

  const shortBadgeText =
    !data
      ? null
      : data.bankruptcy_cases > 0
      ? "банкротство"
      : riskLevel === "high"
      ? "крупные иски"
      : riskLevel === "medium"
      ? "есть иски"
      : data.defendant_12m_count === 0
      ? "без исков за 12 мес"
      : "в норме";

  const recent = (data?.recent_cases || []).slice(0, 4);

  return (
    <div className="mt-2 pt-2 border-t border-neutral-200/80 text-xs">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex flex-wrap items-center gap-1.5 font-medium text-neutral-700 hover:text-black cursor-pointer select-none"
      >
        <span>⚖ Арбитражные суды (КАД)</span>
        {shortBadgeText && (
          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${badgeCls}`}>
            {shortBadgeText}
          </span>
        )}
        <span className="text-[10px] text-neutral-400">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="mt-2.5 rounded-lg border border-neutral-200 bg-white p-3 space-y-2.5">
          {loading ? (
            <div className="py-3 text-center text-xs text-neutral-500">
              Проверяем картотеку арбитражных дел (КАД)…
            </div>
          ) : !data ? (
            <div className="py-1.5 text-xs text-neutral-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                {failedReason === "daily_quota"
                  ? "Дневной лимит автопроверки КАД на сегодня исчерпан."
                  : "Не удалось загрузить сводку из КАД Арбитр."}
              </span>
              <a
                href="https://kad.arbitr.ru/"
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="underline decoration-dotted font-medium text-neutral-800 hover:text-black"
              >
                Открыть kad.arbitr.ru ↗
              </a>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${badgeCls}`}>
                  {data.risk_summary || "Данные КАД Арбитр"}
                </span>
                <span className="text-[10px] text-neutral-400">
                  Роль: ответчик · КАД Арбитр
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-md bg-neutral-50 border border-neutral-200/70 p-2 text-[11px]">
                <div>
                  <div className="text-neutral-500">За 12 мес.</div>
                  <div className="font-mono font-semibold text-neutral-900">
                    {data.defendant_12m_count} дел
                  </div>
                  {data.defendant_12m_sum_rub > 0 && (
                    <div className="text-[10px] text-neutral-500">
                      ~{fmtRubCompact(data.defendant_12m_sum_rub)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-neutral-500">Активные</div>
                  <div className="font-mono font-semibold text-neutral-900">
                    {data.active_count} дел
                  </div>
                  {data.active_sum_rub > 0 && (
                    <div className="text-[10px] text-neutral-500">
                      ~{fmtRubCompact(data.active_sum_rub)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-neutral-500">Всего в КАД</div>
                  <div className="font-mono font-semibold text-neutral-900">
                    {data.defendant_total}
                  </div>
                  {data.bankruptcy_cases > 0 && (
                    <div className="text-[10px] font-semibold text-rose-700">
                      Банкротство: {data.bankruptcy_cases}
                    </div>
                  )}
                </div>
              </div>

              {recent.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-neutral-500">
                    Последние дела в роли ответчика:
                  </div>
                  <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-md">
                    {recent.map((c) => (
                      <div key={`${c.number}-${c.date}`} className="px-2.5 py-2 space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {c.kad_url ? (
                              <a
                                href={c.kad_url}
                                target="_blank"
                                rel="nofollow noopener noreferrer"
                                className="font-mono font-semibold text-neutral-900 hover:underline underline-offset-2"
                              >
                                {c.number} ↗
                              </a>
                            ) : (
                              <span className="font-mono font-semibold text-neutral-900">{c.number}</span>
                            )}
                            <span className="text-[11px] text-neutral-500">{fmtDateRu(c.date)}</span>
                            {c.case_type === "Б" && (
                              <span className="px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
                                Банкротство
                              </span>
                            )}
                            {c.active && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 text-[10px] font-medium">
                                Активно
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] font-medium text-neutral-800">
                            {c.sum_rub > 0 ? fmtRubCompact(c.sum_rub) : "без суммы иска"}
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-500 leading-snug">
                          {c.court}
                          {c.outcome ? ` · ${c.outcome}` : ""}
                          {c.plaintiff ? ` · Истец: ${c.plaintiff}` : ""}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-emerald-800">
                  В картотеке арбитражных дел (КАД) исков к компании в роли ответчика не найдено.
                </div>
              )}

              <p className="text-[10px] text-neutral-400 leading-snug">
                Открытые данные КАД Арбитр. У крупных IT-компаний рабочие споры с контрагентами и пользователями - нормальная часть бизнеса.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
