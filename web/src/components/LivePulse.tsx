"use client";

import { useEffect, useRef, useState } from "react";
import { SOUND_KEY, playSoftPing } from "@/components/SoundBell";
import HeaderRunner from "@/components/HeaderRunner";
import { uxTrack } from "@/lib/uxTrack";

interface NextVacancyEta {
  status: "processing" | "soon" | "imminent" | "waiting" | "quiet";
  short_label: string;
  detail_label: string;
  eta_min: number;
  p50_min: number;
  p75_min: number;
  age_min: number;
  sample_size: number;
  window_days: number;
  day_type: "weekday" | "weekend";
  slot: string;
  slot_label: string;
}

interface StatsData {
  active_vacancies: number;
  latest_vacancy_id?: number;
  active_sources: number;
  last_published_at: string | null;
  last_created_at?: string | null;
  last_scan_at: string | null;
  pending_posts: number;
  scan_interval_sec: number;
  checked_24h?: number;
  filtered_out_24h?: number;
  published_24h?: number;
  next_vacancy?: NextVacancyEta | null;
}

function formatUpdatedAgo(iso: string | null): string {
  if (!iso) return "только что";
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "только что";
  if (mins < 60) return `${mins} мин назад`;
  const hrs = Math.floor(mins / 60);
  return `${hrs} ч назад`;
}

export default function LivePulse() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [expanded, setExpanded] = useState(false);
  const prevPubRef = useRef<string | null>(null);
  const prevCntRef = useRef<number | null>(null);
  const prevIdRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    let lastFetchAt = 0;
    const load = (force = false) => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const now = Date.now();
      if (!force && now - lastFetchAt < 5000) return;
      lastFetchAt = now;
      fetch("/api/stats", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: StatsData | null) => {
          if (!active || !d) return;
          const hasNewId =
            prevIdRef.current !== null &&
            typeof d.latest_vacancy_id === "number" &&
            d.latest_vacancy_id > prevIdRef.current;
          const hasNewPub =
            Boolean(prevPubRef.current && d.last_published_at && d.last_published_at !== prevPubRef.current);
          const hasMoreCount =
            prevCntRef.current !== null && d.active_vacancies > prevCntRef.current;

          if (hasNewId || hasNewPub || hasMoreCount) {
            try {
              if (localStorage.getItem(SOUND_KEY) === "1") {
                playSoftPing();
              }
              window.dispatchEvent(new CustomEvent("gitjob:play-sound"));
              window.dispatchEvent(new CustomEvent("gitjob:new-vacancies", { detail: d }));
            } catch {}
          }
          prevPubRef.current = d.last_published_at;
          prevCntRef.current = d.active_vacancies;
          if (typeof d.latest_vacancy_id === "number") prevIdRef.current = d.latest_vacancy_id;
          setStats(d);
        })
        .catch(() => {});
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        load(false);
      }
    };
    load(true);
    const id = setInterval(() => load(false), 20000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const updatedText = stats ? formatUpdatedAgo(stats.last_scan_at || stats.last_published_at) : "онлайн";
  const eta = stats?.next_vacancy;

  return (
    <div className="relative">
      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
        <button
          type="button"
          onClick={() => setExpanded((v) => { if (!v) uxTrack("pulse_expand"); return !v; })}
          aria-expanded={expanded}
          className="inline-flex items-center gap-2 text-xs text-neutral-600 hover:text-neutral-950 min-h-[28px] sm:min-h-0 py-1 cursor-pointer transition-colors sm:shrink-0 self-start sm:self-auto max-w-full min-w-0"
          title={eta?.detail_label || "Показать статистику сбора за 24 часа"}
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
          </span>
          <span suppressHydrationWarning className="truncate">
            <span className="hidden sm:inline">Обновлено </span>
            {updatedText}
            {stats ? (
              <span className="hidden sm:inline"> · {stats.active_sources} источников</span>
            ) : null}
            {eta?.short_label ? (
              <span className="text-neutral-900 font-medium"> · {eta.short_label}</span>
            ) : stats && stats.pending_posts > 0 ? (
              ` · обрабатываем ${stats.pending_posts}`
            ) : null}
          </span>
          <span className="text-neutral-400 shrink-0" aria-hidden="true">{expanded ? "▴" : "▾"}</span>
        </button>
        <HeaderRunner />
      </div>

      {expanded && stats && (
        <div className="mt-1.5 mb-1 flex flex-col gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 bg-neutral-50 text-xs text-neutral-700 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Источников: <strong className="text-neutral-950">{stats.active_sources}</strong></span>
            <span>В ленте: <strong className="text-neutral-950">{stats.active_vacancies}</strong></span>
            {stats.checked_24h != null && <span>За 24ч проверено: <strong>{stats.checked_24h}</strong></span>}
            {stats.filtered_out_24h != null && <span>Отсеяно дублей и шума: <strong>{stats.filtered_out_24h}</strong></span>}
            {stats.published_24h != null && <span>Добавлено за 24ч: <strong className="text-emerald-700">+{stats.published_24h}</strong></span>}
          </div>
          {eta && (
            <div className="pt-1.5 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-neutral-600">
              <span>
                {eta.detail_label}
                {eta.age_min === 0
                  ? " Свежая вышла только что."
                  : ` Последняя добавлена ${eta.age_min} мин назад.`}
              </span>
              <a
                href="https://t.me/gitjobru_bot"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 hover:text-emerald-900 font-medium whitespace-nowrap underline underline-offset-2"
              >
                Мгновенные алерты в @gitjobru_bot ↗
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
