import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { NextRequest } from "next/server";
import { API_INTERNAL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<string, string> = {
  backend: "Backend",
  frontend: "Frontend",
  fullstack: "Fullstack",
  devops: "DevOps / SRE",
  qa: "QA",
  data_ml: "Data / AI",
  analytics: "Аналитика",
  mobile: "Mobile",
  product: "Product",
  project: "Project",
  design: "Дизайн",
  security: "ИБ / Security",
  "1c": "1С",
  architecture: "Архитектура",
  support: "Поддержка",
  gamedev: "GameDev",
  management: "Менеджмент",
};

const GRADE_LABELS: Record<string, string> = {
  intern: "Стажёр",
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  lead: "Lead",
};

const FORMAT_LABELS: Record<string, string> = {
  remote: "Удалёнка",
  hybrid: "Гибрид",
  office: "Офис",
};

const CONTRACT_LABELS: Record<string, string> = {
  tk_rf: "ТК РФ",
  internship: "Стажировка",
  ip: "ИП",
  self_employed: "Самозанятый",
  b2b: "B2B",
  gph: "ГПХ",
};

const SLIDE_INDEX: Record<string, string> = {
  cover: "01 / 06",
  demand: "02 / 06",
  salaries: "03 / 06",
  grades: "04 / 06",
  companies: "05 / 06",
  skills: "06 / 06",
};

interface PulsePayload {
  updated_at: string;
  total_active: number;
  added_24h: number;
  added_7d: number;
  direct_share_pct: number;
  remote_share_pct: number;
  with_salary_pct: number;
  median_rub: number | null;
  by_role: {
    role: string;
    count: number;
    share_pct?: number;
    median_rub: number | null;
    p25_rub?: number | null;
    p75_rub?: number | null;
    remote_pct: number;
    delta_7d_pct?: number | null;
  }[];
  least_demanded_roles?: { role: string; count: number; share_pct?: number; median_rub: number | null }[];
  highest_paid_roles?: { role: string; count: number; median_rub: number | null; p25_rub?: number | null; p75_rub?: number | null }[];
  by_grade?: { grade: string; count: number; share_pct: number; median_rub: number | null; remote_pct: number }[];
  by_format?: { format: string; count: number; share_pct: number; median_rub: number | null }[];
  by_contract: { code: string; count: number }[];
  top_companies: { name: string; slug: string; count: number; remote_pct?: number; median_rub?: number | null }[];
  company_hiring_tiers?: {
    active_companies_total: number;
    mass_hiring_count: number;
    mid_hiring_count: number;
    spot_hiring_count: number;
  };
  top_tags: { tag: string; count: number; median_rub: number | null }[];
  highest_paid_tags?: { tag: string; count: number; median_rub: number | null }[];
  headline_facts?: string[];
}

function fmtK(n: number | null | undefined): string {
  if (!n) return "-";
  return `${Math.round(n / 1000)}к руб.`;
}

function fmtDateRu(iso?: string): string {
  try {
    const d = iso ? new Date(iso) : new Date();
    const msk = new Date(d.getTime() + 3 * 3600 * 1000);
    const months = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
    return `${msk.getUTCDate()} ${months[msk.getUTCMonth()]} ${msk.getUTCFullYear()}`;
  } catch {
    return "2026";
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slide: string }> }
) {
  const { slide: rawSlide } = await context.params;
  const slide = SLIDE_INDEX[rawSlide] ? rawSlide : "cover";
  const format = req.nextUrl.searchParams.get("format") === "wide" ? "wide" : "portrait";
  const theme = req.nextUrl.searchParams.get("theme") === "light" ? "light" : "dark";
  const isWide = format === "wide";
  const isLight = theme === "light";

  const width = isWide ? 1200 : 1080;
  const height = isWide ? 675 : 1350;

  let data: PulsePayload | null = null;
  try {
    const res = await fetch(`${API_INTERNAL}/api/market-pulse`, { cache: "no-store" });
    if (res.ok) data = await res.json();
  } catch {}

  const pal = isLight
    ? {
        bg: "#FAFAFA",
        card: "#FFFFFF",
        cardAlt: "#F4F4F5",
        border: "#E4E4E7",
        text: "#09090B",
        muted: "#52525B",
        subtle: "#71717A",
        amber: "#D97706",
        amberBg: "#FEF3C7",
        emerald: "#059669",
        emeraldBg: "#D1FAE5",
        sky: "#0284C7",
        rose: "#E11D48",
        barTrack: "#E4E4E7",
      }
    : {
        bg: "#0A0B0E",
        card: "#13151B",
        cardAlt: "#181B23",
        border: "#252936",
        text: "#FAFAFA",
        muted: "#A1A1AA",
        subtle: "#71717A",
        amber: "#FBBF24",
        amberBg: "#29210B",
        emerald: "#34D399",
        emeraldBg: "#0B291E",
        sky: "#38BDF8",
        rose: "#FB7185",
        barTrack: "#222633",
      };

  const dateStr = fmtDateRu(data?.updated_at);
  const padX = isWide ? 56 : 64;
  const padY = isWide ? 40 : 58;

  const header = (tag: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: isWide ? 38 : 46,
            height: isWide ? 38 : 46,
            borderRadius: 10,
            background: isLight ? "#09090B" : "#FAFAFA",
            color: isLight ? "#FAFAFA" : "#09090B",
            fontSize: isWide ? 20 : 24,
            fontWeight: 800,
          }}
        >
          GJ
        </div>
        <span style={{ fontSize: isWide ? 24 : 28, fontWeight: 800, letterSpacing: "-0.02em" }}>
          GitJob.ru
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontSize: isWide ? 16 : 19,
            color: pal.muted,
            border: `1px solid ${pal.border}`,
            background: pal.card,
            padding: isWide ? "6px 14px" : "8px 18px",
            borderRadius: 999,
            fontWeight: 600,
          }}
        >
          {tag} · {dateStr}
        </span>
        <span
          style={{
            fontSize: isWide ? 16 : 19,
            color: pal.amber,
            background: pal.amberBg,
            padding: isWide ? "6px 14px" : "8px 16px",
            borderRadius: 999,
            fontWeight: 700,
          }}
        >
          {SLIDE_INDEX[slide]}
        </span>
      </div>
    </div>
  );

  const footer = (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        borderTop: `1px solid ${pal.border}`,
        paddingTop: isWide ? 18 : 24,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ fontSize: isWide ? 19 : 23, fontWeight: 700, color: pal.text }}>
          gitjob.ru/pulse
        </span>
        <span style={{ fontSize: isWide ? 17 : 21, color: pal.muted }}>
          · бот @gitjobru_bot
        </span>
      </div>
      <span style={{ fontSize: isWide ? 16 : 20, color: pal.subtle }}>
        Живая статистика IT-рынка · свободный репост со ссылкой
      </span>
    </div>
  );

  let body: React.ReactNode = null;

  if (!data) {
    body = (
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", fontSize: 32 }}>
        Данные обновляются...
      </div>
    );
  } else if (slide === "cover") {
    const facts = (data.headline_facts || []).slice(0, isWide ? 2 : 3);
    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 18 : 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: isWide ? 10 : 16, marginTop: isWide ? 6 : 18 }}>
          <span style={{ fontSize: isWide ? 46 : 64, fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em" }}>
            Пульс IT-рынка РФ и СНГ
          </span>
          <span style={{ fontSize: isWide ? 22 : 28, color: pal.muted, lineHeight: 1.35 }}>
            Кого ищут, сколько реально платят и кто нанимает прямо сейчас (по {data.total_active} активным вакансиям)
          </span>
        </div>

        <div style={{ display: "flex", gap: isWide ? 16 : 20, width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 18, padding: isWide ? "18px 22px" : "26px 28px" }}>
            <span style={{ fontSize: isWide ? 17 : 21, color: pal.muted }}>Активных вакансий</span>
            <span style={{ fontSize: isWide ? 44 : 58, fontWeight: 800, color: pal.amber, marginTop: 6 }}>{data.total_active}</span>
            <span style={{ fontSize: isWide ? 16 : 19, color: pal.emerald, marginTop: 4 }}>+{data.added_7d} за 7 дней</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 18, padding: isWide ? "18px 22px" : "26px 28px" }}>
            <span style={{ fontSize: isWide ? 17 : 21, color: pal.muted }}>Медиана по рынку</span>
            <span style={{ fontSize: isWide ? 44 : 58, fontWeight: 800, color: pal.emerald, marginTop: 6 }}>{fmtK(data.median_rub)}</span>
            <span style={{ fontSize: isWide ? 16 : 19, color: pal.muted, marginTop: 4 }}>вилка открыта в {data.with_salary_pct}%</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 18, padding: isWide ? "18px 22px" : "26px 28px" }}>
            <span style={{ fontSize: isWide ? 17 : 21, color: pal.muted }}>Доля удалёнки</span>
            <span style={{ fontSize: isWide ? 44 : 58, fontWeight: 800, color: pal.sky, marginTop: 6 }}>{data.remote_share_pct}%</span>
            <span style={{ fontSize: isWide ? 16 : 19, color: pal.muted, marginTop: 4 }}>{data.direct_share_pct}% напрямую от компаний</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: isWide ? 10 : 14 }}>
          <span style={{ fontSize: isWide ? 16 : 20, fontWeight: 700, color: pal.muted, letterSpacing: "0.08em" }}>
            ГЛАВНЫЕ ФАКТЫ НЕДЕЛИ
          </span>
          {facts.map((f, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                background: pal.cardAlt,
                border: `1px solid ${pal.border}`,
                borderRadius: 14,
                padding: isWide ? "12px 18px" : "18px 24px",
              }}
            >
              <span style={{ fontSize: isWide ? 20 : 26, fontWeight: 800, color: pal.amber }}>0{idx + 1}</span>
              <span style={{ fontSize: isWide ? 19 : 24, color: pal.text, lineHeight: 1.3 }}>{f}</span>
            </div>
          ))}
        </div>
      </div>
    );
  } else if (slide === "demand") {
    const topRoles = (data.by_role || []).slice(0, 5);
    const rareRoles = (data.least_demanded_roles || []).slice(0, 4);
    const maxCnt = Math.max(...topRoles.map((r) => r.count), 1);

    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 14 : 20 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: isWide ? 40 : 52, fontWeight: 800, lineHeight: 1.08 }}>
            Кого ищут чаще, а кого реже
          </span>
          <span style={{ fontSize: isWide ? 19 : 23, color: pal.muted }}>
            Спрос по IT-направлениям за последние 30 дней
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: isWide ? "row" : "column", gap: isWide ? 24 : 22, width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", width: isWide ? "58%" : "100%", gap: isWide ? 8 : 11 }}>
            <span style={{ fontSize: isWide ? 15 : 19, fontWeight: 700, color: pal.emerald, letterSpacing: "0.06em" }}>
              ТОП СПРОСА (КОГО ИЩУТ БОЛЬШЕ ВСЕХ)
            </span>
            {topRoles.map((r, i) => {
              const pct = Math.max(12, Math.round((r.count / maxCnt) * 100));
              return (
                <div key={r.role} style={{ display: "flex", flexDirection: "column", gap: 6, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 16px" : "12px 20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: isWide ? 19 : 24, fontWeight: 700 }}>
                      {i + 1}. {ROLE_LABELS[r.role] || r.role}
                    </span>
                    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                      <span style={{ fontSize: isWide ? 16 : 20, color: pal.muted }}>{r.share_pct ?? 0}%</span>
                      <span style={{ fontSize: isWide ? 19 : 23, fontWeight: 800, color: pal.amber }}>{r.count} вак.</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", width: "100%", height: isWide ? 7 : 9, background: pal.barTrack, borderRadius: 999 }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: pal.amber, borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", flexDirection: "column", width: isWide ? "39%" : "100%", gap: isWide ? 8 : 11 }}>
            <span style={{ fontSize: isWide ? 15 : 19, fontWeight: 700, color: pal.rose, letterSpacing: "0.06em" }}>
              НИШЕВЫЙ СПРОС (КОГО ИЩУТ РЕЖЕ ВСЕГО)
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: isWide ? 10 : 12, background: pal.cardAlt, border: `1px solid ${pal.border}`, borderRadius: 16, padding: isWide ? "14px 18px" : "18px 22px" }}>
              {rareRoles.map((r) => (
                <div key={r.role} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: isWide ? 8 : 10, borderBottom: `1px solid ${pal.border}` }}>
                  <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 600 }}>{ROLE_LABELS[r.role] || r.role}</span>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <span style={{ fontSize: isWide ? 16 : 19, color: pal.muted }}>{r.share_pct ?? 0}%</span>
                    <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 700, color: pal.rose }}>{r.count} вак.</span>
                  </div>
                </div>
              ))}
              <span style={{ fontSize: isWide ? 15 : 18, color: pal.subtle }}>
                Меньше открытых ролей - выше конкуренция за каждое место
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  } else if (slide === "salaries") {
    const roles = (data.highest_paid_roles || []).slice(0, isWide ? 5 : 6);
    const maxSal = Math.max(...roles.map((r) => r.median_rub || 0), 100000);
    const hotTags = (data.highest_paid_tags || []).slice(0, isWide ? 6 : 6);

    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 14 : 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: isWide ? 40 : 54, fontWeight: 800, lineHeight: 1.08 }}>
            Сколько реально платят в IT
          </span>
          <span style={{ fontSize: isWide ? 19 : 24, color: pal.muted }}>
            Медианные зарплаты по открытым вилкам (общая медиана: {fmtK(data.median_rub)})
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: isWide ? 10 : 14 }}>
          {roles.map((r, i) => {
            const pct = Math.max(18, Math.round(((r.median_rub || 0) / maxSal) * 100));
            const range = r.p25_rub && r.p75_rub ? `коридор ${Math.round(r.p25_rub / 1000)}-${Math.round(r.p75_rub / 1000)}к` : `${r.count} вак.`;
            return (
              <div key={r.role} style={{ display: "flex", flexDirection: "column", gap: 6, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 18px" : "16px 22px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: isWide ? 21 : 26, fontWeight: 700 }}>
                    {i + 1}. {ROLE_LABELS[r.role] || r.role}
                  </span>
                  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    <span style={{ fontSize: isWide ? 16 : 20, color: pal.muted }}>{range}</span>
                    <span style={{ fontSize: isWide ? 22 : 28, fontWeight: 800, color: pal.emerald }}>{fmtK(r.median_rub)}</span>
                  </div>
                </div>
                <div style={{ display: "flex", width: "100%", height: isWide ? 8 : 10, background: pal.barTrack, borderRadius: 999 }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: pal.emerald, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span style={{ fontSize: isWide ? 15 : 19, fontWeight: 700, color: pal.muted, letterSpacing: "0.06em" }}>
            САМЫЕ ДОРОГИЕ НАВЫКИ И ТЕХНОЛОГИИ
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {hotTags.map((t) => (
              <div
                key={t.tag}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: pal.cardAlt,
                  border: `1px solid ${pal.border}`,
                  borderRadius: 12,
                  padding: isWide ? "8px 14px" : "12px 18px",
                }}
              >
                <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 700, color: pal.text }}>#{t.tag}</span>
                <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 800, color: pal.amber }}>{fmtK(t.median_rub)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  } else if (slide === "grades") {
    const grades = data.by_grade || [];
    const formats = data.by_format || [];
    const maxGrade = Math.max(...grades.map((g) => g.share_pct), 1);

    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 14 : 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: isWide ? 40 : 54, fontWeight: 800, lineHeight: 1.08 }}>
            Джуны vs Сеньоры и Удалёнка vs Офис
          </span>
          <span style={{ fontSize: isWide ? 19 : 24, color: pal.muted }}>
            Распределение спроса и медианные вилки по грейдам и форматам
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: isWide ? "row" : "column", gap: isWide ? 24 : 24, flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", width: isWide ? "55%" : "100%", gap: isWide ? 10 : 14 }}>
            <span style={{ fontSize: isWide ? 16 : 20, fontWeight: 700, color: pal.amber, letterSpacing: "0.06em" }}>
              ГРЕЙДЫ: ДОЛЯ ВАКАНСИЙ И МЕДИАНА
            </span>
            {grades.map((g) => {
              const pct = Math.max(10, Math.round((g.share_pct / maxGrade) * 100));
              const isJun = g.grade === "intern" || g.grade === "junior";
              return (
                <div key={g.grade} style={{ display: "flex", flexDirection: "column", gap: 6, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 16px" : "15px 22px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: isWide ? 20 : 25, fontWeight: 700 }}>
                      {GRADE_LABELS[g.grade] || g.grade}
                    </span>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 700, color: isJun ? pal.rose : pal.sky }}>
                        {g.share_pct}% ({g.count})
                      </span>
                      <span style={{ fontSize: isWide ? 20 : 25, fontWeight: 800, color: pal.emerald }}>
                        {fmtK(g.median_rub)}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: "flex", width: "100%", height: isWide ? 8 : 10, background: pal.barTrack, borderRadius: 999 }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: isJun ? pal.rose : pal.sky, borderRadius: 999 }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", flexDirection: "column", width: isWide ? "42%" : "100%", gap: isWide ? 10 : 14 }}>
            <span style={{ fontSize: isWide ? 16 : 20, fontWeight: 700, color: pal.emerald, letterSpacing: "0.06em" }}>
              ФОРМАТ РАБОТЫ И ВИЛКИ
            </span>
            <div style={{ display: "flex", flexDirection: isWide ? "column" : "row", gap: isWide ? 12 : 16, width: "100%" }}>
              {formats.map((f) => (
                <div
                  key={f.format}
                  style={{
                    display: "flex",
                    flexDirection: isWide ? "row" : "column",
                    justifyContent: "space-between",
                    alignItems: isWide ? "center" : "flex-start",
                    width: isWide ? "100%" : "31.5%",
                    background: pal.cardAlt,
                    border: `1px solid ${pal.border}`,
                    borderRadius: 16,
                    padding: isWide ? "18px 20px" : "22px 20px",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: isWide ? 20 : 22, color: pal.muted, fontWeight: 600 }}>
                      {FORMAT_LABELS[f.format] || f.format}
                    </span>
                    <span style={{ fontSize: isWide ? 15 : 18, color: pal.subtle, marginTop: 2 }}>
                      {f.count} вакансий
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: isWide ? "flex-end" : "flex-start", marginTop: isWide ? 0 : 8 }}>
                    <span style={{ fontSize: isWide ? 30 : 40, fontWeight: 800, color: pal.text }}>
                      {f.share_pct}%
                    </span>
                    <span style={{ fontSize: isWide ? 20 : 23, fontWeight: 800, color: pal.emerald, marginTop: 2 }}>
                      {fmtK(f.median_rub)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  } else if (slide === "companies") {
    const comps = (data.top_companies || []).slice(0, isWide ? 6 : 8);
    const maxC = Math.max(...comps.map((c) => c.count), 1);
    const tiers = data.company_hiring_tiers;

    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 14 : 22 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: isWide ? 40 : 54, fontWeight: 800, lineHeight: 1.08 }}>
            Кто нанимает чаще всего
          </span>
          <span style={{ fontSize: isWide ? 19 : 24, color: pal.muted }}>
            Лидеры по открытым IT-позициям среди {tiers?.active_companies_total || 500}+ активных компаний
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: isWide ? 9 : 12 }}>
          {comps.map((c, i) => {
            const pct = Math.max(14, Math.round((c.count / maxC) * 100));
            return (
              <div key={c.slug} style={{ display: "flex", flexDirection: "column", gap: 5, background: pal.card, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "9px 18px" : "14px 22px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: isWide ? 20 : 25, fontWeight: 700 }}>
                    {i + 1}. {c.name}
                  </span>
                  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    {typeof c.remote_pct === "number" ? (
                      <span style={{ fontSize: isWide ? 16 : 20, color: pal.muted }}>{c.remote_pct}% удалёнка</span>
                    ) : null}
                    <span style={{ fontSize: isWide ? 20 : 25, fontWeight: 800, color: pal.amber }}>{c.count} вак.</span>
                  </div>
                </div>
                <div style={{ display: "flex", width: "100%", height: isWide ? 7 : 9, background: pal.barTrack, borderRadius: 999 }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: pal.sky, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>

        {tiers ? (
          <div style={{ display: "flex", gap: 14, width: "100%" }}>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.cardAlt, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 16px" : "16px 20px" }}>
              <span style={{ fontSize: isWide ? 15 : 18, color: pal.muted }}>Массовый найм (10+ вак.)</span>
              <span style={{ fontSize: isWide ? 28 : 36, fontWeight: 800, color: pal.amber }}>{tiers.mass_hiring_count} комп.</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.cardAlt, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 16px" : "16px 20px" }}>
              <span style={{ fontSize: isWide ? 15 : 18, color: pal.muted }}>Средний найм (3-9 вак.)</span>
              <span style={{ fontSize: isWide ? 28 : 36, fontWeight: 800, color: pal.sky }}>{tiers.mid_hiring_count} комп.</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, background: pal.cardAlt, border: `1px solid ${pal.border}`, borderRadius: 14, padding: isWide ? "10px 16px" : "16px 20px" }}>
              <span style={{ fontSize: isWide ? 15 : 18, color: pal.muted }}>Точечный найм (1-2 вак.)</span>
              <span style={{ fontSize: isWide ? 28 : 36, fontWeight: 800, color: pal.emerald }}>{tiers.spot_hiring_count} комп.</span>
            </div>
          </div>
        ) : null}
      </div>
    );
  } else {
    // slide === "skills"
    const tags = (data.top_tags || []).slice(0, isWide ? 8 : 10);
    const contracts = (data.by_contract || []).filter((c) => c.count > 0).slice(0, 6);

    body = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", gap: isWide ? 14 : 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: isWide ? 40 : 54, fontWeight: 800, lineHeight: 1.08 }}>
            Горячий стек и способы оформления
          </span>
          <span style={{ fontSize: isWide ? 19 : 24, color: pal.muted }}>
            Какие технологии чаще всего требуют в вакансиях и как оформляют
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <span style={{ fontSize: isWide ? 16 : 20, fontWeight: 700, color: pal.amber, letterSpacing: "0.06em" }}>
            ТОП ТЕХНОЛОГИЙ ПО ЧИСЛУ ВАКАНСИЙ
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: isWide ? 10 : 14 }}>
            {tags.map((t) => (
              <div
                key={t.tag}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: isWide ? "23.5%" : "48%",
                  background: pal.card,
                  border: `1px solid ${pal.border}`,
                  borderRadius: 14,
                  padding: isWide ? "12px 16px" : "16px 20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: isWide ? 20 : 25, fontWeight: 800, color: pal.text }}>#{t.tag}</span>
                  <span style={{ fontSize: isWide ? 16 : 20, color: pal.muted }}>{t.count} вак.</span>
                </div>
                <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 700, color: pal.emerald, marginTop: 4 }}>
                  {t.median_rub ? `медиана ${fmtK(t.median_rub)}` : "вилка по запросу"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <span style={{ fontSize: isWide ? 16 : 20, fontWeight: 700, color: pal.sky, letterSpacing: "0.06em" }}>
            КАК ОФОРМЛЯЮТ (УПОМИНАНИЯ В ВАКАНСИЯХ)
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {contracts.map((c) => (
              <div
                key={c.code}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: pal.cardAlt,
                  border: `1px solid ${pal.border}`,
                  borderRadius: 12,
                  padding: isWide ? "8px 16px" : "12px 20px",
                }}
              >
                <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 700 }}>{CONTRACT_LABELS[c.code] || c.code}</span>
                <span style={{ fontSize: isWide ? 18 : 22, fontWeight: 800, color: pal.amber }}>{c.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const tagMap: Record<string, string> = {
    cover: "СВОДКА РЫНКА",
    demand: "СПРОС И ДЕФИЦИТ",
    salaries: "ЗАРПЛАТЫ В IT",
    grades: "ГРЕЙДЫ И ФОРМАТЫ",
    companies: "КТО НАНИМАЕТ",
    skills: "СТЕК И ОФОРМЛЕНИЕ",
  };

  const img = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: pal.bg,
          color: pal.text,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: `${padY}px ${padX}px`,
          fontFamily: "sans-serif",
          gap: isWide ? 18 : 28,
        }}
      >
        {header(tagMap[slide] || "ПУЛЬС IT")}
        {body}
        {footer}
      </div>
    ),
    { width, height, fonts: getCardFonts() }
  );

  const buf = Buffer.from(await img.arrayBuffer());
  return new Response(buf, {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(buf.length),
      "Content-Disposition": `inline; filename="gitjob-pulse-${slide}-${format}-${theme}.png"`,
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
