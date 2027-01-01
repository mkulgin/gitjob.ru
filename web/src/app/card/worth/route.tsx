import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCardFonts } from "@/lib/cardFonts";

export const runtime = "nodejs";

function clean(val: string | null, max = 72): string {
  return (val || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const role = clean(sp.get("role"), 36) || "IT-специалист";
  const grade = clean(sp.get("grade"), 18);
  const pctRaw = Number(sp.get("pct") || "50");
  const pct = Number.isFinite(pctRaw) ? Math.max(1, Math.min(99, Math.round(pctRaw))) : 50;
  const med = clean(sp.get("med"), 24);
  const verdict = clean(sp.get("verdict"), 76) || `Перцентиль рынка: ${pct}%`;

  const fonts = await getCardFonts();
  const topPct = Math.max(1, 100 - pct);
  const isAbove = pct >= 50;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          background: "#F7F4EE",
          color: "#1C1917",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                background: "#1C1917",
                color: "#F7F4EE",
                padding: "8px 16px",
                borderRadius: "10px",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              gitjob.ru
            </div>
            <div style={{ fontSize: "20px", color: "#57534E", fontWeight: 600 }}>
              Сколько я стою в IT · живые вилки за 30 дней
            </div>
          </div>
          <div style={{ fontSize: "19px", color: "#78716C", fontWeight: 600 }}>
            Без опросов, только открытые вакансии
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
            background: "#FFFFFF",
            border: "2px solid #E7E1D6",
            borderRadius: "28px",
            padding: "44px 52px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: "30px", fontWeight: 700, color: "#44403C" }}>
              {grade ? `${grade} · ${role}` : role}
            </div>
            {med ? (
              <div style={{ fontSize: "22px", fontWeight: 700, color: "#57534E" }}>
                {`Медиана рынка: ${med}`}
              </div>
            ) : null}
          </div>

          <div
            style={{
              fontSize: "52px",
              fontWeight: 900,
              lineHeight: 1.12,
              color: isAbove ? "#15803D" : "#C2410C",
              letterSpacing: "-0.02em",
            }}
          >
            {isAbove ? `Топ-${topPct}% рынка` : `${pct}-й перцентиль рынка`}
          </div>

          <div style={{ fontSize: "26px", fontWeight: 600, color: "#1C1917" }}>
            {verdict}
          </div>

          <div
            style={{
              width: "100%",
              height: "20px",
              background: "#F7F4EE",
              borderRadius: "999px",
              border: "1px solid #E7E1D6",
              display: "flex",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: "100%",
                background: isAbove ? "#15803D" : "#C2410C",
                borderRadius: "999px",
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "22px", color: "#57534E", fontWeight: 600 }}>
            Проверь свой перцентиль на gitjob.ru/salary
          </div>
          <div style={{ fontSize: "20px", color: "#78716C", fontWeight: 600 }}>
            @gitjobru_bot
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Disposition": 'inline; filename="gitjob-salary-worth.png"',
      },
    }
  );
}
