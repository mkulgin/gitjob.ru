"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { RUSSIA_PATHS, RUSSIA_VIEWBOX, projectRu } from "@/lib/russiaMapGeo";
import { ROLES, formatSalary, formatWorkFormat, timeAgo } from "@/lib/api";
import TrackedBotLink from "@/components/TrackedBotLink";

export interface MapVacancyCard {
  id: number;
  title: string;
  company: string | null;
  city?: string;
  lat?: number;
  lon?: number;
  salary_from: number | null;
  salary_to: number | null;
  salary_currency: string | null;
  work_format: string | null;
  role_category: string | null;
  published_at: string | null;
  source_kind?: string;
}

export interface MapCityItem {
  city: string;
  lat: number;
  lon: number;
  count: number;
  fresh_24h: number;
  fresh_2h: number;
  remote_count: number;
  direct_count: number;
  median_rub: number | null;
  top_roles: string[];
  recent: MapVacancyCard[];
}

export interface MapApiResponse {
  generated_at: string;
  totals: {
    total_ru: number;
    cities_count: number;
    fresh_24h: number;
    fresh_2h: number;
    median_rub: number | null;
  };
  cities: MapCityItem[];
  remote_ru: {
    count: number;
    fresh_24h: number;
    median_rub: number | null;
    recent: MapVacancyCard[];
  };
  live_feed: MapVacancyCard[];
}

const ROLE_LABELS: Record<string, string> = Object.fromEntries(ROLES.map((r) => [r.value, r.label]));

const QUICK_ROLES = [
  { value: "", label: "Все роли" },
  { value: "backend", label: "Backend" },
  { value: "frontend", label: "Frontend" },
  { value: "devops", label: "DevOps" },
  { value: "data_ml", label: "Data / AI" },
  { value: "qa", label: "QA" },
  { value: "mobile", label: "Mobile" },
  { value: "product", label: "Product" },
  { value: "1c", label: "1С" },
  { value: "design", label: "Дизайн" },
  { value: "analytics", label: "Аналитика" },
];

const ALWAYS_LABELED = new Set([
  "Москва",
  "Санкт-Петербург",
  "Новосибирск",
  "Екатеринбург",
  "Казань",
  "Краснодар",
  "Владивосток",
  "Калининград",
  "Красноярск",
  "Хабаровск",
]);

function buildCityBotUrl(city: string | null, role: string): string {
  const payload: Record<string, string> = {};
  if (city && city !== "__remote__") payload.c = city;
  if (city === "__remote__") {
    payload.cn = "RU";
    payload.f = "remote";
  }
  if (role) payload.r = role;
  if (Object.keys(payload).length === 0) return "https://t.me/gitjobru_bot?start=f_e30";
  try {
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    if (b64.length <= 60) return `https://t.me/gitjobru_bot?start=f_${b64}`;
  } catch {}
  return "https://t.me/gitjobru_bot?start=f_e30";
}

function formatMedK(val: number | null | undefined): string {
  if (!val) return "по запросу";
  return `${Math.round(val / 1000)}к ₽`;
}

export default function RussiaVacancyMap({ initialData }: { initialData: MapApiResponse }) {
  const [data, setData] = useState<MapApiResponse>(initialData);
  const [role, setRole] = useState("");
  const [withSalary, setWithSalary] = useState(false);
  const [hours, setHours] = useState<number>(0);
  const [zoomMode, setZoomMode] = useState<"all" | "west">("all");
  const [loading, setLoading] = useState(false);

  const [selectedCity, setSelectedCity] = useState<string>(initialData.cities[0]?.city || "__remote__");
  const [hoveredCity, setHoveredCity] = useState<MapCityItem | null>(null);
  const [radarRunning, setRadarRunning] = useState(true);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [newDelta, setNewDelta] = useState(0);
  const prevTopIdRef = useRef<number | null>(initialData.live_feed[0]?.id ?? null);

  const fetchMap = useCallback(async (r: string, ws: boolean, hrs: number, isAuto = false) => {
    if (!isAuto) setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (r) qs.set("role", r);
      if (ws) qs.set("with_salary", "true");
      if (hrs > 0) qs.set("hours", String(hrs));
      const res = await fetch(`/api/map${qs.toString() ? `?${qs.toString()}` : ""}`);
      if (!res.ok) return;
      const next: MapApiResponse = await res.json();
      if (isAuto && prevTopIdRef.current && next.live_feed.length > 0) {
        const idx = next.live_feed.findIndex((x) => x.id === prevTopIdRef.current);
        if (idx > 0) setNewDelta((d) => d + idx);
      }
      if (next.live_feed[0]?.id) prevTopIdRef.current = next.live_feed[0].id;
      setData(next);
      if (!isAuto) {
        setSpotlightIdx(0);
        if (next.cities.length > 0) {
          setSelectedCity((cur) =>
            cur === "__remote__" || next.cities.some((c) => c.city === cur) ? cur : next.cities[0].city
          );
        }
      }
    } catch {
      // ignore transient network glitches
    } finally {
      if (!isAuto) setLoading(false);
    }
  }, []);

  // Re-fetch when filters change (skip initial mount)
  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    fetchMap(role, withSalary, hours, false);
  }, [role, withSalary, hours, fetchMap]);

  // Gentle auto-refresh every 45s to catch newly published vacancies live
  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchMap(role, withSalary, hours, true);
      }
    }, 45000);
    return () => clearInterval(id);
  }, [role, withSalary, hours, fetchMap]);

  // Live Radar spotlight cycle every 5.5s when not hovering
  useEffect(() => {
    if (!radarRunning || hoveredCity || data.live_feed.length === 0) return;
    const id = setInterval(() => {
      setSpotlightIdx((i) => (i + 1) % Math.min(data.live_feed.length, 15));
    }, 5500);
    return () => clearInterval(id);
  }, [radarRunning, hoveredCity, data.live_feed.length]);

  const projectedCities = useMemo(() => {
    return data.cities.map((c) => {
      const [x, y] = projectRu(c.lat, c.lon);
      return { ...c, x, y };
    });
  }, [data.cities]);

  const spotlightItem = data.live_feed.length > 0 ? data.live_feed[spotlightIdx % data.live_feed.length] : null;
  const spotlightCoord = useMemo(() => {
    if (!spotlightItem || spotlightItem.lat == null || spotlightItem.lon == null) return null;
    const [x, y] = projectRu(spotlightItem.lat, spotlightItem.lon);
    return { x, y };
  }, [spotlightItem]);

  const viewBox = zoomMode === "west" ? "50 95 320 270" : RUSSIA_VIEWBOX;
  const [vbX, vbY, vbW, vbH] = viewBox.split(" ").map(Number);

  const selectedCityObj = useMemo(
    () => data.cities.find((c) => c.city === selectedCity) || null,
    [data.cities, selectedCity]
  );

  // Tooltip position in % relative to current viewBox
  const hoveredProj = useMemo(() => {
    if (!hoveredCity) return null;
    const [x, y] = projectRu(hoveredCity.lat, hoveredCity.lon);
    const leftPct = ((x - vbX) / vbW) * 100;
    const topPct = ((y - vbY) / vbH) * 100;
    return { leftPct, topPct };
  }, [hoveredCity, vbX, vbY, vbW, vbH]);

  const rScale = zoomMode === "west" ? 0.55 : 1.0;

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] text-neutral-500">Вакансий по РФ</div>
          <div className="text-xl font-bold font-mono text-neutral-950 mt-0.5">{data.totals.total_ru}</div>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] text-neutral-500">Городов на карте</div>
          <div className="text-xl font-bold font-mono text-neutral-950 mt-0.5">{data.totals.cities_count}</div>
        </div>
        <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/50 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-800">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Новых за 24ч</span>
          </div>
          <div className="text-xl font-bold font-mono text-emerald-950 mt-0.5">
            +{data.totals.fresh_24h}
            {data.totals.fresh_2h > 0 && (
              <span className="text-xs font-normal text-emerald-700 ml-1.5">({data.totals.fresh_2h} за 2ч)</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] text-neutral-500">Медиана по РФ</div>
          <div className="text-xl font-bold font-mono text-neutral-950 mt-0.5">
            {formatMedK(data.totals.median_rub)}
          </div>
        </div>
      </div>

      {/* Filters & controls */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {QUICK_ROLES.map((r) => (
            <button
              key={r.value || "all"}
              type="button"
              onClick={() => setRole(r.value)}
              className={`shrink-0 px-3 h-8 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                role === r.value
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900 hover:text-black"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWithSalary((v) => !v)}
              className={`px-2.5 h-8 rounded-lg border font-medium transition-colors cursor-pointer ${
                withSalary
                  ? "bg-emerald-900 text-white border-emerald-900"
                  : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900"
              }`}
            >
              💰 Только с вилкой
            </button>
            <button
              type="button"
              onClick={() => setHours((h) => (h === 24 ? 0 : 24))}
              className={`px-2.5 h-8 rounded-lg border font-medium transition-colors cursor-pointer ${
                hours === 24
                  ? "bg-amber-500 text-neutral-950 border-amber-500"
                  : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-900"
              }`}
            >
              ⚡ Только за 24ч
            </button>
            <button
              type="button"
              onClick={() => setSelectedCity("__remote__")}
              className={`px-2.5 h-8 rounded-lg border font-medium transition-colors cursor-pointer ${
                selectedCity === "__remote__"
                  ? "bg-sky-900 text-white border-sky-900"
                  : "bg-sky-50/70 text-sky-900 border-sky-200 hover:border-sky-500"
              }`}
            >
              🌐 Удалёнка по всей РФ ({data.remote_ru.count})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
              <button
                type="button"
                onClick={() => setZoomMode("all")}
                className={`px-2.5 h-7 rounded-md font-medium transition-colors cursor-pointer ${
                  zoomMode === "all" ? "bg-white text-neutral-950 shadow-2xs" : "text-neutral-600 hover:text-black"
                }`}
              >
                Вся РФ
              </button>
              <button
                type="button"
                onClick={() => setZoomMode("west")}
                className={`px-2.5 h-7 rounded-md font-medium transition-colors cursor-pointer ${
                  zoomMode === "west" ? "bg-white text-neutral-950 shadow-2xs" : "text-neutral-600 hover:text-black"
                }`}
              >
                Запад и Центр
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRadarRunning((v) => !v)}
              title={radarRunning ? "Поставить живой радар на паузу" : "Запустить живой радар"}
              className="px-2.5 h-8 rounded-lg border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-900 font-medium cursor-pointer"
            >
              {radarRunning ? "⏸ Радар" : "▶ Радар"}
            </button>
          </div>
        </div>
      </div>

      {/* Main interactive map stage */}
      <div className="relative rounded-2xl border border-neutral-200 bg-gradient-to-b from-slate-50 via-white to-slate-50/80 overflow-hidden shadow-xs">
        {/* Top-left legend & live indicator */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200/90 bg-white/90 backdrop-blur px-3 py-1 text-[11px] font-medium text-neutral-800 shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>{loading ? "Обновляю карту…" : "Live-карта РФ · автообновление"}</span>
            {newDelta > 0 && (
              <span className="ml-1 rounded-full bg-emerald-600 text-white px-1.5 py-0.2 text-[10px] font-bold">
                +{newDelta} новых
              </span>
            )}
          </div>
        </div>

        {/* Bottom-left legend */}
        <div className="hidden sm:flex absolute bottom-3 left-3 z-10 items-center gap-3 rounded-lg border border-neutral-200/80 bg-white/85 backdrop-blur px-2.5 py-1.5 text-[11px] text-neutral-600 pointer-events-none">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
            За 2 часа
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            За 24 часа
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
            Активные
          </span>
        </div>

        {/* SVG Russia Map */}
        <svg
          viewBox={viewBox}
          role="img"
          aria-label="Интерактивная карта IT-вакансий России"
          className="w-full h-auto block select-none transition-all duration-500"
          style={{ minHeight: "260px", maxHeight: "540px" }}
          onMouseLeave={() => setHoveredCity(null)}
        >
          <defs>
            <radialGradient id="mapGlow" cx="35%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>
            <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#94a3b8" strokeOpacity="0.14" strokeWidth="0.7" />
            </pattern>
          </defs>

          <rect x={vbX} y={vbY} width={vbW} height={vbH} fill="url(#mapGrid)" />
          <rect x={vbX} y={vbY} width={vbW} height={vbH} fill="url(#mapGlow)" />

          {/* Russia geographic silhouette (Natural Earth 50m, Albers Conic) */}
          <g className="transition-colors" pointerEvents="none">
            {RUSSIA_PATHS.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="#e2e8f0"
                fillOpacity="0.78"
                stroke="#94a3b8"
                strokeWidth={0.85 * rScale}
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Live Spotlight Radar Pulse */}
          {spotlightCoord && radarRunning && !hoveredCity && (
            <g pointerEvents="none">
              <circle
                cx={spotlightCoord.x}
                cy={spotlightCoord.y}
                r={14 * rScale}
                fill="none"
                stroke="#10b981"
                strokeWidth={1.6 * rScale}
                strokeOpacity="0.75"
              >
                <animate attributeName="r" from={String(5 * rScale)} to={String(28 * rScale)} dur="2.2s" repeatCount="indefinite" />
                <animate attributeName="stroke-opacity" from="0.85" to="0" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle
                cx={spotlightCoord.x}
                cy={spotlightCoord.y}
                r={10 * rScale}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={1.2 * rScale}
                strokeOpacity="0.6"
              >
                <animate attributeName="r" from={String(4 * rScale)} to={String(20 * rScale)} dur="2.2s" begin="0.7s" repeatCount="indefinite" />
                <animate attributeName="stroke-opacity" from="0.7" to="0" dur="2.2s" begin="0.7s" repeatCount="indefinite" />
              </circle>
            </g>
          )}

          {/* City markers */}
          {projectedCities.map((c) => {
            const baseR = (4.2 + Math.log10(c.count + 1) * 5.0) * rScale;
            const isSelected = selectedCity === c.city;
            const isHovered = hoveredCity?.city === c.city;
            const isHot = c.fresh_2h > 0;
            const isFresh = c.fresh_24h > 0;
            const fill = isHot ? "#10b981" : isFresh ? "#f59e0b" : "#475569";
            const showLabel =
              isSelected ||
              isHovered ||
              ALWAYS_LABELED.has(c.city) ||
              (zoomMode === "west" && c.count >= 3);

            return (
              <g
                key={c.city}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredCity(c)}
                onFocus={() => setHoveredCity(c)}
                onClick={() => setSelectedCity(c.city)}
              >
                {/* Invisible hit target for effortless mobile/desktop clicking */}
                <circle cx={c.x} cy={c.y} r={Math.max(baseR + 4 * rScale, 10 * rScale)} fill="transparent" />

                {/* Subtle pulse ring for 2h fresh cities */}
                {isHot && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={baseR + 4 * rScale}
                    fill="#10b981"
                    fillOpacity="0.18"
                  >
                    <animate attributeName="r" values={`${baseR};${baseR + 7 * rScale};${baseR}`} dur="2.8s" repeatCount="indefinite" />
                    <animate attributeName="fill-opacity" values="0.26;0.04;0.26" dur="2.8s" repeatCount="indefinite" />
                  </circle>
                )}

                {/* Selection ring */}
                {(isSelected || isHovered) && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={baseR + 3.2 * rScale}
                    fill="none"
                    stroke="#0a0a0a"
                    strokeWidth={1.6 * rScale}
                  />
                )}

                {/* Main city bubble */}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? baseR * 1.15 : baseR}
                  fill={fill}
                  fillOpacity={isSelected || isHovered ? 0.96 : 0.85}
                  stroke="#ffffff"
                  strokeWidth={1.3 * rScale}
                />

                {/* Count inside large bubbles */}
                {c.count >= 12 && (
                  <text
                    x={c.x}
                    y={c.y + 3 * rScale}
                    textAnchor="middle"
                    fontSize={8.5 * rScale}
                    fontWeight="700"
                    fill="#ffffff"
                    pointerEvents="none"
                  >
                    {c.count}
                  </text>
                )}

                {/* City name label */}
                {showLabel && (
                  <text
                    x={c.x + baseR + 6 * rScale}
                    y={c.y + 3 * rScale}
                    fontSize={(isSelected || isHovered ? 10.5 : 9) * rScale}
                    fontWeight={isSelected || isHovered ? "700" : "600"}
                    fill="#0f172a"
                    stroke="#ffffff"
                    strokeWidth={2.4 * rScale}
                    paintOrder="stroke"
                    pointerEvents="none"
                  >
                    {c.city}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Smart hover tooltip */}
        {hoveredCity && hoveredProj && (
          <div
            className="hidden sm:block absolute z-20 w-72 pointer-events-none rounded-xl border border-neutral-200 bg-white/95 backdrop-blur-md p-3 shadow-lg text-xs text-neutral-800 transition-opacity"
            style={{
              left: `${Math.min(Math.max(hoveredProj.leftPct, 16), 72)}%`,
              top: `${Math.min(Math.max(hoveredProj.topPct, 14), 76)}%`,
              transform: `${hoveredProj.leftPct > 55 ? "translateX(-108%)" : "translateX(14px)"} ${
                hoveredProj.topPct > 55 ? "translateY(-95%)" : "translateY(-15%)"
              }`,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-neutral-100">
              <span className="font-bold text-sm text-neutral-950">{hoveredCity.city}</span>
              <span className="font-mono font-bold text-neutral-900">{hoveredCity.count} вак.</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] text-neutral-600">
              {hoveredCity.fresh_24h > 0 && (
                <span className="font-semibold text-emerald-700">+{hoveredCity.fresh_24h} за 24ч</span>
              )}
              <span>Медиана: <strong className="text-neutral-900">{formatMedK(hoveredCity.median_rub)}</strong></span>
              {hoveredCity.remote_count > 0 && <span>Удалённо: {hoveredCity.remote_count}</span>}
            </div>
            {hoveredCity.top_roles.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {hoveredCity.top_roles.map((r) => (
                  <span key={r} className="px-1.5 py-0.5 rounded bg-neutral-100 text-[10px] font-medium text-neutral-700">
                    {ROLE_LABELS[r] || r}
                  </span>
                ))}
              </div>
            )}
            {hoveredCity.recent.length > 0 && (
              <div className="mt-2 pt-2 border-t border-neutral-100 space-y-1">
                {hoveredCity.recent.slice(0, 2).map((v) => {
                  const sal = formatSalary(v as never);
                  return (
                    <div key={v.id} className="truncate text-[11px]">
                      <span className="font-medium text-neutral-900">{v.title}</span>
                      {sal && <span className="text-emerald-700 font-mono ml-1">· {sal}</span>}
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-2 text-[10px] text-neutral-400">Кликните по городу, чтобы открыть вакансии</div>
          </div>
        )}

        {/* Live Radar Spotlight Floating Card (bottom-right) */}
        {spotlightItem && (
          <Link
            href={`/vacancy/${spotlightItem.id}`}
            className="block sm:absolute sm:bottom-3 sm:right-3 z-10 m-2.5 sm:m-0 sm:w-80 rounded-xl border border-neutral-200/90 bg-white/95 backdrop-blur-md px-3 py-2.5 shadow-sm hover:border-neutral-900 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-emerald-700">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                На радаре · {spotlightItem.city}
              </span>
              <span suppressHydrationWarning className="text-neutral-400 normal-case">
                {spotlightItem.published_at ? timeAgo(spotlightItem.published_at) : ""}
              </span>
            </div>
            <div className="mt-1 text-xs font-bold text-neutral-950 truncate">{spotlightItem.title}</div>
            <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-neutral-600">
              <span className="truncate">{spotlightItem.company || "Прямой найм"}</span>
              {formatSalary(spotlightItem as never) && (
                <span className="shrink-0 font-mono font-semibold text-emerald-800">
                  {formatSalary(spotlightItem as never)}
                </span>
              )}
            </div>
          </Link>
        )}
      </div>

      {/* Two-column detail panels: Selected City + Live Appearance Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Selected City or Remote RU */}
        <section className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 space-y-4">
          {selectedCity === "__remote__" ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-neutral-100">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-sky-700">Вся Россия</div>
                  <h2 className="text-lg font-bold text-neutral-950 mt-0.5">
                    Удалённые вакансии по всей РФ ({data.remote_ru.count})
                  </h2>
                  <p className="text-xs text-neutral-600 mt-0.5">
                    Медиана: <strong className="text-neutral-900">{formatMedK(data.remote_ru.median_rub)}</strong>
                    {data.remote_ru.fresh_24h > 0 && ` · +${data.remote_ru.fresh_24h} за 24ч`}
                  </p>
                </div>
                <TrackedBotLink
                  href={buildCityBotUrl("__remote__", role)}
                  trackLabel="map_remote_ru_tg"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
                >
                  🔔 Ловить в TG →
                </TrackedBotLink>
              </div>
              <div className="divide-y divide-neutral-100">
                {data.remote_ru.recent.map((v) => {
                  const sal = formatSalary(v as never);
                  return (
                    <Link
                      key={v.id}
                      href={`/vacancy/${v.id}`}
                      className="block py-2.5 hover:bg-neutral-50 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-neutral-950">{v.title}</span>
                        {sal && <span className="shrink-0 text-xs font-mono font-semibold text-emerald-800">{sal}</span>}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 mt-0.5">
                        <span>{v.company || "Прямой найм"} · Удалённо</span>
                        <span suppressHydrationWarning>{v.published_at ? timeAgo(v.published_at) : ""}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <Link
                href={`/?country=RU&format=remote${role ? `&role=${encodeURIComponent(role)}` : ""}`}
                className="inline-flex items-center text-xs font-semibold text-neutral-950 hover:underline underline-offset-4"
              >
                Смотреть все {data.remote_ru.count} удалённых вакансий по РФ →
              </Link>
            </>
          ) : selectedCityObj ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-neutral-100">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">Выбранный город</div>
                  <h2 className="text-lg font-bold text-neutral-950 mt-0.5">
                    {selectedCityObj.city}{" "}
                    <span className="text-neutral-500 font-mono text-base font-semibold">({selectedCityObj.count})</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 mt-1">
                    <span>Медиана: <strong className="text-neutral-950">{formatMedK(selectedCityObj.median_rub)}</strong></span>
                    {selectedCityObj.fresh_24h > 0 && (
                      <span className="text-emerald-700 font-semibold">+{selectedCityObj.fresh_24h} за 24ч</span>
                    )}
                    {selectedCityObj.direct_count > 0 && (
                      <span>Прямых сайтов: {selectedCityObj.direct_count}</span>
                    )}
                  </div>
                </div>
                <TrackedBotLink
                  href={buildCityBotUrl(selectedCityObj.city, role)}
                  trackLabel={`map_city_tg:${selectedCityObj.city}`}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
                >
                  🔔 Ловить {selectedCityObj.city} в TG →
                </TrackedBotLink>
              </div>

              <div className="divide-y divide-neutral-100">
                {selectedCityObj.recent.map((v) => {
                  const sal = formatSalary(v as never);
                  const wf = v.work_format ? formatWorkFormat(v.work_format) : "";
                  return (
                    <Link
                      key={v.id}
                      href={`/vacancy/${v.id}`}
                      className="block py-2.5 hover:bg-neutral-50 -mx-2 px-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-neutral-950">{v.title}</span>
                        {sal && <span className="shrink-0 text-xs font-mono font-semibold text-emerald-800">{sal}</span>}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 mt-0.5">
                        <span className="truncate">{[v.company || "Прямой найм", wf].filter(Boolean).join(" · ")}</span>
                        <span suppressHydrationWarning className="shrink-0">{v.published_at ? timeAgo(v.published_at) : ""}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link
                  href={`/?city=${encodeURIComponent(selectedCityObj.city)}${role ? `&role=${encodeURIComponent(role)}` : ""}`}
                  className="inline-flex items-center text-xs font-semibold text-neutral-950 hover:underline underline-offset-4"
                >
                  Открыть все {selectedCityObj.count} вакансий ({selectedCityObj.city}) →
                </Link>
                <div className="flex flex-wrap gap-1">
                  {selectedCityObj.top_roles.map((r) => (
                    <span key={r} className="px-2 py-0.5 rounded bg-neutral-100 text-[11px] text-neutral-700">
                      {ROLE_LABELS[r] || r}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-neutral-500 py-6 text-center">
              По выбранным фильтрам вакансий в городах не найдено. Попробуйте сбросить фильтр.
            </div>
          )}
        </section>

        {/* Right: Live Feed of latest appearances across Russia */}
        <section className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-neutral-100">
            <h2 className="text-sm font-bold text-neutral-950 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Только что на карте
            </h2>
            <span className="text-[11px] text-neutral-400 font-mono">Live</span>
          </div>
          <div className="divide-y divide-neutral-100 max-h-[340px] overflow-y-auto pr-1">
            {data.live_feed.slice(0, 12).map((item, idx) => {
              const isSpot = spotlightItem?.id === item.id;
              const sal = formatSalary(item as never);
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className={`py-2 px-2 -mx-2 rounded-lg transition-colors ${isSpot ? "bg-emerald-50/70" : "hover:bg-neutral-50"}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        if (item.city) setSelectedCity(item.city);
                        setSpotlightIdx(idx);
                      }}
                      className="font-semibold text-emerald-800 hover:underline cursor-pointer"
                    >
                      📍 {item.city}
                    </button>
                    <span suppressHydrationWarning className="text-neutral-400">
                      {item.published_at ? timeAgo(item.published_at) : ""}
                    </span>
                  </div>
                  <Link href={`/vacancy/${item.id}`} className="block mt-0.5">
                    <div className="text-xs font-semibold text-neutral-950 hover:underline line-clamp-1">{item.title}</div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                      <span className="truncate">{item.company || "Прямой найм"}</span>
                      {sal && <span className="shrink-0 font-mono font-semibold text-neutral-800">{sal}</span>}
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Top Russian IT cities rating table */}
      {data.cities.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-950">Топ IT-городов России прямо сейчас</h2>
            <span className="text-xs text-neutral-500">Кликните по городу, чтобы подсветить на карте</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 text-neutral-500 border-b border-neutral-100">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Город</th>
                  <th className="py-2.5 px-3 font-medium text-right">Вакансий</th>
                  <th className="py-2.5 px-3 font-medium text-right">За 24ч</th>
                  <th className="py-2.5 px-3 font-medium text-right">Медиана</th>
                  <th className="py-2.5 px-4 font-medium text-right hidden sm:table-cell">Прямых сайтов</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {data.cities.slice(0, 15).map((c) => (
                  <tr
                    key={c.city}
                    onClick={() => setSelectedCity(c.city)}
                    className={`cursor-pointer transition-colors ${
                      selectedCity === c.city ? "bg-amber-50/70 font-semibold" : "hover:bg-neutral-50"
                    }`}
                  >
                    <td className="py-2.5 px-4 text-neutral-950 flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          c.fresh_2h > 0 ? "bg-emerald-500" : c.fresh_24h > 0 ? "bg-amber-500" : "bg-slate-400"
                        }`}
                      />
                      <span>{c.city}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-neutral-900">{c.count}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                      {c.fresh_24h > 0 ? `+${c.fresh_24h}` : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-neutral-800">{formatMedK(c.median_rub)}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-neutral-600 hidden sm:table-cell">
                      {c.direct_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
