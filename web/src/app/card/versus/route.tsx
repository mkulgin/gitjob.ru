import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { NextRequest } from "next/server";
import { API_INTERNAL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SideStats {
  label: string;
  subtitle: string;
  count: number;
  salary_sample: number;
  median_rub: number;
  p75_rub: number;
  remote_pct: number;
  open_salary_pct: number;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pair = searchParams.get("pair") || "auto";
  const isLight = searchParams.get("theme") === "light";
  const isPin = searchParams.get("format") === "pinterest";
  const width = isPin ? 1000 : 1080;
  const height = isPin ? 1500 : 1350;

  let title = "Сравнение сегментов ИТ-рынка";
  let subtitle = "Реальные вилки и объём открытого найма";
  let badge = "СРАВНЕНИЕ РЫНКА · 14 ДНЕЙ";
  let verdict = "";
  let totalSample = 0;
  let footerUrl = "gitjob.ru/salary";
  let left: SideStats = {
    label: "Backend", subtitle: "python, go, postgresql", count: 170, salary_sample: 30,
    median_rub: 200000, p75_rub: 350000, remote_pct: 55, open_salary_pct: 18,
  };
  let right: SideStats = {
    label: "DevOps / SRE", subtitle: "kubernetes, linux, cloud", count: 100, salary_sample: 20,
    median_rub: 220000, p75_rub: 350000, remote_pct: 43, open_salary_pct: 20,
  };

  try {
    const res = await fetch(
      `${API_INTERNAL}/api/internal/social-versus?pair=${encodeURIComponent(pair)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const d = await res.json();
      if (d.ok) {
        title = d.title || title;
        subtitle = d.subtitle || subtitle;
        badge = d.badge || badge;
        verdict = d.verdict || "";
        totalSample = d.total_salary_sample || 0;
        footerUrl = d.footer_url || footerUrl;
        left = d.left;
        right = d.right;
      }
    }
  } catch {}

  const bg = isLight ? "#f6f5f0" : "#0a0a0a";
  const fg = isLight ? "#0f1115" : "#fafafa";
  const muted = isLight ? "#57534e" : "#a3a3a3";
  const cardBg = isLight ? "#ffffff" : "#141416";
  const border = isLight ? "#dcd9ce" : "#27272a";
  const rowBg = isLight ? "#f6f5f0" : "#1c1c20";
  const leftWin = left.median_rub >= right.median_rub;

  const renderCol = (s: SideStats, highlight: boolean) => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        background: cardBg,
        border: `3px solid ${highlight ? "#fbbf24" : border}`,
        borderRadius: "20px",
        padding: isPin ? "32px 28px" : "28px 28px",
        gap: isPin ? "22px" : "18px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <span style={{ fontSize: "34px", fontWeight: 900, letterSpacing: "-0.6px" }}>{s.label}</span>
        <span style={{ fontSize: "18px", color: muted, fontWeight: 600 }}>{s.subtitle}</span>
      </div>

      {/* Hero Median */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          padding: "20px 22px",
          borderRadius: "14px",
          background: highlight ? "#fbbf24" : rowBg,
          color: highlight ? "#0a0a0a" : fg,
          gap: "4px",
        }}
      >
        <span style={{ fontSize: "17px", fontWeight: 700, opacity: 0.8 }}>Медианная вилка</span>
        <span style={{ fontSize: "48px", fontWeight: 900, letterSpacing: "-1px" }}>
          {Math.round(s.median_rub / 1000)}к руб.
        </span>
      </div>

      {/* Metrics rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderRadius: "12px", background: rowBg }}>
          <span style={{ fontSize: "19px", color: muted, fontWeight: 600 }}>Топ-25% (P75)</span>
          <span style={{ fontSize: "24px", fontWeight: 800, color: isLight ? "#065f46" : "#34d399" }}>
            {Math.round(s.p75_rub / 1000)}к руб.
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderRadius: "12px", background: rowBg }}>
          <span style={{ fontSize: "19px", color: muted, fontWeight: 600 }}>Активных вакансий</span>
          <span style={{ fontSize: "25px", fontWeight: 800 }}>{s.count}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderRadius: "12px", background: rowBg }}>
          <span style={{ fontSize: "19px", color: muted, fontWeight: 600 }}>Доля удалёнки</span>
          <span style={{ fontSize: "24px", fontWeight: 800 }}>{s.remote_pct}%</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderRadius: "12px", background: rowBg }}>
          <span style={{ fontSize: "19px", color: muted, fontWeight: 600 }}>С открытой вилкой</span>
          <span style={{ fontSize: "22px", fontWeight: 800 }}>{s.open_salary_pct}% ({s.salary_sample})</span>
        </div>
      </div>
    </div>
  );

  const img = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: bg,
          color: fg,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: isPin ? "56px 56px" : "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "#fbbf24",
                  color: "#0a0a0a",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "26px",
                  fontWeight: 900,
                }}
              >
                gj
              </div>
              <span style={{ fontSize: "28px", fontWeight: 800 }}>gitjob.ru · @gitjobru_bot</span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 18px",
                borderRadius: "10px",
                background: isLight ? "#ffffff" : "#18181b",
                border: `2px solid ${border}`,
                fontSize: "18px",
                fontWeight: 800,
              }}
            >
              <div style={{ width: "10px", height: "10px", borderRadius: "99px", background: "#10b981" }} />
              <span>{badge}</span>
            </div>
          </div>

          <div style={{ fontSize: isPin ? "54px" : "52px", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-1.2px", marginTop: "6px" }}>
            {title}
          </div>
          <div style={{ fontSize: "23px", color: muted, fontWeight: 600 }}>{subtitle}</div>
        </div>

        {/* Two Columns */}
        <div style={{ display: "flex", gap: "24px", alignItems: "stretch" }}>
          {renderCol(left, leftWin)}
          {renderCol(right, !leftWin)}
        </div>

        {/* Verdict + Footer */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {verdict && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "18px 24px",
                borderRadius: "14px",
                background: cardBg,
                border: `2px solid ${border}`,
                borderLeft: "7px solid #10b981",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              {verdict}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `2px solid ${border}`, paddingTop: "18px", fontSize: "19px", color: muted, fontWeight: 600 }}>
            <span>Калькулятор вилок: {footerUrl} · выборка {totalSample} вак. с вилкой</span>
            <span>проект @bezsmuzi</span>
          </div>
        </div>
      </div>
    ),
    { width, height, fonts: getCardFonts() }
  );

  const buf = Buffer.from(await img.arrayBuffer());
  return new Response(buf, {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(buf.length),
      "Cache-Control": "public, s-maxage=1800",
    },
  });
}
