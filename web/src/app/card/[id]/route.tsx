import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

const API_INTERNAL = process.env.API_INTERNAL_URL || "http://127.0.0.1:8000";

interface StylePreset {
  name: string;
  label: string;
  isLight?: boolean;
  isNewYear?: boolean;
  bg: string;
  bgGradient?: string;
  fg: string;
  muted: string;
  border: string;
  cardBg: string;
  accent: string;
  accentFg: string;
  ctaBg: string;
  ctaFg: string;
  tagPrefix: string;
}

const STYLES: Record<string, StylePreset> = {
  brand_dark: {
    name: "brand_dark", label: "ВАКАНСИЯ ДНЯ", isLight: false, bg: "#0a0a0a", fg: "#fafafa", muted: "#a3a3a3",
    border: "#27272a", cardBg: "#141416", accent: "#fbbf24", accentFg: "#0a0a0a", ctaBg: "#fbbf24", ctaFg: "#0a0a0a", tagPrefix: "#",
  },
  editorial_light: {
    name: "editorial_light", label: "ВАКАНСИЯ ДНЯ", isLight: true, bg: "#f6f5f0", fg: "#0f1115", muted: "#57534e",
    border: "#dcd9ce", cardBg: "#ffffff", accent: "#fbbf24", accentFg: "#0f1115", ctaBg: "#0f1115", ctaFg: "#fafafa", tagPrefix: "#",
  },
  swiss_dark: {
    name: "swiss_dark", label: "СВЕЖАЯ ЗАДАЧА", bg: "#0a0a0a", fg: "#ffffff", muted: "#a3a3a3",
    border: "#262626", cardBg: "#141414", accent: "#f59e0b", accentFg: "#0a0a0a", ctaBg: "#fbbf24", ctaFg: "#0a0a0a", tagPrefix: "#",
  },
  swiss_light: {
    name: "swiss_light", label: "СВЕЖАЯ ЗАДАЧА", isLight: true, bg: "#f6f5f0", fg: "#0f1115", muted: "#525252",
    border: "#dcd9ce", cardBg: "#ffffff", accent: "#fbbf24", accentFg: "#0f1115", ctaBg: "#0f1115", ctaFg: "#ffffff", tagPrefix: "#",
  },
  terminal: {
    name: "terminal", label: "$ gitjob --devops", bg: "#090d0b", fg: "#ecfdf5", muted: "#6ee7b7",
    border: "#14532d", cardBg: "#0d1712", accent: "#22c55e", accentFg: "#052e16", ctaBg: "#22c55e", ctaFg: "#052e16", tagPrefix: "$ ",
  },
  blueprint: {
    name: "blueprint", label: "BACKEND / ARCHITECTURE", bg: "#0b172a", fg: "#f8fafc", muted: "#93c5fd",
    border: "#1e3a8a", cardBg: "#0f2140", accent: "#38bdf8", accentFg: "#082f49", ctaBg: "#f8fafc", ctaFg: "#0b172a", tagPrefix: "#",
  },
  salary_hero: {
    name: "salary_hero", label: "ТОП-ВИЛКА ДНЯ", bg: "#0e0e10", fg: "#ffffff", muted: "#d4d4d4",
    border: "#3f3f46", cardBg: "#18181b", accent: "#fbbf24", accentFg: "#0a0a0a", ctaBg: "#fbbf24", ctaFg: "#0a0a0a", tagPrefix: "#",
  },
  neural_ai: {
    name: "neural_ai", label: "AI / DATA / ML", bg: "#0f0b1e", fg: "#f5f3ff", muted: "#c4b5fd",
    border: "#3b0764", cardBg: "#1a1233", accent: "#22d3ee", accentFg: "#083344", ctaBg: "#22d3ee", ctaFg: "#083344", tagPrefix: "#",
  },
  design_studio: {
    name: "design_studio", label: "DESIGN / UX / UI", isLight: true, bg: "#faf6f0", fg: "#1c1917", muted: "#78716c",
    border: "#e7e5e4", cardBg: "#ffffff", accent: "#f59e0b", accentFg: "#0a0a0a", ctaBg: "#1c1917", ctaFg: "#faf6f0", tagPrefix: "#",
  },
  qa_check: {
    name: "qa_check", label: "[OK] QA / AUTOMATION", bg: "#18181b", fg: "#fafafa", muted: "#a1a3aa",
    border: "#3f3f46", cardBg: "#27272a", accent: "#a3e635", accentFg: "#1a2e05", ctaBg: "#a3e635", ctaFg: "#1a2e05", tagPrefix: "#",
  },
  executive: {
    name: "executive", label: "IT MANAGEMENT / C-LEVEL", bg: "#0a1612", fg: "#f8fafc", muted: "#94a3b8",
    border: "#1e3a32", cardBg: "#10221c", accent: "#fbbf24", accentFg: "#0a1612", ctaBg: "#fbbf24", ctaFg: "#0a1612", tagPrefix: "#",
  },
  mobile_app: {
    name: "mobile_app", label: "MOBILE / iOS / ANDROID", bg: "#0c1220", fg: "#ffffff", muted: "#94a3b8",
    border: "#1e293b", cardBg: "#162033", accent: "#60a5fa", accentFg: "#0c1220", ctaBg: "#60a5fa", ctaFg: "#0c1220", tagPrefix: "#",
  },
  quick_task: {
    name: "quick_task", label: "РАЗОВЫЙ IT-ЗАКАЗ", isLight: true, bg: "#fffbeb", fg: "#1c1917", muted: "#78716c",
    border: "#fcd34d", cardBg: "#ffffff", accent: "#f59e0b", accentFg: "#0a0a0a", ctaBg: "#0a0a0a", ctaFg: "#fef3c7", tagPrefix: "#",
  },
  cybersec: {
    name: "cybersec", label: "SECURITY / APPSEC", bg: "#0b090a", fg: "#ffffff", muted: "#a3a3a3",
    border: "#450a0a", cardBg: "#160d0e", accent: "#ef4444", accentFg: "#ffffff", ctaBg: "#ef4444", ctaFg: "#ffffff", tagPrefix: "#",
  },
  gamedev: {
    name: "gamedev", label: "GAMEDEV / UNITY / UNREAL", bg: "#0b1116", fg: "#f0fdfa", muted: "#99f6e4",
    border: "#134e4a", cardBg: "#111c24", accent: "#2dd4bf", accentFg: "#042f2e", ctaBg: "#2dd4bf", ctaFg: "#042f2e", tagPrefix: "#",
  },
  product_metrics: {
    name: "product_metrics", label: "PRODUCT / ANALYTICS", isLight: true, bg: "#f8fafc", fg: "#0f172a", muted: "#64748b",
    border: "#cbd5e1", cardBg: "#ffffff", accent: "#fbbf24", accentFg: "#0f172a", ctaBg: "#0f172a", ctaFg: "#ffffff", tagPrefix: "#",
  },
  boarding_pass: {
    name: "boarding_pass", label: "BOARDING PASS / NEW TEAM", bg: "#141414", fg: "#ffffff", muted: "#a3a3a3",
    border: "#404040", cardBg: "#1f1f1f", accent: "#fbbf24", accentFg: "#0a0a0a", ctaBg: "#ffffff", ctaFg: "#0a0a0a", tagPrefix: "#",
  },
  ny_midnight_gold: {
    name: "ny_midnight_gold", label: "ОФФЕР 2027 · НОВЫЙ ГОД", isLight: false, isNewYear: true,
    bg: "#071b16", bgGradient: "linear-gradient(145deg, #061813 0%, #0d2e24 52%, #071310 100%)",
    fg: "#f8fafc", muted: "#a7f3d0", border: "#265c4a", cardBg: "#0d251e",
    accent: "#f5c542", accentFg: "#061813", ctaBg: "#f5c542", ctaFg: "#061813", tagPrefix: "#",
  },
  ny_frost_light: {
    name: "ny_frost_light", label: "ЗИМНИЙ ОФФЕР 2027", isLight: true, isNewYear: true,
    bg: "#eef6ff", bgGradient: "linear-gradient(155deg, #eaf3ff 0%, #f8fbff 55%, #dfeeff 100%)",
    fg: "#0c1e38", muted: "#476082", border: "#bdd4f2", cardBg: "#ffffff",
    accent: "#2563eb", accentFg: "#ffffff", ctaBg: "#0c1e38", ctaFg: "#f8fbff", tagPrefix: "#",
  },
  ny_festive_ticket: {
    name: "ny_festive_ticket", label: "БИЛЕТ В 2027 · УДАЛЁНКА", isLight: false, isNewYear: true,
    bg: "#260911", bgGradient: "linear-gradient(145deg, #2b0913 0%, #441120 50%, #1b060c 100%)",
    fg: "#fff7ed", muted: "#f5cba7", border: "#6e2438", cardBg: "#360d19",
    accent: "#f5c542", accentFg: "#1b060c", ctaBg: "#f5c542", ctaFg: "#1b060c", tagPrefix: "#",
  },
  ny_spark_350k: {
    name: "ny_spark_350k", label: "ТОП-ОФФЕР 2027", isLight: false, isNewYear: true,
    bg: "#111015", bgGradient: "linear-gradient(145deg, #111015 0%, #221c12 55%, #0c0c0f 100%)",
    fg: "#fffbeb", muted: "#d6c7a1", border: "#5c4a1e", cardBg: "#1b1812",
    accent: "#fbbf24", accentFg: "#0a0a0a", ctaBg: "#fbbf24", ctaFg: "#0a0a0a", tagPrefix: "#",
  },
};

function pickStyle(
  v: { id: number; role_category?: string; employment_type?: string },
  forcedStyle?: string | null,
  theme?: string | null
): StylePreset {
  if (forcedStyle && STYLES[forcedStyle]) return STYLES[forcedStyle];
  if (theme === "light") return STYLES.editorial_light;
  if (theme === "dark") return STYLES.brand_dark;
  if (v.employment_type === "freelance") return STYLES.quick_task;
  // Clean 50/50 brand rotation (Dark vs Light Editorial) to prevent feed blindness while keeping 100% brand DNA
  return v.id % 2 === 0 ? STYLES.brand_dark : STYLES.editorial_light;
}

function fmtSalary(v: { salary_from?: number | null; salary_to?: number | null; salary_currency?: string | null }): string | null {
  if (!v.salary_from && !v.salary_to) return null;
  const OG_CUR: Record<string, string> = {
    RUB: "руб.", USD: "$", EUR: "€", KZT: "тг", BYN: "BYN", UZS: "сум",
    AMD: "AMD", GEL: "GEL", KGS: "сом", AZN: "AZN", AED: "AED", RSD: "RSD",
    GBP: "GBP", PLN: "PLN", TRY: "TRY",
  };
  const cur = OG_CUR[(v.salary_currency || "RUB").toUpperCase()] || v.salary_currency || "руб.";
  const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  if (v.salary_from && v.salary_to) {
    return v.salary_from === v.salary_to ? `${fmt(v.salary_from)} ${cur}` : `${fmt(v.salary_from)} – ${fmt(v.salary_to)} ${cur}`;
  }
  if (v.salary_from) return `от ${fmt(v.salary_from)} ${cur}`;
  return `до ${fmt(v.salary_to!)} ${cur}`;
}

function fmtWorkFormat(f?: string): string {
  if (f === "remote") return "УДАЛЁННО";
  if (f === "hybrid") return "ГИБРИД";
  if (f === "office") return "ОФИС";
  return "";
}

function pluralYears(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} год`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} года`;
  return `${n} лет`;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = rawId.replace(/\.png$/i, "");
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") === "pinterest" ? "pinterest" : "social";
  const forcedStyle = searchParams.get("style");
  const theme = searchParams.get("theme");
  const customBadge = (searchParams.get("badge") || "").trim().slice(0, 28);

  const width = format === "pinterest" ? 1000 : 1080;
  const height = format === "pinterest" ? 1500 : 1350;
  const isPin = format === "pinterest";

  let v: {
    id: number;
    title: string;
    task_summary: string;
    company?: string | null;
    role_category?: string;
    work_format?: string;
    employment_type?: string;
    location?: string | null;
    salary_from?: number | null;
    salary_to?: number | null;
    salary_currency?: string | null;
    tags?: string[];
    source_kind?: string;
    contact_posts_30d?: number;
  } | null = null;

  let insightsData: { roles?: Array<{ role: string; label?: string; median_rub?: number; count?: number }> } | null = null;

  try {
    const [vRes, insRes] = await Promise.allSettled([
      fetch(`${API_INTERNAL}/api/vacancies/${id}`, { cache: "no-store" }),
      fetch(`${API_INTERNAL}/api/insights`, { cache: "no-store" }),
    ]);
    if (vRes.status === "fulfilled" && vRes.value.ok) v = await vRes.value.json();
    if (insRes.status === "fulfilled" && insRes.value.ok) insightsData = await insRes.value.json();
  } catch {}

  if (!v) return new Response("Not found", { status: 404 });

  let compInfo: {
    status?: string;
    reg_year?: number | null;
    is_it_okved?: boolean;
    is_it_accredited?: boolean;
  } | null = null;
  if (v.company) {
    try {
      const cRes = await fetch(
        `${API_INTERNAL}/api/company?name=${encodeURIComponent(v.company)}`,
        { cache: "no-store" }
      );
      if (cRes.ok) {
        const cj = await cRes.json();
        if (cj?.found && cj?.company) compInfo = cj.company;
      }
    } catch {}
  }

  let roleMedian = 190000;
  let roleLabel = "ИТ-рынок";
  if (insightsData?.roles && v.role_category) {
    const foundRole = insightsData.roles.find((r) => r.role === v!.role_category);
    if (foundRole?.median_rub) roleMedian = foundRole.median_rub;
    if (foundRole?.label) roleLabel = foundRole.label;
  }

  const topSal = v.salary_to || v.salary_from || 0;
  const salRubApprox =
    v.salary_currency === "RUB"
      ? topSal
      : v.salary_currency === "USD"
      ? topSal * 95
      : v.salary_currency === "EUR"
      ? topSal * 103
      : 0;
  const isAboveMedian = salRubApprox > roleMedian && roleMedian > 0;
  const diffPct = isAboveMedian ? Math.min(250, Math.round(((salRubApprox - roleMedian) / roleMedian) * 100)) : 0;

  // Visual progress bar geometry (cap scale at max(salRubApprox, roleMedian * 2.2))
  const scaleMax = Math.max(salRubApprox, Math.round(roleMedian * 2.1), 350000);
  const medBarPct = Math.max(18, Math.min(75, Math.round((roleMedian / scaleMax) * 100)));
  const vacBarPct = salRubApprox > 0 ? Math.max(20, Math.min(100, Math.round((salRubApprox / scaleMax) * 100))) : 0;

  const trustParts: string[] = [];
  const isDirect = v.source_kind === "career_site" || (v.contact_posts_30d ?? 0) <= 2;
  if (compInfo?.status === "ACTIVE") {
    trustParts.push(isDirect ? "Прямой работодатель" : "Проверено по ФНС");
    if (compInfo.reg_year) {
      const age = new Date().getFullYear() - compInfo.reg_year;
      if (age >= 1) trustParts.push(pluralYears(age));
    }
    if (compInfo.is_it_accredited) trustParts.push("ИТ-аккредитация");
    else if (compInfo.is_it_okved) trustParts.push("ИТ-ОКВЭД");
  } else if (v.source_kind === "career_site") {
    trustParts.push("Официальный карьерный сайт");
  }
  const trustLine = trustParts.join(" · ");

  const st = pickStyle(v, forcedStyle, theme);
  const isLight = Boolean(st.isLight || st.bg === "#ffffff" || st.bg === "#faf6f0" || st.bg === "#fffbeb" || st.bg === "#f8fafc" || st.bg === "#f6f5f0");
  const sal = fmtSalary(v);
  const wf = fmtWorkFormat(v.work_format);
  const badges: string[] = [];
  if (v.employment_type === "freelance") badges.push("РАЗОВЫЙ ЗАКАЗ");
  else badges.push("В ШТАТ");
  if (wf) badges.push(wf);
  if (v.source_kind === "career_site") badges.push("САЙТ КОМПАНИИ");
  else if ((v.contact_posts_30d ?? 0) === 1) badges.push("ПРЯМОЙ НАЙМ");

  const tags = (v.tags || []).slice(0, 6);
  const rawSummary = (v.task_summary || "").trim();
  const maxSum = isPin ? 280 : 230;
  const summary = rawSummary.length <= maxSum ? rawSummary : rawSummary.slice(0, maxSum).replace(/\s+\S*$/, "").replace(/[,;:\-–—]+$/, "") + "…";
  const topLabel = customBadge || (isAboveMedian && diffPct >= 25 ? `ТОП-ВИЛКА (+${diffPct}%)` : st.label);
  const isRecord = Boolean(customBadge);

  const img = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          background: st.bgGradient || st.bg,
          color: st.fg,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: isPin ? "54px 56px" : "56px 66px",
          fontFamily: "sans-serif",
        }}
      >
        {st.isNewYear && (
          <svg
            width={isPin ? "1000" : "1080"}
            height={isPin ? "1500" : "1080"}
            viewBox={isPin ? "0 0 1000 1500" : "0 0 1080 1080"}
            style={{ position: "absolute", top: 0, left: 0, opacity: isLight ? 0.22 : 0.16 }}
          >
            {/* Minimalist Nordic snowflake top-right */}
            <g transform={isPin ? "translate(875, 195)" : "translate(950, 175)"} stroke={st.accent} strokeWidth="2.5" strokeLinecap="round">
              <line x1="-42" y1="0" x2="42" y2="0" />
              <line x1="0" y1="-42" x2="0" y2="42" />
              <line x1="-30" y1="-30" x2="30" y2="30" />
              <line x1="-30" y1="30" x2="30" y2="-30" />
              <circle cx="0" cy="0" r="8" fill="none" />
            </g>
            {/* Small 4-point festive stars */}
            <g fill={st.accent}>
              <path d="M120 150 L124 162 L136 166 L124 170 L120 182 L116 170 L104 166 L116 162 Z" />
              <path d="M910 310 L913 319 L922 322 L913 325 L910 334 L907 325 L898 322 L907 319 Z" />
              <path d="M840 940 L845 954 L859 959 L845 964 L840 978 L835 964 L821 959 L835 954 Z" />
              <circle cx="210" cy="115" r="3" />
              <circle cx="770" cy="135" r="2.5" />
              <circle cx="920" cy="720" r="3" />
              <circle cx="95" cy="840" r="2.5" />
            </g>
          </svg>
        )}
        {/* Top brand bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "14px",
                background: "#fbbf24",
                color: "#0a0a0a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 900,
              }}
            >
              gj
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "27px", fontWeight: 800, letterSpacing: "-0.5px" }}>gitjob.ru · @gitjobru_bot</span>
              <span style={{ fontSize: "17px", color: st.muted }}>Прямые IT-вакансии без дублей и агентств</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 20px",
              borderRadius: "10px",
              background: isRecord ? "#fbbf24" : isLight ? "#ffffff" : "#18181b",
              border: `2px solid ${isRecord ? "#fbbf24" : st.border}`,
              fontSize: "17px",
              fontWeight: 800,
              color: isRecord ? "#0a0a0a" : st.fg,
            }}
          >
            {!isRecord && <div style={{ width: "10px", height: "10px", borderRadius: "99px", background: "#10b981" }} />}
            <span>{topLabel}</span>
          </div>
        </div>

        {/* Center content */}
        <div style={{ display: "flex", flexDirection: "column", gap: isPin ? "26px" : "22px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
            {badges.map((b, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  background: i === 0 ? "#fbbf24" : isLight ? "#ffffff" : "transparent",
                  border: `2px solid ${i === 0 ? "#fbbf24" : st.border}`,
                  color: i === 0 ? "#0a0a0a" : st.fg,
                  fontSize: "17px",
                  fontWeight: 800,
                  letterSpacing: "0.6px",
                }}
              >
                {b}
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: v.title.length > 42 ? (isPin ? "48px" : "46px") : (isPin ? "60px" : "56px"),
              fontWeight: 900,
              lineHeight: 1.09,
              letterSpacing: "-1.2px",
              color: st.fg,
            }}
          >
            {v.title}
          </div>

          {(v.company || v.location) && (
            <div style={{ fontSize: "28px", color: st.muted, display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap" }}>
              {v.company && <span style={{ color: st.fg, fontWeight: 800 }}>{v.company}</span>}
              {v.company && v.location && <span>·</span>}
              {v.location && <span>{v.location}</span>}
            </div>
          )}

          {trustLine && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                alignItems: "center",
                padding: "9px 18px",
                borderRadius: "10px",
                background: isLight ? "rgba(16, 185, 129, 0.12)" : "rgba(16, 185, 129, 0.16)",
                border: "2px solid rgba(16, 185, 129, 0.45)",
                color: isLight ? "#065f46" : "#34d399",
                gap: "10px",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              <div style={{ width: "10px", height: "10px", borderRadius: "99px", background: "#10b981" }} />
              <span>{trustLine}</span>
            </div>
          )}

          {/* Big Salary + Visual Median Scale */}
          {sal && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: isPin ? "26px 30px" : "22px 28px",
                borderRadius: "16px",
                background: st.cardBg,
                border: `2px solid ${st.border}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
                <div
                  style={{
                    display: "flex",
                    padding: "12px 24px",
                    borderRadius: "10px",
                    background: st.accent,
                    color: st.accentFg,
                    fontSize: isPin ? "48px" : "46px",
                    fontWeight: 900,
                    letterSpacing: "-0.8px",
                  }}
                >
                  {sal}
                </div>
                {isAboveMedian && diffPct >= 10 && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "10px 18px",
                      borderRadius: "10px",
                      background: isLight ? "#ecfdf5" : "rgba(16, 185, 129, 0.18)",
                      border: "2px solid #10b981",
                      color: isLight ? "#065f46" : "#6ee7b7",
                      fontSize: "21px",
                      fontWeight: 800,
                    }}
                  >
                    ↑ +{diffPct}% к медиане
                  </div>
                )}
              </div>

              {salRubApprox > 0 && roleMedian > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: st.muted, fontWeight: 600 }}>
                    <span>Шкала вилки vs {roleLabel}</span>
                    <span>Медиана рынка: {Math.round(roleMedian / 1000)}к руб.</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      width: "100%",
                      height: "16px",
                      borderRadius: "99px",
                      background: isLight ? "#e7e5e4" : "#27272a",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${vacBarPct}%`,
                        height: "100%",
                        borderRadius: "99px",
                        background: isAboveMedian ? "#10b981" : "#fbbf24",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        left: `${medBarPct}%`,
                        top: 0,
                        width: "4px",
                        height: "16px",
                        background: isLight ? "#0f1115" : "#ffffff",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Task summary */}
          <div
            style={{
              padding: isPin ? "28px 30px" : "24px 28px",
              borderRadius: "14px",
              background: st.cardBg,
              border: `2px solid ${st.border}`,
              borderLeft: `7px solid ${st.accent}`,
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <span style={{ fontSize: "15px", fontWeight: 800, letterSpacing: "1.5px", color: st.muted }}>
              СУТЬ ЗАДАЧИ И ПРОДУКТА
            </span>
            <span style={{ fontSize: isPin ? "26px" : "24px", lineHeight: 1.38, color: st.fg, fontWeight: 500 }}>
              {summary}
            </span>
          </div>

          {tags.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              {tags.map((t, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    padding: "6px 14px",
                    borderRadius: "8px",
                    background: isLight ? "#eae8e0" : "#18181b",
                    color: st.fg,
                    fontSize: "20px",
                    fontWeight: 700,
                  }}
                >
                  {st.tagPrefix}{t}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom CTA */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            borderTop: `2px solid ${st.border}`,
            paddingTop: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: isPin ? "24px 32px" : "22px 30px",
              borderRadius: "14px",
              background: st.ctaBg,
              color: st.ctaFg,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <span style={{ fontSize: "28px", fontWeight: 800 }}>Откликнуться напрямую</span>
              <span style={{ fontSize: "21px", opacity: 0.85 }}>gitjob.ru/vacancy/{v.id}</span>
            </div>
            <span style={{ fontSize: "40px", fontWeight: 900, color: isLight ? "#fbbf24" : st.ctaFg }}>→</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: st.muted, fontWeight: 600 }}>
            <span>Прямые IT-вакансии · проверка ФНС · @gitjobru_bot</span>
            <span>проект @bezsmuzi</span>
          </div>
        </div>
      </div>
    ),
    { width, height, fonts: getCardFonts() }
  );
  const buf = await img.arrayBuffer();
  return new Response(buf, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(buf.byteLength),
      "Cache-Control": "public, max-age=3600",
    },
  });
}
