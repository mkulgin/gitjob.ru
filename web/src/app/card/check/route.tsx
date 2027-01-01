import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { API_INTERNAL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fmtMln(val: number | null | undefined): string {
  if (val === null || val === undefined) return "—";
  if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)} млрд ₽`;
  return `${Math.round(val).toLocaleString("ru-RU")} млн ₽`;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  let name = "Проверка IT-работодателя";
  let legal = "ЕГРЮЛ/ЕГРИП · Суды КАД · ФССП · Роструд · Граф связей";
  let inn = "";
  let city = "";
  let statusText = "";
  let isItAcc = false;
  let revText = "—";
  let profText = "—";
  let empText = "—";
  let vacsCount = 0;

  if (q) {
    try {
      const res = await fetch(`${API_INTERNAL}/api/check-company?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = await res.json();
        const c = (d.items || [])[0];
        if (c) {
          name = String(c.name || c.legal_name || q).slice(0, 48);
          legal = String(c.legal_name || name).slice(0, 70);
          inn = String(c.inn || "");
          city = String(c.city || "");
          isItAcc = Boolean(c.is_it_accredited);
          revText = fmtMln(c.revenue_mln);
          profText = fmtMln(c.profit_mln);
          empText = c.employee_count ? Number(c.employee_count).toLocaleString("ru-RU") : "—";
          vacsCount = Number(c.active_vacancies || 0);
          statusText =
            c.status === "ACTIVE"
              ? `Действует${c.reg_year ? ` с ${c.reg_year} г.` : ""}`
              : c.status === "LIQUIDATED"
              ? "Ликвидирована"
              : c.status === "BANKRUPT"
              ? "Банкротство"
              : "";
        }
      }
    } catch {
      // fallback to default card
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#F7F4EE",
          color: "#1C1917",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "#1C1917",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                fontWeight: 800,
              }}
            >
              GJ
            </div>
            <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em" }}>GitJob.ru</span>
          </div>
          <span
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#9A3412",
              background: "#FFF7ED",
              border: "2px solid #FDBA74",
              padding: "8px 18px",
              borderRadius: 12,
            }}
          >
            ДОСЬЕ РАБОТОДАТЕЛЯ · ФНС + СУДЫ + СВЯЗИ
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <span style={{ fontSize: 54, fontWeight: 800, lineHeight: 1.08, color: "#1C1917" }}>
              {name}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22, color: "#57534E" }}>
            <span>{legal}</span>
            {inn ? <span>· ИНН {inn}</span> : null}
            {city ? <span>· {city}</span> : null}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 4 }}>
            {isItAcc ? (
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: "#166534",
                  background: "#F0FDF4",
                  border: "2px solid #BBF7D0",
                  padding: "6px 14px",
                  borderRadius: 10,
                }}
              >
                ✓ ИТ-аккредитация Минцифры
              </span>
            ) : null}
            {statusText ? (
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: "#44403C",
                  background: "#FFFFFF",
                  border: "2px solid #E7E1D6",
                  padding: "6px 14px",
                  borderRadius: 10,
                }}
              >
                {statusText}
              </span>
            ) : null}
          </div>
        </div>

        <div style={{ display: "flex", gap: 18 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "#FFFFFF", border: "2px solid #E7E1D6", borderRadius: 16, padding: "20px 24px" }}>
            <span style={{ fontSize: 18, color: "#78716C" }}>Выручка (ФНС)</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#1C1917", marginTop: 6 }}>{revText}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "#FFFFFF", border: "2px solid #E7E1D6", borderRadius: 16, padding: "20px 24px" }}>
            <span style={{ fontSize: 18, color: "#78716C" }}>Чистая прибыль</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#15803D", marginTop: 6 }}>{profText}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "#FFFFFF", border: "2px solid #E7E1D6", borderRadius: 16, padding: "20px 24px" }}>
            <span style={{ fontSize: 18, color: "#78716C" }}>Штат (ФНС)</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#1C1917", marginTop: 6 }}>{empText}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, background: "#FFFFFF", border: "2px solid #E7E1D6", borderRadius: 16, padding: "20px 24px" }}>
            <span style={{ fontSize: 18, color: "#78716C" }}>IT-вакансий</span>
            <span style={{ fontSize: 34, fontWeight: 800, color: "#C2410C", marginTop: 6 }}>{vacsCount}</span>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px solid #E7E1D6", paddingTop: 20 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: "#44403C" }}>
            gitjob.ru/check · Бесплатная проверка за 5 секунд
          </span>
          <span style={{ fontSize: 22, color: "#78716C" }}>бот @gitjobru_bot</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
