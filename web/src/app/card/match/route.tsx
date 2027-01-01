import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCardFonts } from "@/lib/cardFonts";

export const runtime = "nodejs";

function clean(val: string | null, max = 48): string {
  return (val || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const role = clean(sp.get("role"), 42) || "IT-специалист";
  const grade = clean(sp.get("grade"), 20);
  const scoreRaw = Number(sp.get("score") || "0");
  const score = Number.isFinite(scoreRaw) ? Math.max(0, Math.min(100, Math.round(scoreRaw))) : 0;
  const sal = clean(sp.get("sal"), 36);
  const tags = clean(sp.get("tags"), 80)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

  const fonts = await getCardFonts();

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
                letterSpacing: "-0.02em",
              }}
            >
              gitjob.ru
            </div>
            <div style={{ fontSize: "20px", color: "#57534E", fontWeight: 600 }}>
              Обезличенный разбор резюме по живой базе вакансий
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "#F0FDF4",
              border: "1px solid #BBF7D0",
              color: "#15803D",
              padding: "8px 16px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Без ПДн · 152-ФЗ
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#FFFFFF",
            border: "2px solid #E7E1D6",
            borderRadius: "28px",
            padding: "42px 48px",
            gap: "40px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {grade ? (
                <div
                  style={{
                    display: "flex",
                    background: "#FFF7ED",
                    border: "1px solid #FDBA74",
                    color: "#C2410C",
                    padding: "6px 14px",
                    borderRadius: "10px",
                    fontSize: "20px",
                    fontWeight: 700,
                  }}
                >
                  {grade}
                </div>
              ) : null}
              <div style={{ fontSize: "20px", color: "#78716C", fontWeight: 600 }}>
                Профиль кандидата
              </div>
            </div>
            <div style={{ display: "flex", fontSize: "48px", fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
              {role}
            </div>
            {sal ? (
              <div style={{ display: "flex", fontSize: "30px", fontWeight: 800, color: "#15803D" }}>
                {`Рыночная вилка: ${sal}`}
              </div>
            ) : null}
            {tags.length > 0 ? (
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "6px" }}>
                {tags.map((t) => (
                  <div
                    key={t}
                    style={{
                      display: "flex",
                      background: "#F7F4EE",
                      border: "1px solid #D6CFC2",
                      color: "#44403C",
                      padding: "6px 14px",
                      borderRadius: "10px",
                      fontSize: "19px",
                      fontWeight: 600,
                    }}
                  >
                    {t}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "#FBF9F5",
              border: "2px solid #E7E1D6",
              borderRadius: "24px",
              width: "240px",
              height: "240px",
            }}
          >
            <div style={{ display: "flex", fontSize: "18px", color: "#78716C", fontWeight: 600 }}>Индекс резюме</div>
            <div style={{ display: "flex", fontSize: "84px", fontWeight: 900, color: "#C2410C", lineHeight: 1.05 }}>
              {String(score)}
            </div>
            <div style={{ display: "flex", fontSize: "20px", color: "#57534E", fontWeight: 700 }}>из 100</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "22px", color: "#57534E", fontWeight: 600 }}>
            Проверь своё резюме бесплатно на gitjob.ru/match
          </div>
          <div style={{ fontSize: "20px", color: "#78716C", fontWeight: 600 }}>
            Прямые IT-вакансии РФ и СНГ · @gitjobru_bot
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
        "Content-Disposition": 'inline; filename="gitjob-match-card.png"',
      },
    }
  );
}
