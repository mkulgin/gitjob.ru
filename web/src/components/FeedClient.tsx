"use client";

import { CountryFlag, AbroadBadge, getCountryLabel } from "./CountryFlag";
import PersonalRadar, { RadarProfile, computeRadarMatch } from "@/components/PersonalRadar";
import VacancyPrepCard from "@/components/VacancyPrepCard";
import CountrySelect from "./CountrySelect";

import { Fragment, useEffect, useState, useCallback, useRef } from "react";
import { FEED_PROMOS, type FeedPromoItem } from "@/lib/feedPromos";
import { useRouter } from "next/navigation";
import { SOUND_KEY, playSoftPing } from "@/components/SoundBell";
import ExternalFavicon from "@/components/ExternalFavicon";
import TrustBadge, { CompanyInfoData } from "@/components/TrustBadge";
import VacancyMatchDraft from "@/components/VacancyMatchDraft";
import VacancyFitQuiz from "@/components/VacancyFitQuiz";
import VacancyTrustPassport from "@/components/VacancyTrustPassport";
import StructuredDetails from "@/components/StructuredDetails";
import GlossaryText from "@/components/GlossaryText";
import SmartSearchInput from "@/components/SmartSearchInput";
import { uxTrack } from "@/lib/uxTrack";
import CompanyHistoryBlock from "@/components/CompanyHistoryBlock";
import VacancyLocationMap from "@/components/VacancyLocationMap";
import ApplyTrackerRow, { APPLIED_META_KEY, type ApplyMeta } from "@/components/ApplyTrackerRow";
import CompareModal, { CompareBar } from "@/components/CompareModal";
import {
  Vacancy,
  ROLES,
  FORMATS,
  CURRENCY_TO_RUB,
  formatSalary,
  formatWorkFormat,
  CONTRACT_TYPE_OPTIONS,
  formatContractBadge,
  formatContractLabel,
  isForeignVacancy,
  foreignCountryLabel,
  getVacancyGeoKind,
  safeExternalUrl,
  timeAgo,
  formatSourcePublishedLabel,
} from "@/lib/api";

const COOKIE_KEY = "gitjob_filters";
const FILTERS_STORAGE_KEY = "gitjob_saved_filters";
const FILTERS_COLLAPSED_KEY = "gitjob_filters_collapsed";
const SAVED_KEY = "gitjob_saved_ids";
const SEEN_KEY = "gitjob_seen_ids";
const HIDDEN_KEY = "gitjob_hidden_ids";
const APPLIED_KEY = "gitjob_applied_map";
const CITY_KEY = "gitjob_city";
const LAST_VISIT_KEY = "gitjob_last_visit_at";
const RECENT_SEARCHES_KEY = "gitjob_recent_searches";

function fallbackSourceLabel(v: Vacancy): string {
  const u = (v.source_url || "").trim();
  const tgMatch = u.match(/t\.me\/(?:s\/)?([A-Za-z0-9_]{3,})/);
  if (tgMatch && tgMatch[1] && tgMatch[1].toLowerCase() !== "c") {
    return `TG @${tgMatch[1]}`;
  }
  if (v.source_kind === "career_site") {
    try {
      const host = new URL(u).hostname.replace(/^www\./, "");
      if (host) return host;
    } catch {}
    return "Сайт компании";
  }
  return "Telegram-канал";
}
const CITIES = ["Москва", "Санкт-Петербург", "Екатеринбург", "Казань", "Новосибирск", "Нижний Новгород", "Минск", "Алматы", "Ташкент"];

interface Props {
  initialItems: Vacancy[];
  initialTotal: number;
  initialCorrectedQuery?: string | null;
  fixedHub?: boolean;
  initialParams?: Record<string, string>;
}




const GRADES: { value: string; label: string }[] = [
  { value: "", label: "Любой уровень" },
  { value: "entry", label: "Джунам и стажёрам" },
  { value: "intern", label: "Стажёр" },
  { value: "junior", label: "Junior" },
  { value: "middle", label: "Middle" },
  { value: "senior", label: "Senior" },
  { value: "lead", label: "Lead" },
];

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(d, now)) return "Сегодня";
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  if (sameDay(d, yest)) return "Вчера";
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

function timeFreshClass(iso: string): { cls: string; hot: boolean } {
  const mins = (Date.now() - new Date(iso).getTime()) / 60000;
  if (mins < 30) return { cls: "text-emerald-600 font-semibold", hot: true };
  if (mins < 180) return { cls: "text-amber-800 font-medium", hot: false };
  if (mins < 1440) return { cls: "text-neutral-700", hot: false };
  return { cls: "text-neutral-600", hot: false };
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-black">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function formatRubHint(v: Vacancy): string | null {
  if (!v.salary_from && !v.salary_to) return null;
  const code = (v.salary_currency || "").toUpperCase();
  if (!code || code === "RUB") return null;
  const rate = CURRENCY_TO_RUB[code];
  if (!rate) return null;
  const toK = (n: number) => `${Math.max(1, Math.round((n * rate) / 1000))}к`;
  if (v.salary_from && v.salary_to) return `≈ ${toK(v.salary_from)}–${toK(v.salary_to)} ₽`;
  return `≈ ${toK(v.salary_from || v.salary_to!)} ₽`;
}

function salaryTier(v: Vacancy, medianRub: number | null): "top" | "high" | "normal" {
  const top = v.salary_to || v.salary_from;
  if (!top) return "normal";
  const code = (v.salary_currency || "RUB").toUpperCase();
  const rate = CURRENCY_TO_RUB[code];
  if (!rate) return "normal";
  const rub = top * rate;
  const base = medianRub || 200000;
  if (rub >= Math.max(400000, base * 1.6)) return "top";
  if (rub >= base * 1.15) return "high";
  return "normal";
}

function highlightQuery(text: string, query: string): React.ReactNode {
  const raw = query.trim();
  if (raw.length < 2) return text;
  const tokens = Array.from(
    new Set(
      raw
        .split(/[\s,;/]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return text;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${tokens.map(esc).join("|")})`, "gi");
  const lowerSet = new Set(tokens.map((t) => t.toLowerCase()));
  const parts = text.split(re);
  if (parts.length === 1) return text;
  return parts.map((p, i) =>
    lowerSet.has(p.toLowerCase()) ? (
      <mark key={i} className="search-mark">{p}</mark>
    ) : (
      p
    )
  );
}

// isForeignVacancy imported from @/lib/api


function buildTgSubscribeUrl(flt: Record<string, string | boolean>): string {
  const clean: Record<string, string | boolean> = {};
  for (const [k, v] of Object.entries(flt)) {
    if (v) clean[k] = v;
  }
  if (Object.keys(clean).length === 0) {
    return "https://t.me/gitjobru_bot?start=f_e30";
  }
  try {
    const json = JSON.stringify(clean);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const b64 = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (b64.length <= 60) return `https://t.me/gitjobru_bot?start=f_${b64}`;
  } catch {}
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(clean)) {
    qs.set(k, v === true ? "1" : String(v));
  }
  return `/api/bot/subscribe?${qs.toString()}`;
}

function trackApplyClick(vacancyId: number, action: string) {
  try {
    const utm = sessionStorage.getItem("gitjob_utm_source") || "direct";
    fetch("/api/track/click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vacancy_id: vacancyId, action, utm_source: utm }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function PromoIcon({ kind }: { kind: FeedPromoItem["icon"] }) {
  switch (kind) {
    case "telegram":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M21.9 4.6c.2-.9-.6-1.6-1.5-1.3L2.7 10.1c-.9.3-.9 1.6.1 1.9l4.5 1.4 1.7 5.4c.2.7 1.1.9 1.6.4l2.5-2.4 4.7 3.5c.7.5 1.7.1 1.9-.7l2.2-15zM9.4 12.8l8.4-5.3c.2-.1.4.1.2.3l-6.9 6.3-.3 3.1-1.4-4.4z" />
        </svg>
      );
    case "ai":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
          <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
        </svg>
      );
    case "radar":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" />
          <path d="M11 8v3l2 2" />
        </svg>
      );
    case "shield":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
          <path d="M9.5 12l1.8 1.8 3.5-3.8" />
        </svg>
      );
    case "data":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
          <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
        </svg>
      );
    case "clicks":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4l7.2 16 2.6-6.2L20 11.2 4 4z" />
          <path d="M14.5 14.5L20 20" />
        </svg>
      );
    case "code":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
  }
}

export default function FeedClient({ initialItems, initialTotal, initialCorrectedQuery = null, fixedHub = false, initialParams = {} }: Props) {
  const router = useRouter();
  const hasInitialParams = Object.keys(initialParams).length > 0;
  const feedUrlRef = useRef<string>("/");
  const vacancyOpenedAtRef = useRef<number>(0);
  const totalRef = useRef<number>(0);
  const lastTrackedSearchRef = useRef<string>("");
  const searchTrackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [role, setRole] = useState(initialParams.role || "");
  const [tag, setTag] = useState(initialParams.tag || "");
  const [format, setFormat] = useState(initialParams.format || "");
  const [employment, setEmployment] = useState(initialParams.employment || "");
  const [contract, setContract] = useState(initialParams.contract || "");
  const [city, setCity] = useState(initialParams.city || "");
  const [country, setCountry] = useState(initialParams.country || "");
  const [contactFilter, setContactFilter] = useState(initialParams.contact || "");
  const [grade, setGrade] = useState(initialParams.grade || "");
  const [withSalary, setWithSalary] = useState(initialParams.with_salary === "1");
  const [onlySites, setOnlySites] = useState(initialParams.source_kind === "career_site");
  const [onlyTelegram, setOnlyTelegram] = useState(initialParams.source_kind === "telegram");
  const [directOnly, setDirectOnly] = useState(initialParams.direct_only === "1");
  const [itAccredited, setItAccredited] = useState(initialParams.it_accredited === "1");
  const [noFrequent, setNoFrequent] = useState(initialParams.no_frequent === "1");
  const [radarProfile, setRadarProfile] = useState<RadarProfile>({ role: "", tags: [], format: "", minSalary: "" });
  const [minSalary, setMinSalary] = useState(initialParams.min_salary || "");
  const [sortBy, setSortBy] = useState(initialParams.sort === "salary_desc" ? "salary_desc" : "newest");
  const [q, setQ] = useState(initialParams.q || "");

  const [items, setItems] = useState<Vacancy[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [correctedQuery, setCorrectedQuery] = useState<string | null>(initialCorrectedQuery);
  const [siteTotal, setSiteTotal] = useState<number | null>(hasInitialParams ? null : initialTotal);
  const [medianRub, setMedianRub] = useState<number | null>(null);
  const [recent24h, setRecent24h] = useState<number | null>(null);
  const [lastVisitIso, setLastVisitIso] = useState<string | null>(null);
  const [sinceVisitCount, setSinceVisitCount] = useState<number>(0);
  const [sinceProfileCount, setSinceProfileCount] = useState<number>(0);
  const [onlySinceVisit, setOnlySinceVisit] = useState<boolean>(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [rolesExpanded, setRolesExpanded] = useState<boolean>(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState<boolean>(false);
  const [sinceVisitDismissed, setSinceVisitDismissed] = useState<boolean>(false);
  const [tgBarDismissed, setTgBarDismissed] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [pinnedItems, setPinnedItems] = useState<Vacancy[] | null>(null);
  const [pinnedLoading, setPinnedLoading] = useState(false);
  const [prunedExpiredSaved, setPrunedExpiredSaved] = useState(0);
  const [prunedExpiredApplied, setPrunedExpiredApplied] = useState(0);
  const [promoOffset, setPromoOffset] = useState(0);
  const [countryCounts, setCountryCounts] = useState<Record<string, number>>({});
  const [justAppliedId, setJustAppliedId] = useState<number | null>(null);
  const [copiedDigest, setCopiedDigest] = useState(false);

  const copyFriendDigest = () => {
    const top = items.slice(0, 5);
    if (!top.length) return;
    const lines = ["Подборка прямых IT-вакансий с gitjob.ru:"];
    top.forEach((v, idx) => {
      const sal = formatSalary(v);
      const wf = formatWorkFormat(v.work_format);
      const meta = [v.company, wf, sal].filter(Boolean).join(" · ");
      lines.push(`${idx + 1}. ${v.title}${meta ? ` (${meta})` : ""}\nhttps://gitjob.ru/vacancy/${v.id}`);
    });
    navigator.clipboard?.writeText(lines.join("\n\n")).catch(() => {});
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2500);
  };

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.active_vacancies === "number" && d.active_vacancies > 0) {
          setSiteTotal((prev) => prev ?? d.active_vacancies);
        }
        if (d && d.country_counts && typeof d.country_counts === "object") {
          setCountryCounts(d.country_counts);
        }
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    setPromoOffset(Math.floor(Math.random() * FEED_PROMOS.length));
    try {
      const rp = localStorage.getItem("gitjob_radar_profile");
      if (rp) {
        const parsed = JSON.parse(rp);
        if (parsed && typeof parsed === "object") {
          setRadarProfile({
            role: String(parsed.role || ""),
            tags: Array.isArray(parsed.tags) ? parsed.tags.map(String) : [],
            format: String(parsed.format || ""),
            minSalary: String(parsed.minSalary || ""),
          });
        }
      }
    } catch {}
    if (fixedHub) return;
    try {
      const rawRecent = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (rawRecent) {
        const parsedR = JSON.parse(rawRecent);
        if (Array.isArray(parsedR)) setRecentSearches(parsedR.map(String).slice(0, 5));
      }
    } catch {}
    try {
      const prev = localStorage.getItem(LAST_VISIT_KEY);
      const nowIso = new Date().toISOString();
      if (prev) {
        const diffMs = Date.now() - new Date(prev).getTime();
        if (diffMs >= 10 * 60 * 1000 && diffMs <= 14 * 24 * 60 * 60 * 1000) {
          setLastVisitIso(prev);
          fetch(`/api/vacancies?since=${encodeURIComponent(prev)}&limit=1`)
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d && typeof d.total === "number" && d.total > 0) {
                setSinceVisitCount(d.total);
              }
            })
            .catch(() => {});
          // Also check personal profile / saved filters match count
          let profRole = "";
          let profFmt = "";
          try {
            const rp2 = JSON.parse(localStorage.getItem("gitjob_radar_profile") || "null");
            const sf2 = JSON.parse(localStorage.getItem(FILTERS_STORAGE_KEY) || "null");
            profRole = (rp2 && rp2.role) || (sf2 && sf2.role) || "";
            profFmt = (rp2 && rp2.format) || (sf2 && sf2.format) || "";
          } catch {}
          if (profRole || profFmt) {
            const pqs = new URLSearchParams({ since: prev, limit: "1" });
            if (profRole) pqs.set("role", profRole);
            if (profFmt) pqs.set("format", profFmt);
            fetch(`/api/vacancies?${pqs.toString()}`)
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (d && typeof d.total === "number" && d.total > 0) {
                  setSinceProfileCount(d.total);
                }
              })
              .catch(() => {});
          }
        }
      }
      localStorage.setItem(LAST_VISIT_KEY, nowIso);
    } catch {}
  }, [fixedHub]);
  const [selected, setSelected] = useState<Vacancy | null>(null);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfoData | null>(null);
  const [copied, setCopied] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const filtersReadyRef = useRef(false);
  const prevMascotFilterRef = useRef<Record<string, unknown> | null>(null);
  const lastMascotEmitRef = useRef<number>(0);
  const emitMascot = useCallback((text: string, mood: string) => {
    const now = Date.now();
    if (now - lastMascotEmitRef.current < 3500) return;
    lastMascotEmitRef.current = now;
    try {
      window.dispatchEvent(new CustomEvent("gitjob:mascot-event", { detail: { text, mood } }));
    } catch {}
  }, []);
  const [reportedId, setReportedId] = useState<number | null>(null);
  const [similarList, setSimilarList] = useState<Vacancy[]>([]);
  const [excludeInput, setExcludeInput] = useState("");
  const [excludeOpen, setExcludeOpen] = useState(false);
  const [excludedCompanies, setExcludedCompanies] = useState<string[]>([]);
  const [onlyLast24h, setOnlyLast24h] = useState(false);
  const [appliedMeta, setAppliedMeta] = useState<Record<number, { status: string; note: string }>>({});
  const [compareOpen, setCompareOpen] = useState(false);
  const [swipeOpen, setSwipeOpen] = useState(false);
  const [swipeIdx, setSwipeIdx] = useState(0);
  const swipeTouchRef = useRef<number | null>(null);
  const [jobCopied, setJobCopied] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const [freshToastCount, setFreshToastCount] = useState(0);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [onlySaved, setOnlySaved] = useState(initialParams.saved === "1");
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [hideSeen, setHideSeen] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<number[]>([]);
  const [appliedMap, setAppliedMap] = useState<Record<number, string>>({});
  const [appliedMetaMap, setAppliedMetaMap] = useState<Record<number, ApplyMeta>>({});
  const [sideCompareItems, setSideCompareItems] = useState<Vacancy[]>([]);
  const [sideCompareOpen, setSideCompareOpen] = useState(false);
  const [onlyApplied, setOnlyApplied] = useState(initialParams.applied === "1");
  const prevUrlModeRef = useRef({ saved: initialParams.saved, applied: initialParams.applied });
  const urlModeJustChanged =
    prevUrlModeRef.current.saved !== initialParams.saved ||
    prevUrlModeRef.current.applied !== initialParams.applied;
  useEffect(() => {
    if (
      prevUrlModeRef.current.saved !== initialParams.saved ||
      prevUrlModeRef.current.applied !== initialParams.applied
    ) {
      prevUrlModeRef.current = { saved: initialParams.saved, applied: initialParams.applied };
      setOnlySaved(initialParams.saved === "1");
      setOnlyApplied(initialParams.applied === "1");
    }
  }, [initialParams.saved, initialParams.applied]);
  const [onlyLastHour, setOnlyLastHour] = useState(false);
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [undoHideId, setUndoHideId] = useState<number | null>(null);
  const [flashIds, setFlashIds] = useState<number[]>([]);
  const lastSeenPub = useRef<string | null>(initialItems[0]?.published_at || null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const hydrated = useRef(false);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    try {
      if (localStorage.getItem(FILTERS_COLLAPSED_KEY) === "1") {
        setFiltersCollapsed(true);
      }
    } catch {}
    if (fixedHub || hasInitialParams) {
      filtersReadyRef.current = true;
      return;
    }
    let saved: Record<string, unknown> | null = null;
    try {
      const rawLs = localStorage.getItem(FILTERS_STORAGE_KEY);
      if (rawLs) saved = JSON.parse(rawLs);
    } catch {}
    if (!saved) {
      const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEY}=([^;]*)`));
      if (match) {
        try { saved = JSON.parse(decodeURIComponent(match[1])); } catch {}
      }
    }
    if (saved && typeof saved === "object") {
      if (
        saved.role || saved.tag || saved.format || saved.employment || saved.contract || saved.city || saved.country ||
        saved.grade || saved.withSalary || saved.onlySites || saved.onlyTelegram || saved.directOnly ||
        saved.itAccredited || saved.noFrequent ||
        saved.minSalary || (saved.sortBy && saved.sortBy !== "newest") || saved.hideSeen || saved.q
      ) {
        setRole(String(saved.role || ""));
        setTag(String(saved.tag || ""));
        setFormat(String(saved.format || ""));
        setEmployment(String(saved.employment || ""));
        if (saved.contract) setContract(String(saved.contract));
        if (saved.city) setCity(String(saved.city));
        if (saved.country) setCountry(String(saved.country));
        if (saved.grade) setGrade(String(saved.grade));
        setWithSalary(Boolean(saved.withSalary));
        setOnlySites(Boolean(saved.onlySites));
        setOnlyTelegram(Boolean(saved.onlyTelegram) && !saved.onlySites);
        setDirectOnly(Boolean(saved.directOnly));
        setItAccredited(Boolean(saved.itAccredited));
        setNoFrequent(Boolean(saved.noFrequent));
        if (saved.minSalary) setMinSalary(String(saved.minSalary));
        if (saved.sortBy === "salary_desc") setSortBy("salary_desc");
        setHideSeen(Boolean(saved.hideSeen));
        setQ(String(saved.q || ""));
      }
    }
    setTimeout(() => { filtersReadyRef.current = true; }, 0);
  }, [fixedHub, hasInitialParams]);

  const fetchFeed = useCallback(
    async (r: string, t: string, f: string, emp: string, c: string, gr: string, ws: boolean, query: string, offset = 0, append = false, cf = "", osites = false) => {
      if (fixedHub) return;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (r) params.set("role", r);
        if (t) params.set("tag", t);
        if (f) params.set("format", f);
        if (emp) params.set("employment", emp);
        if (contract) params.set("contract", contract);
        if (c) params.set("city", c);
        if (country) params.set("country", country);
        if (cf) params.set("contact", cf);
        if (gr) params.set("grade", gr);
        if (ws) params.set("with_salary", "true");
        if (osites) params.set("source_kind", "career_site");
        else if (onlyTelegram) params.set("source_kind", "telegram");
        if (directOnly) params.set("direct_only", "true");
      if (itAccredited) params.set("it_accredited", "true");
      if (noFrequent) params.set("no_frequent", "true");
        if (minSalary) params.set("min_salary", minSalary);
        if (sortBy === "salary_desc") params.set("sort", "salary_desc");
        if (query.trim()) params.set("q", query.trim());
        if (onlySinceVisit && lastVisitIso) params.set("since", lastVisitIso);
        params.set("limit", "30");
        params.set("offset", String(offset));

        const res = await fetch(`/api/vacancies?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        setTotal(data.total);
        if (!append) {
          if (searchTrackTimerRef.current) {
            clearTimeout(searchTrackTimerRef.current);
            searchTrackTimerRef.current = null;
          }
          const qTerm = query.trim();
          const exactTotal = typeof data.total === "number" ? data.total : 0;
          const isIncompleteZero =
            exactTotal === 0 && (qTerm.length <= 2 || /[/'"]$/.test(qTerm));
          if (qTerm.length >= 2 && !isIncompleteZero) {
            const qKey = qTerm.toLowerCase();
            searchTrackTimerRef.current = setTimeout(() => {
              if (lastTrackedSearchRef.current !== qKey) {
                lastTrackedSearchRef.current = qKey;
                uxTrack("search_query", { label: qTerm, val: exactTotal });
              }
            }, 1500);
          } else if (qTerm.length < 2) {
            lastTrackedSearchRef.current = "";
          }
        }
        setMedianRub(data.median_rub ?? null);
        setCorrectedQuery(data.corrected_query ?? null);
        setRecent24h(typeof data.recent_24h === "number" ? data.recent_24h : null);
        if (!append && data.items?.[0]?.published_at) {
          lastSeenPub.current = data.items[0].published_at;
          setHasNew(false);
        }
        setItems((prev) => (append ? [...prev, ...data.items] : data.items));
      } finally {
        setLoading(false);
      }
    },
    [fixedHub, contract, country, onlyTelegram, directOnly, itAccredited, noFrequent, minSalary, sortBy, onlySinceVisit, lastVisitIso]
  );


  useEffect(() => {
    if (fixedHub) return;
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (tag) params.set("tag", tag);
    if (format) params.set("format", format);
    if (employment) params.set("employment", employment);
    if (contract) params.set("contract", contract);
    if (city) params.set("city", city);
    if (country) params.set("country", country);
    if (contactFilter) params.set("contact", contactFilter);
    if (grade) params.set("grade", grade);
    try { localStorage.setItem(CITY_KEY, city); } catch {}
    if (withSalary) params.set("with_salary", "1");
    if (onlySites) params.set("source_kind", "career_site");
    else if (onlyTelegram) params.set("source_kind", "telegram");
    if (directOnly) params.set("direct_only", "1");
    if (itAccredited) params.set("it_accredited", "1");
    if (noFrequent) params.set("no_frequent", "1");
    if (minSalary) params.set("min_salary", minSalary);
    if (sortBy === "salary_desc") params.set("sort", "salary_desc");
    if (q.trim()) params.set("q", q.trim());
    const effSaved = urlModeJustChanged ? initialParams.saved === "1" : onlySaved;
    const effApplied = urlModeJustChanged ? initialParams.applied === "1" : onlyApplied;
    if (effSaved) params.set("saved", "1");
    if (effApplied) params.set("applied", "1");

    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });

    if (filtersReadyRef.current && !hasInitialParams) {
      const payload = JSON.stringify({
        role, tag, format, employment, contract, city, country, grade,
        withSalary, onlySites, onlyTelegram, directOnly, itAccredited, noFrequent, minSalary, sortBy, hideSeen, q,
      });
      try { localStorage.setItem(FILTERS_STORAGE_KEY, payload); } catch {}
      const cookieVal = encodeURIComponent(payload);
      const sec = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${COOKIE_KEY}=${cookieVal}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${sec}`;
    }

    if (filtersReadyRef.current) {
      const prev = prevMascotFilterRef.current;
      const cur = { role, tag, format, employment, contract, city, country, grade, withSalary, onlySites, directOnly, minSalary, q: q.trim() };
      if (prev) {
        if (cur.role && cur.role !== prev.role) {
          const rLabel = ROLES.find((r) => r.value === cur.role)?.label || cur.role;
          emitMascot(`Переключаюсь на ${rLabel} - ищу прицельно…`, "peek");
        } else if (cur.withSalary && !prev.withSalary) {
          emitMascot("Оставляю только честные вакансии с вилкой!", "celebrate");
        } else if (cur.directOnly && !prev.directOnly) {
          emitMascot("Отсекаю агентства - ловлю сачком прямой найм!", "net");
        } else if (cur.onlySites && !prev.onlySites) {
          emitMascot("Смотрю в бинокль прямые сайты компаний!", "binoculars");
        } else if (cur.format === "remote" && prev.format !== "remote") {
          emitMascot("Тяну магнитом чистую удалёнку!", "magnet");
        } else if (cur.country && cur.country !== prev.country) {
          emitMascot(`Ищу вакансии: ${getCountryLabel(cur.country)}…`, "peek");
        } else if (cur.city && cur.city !== prev.city) {
          emitMascot(`Проверяю свежие вакансии: ${cur.city}…`, "peek");
        } else if (cur.minSalary && cur.minSalary !== prev.minSalary) {
          emitMascot(`Поднял планку до ${Math.round(Number(cur.minSalary) / 1000)}к+ ₽ - ищу жирные вилки!`, "magnet");
        } else if (cur.contract && cur.contract !== prev.contract) {
          emitMascot(`Ищу вакансии с оформлением «${formatContractLabel(cur.contract)}»…`, "peek");
        } else if (cur.tag && cur.tag !== prev.tag) {
          emitMascot(`Ищу по тегу #${cur.tag} во всех источниках…`, "lantern");
        }
      }
      prevMascotFilterRef.current = cur;
    } else {
      prevMascotFilterRef.current = { role, tag, format, employment, contract, city, country, grade, withSalary, onlySites, directOnly, minSalary, q: q.trim() };
    }

    if (searchTrackTimerRef.current) {
      clearTimeout(searchTrackTimerRef.current);
      searchTrackTimerRef.current = null;
    }

    const timer = setTimeout(() => {
      if (filtersReadyRef.current && q.trim().length >= 2) {
        emitMascot(`Свечу фонариком: ищу «${q.trim().slice(0, 20)}»…`, "lantern");
      }
      fetchFeed(role, tag, format, employment, city, grade, withSalary, q, 0, false, contactFilter, onlySites);
    }, q ? 450 : 150);
    return () => clearTimeout(timer);
  }, [role, tag, format, employment, contract, city, country, grade, withSalary, onlySites, onlyTelegram, directOnly, itAccredited, noFrequent, minSalary, sortBy, hideSeen, q, contactFilter, onlySaved, onlyApplied, urlModeJustChanged, initialParams.saved, initialParams.applied, fixedHub, hasInitialParams, router, fetchFeed, emitMascot]);

  // Auto-refresh feed smoothly when LivePulse detects new vacancies
  useEffect(() => {
    if (fixedHub) return;
    const onNew = async () => {
      if (window.scrollY > 350) {
        setHasNew(true);
        setFreshToastCount((c) => c + 1);
        setTimeout(() => setFreshToastCount(0), 5000);
        try {
          if (localStorage.getItem(SOUND_KEY) === "1") {
            playSoftPing();
            navigator.vibrate?.(25);
          }
        } catch {}
        return;
      }
      const prevIds = new Set(items.map((x) => x.id));
      await fetchFeed(role, tag, format, employment, city, grade, withSalary, q, 0, false, contactFilter, onlySites);
      setItems((latest) => {
        const fresh = latest.filter((x) => !prevIds.has(x.id)).map((x) => x.id);
        if (fresh.length > 0) {
          setFlashIds(fresh);
          setFreshToastCount(fresh.length);
          try {
            if (localStorage.getItem(SOUND_KEY) === "1") playSoftPing();
          } catch {}
          setTimeout(() => setFlashIds([]), 4000);
          setTimeout(() => setFreshToastCount(0), 4500);
        }
        return latest;
      });
    };
    window.addEventListener("gitjob:new-vacancies", onNew);
    return () => window.removeEventListener("gitjob:new-vacancies", onNew);
  }, [fixedHub, items, role, tag, format, employment, city, grade, withSalary, onlySites, directOnly, minSalary, sortBy, q, contactFilter, fetchFeed]);

  // Open vacancy directly if ?job=ID is in URL
  useEffect(() => {
    const jobId = initialParams.job || null;
    if (jobId && /^\d+$/.test(jobId)) {
      fetch(`/api/vacancies/${jobId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((v) => { if (v?.id) openVacancy(v); })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lock background scroll when drawer is open
  useEffect(() => {
    if (selected) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [selected]);

  // Scroll-to-top button visibility
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Keyboard navigation inside drawer (Esc, ArrowLeft, ArrowRight)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !selected && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        setFiltersCollapsed((wasCollapsed) => {
          if (wasCollapsed) {
            try { localStorage.setItem(FILTERS_COLLAPSED_KEY, "0"); } catch {}
            setTimeout(() => searchRef.current?.focus(), 30);
          } else {
            searchRef.current?.focus();
          }
          return false;
        });
        return;
      }
      if (e.key === "Escape") {
        closeVacancy();
        setCompareOpen(false);
        setSideCompareOpen(false);
        setSwipeOpen(false);
        setFiltersOpen(false);
      } else if (selected && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        const idx = visibleItems.findIndex((x) => x.id === selected.id);
        if (idx === -1) return;
        const nextIdx = e.key === "ArrowRight" ? idx + 1 : idx - 1;
        if (nextIdx >= 0 && nextIdx < visibleItems.length) {
          openVacancy(visibleItems[nextIdx]);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyFilterLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      if (raw) setSavedIds(JSON.parse(raw));
      const rawSeen = localStorage.getItem(SEEN_KEY);
      if (rawSeen) setSeenIds(JSON.parse(rawSeen));
      const rawHidden = localStorage.getItem(HIDDEN_KEY);
      if (rawHidden) setHiddenIds(JSON.parse(rawHidden));
      const rawApplied = localStorage.getItem(APPLIED_KEY);
      if (rawApplied) setAppliedMap(JSON.parse(rawApplied));
      const rawAppliedMeta = localStorage.getItem(APPLIED_META_KEY);
      if (rawAppliedMeta) setAppliedMetaMap(JSON.parse(rawAppliedMeta));
      if (!hasInitialParams) {
        const savedCity = localStorage.getItem(CITY_KEY);
        if (savedCity) setCity(savedCity);
      }
    } catch {}
  }, []);

  const toggleSave = (id: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const wasSaved = savedIds.includes(id);
    emitMascot(
      wasSaved
        ? "Убрал из закладок - ищу что-нибудь ещё интереснее!"
        : "Хороший выбор! Бережно сохранил в избранное ⭐",
      wasSaved ? "run" : "celebrate"
    );
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify(next));
        setTimeout(() => window.dispatchEvent(new Event("gitjob:saved-change")), 0);
      } catch {}
      if (next.length === 0) setOnlySaved(false);
      return next;
    });
  };

  const markSeen = (id: number) => {
    setSeenIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev.slice(-300), id];
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const unmarkSeen = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSeenIds((prev) => {
      const next = prev.filter((x) => x !== id);
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const hideVacancy = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    emitMascot("Спрятал с глаз долой - несу варианты получше!", "net");
    setHiddenIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev.slice(-500), id];
      try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    setUndoHideId(id);
    setTimeout(() => setUndoHideId((cur) => (cur === id ? null : cur)), 4500);
    if (selected?.id === id) {
      const idx = visibleItems.findIndex((x) => x.id === id);
      const nextItem = visibleItems[idx + 1] || visibleItems[idx - 1] || null;
      if (nextItem) openVacancy(nextItem);
      else closeVacancy();
    }
  };

  const undoHide = (id: number) => {
    setHiddenIds((prev) => {
      const next = prev.filter((x) => x !== id);
      try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    setUndoHideId(null);
  };

  const toggleApplied = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setAppliedMap((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = new Date().toISOString();
      try {
        localStorage.setItem(APPLIED_KEY, JSON.stringify(next));
        setTimeout(() => window.dispatchEvent(new Event("gitjob:saved-change")), 0);
      } catch {}
      return next;
    });
  };

  const updateAppliedMeta = (id: number, meta: ApplyMeta) => {
    setAppliedMetaMap((prev) => {
      const next = { ...prev, [id]: meta };
      try { localStorage.setItem(APPLIED_META_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const toggleSideCompare = (v: Vacancy, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSideCompareItems((prev) => {
      if (prev.some((x) => x.id === v.id)) {
        return prev.filter((x) => x.id !== v.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), v];
      }
      return [...prev, v];
    });
  };

  useEffect(() => {
    try {
      const u = new URLSearchParams(window.location.search).get("utm_source");
      if (u) sessionStorage.setItem("gitjob_utm_source", u);
    } catch {}
    const onPop = () => {
      if (!window.location.pathname.startsWith("/vacancy/")) {
        setSelected(null);
      }
    };
    const onOpenSaved = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (detail?.mode === "applied") {
        setOnlyApplied((v) => !v);
        setOnlySaved(false);
        setOnlyHidden(false);
      } else {
        setOnlySaved((v) => !v);
        setOnlyApplied(false);
        setOnlyHidden(false);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("gitjob:open-saved", onOpenSaved);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("gitjob:open-saved", onOpenSaved);
    };
  }, []);

  totalRef.current = total;
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const t = setTimeout(() => {
      setRecentSearches((prev) => {
        const clean = [term, ...prev.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 5);
        try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(clean)); } catch {}
        return clean;
      });
    }, 1500);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    return () => {
      if (searchTrackTimerRef.current) clearTimeout(searchTrackTimerRef.current);
    };
  }, []);

  const closeVacancy = () => {
    if (vacancyOpenedAtRef.current > 0) {
      const sec = Math.round((Date.now() - vacancyOpenedAtRef.current) / 1000);
      vacancyOpenedAtRef.current = 0;
      if (sec >= 2 && sec <= 1800) uxTrack("vacancy_read_time", { val: sec });
    }
    setSelected(null);
    setJobCopied(false);
    try {
      if (window.location.pathname.startsWith("/vacancy/")) {
        window.history.replaceState({}, "", feedUrlRef.current || "/");
      }
    } catch {}
  };

  const openVacancy = (v: Vacancy) => {
    markSeen(v.id);
    vacancyOpenedAtRef.current = Date.now();
    uxTrack("vacancy_open", { label: v.role_category || "other", val: v.id });
    setSelected(v);
    setJobCopied(false);
    setCompanyInfo(null);
    setSimilarList([]);
    fetch(`/api/vacancies/${v.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.similar && Array.isArray(d.similar)) setSimilarList(d.similar.slice(0, 4));
      })
      .catch(() => {});
    try {
      if (!window.location.pathname.startsWith("/vacancy/")) {
        feedUrlRef.current = window.location.pathname + window.location.search;
        window.history.pushState({ vacancyId: v.id }, "", `/vacancy/${v.id}`);
      } else {
        window.history.replaceState({ vacancyId: v.id }, "", `/vacancy/${v.id}`);
      }
    } catch {}
    if (v.company) {
      fetch(`/api/company?name=${encodeURIComponent(v.company)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.found && d.company) setCompanyInfo(d.company);
        })
        .catch(() => {});
    }
  };

  useEffect(() => {
    if (!onlySaved && !onlyApplied && !onlyHidden) {
      setPinnedItems(null);
      setPinnedLoading(false);
      return;
    }
    const targetIds = onlySaved
      ? savedIds
      : onlyApplied
      ? Object.keys(appliedMap).map(Number).filter((n) => n > 0)
      : hiddenIds;
    if (targetIds.length === 0) {
      setPinnedItems([]);
      setPinnedLoading(false);
      return;
    }
    let cancelled = false;
    setPinnedLoading(true);
    fetch(`/api/vacancies?ids=${encodeURIComponent(targetIds.slice(0, 100).join(","))}&limit=100`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const fetched: Vacancy[] = Array.isArray(d?.items) ? d.items : [];
        setPinnedItems(fetched);
        // Auto-prune expired/deleted IDs from savedIds so header badge ★ N stays 100% accurate
        if (onlySaved && Array.isArray(d?.items)) {
          const liveSet = new Set(fetched.map((x) => x.id));
          const alive = savedIds.filter((id) => liveSet.has(id));
          if (alive.length < savedIds.length) {
            const removed = savedIds.length - alive.length;
            setPrunedExpiredSaved(removed);
            setSavedIds(alive);
            try {
              localStorage.setItem(SAVED_KEY, JSON.stringify(alive));
              setTimeout(() => window.dispatchEvent(new Event("gitjob:saved-change")), 0);
            } catch {}
          }
        }
        // Auto-prune expired/deleted IDs from appliedMap so header badge ✓ N stays 100% accurate
        if (onlyApplied && Array.isArray(d?.items)) {
          const liveSet = new Set(fetched.map((x) => x.id));
          const prevKeys = Object.keys(appliedMap).map(Number).filter((n) => n > 0);
          const nextMap: Record<number, string> = {};
          for (const k of prevKeys) {
            if (liveSet.has(k) && appliedMap[k]) {
              nextMap[k] = appliedMap[k];
            }
          }
          const nextCount = Object.keys(nextMap).length;
          if (nextCount < prevKeys.length) {
            setPrunedExpiredApplied(prevKeys.length - nextCount);
            setAppliedMap(nextMap);
            try {
              localStorage.setItem(APPLIED_KEY, JSON.stringify(nextMap));
              setTimeout(() => window.dispatchEvent(new Event("gitjob:saved-change")), 0);
            } catch {}
          }
        }
      })
      .catch(() => {
        if (!cancelled) setPinnedItems(null);
      })
      .finally(() => {
        if (!cancelled) setPinnedLoading(false);
      });
    return () => { cancelled = true; };
  }, [onlySaved, onlyApplied, onlyHidden, savedIds.join(","), Object.keys(appliedMap).join(","), hiddenIds.join(",")]);

  const isLastHour = (iso: string) => (Date.now() - new Date(iso).getTime()) < 60 * 60 * 1000;
  const lastHourCount = items.filter((v) => !hiddenIds.includes(v.id) && isLastHour(v.published_at)).length;
  const sourceItems = (onlySaved || onlyApplied || onlyHidden) && pinnedItems !== null ? pinnedItems : items;
  let visibleItems = onlyHidden
    ? sourceItems.filter((v) => hiddenIds.includes(v.id))
    : onlySaved || onlyApplied
    ? sourceItems
    : sourceItems.filter((v) => !hiddenIds.includes(v.id));
  if (onlySaved) visibleItems = visibleItems.filter((v) => savedIds.includes(v.id));
  if (onlyApplied) visibleItems = visibleItems.filter((v) => Boolean(appliedMap[v.id]));
  if (onlyLastHour) visibleItems = visibleItems.filter((v) => isLastHour(v.published_at));
  if (onlyLast24h) visibleItems = visibleItems.filter((v) => (Date.now() - new Date(v.published_at).getTime()) < 24 * 60 * 60 * 1000);
  const exTerms = excludeInput.split(",").map((x) => x.trim().toLowerCase()).filter((x) => x.length >= 2);
  if (exTerms.length > 0) {
    visibleItems = visibleItems.filter((v) => {
      const hay = `${v.title} ${v.task_summary} ${v.company || ""} ${(v.tags || []).join(" ")} ${v.work_format}`.toLowerCase();
      return !exTerms.some((t) => hay.includes(t));
    });
  }
  if (excludedCompanies.length > 0) {
    visibleItems = visibleItems.filter((v) => !v.company || !excludedCompanies.includes(v.company.toLowerCase()));
  }
  if (hideSeen) visibleItems = visibleItems.filter((v) => !seenIds.includes(v.id));
  const isFresh = (iso: string) => (Date.now() - new Date(iso).getTime()) < 30 * 60 * 1000;
  const appliedCount = Object.keys(appliedMap).length;
  const resetAll = () => {
    setRole("");
    setTag("");
    setFormat("");
    setEmployment("");
    setContract("");
    setCity(""); setCountry("");
    setContactFilter("");
    setGrade("");
    setWithSalary(false);
    setOnlySites(false);
    setOnlyTelegram(false);
    setDirectOnly(false);
    setItAccredited(false);
    setNoFrequent(false);
    setMinSalary("");
    setSortBy("newest");
    setQ("");
    setOnlySaved(false);
    setOnlyApplied(false);
    setOnlyLastHour(false);
    setOnlyLast24h(false);
    setOnlySinceVisit(false);
    setOnlyHidden(false);
    setHideSeen(false);
    try { localStorage.removeItem(FILTERS_STORAGE_KEY); } catch {}
  };

  const shareFilter = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };


  const initEmp = initialParams.employment || "";
  const initContract = initialParams.contract || "";
  const initRole = initialParams.role || "";
  const initTag = initialParams.tag || "";
  const prevInitRef = useRef({ emp: initEmp, contract: initContract, role: initRole, tag: initTag });
  useEffect(() => {
    if (
      prevInitRef.current.emp !== initEmp ||
      prevInitRef.current.contract !== initContract ||
      prevInitRef.current.role !== initRole ||
      prevInitRef.current.tag !== initTag
    ) {
      prevInitRef.current = { emp: initEmp, contract: initContract, role: initRole, tag: initTag };
      setEmployment(initEmp);
      setContract(initContract);
      setRole(initRole);
      setTag(initTag);
      setOnlySaved(false);
      setOnlyApplied(false);
      setOnlyHidden(false);
    }
  }, [initEmp, initContract, initRole, initTag]);

  useEffect(() => {
    try {
      const exT = localStorage.getItem("gitjob_exclude_terms");
      if (exT) setExcludeInput(exT);
      const exC = localStorage.getItem("gitjob_exclude_companies");
      const rawAM = localStorage.getItem("gitjob_applied_meta");
      if (rawAM) setAppliedMeta(JSON.parse(rawAM));
      if (exC) setExcludedCompanies(JSON.parse(exC));
    } catch {}
  }, []);

  const hasActiveFilters = Boolean(role || tag || format || employment || contract || city || country || grade || contactFilter || withSalary || onlySites || onlyTelegram || directOnly || itAccredited || noFrequent || minSalary || sortBy !== "newest" || q.trim() || onlySaved || onlyApplied || onlyLastHour || onlyLast24h || onlyHidden || hideSeen);

  const toggleFiltersCollapsed = () => {
    setFiltersCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(FILTERS_COLLAPSED_KEY, next ? "1" : "0"); } catch {}
      emitMascot(
        next
          ? "Прибрал фильтры - больше места под свежие офферы! 👋"
          : "Открыл пульт фильтров - настраивай, я подстроюсь!",
        next ? "wave" : "binoculars"
      );
      return next;
    });
  };

  const activeFilterPills: { key: string; label: string; clear: () => void }[] = [];
  if (role) activeFilterPills.push({ key: "role", label: ROLES.find((r) => r.value === role)?.label || role, clear: () => setRole("") });
  if (q.trim()) activeFilterPills.push({ key: "q", label: `«${q.trim()}»`, clear: () => setQ("") });
  if (tag) activeFilterPills.push({ key: "tag", label: `#${tag}`, clear: () => setTag("") });
  if (country) activeFilterPills.push({ key: "country", label: getCountryLabel(country), clear: () => setCountry("") });
  if (city) activeFilterPills.push({ key: "city", label: city, clear: () => setCity("") });
  if (grade) activeFilterPills.push({ key: "grade", label: GRADES.find((g) => g.value === grade)?.label || grade, clear: () => setGrade("") });
  if (format) activeFilterPills.push({ key: "format", label: FORMATS.find((f) => f.value === format)?.label || format, clear: () => setFormat("") });
  if (employment) activeFilterPills.push({ key: "emp", label: employment === "fulltime" ? "В штат" : employment === "freelance" ? "Заказы" : employment, clear: () => setEmployment("") });
  if (contract) activeFilterPills.push({ key: "contract", label: formatContractLabel(contract), clear: () => setContract("") });
  if (withSalary) activeFilterPills.push({ key: "ws", label: "С вилкой", clear: () => setWithSalary(false) });
  if (minSalary) activeFilterPills.push({ key: "minsal", label: `от ${Math.round(Number(minSalary) / 1000)}к ₽`, clear: () => setMinSalary("") });
  if (onlySites) activeFilterPills.push({ key: "sites", label: "Сайты компаний", clear: () => setOnlySites(false) });
  if (onlyTelegram) activeFilterPills.push({ key: "telegram", label: "Из Telegram", clear: () => setOnlyTelegram(false) });
  if (directOnly) activeFilterPills.push({ key: "direct", label: "Без агентств", clear: () => setDirectOnly(false) });
  if (itAccredited) activeFilterPills.push({ key: "it_acc", label: "ИТ-аккредитация", clear: () => setItAccredited(false) });
  if (noFrequent) activeFilterPills.push({ key: "no_freq", label: "Без вечных", clear: () => setNoFrequent(false) });
  if (sortBy === "salary_desc") activeFilterPills.push({ key: "sort", label: "По зарплате ↓", clear: () => setSortBy("newest") });
  if (hideSeen) activeFilterPills.push({ key: "unseen", label: "Без просмотренных", clear: () => setHideSeen(false) });
  if (contactFilter) activeFilterPills.push({ key: "contact", label: contactFilter, clear: () => setContactFilter("") });
  if (onlyLastHour) activeFilterPills.push({ key: "1h", label: "За час", clear: () => setOnlyLastHour(false) });
  if (onlyLast24h) activeFilterPills.push({ key: "24h", label: "За 24ч", clear: () => setOnlyLast24h(false) });
  if (onlySaved) activeFilterPills.push({ key: "saved", label: `Сохранённые (${savedIds.length})`, clear: () => setOnlySaved(false) });
  if (onlyApplied) activeFilterPills.push({ key: "applied", label: `Отклики (${appliedCount})`, clear: () => setOnlyApplied(false) });
  if ((exTerms.length + excludedCompanies.length) > 0) {
    activeFilterPills.push({
      key: "excl",
      label: `Исключено (${exTerms.length + excludedCompanies.length})`,
      clear: () => {
        setExcludeInput("");
        setExcludedCompanies([]);
        try {
          localStorage.removeItem("gitjob_exclude_terms");
          localStorage.removeItem("gitjob_exclude_companies");
        } catch {}
      },
    });
  }

  return (
    <div>
      {!fixedHub && (
        <section className={`rounded-2xl bg-white border border-[#E7E1D6] shadow-2xs px-3.5 sm:px-5 pt-3.5 sm:pt-4 ${filtersCollapsed ? "pb-3" : "pb-3.5"} mb-4`}>
          <div className={`flex items-center justify-between gap-2.5 ${filtersCollapsed ? "mb-2" : "mb-3"}`}>
            <h1 className="text-[16px] sm:text-[22px] font-bold tracking-tight text-[#1C1917] min-w-0 truncate">
              IT-вакансии и разовые заказы
            </h1>
            <button
              type="button"
              onClick={toggleFiltersCollapsed}
              aria-expanded={!filtersCollapsed}
              title={filtersCollapsed ? "Раскрыть блок поиска и фильтров" : "Скрыть блок фильтров (выбранные настройки сохранятся в браузере)"}
              className={`h-9 px-3 sm:px-3.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                activeFilterPills.length > 0
                  ? "bg-amber-400 text-neutral-950 border-amber-500 hover:bg-amber-300 shadow-xs"
                  : "bg-neutral-100 text-neutral-900 border-neutral-300 hover:border-neutral-900 hover:bg-white"
              }`}
            >
              {activeFilterPills.length > 0 ? (
                <span className="w-2 h-2 rounded-full bg-neutral-950 shrink-0" aria-hidden="true" />
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
              )}
              {filtersCollapsed ? (
                <>
                  <span className="hidden sm:inline">
                    {activeFilterPills.length > 0 ? `Фильтры: ${activeFilterPills.length}` : "Показать фильтры"}
                  </span>
                  <span className="sm:hidden">
                    Фильтры{activeFilterPills.length > 0 ? `: ${activeFilterPills.length}` : ""}
                  </span>
                  <span aria-hidden="true">▾</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">
                    {activeFilterPills.length > 0 ? `Скрыть фильтры (${activeFilterPills.length})` : "Скрыть фильтры"}
                  </span>
                  <span className="sm:hidden">
                    Скрыть{activeFilterPills.length > 0 ? ` (${activeFilterPills.length})` : ""}
                  </span>
                  <span aria-hidden="true">▴</span>
                </>
              )}
            </button>
          </div>

          {filtersCollapsed ? (
            <div className="space-y-2.5">
            <SmartSearchInput
              value={q}
              onChange={setQ}
              onSelectRole={(r) => setRole(r)}
              onSelectCity={(c) => setCity(c)}
              recentSearches={recentSearches}
              onRemoveRecent={(term) => {
                const next = recentSearches.filter((x) => x !== term);
                setRecentSearches(next);
                try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch {}
              }}
              inputRef={searchRef}
              size="sm"
              showSlashHint
              placeholder="Умный поиск по стеку, роли, компании или городу… (например, питон, DWH, Сбер)"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span>
                  {activeFilterPills.length > 0 && !onlySaved && siteTotal && siteTotal > total ? (
                    <>
                      Показано <strong className="text-neutral-950">{total}</strong> из{" "}
                      <strong className="text-neutral-950">{siteTotal}</strong>
                    </>
                  ) : (
                    <>
                      Найдено: <strong className="text-neutral-950">{total}</strong>
                    </>
                  )}
                </span>
                {medianRub && (
                  <span>
                    · медиана <strong className="font-mono text-neutral-950">{medianRub.toLocaleString("ru-RU")} ₽</strong>
                  </span>
                )}
                {activeFilterPills.length === 0 && (
                  <span className="text-neutral-400">· все направления (фильтры скрыты)</span>
                )}
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <a
                  href={buildTgSubscribeUrl({
                    r: role, f: format, e: employment, ct: contract, c: city, cn: country, g: grade,
                    t: tag, s: withSalary, ms: minSalary, k: onlySites ? "career_site" : onlyTelegram ? "telegram" : "", q: q.trim(),
                  })}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  onClick={() => uxTrack("bot_cta_click", { label: hasActiveFilters ? "top_bar_active" : "top_bar_default" })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    hasActiveFilters
                      ? "bg-neutral-950 text-white hover:bg-neutral-800"
                      : "bg-neutral-100 text-neutral-900 hover:bg-neutral-200"
                  }`}
                  title="Получать новые вакансии по этому фильтру в @gitjobru_bot"
                >
                  <span aria-hidden="true">🔔</span>
                  <span className="sm:hidden">{hasActiveFilters ? "Подписаться" : "В Telegram"}</span>
                  <span className="hidden sm:inline">{hasActiveFilters ? "Получать в TG" : "Подписаться в TG"}</span>
                </a>
                <button
                  type="button"
                  onClick={() => { setSwipeIdx(0); setSwipeOpen(true); }}
                  className="sm:hidden inline-flex items-center px-2.5 py-1 rounded-md border border-neutral-300 bg-white text-neutral-900 font-medium cursor-pointer"
                >
                  Свайп
                </button>
              </div>
            </div>
            {activeFilterPills.length > 0 && (
              <div
                role="status"
                aria-label="Активные фильтры ленты"
                className="rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-950 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                    {activeFilterPills.length === 1 ? "Включён фильтр:" : `Включены фильтры (${activeFilterPills.length}):`}
                  </span>
                  {activeFilterPills.map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={pill.clear}
                      title="Нажмите, чтобы снять этот фильтр"
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white border border-amber-300 text-neutral-950 hover:border-amber-600 hover:bg-amber-100/50 font-semibold cursor-pointer transition-colors"
                    >
                      <span>{pill.label}</span>
                      <span className="text-amber-700 font-bold" aria-hidden="true">×</span>
                    </button>
                  ))}
                  {!onlySaved && siteTotal && siteTotal > total && (
                    <span className="text-amber-900/80 hidden sm:inline">
                      · скрыто {siteTotal - total} из {siteTotal}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => { resetAll(); setOnlyLast24h(false); }}
                  className="px-2.5 py-1 rounded-lg bg-neutral-950 text-white hover:bg-neutral-800 font-semibold cursor-pointer transition-colors shrink-0"
                >
                  Сбросить все ×
                </button>
              </div>
            )}
            </div>
          ) : (
          <>
          {/* Mobile compact bar: Search + Filters (N) button */}
          <div className="flex sm:hidden items-center gap-2 mb-2.5">
            <SmartSearchInput
              value={q}
              onChange={setQ}
              onSelectRole={(r) => setRole(r)}
              onSelectCity={(c) => setCity(c)}
              recentSearches={recentSearches}
              onRemoveRecent={(term) => {
                const next = recentSearches.filter((x) => x !== term);
                setRecentSearches(next);
                try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch {}
              }}
              size="md"
              placeholder="Поиск по стеку, роли, компании…"
              className="flex-1 min-w-0"
            />
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className={`h-10 px-3.5 rounded-lg text-sm font-medium border shrink-0 cursor-pointer transition-colors ${
                (format || employment || city || country || grade || withSalary || onlySites || directOnly || itAccredited || noFrequent || minSalary || sortBy !== "newest" || hideSeen)
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-900 border-neutral-300"
              }`}
            >
              Фильтры
              {[format, employment, city, country, grade, withSalary, onlySites, directOnly, minSalary, sortBy !== "newest", hideSeen].filter(Boolean).length > 0
                ? ` (${[format, employment, city, country, grade, withSalary, onlySites, directOnly, minSalary, sortBy !== "newest", hideSeen].filter(Boolean).length})`
                : ""}
            </button>
          </div>

          {/* Compact 1-row role chips (expandable on desktop) */}
          <div className="flex items-start gap-2 mb-2">
            <div className="relative flex-1 min-w-0">
              <div
                className={`flex gap-1.5 ${
                  rolesExpanded
                    ? "flex-wrap"
                    : "overflow-x-auto flex-nowrap -mx-4 px-4 sm:mx-0 sm:px-0 sm:pr-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                }`}
              >
                {ROLES.map((r) => (
                  <button
                    key={r.value || "all"}
                    type="button"
                    onClick={() => { const next = role === r.value ? "" : r.value; setRole(next); if (next) uxTrack("filter_click", { label: `role:${next}` }); }}
                    className={`px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      role === r.value
                        ? "bg-neutral-950 text-white border-neutral-950"
                        : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
              {!rolesExpanded && (
                <div
                  aria-hidden="true"
                  className="hidden sm:block pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent"
                />
              )}
            </div>
            <button
              type="button"
              onClick={() => setRolesExpanded((v) => !v)}
              aria-expanded={rolesExpanded}
              className={`hidden sm:inline-flex items-center gap-1 px-3 h-8 text-xs font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer whitespace-nowrap shadow-2xs ${
                rolesExpanded
                  ? "bg-neutral-900 text-white border-neutral-900 hover:bg-neutral-800"
                  : "bg-neutral-100 text-neutral-900 border-neutral-400 hover:bg-neutral-900 hover:text-white hover:border-neutral-900"
              }`}
              title={rolesExpanded ? "Свернуть направления в одну строку" : `Показать все ${ROLES.length - 1} направлений плиткой`}
            >
              <span>{rolesExpanded ? "Свернуть" : `Все (${ROLES.length - 1})`}</span>
              <span aria-hidden="true" className="text-[10px]">{rolesExpanded ? "▴" : "▾"}</span>
            </button>
          </div>

          {/* Desktop primary filter bar (1-row on 1024px+, wraps cleanly on 640-768px) */}
          <div className="hidden sm:flex flex-wrap items-center gap-2">
            <SmartSearchInput
              value={q}
              onChange={setQ}
              onSelectRole={(r) => setRole(r)}
              onSelectCity={(c) => setCity(c)}
              recentSearches={recentSearches}
              onRemoveRecent={(term) => {
                const next = recentSearches.filter((x) => x !== term);
                setRecentSearches(next);
                try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next)); } catch {}
              }}
              inputRef={searchRef}
              size="sm"
              showSlashHint
              placeholder="Поиск по стеку, роли, компании…"
              className="flex-1 min-w-[200px]"
            />

            <CountrySelect value={country} onChange={setCountry} counts={countryCounts} variant="desktop" />

            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              aria-label="Город"
              className={`h-9 px-2.5 text-xs font-medium rounded-lg border bg-white cursor-pointer focus:outline-none focus:border-neutral-900 ${
                city ? "border-neutral-950 text-neutral-950 font-semibold" : "border-neutral-300 text-neutral-700 hover:border-neutral-900"
              }`}
            >
              <option value="">Любой город</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              aria-label="Уровень"
              className={`h-9 px-2.5 text-xs font-medium rounded-lg border bg-white cursor-pointer focus:outline-none focus:border-neutral-900 ${
                grade ? "border-neutral-950 text-neutral-950 font-semibold" : "border-neutral-300 text-neutral-700 hover:border-neutral-900"
              }`}
            >
              {GRADES.map((g) => (
                <option key={g.value || "any_g"} value={g.value}>{g.label}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFormat(format === "remote" ? "" : "remote")}
              className={`px-2.5 h-9 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                format === "remote"
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
              }`}
            >
              Удалённо
            </button>

            <button
              type="button"
              onClick={() => setWithSalary((v) => !v)}
              className={`px-2.5 h-9 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                withSalary ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
              }`}
            >
              С вилкой
            </button>

            {(() => {
              const advCount = [
                contract,
                format && format !== "remote",
                employment,
                onlySites,
                directOnly,
                itAccredited,
                noFrequent,
                minSalary,
                sortBy !== "newest",
                hideSeen,
              ].filter(Boolean).length;
              return (
                <button
                  type="button"
                  onClick={() => setMoreFiltersOpen((v) => !v)}
                  aria-expanded={moreFiltersOpen}
                  className={`px-3 h-9 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 shadow-2xs ${
                    advCount > 0
                      ? "bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200"
                      : moreFiltersOpen
                      ? "bg-neutral-900 text-white border-neutral-900 hover:bg-neutral-800"
                      : "bg-neutral-100 text-neutral-900 border-neutral-400 hover:bg-neutral-900 hover:text-white hover:border-neutral-900"
                  }`}
                  title="Оформление (ТК/ГПХ), формат, тип занятости, ИТ-аккредитация, сортировка"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <circle cx="9" cy="6" r="2" fill="currentColor" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <circle cx="15" cy="12" r="2" fill="currentColor" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                    <circle cx="11" cy="18" r="2" fill="currentColor" />
                  </svg>
                  <span>Ещё фильтры{advCount > 0 ? ` (${advCount})` : ""}</span>
                  <span aria-hidden="true" className="text-[10px]">{moreFiltersOpen ? "▴" : "▾"}</span>
                </button>
              );
            })()}
          </div>

          {/* Expandable secondary desktop filters */}
          {moreFiltersOpen && (
            <div className="hidden sm:flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-neutral-100">
              <select
                value={contract}
                onChange={(e) => setContract(e.target.value)}
                aria-label="Способ оформления"
                className={`h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  contract
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                }`}
              >
                {CONTRACT_TYPE_OPTIONS.map((c) => (
                  <option key={c.value || "any_ct"} value={c.value} className="bg-white text-neutral-900">
                    {c.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1">
                {FORMATS.map((f) => (
                  <button
                    key={f.value || "any"}
                    type="button"
                    onClick={() => setFormat(format === f.value ? "" : f.value)}
                    className={`px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      format === f.value
                        ? "bg-neutral-950 text-white border-neutral-950"
                        : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {[
                  { v: "", l: "Все" },
                  { v: "fulltime", l: "В штат" },
                  { v: "freelance", l: "Заказы" },
                ].map((e) => (
                  <button
                    key={e.v || "all_emp"}
                    type="button"
                    onClick={() => setEmployment(employment === e.v ? "" : e.v)}
                    className={`px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      employment === e.v
                        ? "bg-neutral-950 text-white border-neutral-950"
                        : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                    }`}
                  >
                    {e.l}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => { setOnlySites((v) => { if (!v) setOnlyTelegram(false); return !v; }); }}
                className={`px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  onlySites ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                }`}
              >
                Сайты компаний
              </button>
              <button
                type="button"
                onClick={() => setDirectOnly((v) => !v)}
                className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  directOnly ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                Без агентств
              </button>
              <button
                type="button"
                onClick={() => setItAccredited((v) => !v)}
                className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  itAccredited ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                🏛 ИТ-аккредитация
              </button>
              <button
                type="button"
                onClick={() => setNoFrequent((v) => !v)}
                className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  noFrequent ? "bg-neutral-900 text-white border-neutral-900" : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                Без вечных
              </button>
              <select
                aria-label="Минимальная зарплата"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                className="h-8 px-2.5 rounded-lg text-xs font-medium border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 transition-colors"
              >
                <option value="">Любая ЗП</option>
                <option value="150000">от 150к ₽</option>
                <option value="250000">от 250к ₽</option>
                <option value="350000">от 350к ₽</option>
              </select>
              <select
                aria-label="Сортировка"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-8 px-2.5 rounded-lg text-xs font-medium border border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 transition-colors"
              >
                <option value="newest">Свежие</option>
                <option value="salary_desc">По зарплате ↓</option>
              </select>
              <button
                type="button"
                onClick={() => setHideSeen((v) => !v)}
                className={`px-2.5 h-8 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  hideSeen ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                }`}
              >
                Без просмотренных
              </button>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={copyFriendDigest}
                  title="Скопировать топ-5 вакансий из текущей выдачи для отправки другу в Telegram"
                  className="px-2.5 h-8 text-xs font-medium rounded-lg border border-neutral-300 bg-white text-neutral-800 hover:border-neutral-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedDigest ? "Подборка скопирована ✓" : "Подборка для друга"}
                </button>
              )}
            </div>
          )}

          {/* Recent searches quick chips */}
          {recentSearches.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-xs">
              <span className="text-neutral-400 shrink-0">Недавние:</span>
              {recentSearches.map((term) => (
                <span
                  key={term}
                  className="inline-flex items-center rounded-md border border-neutral-200 bg-neutral-50 text-neutral-700 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setQ(term)}
                    className="px-2 py-0.5 hover:text-black cursor-pointer"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    aria-label={`Удалить поиск ${term}`}
                    onClick={() => {
                      setRecentSearches((prev) => {
                        const nxt = prev.filter((x) => x !== term);
                        try { localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(nxt)); } catch {}
                        return nxt;
                      });
                    }}
                    className="pr-1.5 py-0.5 text-neutral-400 hover:text-black cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          {activeFilterPills.length > 0 && (
            <div
              role="status"
              aria-label="Активные фильтры ленты"
              className="mt-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-950 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                  {activeFilterPills.length === 1 ? "Включён фильтр:" : `Включены фильтры (${activeFilterPills.length}):`}
                </span>
                {activeFilterPills.map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={pill.clear}
                    title="Нажмите, чтобы снять этот фильтр"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white border border-amber-300 text-neutral-950 hover:border-amber-600 hover:bg-amber-100/50 font-semibold cursor-pointer transition-colors"
                  >
                    <span>{pill.label}</span>
                    <span className="text-amber-700 font-bold" aria-hidden="true">×</span>
                  </button>
                ))}
                {!onlySaved && siteTotal && siteTotal > total && (
                  <span className="text-amber-900/80">
                    · показано {total} из {siteTotal}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => { resetAll(); setOnlyLast24h(false); }}
                className="px-2.5 py-1 rounded-lg bg-neutral-950 text-white hover:bg-neutral-800 font-semibold cursor-pointer transition-colors shrink-0"
              >
                Сбросить все ×
              </button>
            </div>
          )}

          {correctedQuery && q.trim() && (
            <div className="mt-2 rounded-lg border border-sky-200 bg-sky-50/80 px-3 py-1.5 text-xs text-sky-950 flex flex-wrap items-center gap-1.5">
              <span>Исправлена раскладка: показаны результаты для</span>
              <button
                type="button"
                onClick={() => setQ(correctedQuery)}
                className="font-semibold underline decoration-sky-400 underline-offset-2 hover:text-sky-700 cursor-pointer"
              >
                «{correctedQuery}»
              </button>
            </div>
          )}

          {/* Calm secondary meta-row */}
          <div className="mt-2 flex flex-nowrap sm:flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 overflow-x-auto sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-x-2.5 gap-y-1 shrink-0 sm:shrink whitespace-nowrap">
              <span>Найдено: <strong className="text-neutral-950">{total}</strong></span>
              {medianRub && (
                <span>
                  · медиана <strong className="font-mono text-neutral-950">{medianRub.toLocaleString("ru-RU")} ₽</strong>
                </span>
              )}
              {tag && (
                <button
                  type="button"
                  onClick={() => setTag("")}
                  className="px-2 py-0.5 rounded-md bg-neutral-950 text-white font-mono text-xs cursor-pointer"
                >
                  #{tag} ×
                </button>
              )}
              {contactFilter && (
                <button
                  type="button"
                  onClick={() => setContactFilter("")}
                  className="px-2 py-0.5 rounded-md bg-neutral-950 text-white font-mono text-xs cursor-pointer"
                >
                  {contactFilter} ×
                </button>
              )}
              {savedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setOnlySaved((v) => !v); setOnlyApplied(false); setOnlyHidden(false); }}
                  className={`underline underline-offset-4 cursor-pointer ${onlySaved ? "text-neutral-950 font-semibold" : "hover:text-black"}`}
                >
                  Сохранённые ({savedIds.length})
                </button>
              )}
              {onlySaved && visibleItems.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="px-2 py-0.5 rounded-md bg-neutral-950 text-white text-xs font-medium cursor-pointer"
                >
                  ⚖️ Сравнить ({Math.min(3, visibleItems.length)})
                </button>
              )}
              {appliedCount > 0 && (
                <button
                  type="button"
                  onClick={() => { setOnlyApplied((v) => !v); setOnlySaved(false); setOnlyHidden(false); }}
                  className={`underline underline-offset-4 cursor-pointer ${onlyApplied ? "text-emerald-800 font-semibold" : "hover:text-black"}`}
                >
                  Отклики ({appliedCount})
                </button>
              )}
              {lastHourCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyLastHour((v) => !v)}
                  className={`inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 cursor-pointer ${onlyLastHour ? "text-neutral-950 font-semibold" : "hover:text-black"}`}
                >
                  <span suppressHydrationWarning>За час (+{lastHourCount})</span>
                </button>
              )}
              {hiddenIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setOnlyHidden((v) => !v); setOnlySaved(false); setOnlyApplied(false); }}
                  className={`inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 cursor-pointer ${onlyHidden ? "text-neutral-950 font-semibold" : "hover:text-black"}`}
                >
                  ↺ Скрыто ({hiddenIds.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setOnlyLast24h((v) => !v)}
                className={`inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 cursor-pointer ${onlyLast24h ? "text-neutral-950 font-semibold" : "hover:text-black"}`}
              >
                За 24ч
              </button>
              <button
                type="button"
                onClick={() => { setFormat("remote"); setWithSalary(true); }}
                className="inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 hover:text-black cursor-pointer"
                title="Удалённо + с указанной вилкой"
              >
                Топ-условия
              </button>
              <button
                type="button"
                onClick={() => setExcludeOpen((v) => !v)}
                className={`inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 cursor-pointer ${(exTerms.length > 0 || excludedCompanies.length > 0) ? "text-amber-800 font-semibold" : "hover:text-black"}`}
              >
                − Исключить{(exTerms.length + excludedCompanies.length) > 0 ? ` (${exTerms.length + excludedCompanies.length})` : ""}
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => { resetAll(); setOnlyLast24h(false); }}
                  className="px-2 py-0.5 rounded-md border border-neutral-300 text-neutral-800 hover:border-neutral-950 hover:text-black font-medium cursor-pointer"
                >
                  Сбросить всё
                </button>
              )}
            </div>

            <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-3 shrink-0">
              <a
                href={buildTgSubscribeUrl({
                  r: role, f: format, e: employment, ct: contract, c: city, cn: country, g: grade,
                  t: tag, s: withSalary, ms: minSalary, k: onlySites ? "career_site" : onlyTelegram ? "telegram" : "", q: q.trim(),
                })}
                target="_blank"
                rel="nofollow noopener noreferrer"
                onClick={() => uxTrack("bot_cta_click", { label: hasActiveFilters ? "filter_bar_active" : "filter_bar_default" })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  hasActiveFilters
                    ? "bg-[#C2410C] text-white hover:bg-[#9A3412]"
                    : "bg-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] hover:bg-[#FFEDD5]"
                }`}
                title="Получать новые вакансии по этому фильтру в @gitjobru_bot"
              >
                <span className="sm:hidden">{hasActiveFilters ? "Ловить в TG" : "В Telegram"}</span>
                <span className="hidden sm:inline">{hasActiveFilters ? "Ловить по фильтру в TG" : "Подписаться в TG"}</span>
              </a>
              <button
                type="button"
                onClick={() => { setSwipeIdx(0); setSwipeOpen(true); }}
                className="sm:hidden inline-flex items-center px-2.5 py-1 rounded-md border border-neutral-300 bg-white text-neutral-900 font-medium cursor-pointer whitespace-nowrap"
              >
                Свайп
              </button>
              <button
                type="button"
                onClick={shareFilter}
                className="inline-flex items-center py-1.5 sm:py-0.5 underline underline-offset-4 text-neutral-600 hover:text-black cursor-pointer whitespace-nowrap"
              >
                {copied ? "Скопировано ✓" : "Поделиться фильтром"}
              </button>
            </div>
          </div>


          {excludeOpen && (
            <div className="mt-2.5 p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="exclude-terms" className="text-neutral-700 font-medium">Минус-слова / теги:</label>
              <input
                id="exclude-terms"
                type="text"
                value={excludeInput}
                onChange={(e) => {
                  setExcludeInput(e.target.value);
                  try { localStorage.setItem("gitjob_exclude_terms", e.target.value); } catch {}
                }}
                placeholder="1с, офис, крипта, php"
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-md border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-neutral-900"
              />
              {excludedCompanies.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExcludedCompanies([]);
                    try { localStorage.removeItem("gitjob_exclude_companies"); } catch {}
                  }}
                  className="px-2 py-1 rounded-md border border-neutral-300 bg-white text-neutral-700 hover:border-neutral-900 cursor-pointer"
                >
                  Скрытые компании ({excludedCompanies.length}) ×
                </button>
              )}
            </div>
          )}

          </>
          )}

          {/* Mobile Filters Bottom-Sheet */}
          {filtersOpen && (
            <div
              className="fixed inset-0 z-50 bg-black/40 flex items-end sm:hidden"
              onClick={() => setFiltersOpen(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="mobile-filters-title"
                className="w-full max-h-[85vh] overflow-y-auto bg-white rounded-t-2xl p-5 space-y-4 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                  <h2 id="mobile-filters-title" className="text-base font-bold text-neutral-950">Фильтры</h2>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    aria-label="Закрыть фильтры"
                    className="w-10 h-10 flex items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 text-2xl leading-none"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-neutral-600">Формат работы</div>
                  <div className="flex flex-wrap gap-2">
                    {FORMATS.map((f) => (
                      <button
                        key={f.value || "m_any"}
                        type="button"
                        onClick={() => setFormat(format === f.value ? "" : f.value)}
                        className={`px-3.5 h-10 text-sm rounded-lg border ${
                          format === f.value ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-neutral-600">Тип занятости</div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { v: "", l: "Все" },
                      { v: "fulltime", l: "В штат" },
                      { v: "freelance", l: "Разовые заказы" },
                    ].map((e) => (
                      <button
                        key={e.v || "m_all_emp"}
                        type="button"
                        onClick={() => setEmployment(employment === e.v ? "" : e.v)}
                        className={`px-3.5 h-10 text-sm rounded-lg border ${
                          employment === e.v ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"
                        }`}
                      >
                        {e.l}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="mb-3">
                      <span className="block text-xs font-medium text-neutral-600 mb-1">Страна</span>
                      <CountrySelect value={country} onChange={setCountry} counts={countryCounts} variant="mobile" />
                    </div>
                    <label htmlFor="m-city" className="block text-xs font-medium text-neutral-600 mb-1">Город</label>
                    <select
                      id="m-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-900"
                    >
                      <option value="">Любой город</option>
                      {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="m-grade" className="block text-xs font-medium text-neutral-600 mb-1">Уровень</label>
                    <select
                      id="m-grade"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full h-11 px-3 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-900"
                    >
                      {GRADES.map((g) => <option key={g.value || "m_any_g"} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="m-contract" className="block text-xs font-medium text-neutral-600 mb-1">Оформление</label>
                  <select
                    id="m-contract"
                    value={contract}
                    onChange={(e) => setContract(e.target.value)}
                    className="w-full h-11 px-3 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  >
                    {CONTRACT_TYPE_OPTIONS.map((c) => (
                      <option key={c.value || "m_any_ct"} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setWithSalary((v) => !v)}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${withSalary ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    С вилкой
                  </button>
                  <button
                    type="button"
                    onClick={() => { setOnlySites((v) => { if (!v) setOnlyTelegram(false); return !v; }); }}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${onlySites ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    Сайты компаний
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectOnly((v) => !v)}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${directOnly ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    Без агентств
                  </button>
                  <button
                    type="button"
                    onClick={() => setItAccredited((v) => !v)}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${itAccredited ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    🏛 ИТ-аккредитация
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoFrequent((v) => !v)}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${noFrequent ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    Без вечных
                  </button>
                  <button
                    type="button"
                    onClick={() => setHideSeen((v) => !v)}
                    className={`px-3.5 h-10 text-sm rounded-lg border ${hideSeen ? "bg-neutral-950 text-white border-neutral-950" : "bg-white text-neutral-800 border-neutral-300"}`}
                  >
                    Без просмотренных
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="m-minsal" className="block text-xs font-medium text-neutral-600 mb-1">Зарплата</label>
                    <select
                      id="m-minsal"
                      value={minSalary}
                      onChange={(e) => setMinSalary(e.target.value)}
                      className="w-full h-11 px-3 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-900"
                    >
                      <option value="">Любая ЗП</option>
                      <option value="150000">от 150к ₽</option>
                      <option value="250000">от 250к ₽</option>
                      <option value="350000">от 350к ₽</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="m-sort" className="block text-xs font-medium text-neutral-600 mb-1">Сортировка</label>
                    <select
                      id="m-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full h-11 px-3 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-900"
                    >
                      <option value="newest">Свежие</option>
                      <option value="salary_desc">По зарплате ↓</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-neutral-200">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => { resetAll(); setFiltersOpen(false); }}
                      className="px-4 h-11 rounded-lg border border-neutral-300 text-neutral-800 text-sm font-medium"
                    >
                      Сбросить
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="flex-1 h-11 rounded-lg bg-neutral-950 text-white text-sm font-semibold"
                  >
                    Показать ({total})
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {!fixedHub && sinceVisitCount > 0 && !sinceVisitDismissed && (
        <div
          data-testid="since-visit-banner"
          className="my-3 rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-sky-950"
        >
          <div className="flex items-center gap-2">
            <span>✨</span>
            <span>
              {onlySinceVisit ? (
                <>Показаны новые вакансии с вашего прошлого визита (<strong>+{sinceVisitCount}</strong>)</>
              ) : sinceProfileCount > 0 && sinceProfileCount < sinceVisitCount ? (
                <>С прошлого визита: <strong>+{sinceProfileCount} по вашему профилю</strong> <span className="text-sky-700">(всего +{sinceVisitCount})</span></>
              ) : (
                <>С вашего прошлого визита появилось <strong>+{sinceVisitCount}</strong> новых вакансий</>
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlySinceVisit((v) => !v)}
              className="px-2.5 py-1 rounded-md bg-sky-900 text-white text-xs font-medium hover:bg-sky-950 transition-colors cursor-pointer"
            >
              {onlySinceVisit ? "Показать всю ленту" : "Показать"}
            </button>
            <a
              href={buildTgSubscribeUrl({
                r: role,
                f: format,
                g: grade,
                c: city,
                co: country,
                q: q.trim(),
              })}
              target="_blank"
              rel="nofollow noopener noreferrer"
              onClick={() => uxTrack("bot_cta_click", { label: "since_visit_banner" })}
              className="px-2.5 py-1 rounded-md border border-sky-300 bg-white text-sky-950 text-xs font-medium hover:border-sky-700 transition-colors"
              title="Получать новые вакансии в Telegram без ожидания"
            >
              🔔 В Telegram
            </a>
            <button
              type="button"
              onClick={() => {
                setSinceVisitDismissed(true);
                setOnlySinceVisit(false);
              }}
              aria-label="Скрыть уведомление"
              className="px-1.5 py-1 text-sky-700 hover:text-sky-950 cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {!fixedHub && hasActiveFilters && !tgBarDismissed && !onlySaved && !onlyApplied && !onlyHidden && visibleItems.length > 0 && (
        <div
          data-testid="smart-tg-bar"
          className="my-3 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-neutral-800"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span aria-hidden="true">🔔</span>
            <span className="leading-snug">
              {recent24h !== null && recent24h > 0 ? (
                q.trim() ? (
                  <>По запросу «<strong className="text-neutral-950">{q.trim()}</strong>» за сутки вышло <strong className="text-neutral-950">{recent24h}</strong> вакансий - получать сразу в Telegram?</>
                ) : (
                  <>По этому фильтру за сутки вышло <strong className="text-neutral-950">{recent24h}</strong> новых вакансий - получать сразу в Telegram?</>
                )
              ) : q.trim() ? (
                <>Новые вакансии по запросу «<strong className="text-neutral-950">{q.trim()}</strong>» будут приходить сразу в Telegram</>
              ) : (
                <>Настроили фильтр? Новые вакансии по нему будут приходить сразу в Telegram</>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={buildTgSubscribeUrl({
                r: role, f: format, e: employment, ct: contract, c: city, cn: country, g: grade,
                t: tag, s: withSalary, ms: minSalary, k: onlySites ? "career_site" : onlyTelegram ? "telegram" : "", q: q.trim(),
              })}
              target="_blank"
              rel="nofollow noopener noreferrer"
              onClick={() => uxTrack("bot_cta_click", { label: "smart_tg_bar" })}
              className="px-3 py-1.5 rounded-md bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
            >
              Подписаться в @gitjobru_bot →
            </a>
            <button
              type="button"
              onClick={() => setTgBarDismissed(true)}
              aria-label="Скрыть подсказку"
              className="px-1.5 py-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {hasNew && !fixedHub && (
        <div className="my-4">
          <button
            onClick={() => fetchFeed(role, tag, format, employment, city, grade, withSalary, q, 0, false, contactFilter, onlySites)}
            className="w-full py-2.5 px-4 bg-black text-white text-sm font-medium hover:bg-neutral-800 transition cursor-pointer"
          >
            Появились новые задачи - обновить ленту ↑
          </button>
        </div>
      )}

      {onlyHidden && hiddenIds.length > 0 && (
        <div className="my-3 px-3 py-2 rounded-lg border border-neutral-300 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-black">
            Скрытые вакансии ({hiddenIds.length}) - нажмите <strong>↺ Вернуть</strong> на нужной или верните все сразу
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setHiddenIds([]);
                setOnlyHidden(false);
                try { localStorage.removeItem(HIDDEN_KEY); } catch {}
              }}
              className="px-2.5 py-1 bg-black text-white text-xs cursor-pointer hover:opacity-85"
            >
              ↺ Вернуть все ({hiddenIds.length})
            </button>
            <button
              onClick={() => setOnlyHidden(false)}
              className="underline underline-offset-2 text-neutral-600 hover:text-black cursor-pointer"
            >
              Назад в ленту
            </button>
          </div>
        </div>
      )}
<div className="divide-y divide-neutral-200/70 min-h-[600px]">
        {!fixedHub && (
          <div className="py-2 border-b border-neutral-200">
            <PersonalRadar
              profile={radarProfile}
              onChange={(next) => {
                setRadarProfile(next);
                try { localStorage.setItem("gitjob_radar_profile", JSON.stringify(next)); } catch {}
              }}
              onApplyToFeed={(p) => {
                if (p.role) setRole(p.role);
                if (p.format) setFormat(p.format);
                if (p.minSalary) { setMinSalary(p.minSalary); setWithSalary(true); }
                if (p.tags.length) setQ(p.tags[0]);
              }}
              presets={
                <>
                  <span className="text-neutral-300 shrink-0" aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = grade === "entry" ? "" : "entry";
                      setGrade(next);
                      if (next) uxTrack("filter_click", { label: "chip:entry" });
                    }}
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${grade === "entry" ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"}`}
                  >
                    Джунам и стажёрам
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = role === "management" ? "" : "management";
                      setRole(next);
                      if (next) uxTrack("filter_click", { label: "chip:management" });
                    }}
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${role === "management" ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"}`}
                  >
                    Руководителям
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormat("remote");
                      setMinSalary("350000");
                      setWithSalary(true);
                      uxTrack("filter_click", { label: "chip:remote_350k" });
                    }}
                    className="inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    Удалёнка 350к+
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !itAccredited;
                      setItAccredited(next);
                      if (next) uxTrack("filter_click", { label: "chip:it_accredited" });
                    }}
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${itAccredited ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"}`}
                  >
                    ИТ-аккредитация
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !onlySites;
                      setOnlySites(next);
                      if (next) setOnlyTelegram(false);
                      if (next) uxTrack("filter_click", { label: "chip:direct_sites" });
                    }}
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${onlySites ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"}`}
                  >
                    Напрямую
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = employment === "freelance" ? "" : "freelance";
                      setEmployment(next);
                      if (next) uxTrack("filter_click", { label: "chip:freelance" });
                    }}
                    className={`inline-flex items-center min-h-[28px] px-2.5 py-1 rounded-lg border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${employment === "freelance" ? "border-[#C2410C] bg-[#C2410C] text-white" : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"}`}
                  >
                    Заказы
                  </button>
                </>
              }
            />
          </div>
        )}

        {visibleItems.length === 0 && !loading && !pinnedLoading && (
          <div className="my-10 p-8 sm:p-12 rounded-xl border border-neutral-200 text-center">
            <p className="text-xl font-medium text-black">
              {onlySaved
                ? prunedExpiredSaved > 0
                  ? "Сохранённые вакансии уже устарели"
                  : "В сохранённых пока пусто"
                : onlyApplied
                ? prunedExpiredApplied > 0
                  ? "Отмеченные отклики уже ушли в архив"
                  : "Отмеченных откликов пока нет"
                : q.trim()
                ? `По запросу «${q.trim()}» свежих задач сейчас нет`
                : "По этим фильтрам свежих задач сейчас нет"}
            </p>
            <p className="mt-2 text-sm text-neutral-500 max-w-md mx-auto leading-relaxed">
              {onlySaved
                ? prunedExpiredSaved > 0
                  ? "Ранее отложенные вакансии уже закрылись или истёк их срок актуальности, поэтому мы очистили счётчик. Нажмите ☆ на свежих карточках в ленте."
                  : "Нажмите ☆ на любой карточке в ленте, чтобы отложить задачу на потом."
                : onlyApplied
                ? prunedExpiredApplied > 0
                  ? "Вакансии, на которые вы откликались ранее, уже закрылись или устарели, поэтому мы очистили счётчик в шапке."
                  : "Когда вы откликнетесь на вакансию, она появится в этом списке, чтобы удобно отслеживать ответы."
                : "Радар проверяет 420+ источников каждые 90 секунд. Подпишитесь на этот фильтр в Telegram-боте - пришлём уведомление сразу, как только появится подходящая вакансия."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {!onlySaved && !onlyApplied && (
                <a
                  href={buildTgSubscribeUrl({
                    r: role, f: format, e: employment, ct: contract, c: city, cn: country, g: grade,
                    t: tag, s: withSalary, ms: minSalary, k: onlySites ? "career_site" : onlyTelegram ? "telegram" : "", q: q.trim(),
                  })}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  onClick={() => uxTrack("bot_cta_click", { label: "empty_search_cta" })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-neutral-950 text-white hover:bg-neutral-800 transition-colors"
                >
                  <span aria-hidden="true">🔔</span>
                  <span>Подписаться на появление в TG</span>
                </a>
              )}
              <button
                onClick={() => {
                  resetAll();
                  setPrunedExpiredSaved(0);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-neutral-950 border border-amber-500 hover:bg-amber-300 transition cursor-pointer"
              >
                {siteTotal && !onlySaved ? `Показать все ${siteTotal} вакансий (сбросить фильтры)` : "Сбросить фильтры"}
              </button>
              <button
                onClick={() => {
                  resetAll();
                  setFormat("remote");
                  setPrunedExpiredSaved(0);
                }}
                className="px-4 py-2 text-xs rounded-lg border border-neutral-300 text-neutral-900 hover:border-neutral-900 transition-colors cursor-pointer"
              >
                Показать удалёнку
              </button>
            </div>
          </div>
        )}

                {visibleItems.map((v, idx) => {
          const sal = formatSalary(v);
          const wf = formatWorkFormat(v.work_format);
          const curDay = dayLabel(v.published_at);
          const prevDay = idx > 0 ? dayLabel(visibleItems[idx - 1].published_at) : null;
          const showDayHeader = curDay !== prevDay;
          return (
            <Fragment key={v.id}>
            <div>
              {showDayHeader && (
                <div className="pt-6 pb-2 text-xs font-medium text-[#78716C]">
                  {curDay}
                </div>
              )}
              <article
                onClick={(e) => {
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    window.location.href = `/vacancy/${v.id}`;
                    return;
                  }
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  openVacancy(v);
                }}
                className={`mb-3 py-4 sm:py-5 px-4 sm:px-5 rounded-2xl cursor-pointer group transition-all ${seenIds.includes(v.id) ? "opacity-60" : ""} ${flashIds.includes(v.id) ? "bg-[#FFF7ED] border border-[#FDBA74]" : idx % 2 === 1 ? "feed-row-alt" : "feed-row-base"}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-4 text-sm text-[#57534E] mb-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0 flex-1">
                    <h2 className="inline">
                      <a
                        href={`/vacancy/${v.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (typeof window !== "undefined" && window.innerWidth >= 768 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                            e.preventDefault();
                            openVacancy(v);
                          }
                        }}
                        className="text-[17.5px] sm:text-[19.5px] leading-snug font-bold text-[#1C1917] group-hover:text-[#C2410C] inline-block transition-colors"
                      >
                        {highlightQuery(v.title, q)}
                      </a>
                    </h2>
                    {v.company ? (
                      <span className="text-neutral-700 font-medium">{highlightQuery(v.company, q)}</span>
                    ) : (
                      <span className="text-neutral-400 text-xs">{fallbackSourceLabel(v)}</span>
                    )}
                    {wf && <span className="text-neutral-600">· {wf}</span>}
                    {v.location && v.location.toLowerCase() !== "удалённо" && (
                      <span className="text-neutral-600">· {v.location}</span>
                    )}
                    {v.employment_type === "freelance" && (
                      <span className="rounded-md border border-neutral-900 text-neutral-950 px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wide">
                        разовый заказ
                      </span>
                    )}
                    {v.employment_type === "parttime" && (
                      <span className="rounded-md border border-neutral-300 text-neutral-700 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wide">
                        part-time
                      </span>
                    )}
                    {((Date.now() - new Date(v.published_at).getTime()) < 3 * 60 * 60 * 1000) && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800"
                        title="Опубликована менее 3 часов назад - высокий шанс быстрого ответа"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                        свежая
                      </span>
                    )}
                    <AbroadBadge geoKind={getVacancyGeoKind(v)} countryCode={v.country_code} />
                    {(() => {
                      const rm = computeRadarMatch(v, radarProfile);
                      if (!rm) return null;
                      return (
                        <span
                          className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800"
                          title="Совпадение с вашим стеком в Моём радаре"
                        >
                          {rm.matched}/{rm.total} совп.
                        </span>
                      );
                    })()}
                    {v.is_english && (
                      <span className="rounded-md border border-neutral-300 px-1.5 py-0.5 text-[11px] uppercase text-neutral-800">
                        EN
                      </span>
                    )}
                    {(v.contract_types || []).slice(0, 2).map((ct) => (
                      <span
                        key={ct}
                        className="rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700"
                        title={`Оформление: ${formatContractLabel(ct)}`}
                      >
                        {formatContractBadge(ct)}
                      </span>
                    ))}
                    {v.source_kind === "career_site" && !(v.source_url || "").includes("career.habr.com") && (
                      <span
                        className="inline-flex items-center gap-1 border border-emerald-200 bg-emerald-50 text-emerald-900 rounded-md px-2 py-0.5 text-xs font-medium"
                        title="Вакансия собрана напрямую с официального карьерного сайта компании, без посредников"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                        Сайт компании
                      </span>
                    )}
                    {(v.contact_posts_30d ?? 0) >= 1 && (v.contact_posts_30d ?? 0) <= 2 && v.contact_entity === "contact" && (
                      <span
                        className="inline-flex items-center gap-1 border border-emerald-200/80 bg-emerald-50/70 text-emerald-800 rounded-md px-1.5 py-0.5 text-[11px] font-medium"
                        title={`Редкий автор в Telegram (${v.contact_posts_30d} за 30 дн.) - вероятно прямой контакт тимлида или HR без агентства`}
                      >
                        Прямой контакт
                      </span>
                    )}
                    {(v.contact_posts_30d ?? 0) >= 9 && (
                      <span
                        className="text-[11px] font-mono text-amber-800"
                        title={`Частые публикации (${v.contact_posts_30d} за 30 дн.) - вероятно агентство или массовый найм`}
                      >
                        · частые публикации ({v.contact_posts_30d}/мес)
                      </span>
                    )}
                    {(v.contact_repeats_30d ?? 0) >= 3 && (v.contact_posts_30d ?? 0) < 9 && (
                      <span
                        className="text-[11px] font-mono text-amber-800"
                        title={`Похожая роль публиковалась этим контактом ${v.contact_repeats_30d}× за 30 дн.`}
                      >
                        · повтор ×{v.contact_repeats_30d}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-x-2 gap-y-1 shrink-0 w-full sm:w-auto sm:pt-0.5 whitespace-nowrap">
                    {sal && (() => {
                      const tier = salaryTier(v, medianRub);
                      const rubHint = formatRubHint(v);
                      const cls =
                        tier === "top"
                          ? "px-2.5 py-0.5 rounded-lg bg-[#ECFDF5] border border-[#6EE7B7] text-[#065F46] text-[15px] sm:text-[16px] font-mono font-bold"
                          : tier === "high"
                          ? "px-2 py-0.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-[15px] sm:text-[16px] font-mono font-bold"
                          : "px-2 py-0.5 rounded-lg bg-[#F7F4EE] border border-[#E7E1D6] text-[#1C1917] text-[14.5px] sm:text-[15.5px] font-mono font-bold";
                      const tip =
                        tier === "top"
                          ? `${rubHint ? `${rubHint} · ` : ""}Топ-10% зарплат на gitjob.ru`
                          : tier === "high"
                          ? `${rubHint ? `${rubHint} · ` : ""}Выше медианы рынка на gitjob.ru`
                          : rubHint || undefined;
                      return (
                        <span className={cls} title={tip}>
                          {tier === "top" ? `↑ ${sal}` : sal}
                        </span>
                      );
                    })()}
                    {!sal && v.market_salary_hint && (
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-[#78716C]"
                        title={`Расчётный ориентир рынка по базе GitJob для этой роли и грейда: ${Math.round(v.market_salary_hint.p25 / 1000)}–${Math.round(v.market_salary_hint.p75 / 1000)}к ₽ (компания вилку не указала)`}
                      >
                        <span className="font-medium text-[#57534E]">~{Math.round(v.market_salary_hint.p25 / 1000)}–{Math.round(v.market_salary_hint.p75 / 1000)}к ₽</span>
                        <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-[#F7F4EE] text-[#78716C] border border-[#E7E1D6]/70">рынок</span>
                      </span>
                    )}
                    {appliedMap[v.id] ? (
                      <span className="text-[11px] font-mono text-emerald-700 font-medium">✓ отклик</span>
                    ) : seenIds.includes(v.id) ? (
                      <button
                        onClick={(e) => unmarkSeen(v.id, e)}
                        className="inline-flex items-center min-h-[28px] sm:min-h-0 text-[11px] text-neutral-600 hover:text-black transition cursor-pointer"
                        title="Вернуть в непросмотренные"
                      >
                        просмотрено ×
                      </button>
                    ) : null}
                    {(() => {
                      const tf = timeFreshClass(v.published_at);
                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-xs cursor-help ${tf.cls}`}
                          title={formatSourcePublishedLabel(v)}
                        >
                          {tf.hot && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />}
                          {timeAgo(v.published_at)}
                        </span>
                      );
                    })()}
                    <span className="inline-flex items-center gap-2 sm:gap-1.5 ml-auto sm:ml-0">
                    <button
                      onClick={(e) => toggleSideCompare(v, e)}
                      className={`inline-flex items-center justify-center min-h-[32px] min-w-[32px] sm:min-h-0 sm:min-w-0 text-xs rounded-md border sm:px-1.5 sm:py-0.5 transition-colors cursor-pointer ${
                        sideCompareItems.some((x) => x.id === v.id)
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-300 text-neutral-600 hover:border-neutral-900 hover:text-black"
                      }`}
                      title={sideCompareItems.some((x) => x.id === v.id) ? "Убрать из сравнения" : "Добавить к сравнению (до 3 вакансий)"}
                      aria-label="Сравнить вакансию"
                    >
                      ⇄
                    </button>
                    <button
                      onClick={(e) => toggleSave(v.id, e)}
                      className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] sm:min-h-0 sm:min-w-0 text-xs rounded-md border border-neutral-300 sm:px-2 sm:py-0.5 hover:border-neutral-900 text-neutral-800 transition-colors cursor-pointer"
                      title="Сохранить в закладки браузера"
                      aria-label="Сохранить вакансию"
                    >
                      {savedIds.includes(v.id) ? "★" : "☆"}
                    </button>
                    {onlyHidden ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          undoHide(v.id);
                        }}
                        className="inline-flex items-center justify-center min-h-[32px] sm:min-h-0 text-xs rounded-md border border-neutral-950 px-2.5 sm:px-2 py-0.5 bg-neutral-950 text-white cursor-pointer hover:opacity-85"
                        title="Вернуть вакансию обратно в ленту"
                      >
                        ↺ Вернуть
                      </button>
                    ) : (
                      <button
                        onClick={(e) => hideVacancy(v.id, e)}
                        className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] sm:min-h-0 sm:min-w-0 text-xs rounded-md border border-neutral-300 sm:px-1.5 sm:py-0.5 text-neutral-600 hover:border-neutral-900 hover:text-black transition-colors cursor-pointer"
                        title="Скрыть из ленты"
                        aria-label="Скрыть вакансию"
                      >
                        ✕
                      </button>
                    )}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 text-[15.5px] sm:text-[17.5px] leading-[1.64] font-normal text-neutral-800 group-hover:text-black">
                  {highlightQuery(v.task_summary, q)}
                </p>
                {appliedMap[v.id] && (
                  <ApplyTrackerRow
                    vacancyId={v.id}
                    appliedIso={appliedMap[v.id]}
                    meta={appliedMetaMap[v.id]}
                    onChange={updateAppliedMeta}
                    compact
                  />
                )}

                {!fixedHub && v.tags && v.tags.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {v.tags.slice(0, 4).map((t) => (
                      <button
                        key={t}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTag(t);
                          setOnlySaved(false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`inline-flex items-center min-h-[26px] sm:min-h-0 px-2 py-0.5 rounded-md text-xs font-mono border transition cursor-pointer ${
                          tag === t
                            ? "bg-[#FFF7ED] border-[#C2410C] text-[#9A3412] font-semibold"
                            : "bg-[#F7F4EE] border-[#E7E1D6] text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"
                        }`}
                      >
                        {highlightQuery(t, q)}
                      </button>
                    ))}
                  </div>
                )}
              {onlyApplied && (
                  <div
                    className="mt-3 pt-2.5 border-t border-neutral-200 flex flex-wrap items-center gap-2 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      aria-label="Статус отклика"
                      value={appliedMeta[v.id]?.status || "Откликнулся"}
                      onChange={(e) => {
                        const next = { ...appliedMeta, [v.id]: { status: e.target.value, note: appliedMeta[v.id]?.note || "" } };
                        setAppliedMeta(next);
                        try { localStorage.setItem("gitjob_applied_meta", JSON.stringify(next)); } catch {}
                      }}
                      className="h-8 px-2 rounded-md border border-neutral-300 bg-white text-neutral-900"
                    >
                      <option value="Откликнулся">Откликнулся</option>
                      <option value="Собеседование">Собеседование</option>
                      <option value="Оффер">Оффер</option>
                      <option value="Отказ">Отказ</option>
                    </select>
                    <input
                      type="text"
                      value={appliedMeta[v.id]?.note || ""}
                      onChange={(e) => {
                        const next = { ...appliedMeta, [v.id]: { status: appliedMeta[v.id]?.status || "Откликнулся", note: e.target.value } };
                        setAppliedMeta(next);
                        try { localStorage.setItem("gitjob_applied_meta", JSON.stringify(next)); } catch {}
                      }}
                      placeholder="Короткая заметка (дата интервью, контакт…)"
                      className="flex-1 min-w-[160px] h-8 px-2.5 rounded-md border border-neutral-300 bg-white text-neutral-900"
                    />
                  </div>
                )}
              </article>
            </div>

            {(idx === 3 || (idx > 3 && (idx - 3) % 10 === 0)) && (() => {
              const slot = Math.floor((idx - 3) / 10);
              const promo = FEED_PROMOS[(promoOffset + slot) % FEED_PROMOS.length];
              return (
                <aside aria-label="Проект команды GitJob" className="py-4">
                  <div className={`p-4 sm:p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${promo.theme.box}`}>
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span className={`w-9 h-9 rounded-lg text-white inline-flex items-center justify-center shrink-0 mt-0.5 ${promo.theme.iconBg}`} aria-hidden="true">
                        <PromoIcon kind={promo.icon} />
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <div className={`text-[11px] font-medium ${promo.theme.badgeText}`}>
                          {promo.badge}
                        </div>
                        <div className="text-sm sm:text-[15px] font-semibold text-neutral-950 leading-snug">
                          {promo.titlePrefix}
                          <span className={promo.theme.highlightText}>{promo.highlight}</span>
                          {promo.titleSuffix || ""}
                        </div>
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {promo.description}
                        </p>
                      </div>
                    </div>
                    <a
                      href={promo.href}
                      target={promo.href.startsWith("http") ? "_blank" : undefined}
                      rel={promo.href.startsWith("http") ? "nofollow noopener noreferrer" : undefined}
                      className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold transition-colors shrink-0 self-start sm:self-center ${promo.theme.btnHover}`}
                    >
                      <span>{promo.cta}</span>
                    </a>
                  </div>
                </aside>
              );
            })()}
            </Fragment>
          );
        })}
      </div>

      {!fixedHub && !onlySaved && visibleItems.length > 0 && items.length < total && (
        <div className="pt-8 pb-4 text-center">
          <button
            onClick={() => fetchFeed(role, tag, format, employment, city, grade, withSalary, q, items.length, true, contactFilter, onlySites)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-6 text-sm font-semibold rounded-lg border border-neutral-400 bg-neutral-100 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors cursor-pointer shadow-2xs"
          >
            {loading ? "Загружаем..." : "Показать ещё вакансии ▾"}
          </button>
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          className="fixed inset-0 z-50 bg-[#1C1917]/45 backdrop-blur-[2px] flex justify-end"
          onClick={closeVacancy}
        >
          <div
            className="w-full max-w-2xl bg-[#FBF9F5] text-[#1C1917] h-full overflow-y-auto sm:border-l sm:border-[#E7E1D6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              if (!touchStartRef.current || !selected) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - touchStartRef.current.x;
              const dy = t.clientY - touchStartRef.current.y;
              touchStartRef.current = null;
              if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
              const idx = visibleItems.findIndex((x) => x.id === selected.id);
              if (idx < 0) return;
              if (dx < 0 && idx < visibleItems.length - 1) {
                openVacancy(visibleItems[idx + 1]);
              } else if (dx > 0 && idx > 0) {
                openVacancy(visibleItems[idx - 1]);
              }
            }}
          >
            {/* Sticky top navigation bar */}
            <div className="sticky top-0 z-20 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E7E1D6] px-4 sm:px-8 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#78716C] min-w-0">
                <span className="sm:hidden">← свайп →</span>
                <span className="hidden sm:inline">← / → следующая · Esc закрыть</span>
                <span className="px-1.5 py-0.5 rounded bg-[#EFECE4] text-[#44403C] font-semibold">
                  {Math.max(1, visibleItems.findIndex((x) => x.id === selected.id) + 1)} / {visibleItems.length}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={`/vacancy/${selected.id}`}
                  className="hidden sm:inline-flex items-center h-8 px-2.5 rounded-lg border border-[#E7E1D6] bg-white text-[11px] font-medium text-[#57534E] hover:border-[#C2410C] hover:text-[#9A3412] transition-colors mr-1"
                  title="Открыть вакансию на отдельной странице"
                >
                  Отдельно ↗
                </a>
                <button
                  onClick={() => {
                    const idx = visibleItems.findIndex((x) => x.id === selected.id);
                    if (idx > 0) openVacancy(visibleItems[idx - 1]);
                  }}
                  disabled={visibleItems.findIndex((x) => x.id === selected.id) <= 0}
                  className="w-8 h-8 border border-[#E7E1D6] bg-white rounded-lg text-sm text-[#1C1917] hover:border-[#C2410C] hover:text-[#C2410C] disabled:opacity-30 cursor-pointer transition-colors"
                  title="Предыдущая задача (←)" aria-label="Предыдущая вакансия"
                >
                  ←
                </button>
                <button
                  onClick={() => {
                    const idx = visibleItems.findIndex((x) => x.id === selected.id);
                    if (idx >= 0 && idx < visibleItems.length - 1) openVacancy(visibleItems[idx + 1]);
                  }}
                  disabled={(() => {
                    const idx = visibleItems.findIndex((x) => x.id === selected.id);
                    return idx === -1 || idx >= visibleItems.length - 1;
                  })()}
                  className="w-8 h-8 border border-[#E7E1D6] bg-white rounded-lg text-sm text-[#1C1917] hover:border-[#C2410C] hover:text-[#C2410C] disabled:opacity-30 cursor-pointer transition-colors"
                  title="Следующая задача (→)" aria-label="Следующая вакансия"
                >
                  →
                </button>
                <button
                  onClick={closeVacancy}
                  className="w-8 h-8 rounded-lg text-xl leading-none text-[#57534E] hover:bg-[#1C1917] hover:text-white transition-colors cursor-pointer ml-1"
                  aria-label="Закрыть"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-4 pb-10 sm:px-8 sm:py-6 space-y-4">
              {/* Hero header card: title, company, salary + immediate Apply CTA */}
              <div className="rounded-2xl bg-white border border-[#E7E1D6] p-4 sm:p-5 shadow-2xs space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {selected.employment_type === "freelance" || selected.employment_type === "parttime" ? (
                      <button
                        type="button"
                        onClick={() => {
                          const empVal = selected.employment_type!;
                          uxTrack("filter_click", { label: `drawer_employment:${empVal}` });
                          closeVacancy();
                          if (fixedHub) {
                            router.push(`/?employment=${encodeURIComponent(empVal)}`);
                          } else {
                            setEmployment(empVal);
                          }
                        }}
                        title={selected.employment_type === "freelance" ? "Показать все разовые заказы" : "Показать все вакансии Part-time"}
                        className="rounded-md border border-[#E7E1D6] bg-[#F7F4EE] px-2 py-0.5 font-medium text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412] transition-colors cursor-pointer"
                      >
                        {selected.employment_type === "freelance" ? "Разовый заказ" : "Part-time"}
                      </button>
                    ) : (
                      <span className="rounded-md border border-[#E7E1D6] bg-[#F7F4EE] px-2 py-0.5 font-medium text-[#57534E]">
                        В штат
                      </span>
                    )}
                    {(() => {
                      const GRADE_LABELS: Record<string, string> = {
                        intern: "Стажировка",
                        internship: "Стажировка",
                        junior: "Junior",
                        middle: "Middle",
                        senior: "Senior",
                        lead: "Lead",
                        staff: "Staff",
                      };
                      const gradeLabel = selected.grade && selected.grade !== "any"
                        ? (GRADE_LABELS[selected.grade.toLowerCase()] || selected.grade)
                        : null;
                      const gVal = selected.grade ? (selected.grade.toLowerCase() === "internship" ? "intern" : selected.grade.toLowerCase()) : "";
                      const seenBadges = new Set<string>(gradeLabel ? [gradeLabel.toLowerCase()] : []);
                      const uniqueContracts = (selected.contract_types || []).filter((ct) => {
                        const lbl = formatContractBadge(ct).toLowerCase();
                        if (seenBadges.has(lbl)) return false;
                        seenBadges.add(lbl);
                        return true;
                      });
                      return (
                        <>
                          {gradeLabel && (
                            <button
                              type="button"
                              onClick={() => {
                                uxTrack("filter_click", { label: `drawer_grade:${gVal}` });
                                closeVacancy();
                                if (fixedHub) {
                                  router.push(`/?grade=${encodeURIComponent(gVal)}`);
                                } else {
                                  setGrade(gVal);
                                }
                              }}
                              title={`Показать все вакансии уровня ${gradeLabel}`}
                              className="rounded-md border border-[#E7E1D6] bg-[#F7F4EE] px-2 py-0.5 font-medium text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412] transition-colors cursor-pointer"
                            >
                              {gradeLabel}
                            </button>
                          )}
                          {uniqueContracts.map((ct) => (
                            <button
                              type="button"
                              key={ct}
                              onClick={() => {
                                uxTrack("filter_click", { label: `drawer_contract:${ct}` });
                                closeVacancy();
                                if (fixedHub) {
                                  router.push(`/?contract=${encodeURIComponent(ct)}`);
                                } else {
                                  setContract(ct);
                                }
                              }}
                              className="rounded-md border border-[#E7E1D6] bg-[#F7F4EE] px-2 py-0.5 font-medium text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412] transition-colors cursor-pointer"
                              title={`Показать все вакансии: ${formatContractLabel(ct)}`}
                            >
                              {formatContractBadge(ct)}
                            </button>
                          ))}
                        </>
                      );
                    })()}
                    <AbroadBadge geoKind={getVacancyGeoKind(selected)} countryCode={selected.country_code} />
                    <span className="ml-auto font-mono text-[11px] text-[#78716C]" title={formatSourcePublishedLabel(selected)}>
                      {timeAgo(selected.published_at)}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-[26px] font-bold leading-tight tracking-tight text-[#1C1917] pt-0.5">
                    {highlightQuery(selected.title, q)}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#57534E]">
                    {selected.company && (
                      <span className="font-semibold text-[#1C1917]">{selected.company}</span>
                    )}
                    {selected.company && formatWorkFormat(selected.work_format) && <span className="text-[#D6CFC2]">·</span>}
                    {formatWorkFormat(selected.work_format) && (
                      <button
                        type="button"
                        onClick={() => {
                          const wfVal = selected.work_format!;
                          uxTrack("filter_click", { label: `drawer_format:${wfVal}` });
                          closeVacancy();
                          if (fixedHub) {
                            router.push(`/?format=${encodeURIComponent(wfVal)}`);
                          } else {
                            setFormat(wfVal);
                          }
                        }}
                        title={`Показать все вакансии: ${formatWorkFormat(selected.work_format)}`}
                        className="hover:text-[#C2410C] hover:underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {formatWorkFormat(selected.work_format)}
                      </button>
                    )}
                    {selected.location && selected.location.toLowerCase() !== "удалённо" && (
                      <>
                        <span className="text-[#D6CFC2]">·</span>
                        <span>{selected.location}</span>
                      </>
                    )}
                    {companyInfo?.matched && (
                      <>
                        <span className="text-[#D6CFC2]">·</span>
                        <a
                          href="#modal-employer-block"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline underline-offset-2"
                        >
                          <span>✓ ФНС{companyInfo.is_it_accredited ? " · ИТ-аккредитация" : ""}</span>
                          <span>↓</span>
                        </a>
                      </>
                    )}
                  </div>
                </div>

                {/* Decision bar: Salary + Primary Apply CTA right on first screen */}
                <div className="pt-3 border-t border-[#E7E1D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    {formatSalary(selected) ? (
                      <div className="text-lg sm:text-xl font-mono font-bold text-[#15803D] leading-tight">
                        {formatSalary(selected)}
                      </div>
                    ) : selected.market_salary_hint ? (
                      <div className="flex items-baseline gap-2">
                        <span className="text-base sm:text-lg font-mono font-bold text-[#1C1917]">
                          ~{Math.round(selected.market_salary_hint.p25 / 1000)}–{Math.round(selected.market_salary_hint.p75 / 1000)}к ₽
                        </span>
                        <span className="text-[11px] text-[#78716C]">ориентир рынка</span>
                      </div>
                    ) : (
                      <div className="text-xs text-[#78716C]">Вилка не указана</div>
                    )}
                    {formatSourcePublishedLabel(selected) && (
                      <div className="text-[11px] text-[#78716C] mt-0.5">
                        {formatSourcePublishedLabel(selected)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(() => {
                      const rawContact = (selected.contact || "").trim();
                      const contactHref = rawContact
                        ? rawContact.startsWith("@")
                          ? `https://t.me/${rawContact.slice(1)}`
                          : rawContact.includes("@") && !rawContact.startsWith("http")
                            ? `mailto:${rawContact}`
                            : safeExternalUrl(rawContact)
                        : null;
                      const primaryHref = safeExternalUrl(selected.apply_url) || contactHref || safeExternalUrl(selected.source_url);
                      const primaryLabel = safeExternalUrl(selected.apply_url)
                        ? "Откликнуться ↗"
                        : rawContact && rawContact.startsWith("@")
                          ? `Написать ${rawContact} ↗`
                          : "Открыть источник ↗";
                      return primaryHref ? (
                        <a
                          href={primaryHref}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          onClick={() => { trackApplyClick(selected.id, safeExternalUrl(selected.apply_url) ? "apply" : "contact"); setJustAppliedId(selected.id); }}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
                        >
                          <span>{primaryLabel}</span>
                        </a>
                      ) : null;
                    })()}
                    <button
                      type="button"
                      onClick={(e) => toggleSave(selected.id, e)}
                      className={`inline-flex items-center justify-center h-10 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        savedIds.includes(selected.id)
                          ? "border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]"
                          : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"
                      }`}
                      title="Сохранить в закладки"
                    >
                      {savedIds.includes(selected.id) ? "★" : "☆"}
                    </button>
                  </div>
                </div>
              </div>

              {/* БЛОК 1: Главный фокус - суть задачи и стек */}
              <div className="p-4 sm:p-5 rounded-2xl border border-[#E7E1D6] bg-[#FFFBF5]">
                <div className="text-xs font-semibold text-[#9A3412] mb-1.5">
                  Суть задачи
                </div>
                <p className="text-[15.5px] sm:text-[16.5px] font-medium leading-[1.6] text-[#1C1917]">
                  {q.trim() ? highlightQuery(selected.task_summary, q) : <GlossaryText text={selected.task_summary} />}
                </p>
                {!fixedHub && selected.tags && selected.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3.5 pt-3 border-t border-[#F3DFC1]/70">
                    {selected.tags.map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setTag(t);
                          setOnlySaved(false);
                          setSelected(null);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E7E1D6] text-xs font-mono text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412] transition-colors cursor-pointer"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <VacancyTrustPassport vacancy={selected} companyInfo={companyInfo} />
              </div>

              <div className="rounded-2xl border border-[#E7E1D6] bg-white p-4 sm:p-6 shadow-2xs">
                <StructuredDetails text={selected.details} withTopBorder={false} />
              </div>

            {(() => {
              const hasVacancyExact = Boolean(selected.office_address);
              const hasCompanyOffice = Boolean(
                !hasVacancyExact &&
                companyInfo?.site_office_address &&
                companyInfo?.site_office_lat != null &&
                companyInfo?.site_office_lon != null
              );
              const showMap = hasVacancyExact || hasCompanyOffice || selected.geo_lat != null || Boolean(selected.metro);
              if (!showMap) return null;
              return (
                <div className="mt-4">
                  <VacancyLocationMap
                    vacancyId={selected.id}
                    location={selected.location}
                    countryCode={selected.country_code}
                    officeAddress={hasCompanyOffice ? companyInfo?.site_office_address : selected.office_address}
                    geoLat={hasCompanyOffice ? companyInfo?.site_office_lat : selected.geo_lat}
                    geoLon={hasCompanyOffice ? companyInfo?.site_office_lon : selected.geo_lon}
                    metro={hasCompanyOffice ? (companyInfo?.site_office_metro || selected.metro) : selected.metro}
                    isForeign={isForeignVacancy(selected)}
                    isApproximate={hasCompanyOffice}
                    workFormat={selected.work_format}
                    officeCity={hasCompanyOffice ? companyInfo?.site_office_city : null}
                    sourceUrl={hasCompanyOffice ? companyInfo?.site_office_source_url : null}
                  />
                </div>
              );
            })()}

            <div className="mt-5 p-4 rounded-2xl border border-[#E7E1D6] bg-white shadow-2xs space-y-3">
              {/* Основные действия */}
              <div className="flex flex-wrap items-center gap-2">
                {safeExternalUrl(selected.apply_url) && (
                  <a
                    href={safeExternalUrl(selected.apply_url)!}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    onClick={() => { trackApplyClick(selected.id, "apply"); setJustAppliedId(selected.id); }}
                    className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
                  >
                    <ExternalFavicon url={selected.apply_url} size={14} className="bg-white/90 p-0.5" />
                    <span>Откликнуться ↗</span>
                  </a>
                )}
                {(selected.apply_url || "").toLowerCase().includes("hh.ru") &&
                  safeExternalUrl(companyInfo?.engineering_links?.careers || companyInfo?.website_url) && (
                    <a
                      href={safeExternalUrl(companyInfo?.engineering_links?.careers || companyInfo?.website_url)!}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 text-xs font-medium hover:bg-emerald-100 transition-colors"
                      title="Перейти напрямую на официальный сайт компании без агрегатора"
                    >
                      <span>Карьерный сайт компании ↗</span>
                    </a>
                  )}
                {selected.contact && (
                  <a
                    href={
                      selected.contact.startsWith("@")
                        ? `https://t.me/${selected.contact.slice(1)}`
                        : selected.contact.includes("@")
                        ? `mailto:${selected.contact}`
                        : selected.source_url
                    }
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    onClick={() => { trackApplyClick(selected.id, "contact"); setJustAppliedId(selected.id); }}
                    className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-neutral-300 text-neutral-900 text-xs font-medium hover:border-neutral-900 hover:bg-neutral-950 hover:text-white transition-colors"
                  >
                    Написать {selected.contact}
                  </a>
                )}
                <button
                  onClick={(e) => toggleSave(selected.id, e)}
                  className={`inline-flex items-center justify-center h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    savedIds.includes(selected.id)
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-300 text-neutral-800 hover:border-neutral-900 hover:text-black"
                  }`}
                >
                  {savedIds.includes(selected.id) ? "★ Сохранено" : "☆ Сохранить"}
                </button>
                <button
                  onClick={(e) => toggleApplied(selected.id, e)}
                  className={`inline-flex items-center justify-center h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    appliedMap[selected.id]
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-neutral-300 text-neutral-800 hover:border-neutral-900 hover:text-black"
                  }`}
                >
                  {appliedMap[selected.id] ? "✓ Откликнулся" : "✓ Отметить отклик"}
                </button>
                <button
                  onClick={(e) => toggleSideCompare(selected, e)}
                  className={`inline-flex items-center justify-center h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    sideCompareItems.some((x) => x.id === selected.id)
                      ? "border-neutral-950 bg-neutral-950 text-white"
                      : "border-neutral-300 text-neutral-800 hover:border-neutral-900 hover:text-black"
                  }`}
                >
                  {sideCompareItems.some((x) => x.id === selected.id) ? "⇄ В сравнении" : "⇄ Сравнить"}
                </button>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`${window.location.origin}/vacancy/${selected.id}`);
                      setJobCopied(true);
                      setTimeout(() => setJobCopied(false), 2000);
                    } catch {}
                  }}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-neutral-300 text-neutral-800 text-xs font-medium hover:border-neutral-900 hover:text-black transition-colors cursor-pointer"
                >
                  {jobCopied ? "Ссылка скопирована ✓" : "Поделиться"}
                </button>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(`https://gitjob.ru/vacancy/${selected.id}`)}&text=${encodeURIComponent(`${selected.title}${selected.company ? ` в ${selected.company}` : ""} - нашёл на gitjob.ru`)}`}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-neutral-300 text-neutral-800 text-xs font-medium hover:border-neutral-900 hover:text-black transition-colors"
                  title="Переслать знакомому в Telegram"
                >
                  ↗ Другу в TG
                </a>
                <a
                  href={safeExternalUrl(selected.source_url) || "#"}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-neutral-300 text-neutral-700 text-xs font-medium hover:border-neutral-900 hover:text-black transition-colors"
                >
                  {selected.source_kind === "career_site" ? ((selected.source_url || "").includes("career.habr.com") ? "Хабр Карьера ↗" : "Сайт компании ↗") : "Источник в Telegram ↗"}
                </a>
              </div>

              {justAppliedId === selected.id && (
                <div
                  data-testid="post-apply-drawer-box"
                  className="rounded-lg border border-emerald-200/90 bg-emerald-50/75 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950"
                >
                  <span>✓ Отклик зафиксирован. Напомнить через 4 дня или присылать похожие в Telegram?</span>
                  <div className="inline-flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`https://t.me/gitjobru_bot?start=fu_${selected.id}`}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      onClick={() => uxTrack("bot_cta_click", { label: "post_apply_followup_modal" })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-700 bg-white text-emerald-950 font-semibold hover:bg-emerald-100 transition-colors"
                      title="Бот через 4 дня спросит, ответили ли вам, и подскажет мягкий follow-up"
                    >
                      ⏰ Напомнить через 4 дня
                    </a>
                    <a
                      href={buildTgSubscribeUrl({
                        r: selected.role_category || "",
                        f: selected.work_format === "remote" ? "remote" : "",
                        g: selected.grade && selected.grade !== "any" ? selected.grade : "",
                      })}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      onClick={() => uxTrack("bot_cta_click", { label: "post_apply_modal" })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-950 text-white font-semibold hover:bg-neutral-800 transition-colors"
                    >
                      🔔 Похожие в TG →
                    </a>
                    <button
                      type="button"
                      onClick={() => setJustAppliedId(null)}
                      aria-label="Скрыть подсказку"
                      className="text-emerald-700/70 hover:text-emerald-950 cursor-pointer px-1"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* Второстепенное управление лентой и модерация */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-neutral-500">
                <button
                  onClick={(e) => hideVacancy(selected.id, e)}
                  className="hover:text-neutral-950 transition-colors cursor-pointer"
                  title="Скрыть из ленты и перейти к следующей"
                >
                  ✕ Скрыть
                </button>
                {seenIds.includes(selected.id) && (
                  <button
                    onClick={() => {
                      unmarkSeen(selected.id);
                      setSelected(null);
                    }}
                    className="hover:text-neutral-950 transition-colors cursor-pointer"
                    title="Снять отметку «просмотрено»"
                  >
                    ↺ Не прочитано
                  </button>
                )}
                {selected.company && (
                  <button
                    type="button"
                    onClick={() => {
                      const key = selected.company!.toLowerCase();
                      const next = Array.from(new Set([...excludedCompanies, key]));
                      setExcludedCompanies(next);
                      try { localStorage.setItem("gitjob_exclude_companies", JSON.stringify(next)); } catch {}
                      closeVacancy();
                    }}
                    className="hover:text-neutral-950 transition-colors cursor-pointer"
                  >
                    Скрыть все от {selected.company}
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await fetch(`/api/vacancies/${selected.id}/report`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ reason: "outdated_or_scam" }),
                      });
                      setReportedId(selected.id);
                    } catch {}
                  }}
                  className="hover:text-neutral-950 transition-colors cursor-pointer"
                >
                  {reportedId === selected.id ? "Жалоба отправлена ✓" : "Неактуально / Скам"}
                </button>
              </div>
            </div>


            {/* БЛОК 3: О работодателе, ФНС и история финансов (скрываем полностью, если данных нет) */}
            {(selected.company || companyInfo || (selected.contact_posts_30d ?? 0) > 0) && (
            <div id="modal-employer-block" className="mt-5 p-4 rounded-xl border border-sky-200/80 bg-sky-50/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-sky-900">
                  О работодателе и проверка ФНС
                </span>
                {safeExternalUrl(companyInfo?.website_url) && (
                  <a
                    href={safeExternalUrl(companyInfo?.website_url)!}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-900 hover:text-black underline underline-offset-4"
                  >
                    <ExternalFavicon url={companyInfo!.website_url!} size={14} />
                    <span>{companyInfo!.website_url!.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗</span>
                  </a>
                )}
              </div>

              <TrustBadge
                companyInfo={companyInfo}
                sourceKind={selected.source_kind}
                contactPosts30d={selected.contact_posts_30d}
                contactEntity={selected.contact_entity}
              />

              {selected.company && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200/80 bg-white px-3 py-2 text-xs">
                  <span className="text-neutral-700">Новые вакансии <strong>{selected.company}</strong> сразу в Telegram:</span>
                  <a
                    href={`https://t.me/gitjobru_bot?start=vc_${selected.id}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-950 text-white font-medium hover:bg-neutral-800 shrink-0"
                  >
                    🔔 Следить за компанией
                  </a>
                </div>
              )}

              {companyInfo && (companyInfo.site_summary || companyInfo.company_type || companyInfo.is_it_accredited) && (
                <div className="p-3.5 rounded-lg border border-sky-200/70 bg-white/90 text-sm space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {companyInfo.company_type && (
                      <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-xs">
                        {companyInfo.company_type}
                      </span>
                    )}
                    {companyInfo.is_it_accredited && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                        ИТ-аккредитация
                      </span>
                    )}
                  </div>
                  {companyInfo.site_summary && (
                    <p className="text-neutral-800 leading-relaxed text-xs sm:text-sm">{companyInfo.site_summary}</p>
                  )}
                  {companyInfo.hiring_benefits?.benefits && companyInfo.hiring_benefits.benefits.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {companyInfo.hiring_benefits.benefits.map((b, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md border border-neutral-200 bg-neutral-50 text-xs text-neutral-700">
                          {b}
                        </span>
                      ))}
                    </div>
                  )}
                  {companyInfo.engineering_links && Object.keys(companyInfo.engineering_links).length > 0 && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      {Object.entries(companyInfo.engineering_links).map(([k, href]) => (
                        <a
                          key={k}
                          href={href}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4"
                        >
                          <ExternalFavicon url={href} size={14} />
                          <span>{k === "careers" ? "Карьера" : k === "github" ? "GitHub" : k === "blog" ? "Техблог" : k === "docs" ? "Docs" : "Telegram"} ↗</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {companyInfo && <CompanyHistoryBlock companyInfo={companyInfo} />}

              {(selected.contact_posts_30d ?? 0) > 0 && (
                <div className="px-3.5 py-2 rounded-lg border border-sky-200/70 bg-white/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-neutral-700">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        (selected.contact_posts_30d ?? 0) <= 2
                          ? "bg-emerald-500"
                          : (selected.contact_posts_30d ?? 0) >= 9
                          ? "bg-amber-500"
                          : "bg-neutral-400"
                      }`}
                    />
                    <span>
                      {(selected.contact_posts_30d ?? 0) <= 2 ? (
                        <>
                          <strong className="font-medium text-black">Редкий {selected.contact_entity === "contact" ? "контакт" : "работодатель"}</strong>
                          {" "}({selected.contact_posts_30d} за 30 дн.) · вероятно прямой найм
                        </>
                      ) : (selected.contact_posts_30d ?? 0) >= 9 ? (
                        <>
                          <strong className="font-medium text-black">Частые публикации</strong>
                          {" "}({selected.contact_posts_30d} за 30 дн.) · агентство или массовый найм
                        </>
                      ) : (
                        <>
                          <strong className="font-medium text-black">Активный {selected.contact_entity === "contact" ? "рекрутер" : "найм"}</strong>
                          {" "}· {selected.contact_posts_30d} вакансий за 30 дн.
                        </>
                      )}
                      {(selected.contact_repeats_30d ?? 0) >= 2 && (
                        <span className="text-neutral-500"> · похожая роль ×{selected.contact_repeats_30d}</span>
                      )}
                    </span>
                  </div>
                  {(selected.contact_posts_30d ?? 0) > 1 && selected.contact_key && !fixedHub && (
                    <button
                      onClick={() => {
                        setContactFilter(selected.contact_key || "");
                        setSelected(null);
                      }}
                      className="font-mono text-[11px] text-black underline underline-offset-2 hover:opacity-70 cursor-pointer shrink-0"
                    >
                      Все вакансии ({selected.contact_posts_30d}) →
                    </button>
                  )}
                </div>
              )}
            </div>
            )}
            <div className="mt-5"><VacancyFitQuiz vacancy={selected} onSearchSkills={(q) => { setSelected(null); setQ(q); }} /></div>
            <div className="mt-5"><VacancyMatchDraft vacancyId={selected.id} vacancy={selected} /></div>
            <div className="mt-4"><VacancyPrepCard key={selected.id} vacancyId={selected.id} /></div>

            {similarList.length > 0 && (
              <div className="mt-8 pt-6 border-t border-neutral-200 space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold">
                  Похожие свежие вакансии
                </div>
                <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-lg">
                  {similarList.map((sim) => (
                    <a
                      key={sim.id}
                      href={`/vacancy/${sim.id}`}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                          e.preventDefault();
                          openVacancy(sim);
                        }
                      }}
                      className="block p-3 hover:bg-neutral-50 transition-colors"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-semibold text-neutral-950">{sim.title}</span>
                        {formatSalary(sim) && (
                          <span className="font-mono text-xs font-semibold text-neutral-800 shrink-0">{formatSalary(sim)}</span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-600 mt-0.5">
                        {[sim.company, formatWorkFormat(sim.work_format), sim.location].filter(Boolean).join(" · ")}
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Липкая нижняя панель быстрых действий на мобильных */}
            <div className="sm:hidden sticky bottom-0 -mx-4 mt-6 px-4 py-3 bg-[#FBF9F5]/95 backdrop-blur-sm border-t border-[#E7E1D6] flex items-center gap-2 z-10">
              {safeExternalUrl(selected.apply_url) ? (
                <a
                  href={safeExternalUrl(selected.apply_url)!}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  onClick={() => { trackApplyClick(selected.id, "apply"); setJustAppliedId(selected.id); }}
                  className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
                >
                  <ExternalFavicon url={selected.apply_url!} size={14} className="bg-white/90 p-0.5" />
                  <span>Откликнуться ↗</span>
                </a>
              ) : selected.contact ? (
                <a
                  href={
                    selected.contact.startsWith("@")
                      ? `https://t.me/${selected.contact.slice(1)}`
                      : selected.contact.includes("@")
                      ? `mailto:${selected.contact}`
                      : safeExternalUrl(selected.source_url) || "#"
                  }
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
                >
                  Написать {selected.contact}
                </a>
              ) : (
                <a
                  href={safeExternalUrl(selected.source_url) || "#"}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#C2410C] text-white text-xs font-semibold hover:bg-[#9A3412] transition-colors"
                >
                  Открыть источник ↗
                </a>
              )}
              <button
                type="button"
                onClick={(e) => toggleSave(selected.id, e)}
                className={`inline-flex items-center justify-center h-10 px-3.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                  savedIds.includes(selected.id)
                    ? "border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]"
                    : "border-[#E7E1D6] bg-white text-[#44403C] hover:border-[#C2410C]"
                }`}
              >
                {savedIds.includes(selected.id) ? "★ Сохранено" : "☆ Сохранить"}
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
      {freshToastCount > 0 && undoHideId === null && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-neutral-950 text-white px-4 py-2 text-xs font-medium flex items-center gap-2.5 shadow-lg">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>
            +{freshToastCount}{" "}
            {freshToastCount === 1 ? "свежая вакансия" : freshToastCount < 5 ? "свежие вакансии" : "свежих вакансий"}
          </span>
          {hasNew && (
            <button
              type="button"
              onClick={() => {
                setHasNew(false);
                setFreshToastCount(0);
                window.scrollTo({ top: 0, behavior: "smooth" });
                fetchFeed(role, tag, format, employment, city, grade, withSalary, q, 0, false, contactFilter, onlySites);
              }}
              className="underline underline-offset-2 font-semibold cursor-pointer"
            >
              Показать ↑
            </button>
          )}
        </div>
      )}
      {undoHideId !== null && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-neutral-950 text-white px-4 py-2 text-xs font-mono flex items-center gap-3 shadow-lg">
          <span>Вакансия скрыта</span>
          <button
            onClick={() => undoHide(undoHideId)}
            className="underline underline-offset-2 font-semibold cursor-pointer"
          >
            Отменить
          </button>
        </div>
      )}

      {showTop && !selected && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Наверх"
          title="Наверх"
          className="fixed bottom-14 right-3 sm:bottom-[64px] sm:right-4 z-30 w-9 h-9 rounded-full bg-white/95 backdrop-blur border border-[#D6CFC2] text-[#292524] text-sm hover:border-[#C2410C] hover:text-[#C2410C] transition-colors cursor-pointer shadow-sm"
        >
          ↑
        </button>
      )}

      {/* Compare Saved Vacancies Modal (p. 20) */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" onClick={() => setCompareOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-title"
            className="w-full max-w-4xl max-h-[85vh] overflow-auto bg-white rounded-xl border border-neutral-200 shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <h2 id="compare-title" className="text-lg font-bold text-neutral-950">Сравнение сохранённых вакансий</h2>
              <button type="button" onClick={() => setCompareOpen(false)} aria-label="Закрыть сравнение" className="w-9 h-9 rounded-lg text-xl text-neutral-600 hover:bg-neutral-100 cursor-pointer">×</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200">
                    <th className="py-2 pr-3 text-neutral-500 font-medium w-28">Параметр</th>
                    {visibleItems.slice(0, 3).map((v) => (
                      <th key={v.id} className="py-2 px-3 font-bold text-neutral-950">
                        <a href={`/vacancy/${v.id}`} className="hover:underline">{v.title}</a>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  <tr>
                    <td className="py-2.5 pr-3 text-neutral-600">Компания</td>
                    {visibleItems.slice(0, 3).map((v) => <td key={v.id} className="py-2.5 px-3 font-medium">{v.company || "—"}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 text-neutral-600">Вилка</td>
                    {visibleItems.slice(0, 3).map((v) => <td key={v.id} className="py-2.5 px-3 font-mono font-semibold">{formatSalary(v) || "Не указана"}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 text-neutral-600">Формат / Город</td>
                    {visibleItems.slice(0, 3).map((v) => <td key={v.id} className="py-2.5 px-3">{[formatWorkFormat(v.work_format), v.location].filter(Boolean).join(" · ") || "—"}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 text-neutral-600">Источник</td>
                    {visibleItems.slice(0, 3).map((v) => <td key={v.id} className="py-2.5 px-3">{v.source_kind === "career_site" ? "С сайта компании" : "Telegram"}</td>)}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 text-neutral-600">Стек</td>
                    {visibleItems.slice(0, 3).map((v) => <td key={v.id} className="py-2.5 px-3 text-xs text-neutral-700">{(v.tags || []).map((t) => `#${t}`).join(" ") || "—"}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Swipe Deck Mode (p. 19) */}
      {swipeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Свайп-лента вакансий"
          className="fixed inset-0 z-50 bg-white flex flex-col p-4 sm:hidden"
        >
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <span className="text-sm font-bold text-neutral-950">
              Свайп-лента ({Math.min(swipeIdx + 1, visibleItems.length)} / {visibleItems.length})
            </span>
            <button type="button" onClick={() => setSwipeOpen(false)} aria-label="Закрыть свайп-ленту" className="w-10 h-10 rounded-lg text-2xl text-neutral-700 hover:bg-neutral-100">×</button>
          </div>
          {visibleItems[swipeIdx] ? (() => {
            const sv = visibleItems[swipeIdx];
            const sal = formatSalary(sv);
            return (
              <div
                className="flex-1 flex flex-col justify-between py-4"
                onTouchStart={(e) => { swipeTouchRef.current = e.touches[0].clientX; }}
                onTouchEnd={(e) => {
                  if (swipeTouchRef.current === null) return;
                  const dx = e.changedTouches[0].clientX - swipeTouchRef.current;
                  swipeTouchRef.current = null;
                  if (dx > 70) {
                    if (!savedIds.includes(sv.id)) toggleSave(sv.id);
                    setSwipeIdx((i) => i + 1);
                  } else if (dx < -70) {
                    hideVacancy(sv.id);
                  }
                }}
              >
                <div className="rounded-2xl border border-neutral-200 p-5 space-y-3 bg-neutral-50/50">
                  <div className="text-xs text-neutral-600">{[sv.company, formatWorkFormat(sv.work_format), sv.location].filter(Boolean).join(" · ")}</div>
                  <h2 className="text-xl font-bold text-neutral-950 leading-snug">{sv.title}</h2>
                  {sal && <div className="font-mono text-lg font-bold text-emerald-800">{sal}</div>}
                  <p className="text-sm text-neutral-800 leading-relaxed">{sv.task_summary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(sv.tags || []).map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-md border border-neutral-200 bg-white text-xs text-neutral-700">#{t}</span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-center text-xs text-neutral-500">← Свайп влево: скрыть · Вправо: сохранить →</div>
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" onClick={() => hideVacancy(sv.id)} className="h-12 rounded-xl border border-neutral-300 text-neutral-800 font-medium text-sm">✕ Скрыть</button>
                    <a href={`/vacancy/${sv.id}`} className="h-12 rounded-xl border border-neutral-900 text-neutral-950 font-semibold text-sm flex items-center justify-center">Открыть</a>
                    <button type="button" onClick={() => { if (!savedIds.includes(sv.id)) toggleSave(sv.id); setSwipeIdx((i) => i + 1); }} className="h-12 rounded-xl bg-neutral-950 text-white font-semibold text-sm">★ Сохранить</button>
                  </div>
                </div>
              </div>
            );
          })() : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-base font-semibold text-neutral-900">Вы просмотрели все вакансии в текущей подборке!</p>
              <button type="button" onClick={() => setSwipeOpen(false)} className="px-5 h-11 rounded-xl bg-neutral-950 text-white text-sm font-medium">Вернуться к ленте</button>
            </div>
          )}
        </div>
      )}
      {!sideCompareOpen && <CompareBar
        items={sideCompareItems}
        onOpen={() => setSideCompareOpen(true)}
        onRemove={(id) => setSideCompareItems((prev) => prev.filter((x) => x.id !== id))}
        onClear={() => {
          setSideCompareItems([]);
          setSideCompareOpen(false);
        }}
      />}
      {sideCompareOpen && (
        <CompareModal
          items={sideCompareItems}
          onClose={() => setSideCompareOpen(false)}
          onRemove={(id) => {
            setSideCompareItems((prev) => {
              const next = prev.filter((x) => x.id !== id);
              if (next.length === 0) setSideCompareOpen(false);
              return next;
            });
          }}
          onOpenVacancy={(v) => openVacancy(v)}
        />
      )}
    </div>
  );
}
