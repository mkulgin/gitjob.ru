"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface WinStat {
  count: number;
  median_rub: number | null;
  top_roles: { slug: string; label: string; count: number }[];
}

type WinKey = "24h" | "7d" | "30d";

export default function FooterPulse() {
  const [win, setWin] = useState<WinKey>("24h");
  const [windows, setWindows] = useState<Record<WinKey, WinStat> | null>(null);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.windows) setWindows(d.windows);
      })
      .catch(() => {});
  }, []);

  const cur = windows?.[win];

  return (
    <div className="border-b border-neutral-200 pb-5 mb-6 min-h-[44px] flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1.5" role="group" aria-label="Период статистики">
        <span className="text-xs font-medium text-neutral-600 mr-1">Пульс рынка:</span>
        {(["24h", "7d", "30d"] as WinKey[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setWin(k)}
            className={`px-2.5 h-7 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
              win === k
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900"
            }`}
          >
            {k === "24h" ? "24ч" : k === "7d" ? "7д" : "30д"}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-neutral-700">
        {cur ? (
          <>
            <span>
              Новых: <strong className="text-neutral-950">{cur.count}</strong>
            </span>
            {cur.median_rub && (
              <span>
                Медиана: <strong className="font-mono text-neutral-950">{cur.median_rub.toLocaleString("ru-RU")} ₽</strong>
              </span>
            )}
            {cur.top_roles?.length > 0 && (
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="text-neutral-600">Топ:</span>
                {cur.top_roles.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/jobs/${r.slug}`}
                    className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-800 hover:bg-neutral-200 text-xs font-medium transition-colors"
                  >
                    {r.label} ({r.count})
                  </Link>
                ))}
              </span>
            )}
          </>
        ) : (
          <span className="text-neutral-500">Обновляем сводку рынка…</span>
        )}
      </div>
    </div>
  );
}
