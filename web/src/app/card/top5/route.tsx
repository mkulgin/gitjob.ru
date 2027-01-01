import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { NextRequest } from "next/server";
import { API_INTERNAL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface TopItem {
  id: number;
  title: string;
  company: string;
  format_label: string;
  salary_label: string;
  is_direct?: boolean;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode") || "remote";
  const role = searchParams.get("role") || "backend";
  const isLight = searchParams.get("theme") === "light";
  const isPin = searchParams.get("format") === "pinterest";
  const width = isPin ? 1000 : 1080;
  const height = isPin ? 1500 : 1350;

  let title = "Топ-5 IT-вакансий недели с открытыми вилками";
  let subtitle = "Проверенные компании · без дублей · прямой отклик";
  let badge = "ПОДБОРКА · ТОП-5";
  let footerUrl = "gitjob.ru";
  let totalPool = 0;
  let items: TopItem[] = [];

  try {
    const res = await fetch(
      `${API_INTERNAL}/api/internal/social-top5?mode=${encodeURIComponent(mode)}&role=${encodeURIComponent(role)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const d = await res.json();
      title = d.title || title;
      subtitle = d.subtitle || subtitle;
      badge = d.badge || badge;
      footerUrl = d.footer_url || footerUrl;
      totalPool = d.total_pool || 0;
      items = (d.items || []).slice(0, 5);
    }
  } catch {}

  const bg = isLight ? "#f6f5f0" : "#0a0a0a";
  const fg = isLight ? "#0f1115" : "#fafafa";
  const muted = isLight ? "#57534e" : "#a3a3a3";
  const cardBg = isLight ? "#ffffff" : "#141416";
  const border = isLight ? "#dcd9ce" : "#27272a";
  const ctaBg = isLight ? "#0f1115" : "#fbbf24";
  const ctaFg = isLight ? "#fafafa" : "#0a0a0a";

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
          padding: isPin ? "56px 56px" : "58px 66px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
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

          <div style={{ fontSize: isPin ? "56px" : "54px", fontWeight: 900, lineHeight: 1.08, letterSpacing: "-1.2px", marginTop: "8px" }}>
            {title}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "22px", color: muted, fontWeight: 600 }}>
            <span>{subtitle}</span>
            {totalPool > 5 && (
              <span style={{ color: isLight ? "#065f46" : "#34d399", fontWeight: 800 }}>
                Отобрано из {totalPool} вак.
              </span>
            )}
          </div>
        </div>

        {/* 5 Rows */}
        <div style={{ display: "flex", flexDirection: "column", gap: isPin ? "18px" : "15px" }}>
          {items.map((it, idx) => (
            <div
              key={it.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: cardBg,
                border: `2px solid ${border}`,
                borderRadius: "16px",
                padding: isPin ? "22px 26px" : "19px 26px",
                gap: "18px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "18px", flex: 1 }}>
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "10px",
                    background: idx === 0 ? "#fbbf24" : isLight ? "#eae8e0" : "#27272a",
                    color: idx === 0 ? "#0a0a0a" : fg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "23px",
                    fontWeight: 900,
                  }}
                >
                  {idx + 1}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1 }}>
                  <span style={{ fontSize: "26px", fontWeight: 800, lineHeight: 1.15 }}>
                    {it.title}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "19px", color: muted, fontWeight: 600 }}>
                    <span style={{ color: fg, fontWeight: 700 }}>{it.company}</span>
                    <span>·</span>
                    <span>{it.format_label}</span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "10px",
                  background: it.salary_label === "прямой отклик" ? (isLight ? "#ecfdf5" : "rgba(16,185,129,0.16)") : "#fbbf24",
                  color: it.salary_label === "прямой отклик" ? (isLight ? "#065f46" : "#34d399") : "#0a0a0a",
                  fontSize: "23px",
                  fontWeight: 900,
                }}
              >
                {it.salary_label}
              </div>
            </div>
          ))}
        </div>

        {/* Footer CTA */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px", borderTop: `2px solid ${border}`, paddingTop: "20px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "20px 28px",
              borderRadius: "14px",
              background: ctaBg,
              color: ctaFg,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
              <span style={{ fontSize: "26px", fontWeight: 800 }}>Сохрани подборку · все прямые ссылки на сайте</span>
              <span style={{ fontSize: "20px", opacity: 0.85 }}>{footerUrl}</span>
            </div>
            <span style={{ fontSize: "38px", fontWeight: 900, color: isLight ? "#fbbf24" : ctaFg }}>→</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: muted, fontWeight: 600 }}>
            <span>Проверка работодателей по ФНС · алерты в @gitjobru_bot</span>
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
