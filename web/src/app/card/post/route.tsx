import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCardFonts } from "@/lib/cardFonts";

export const runtime = "nodejs";

function clean(val: string | null, max = 72): string {
  return (val || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const title = clean(sp.get("title"), 68) || "IT-вакансия";
  const company = clean(sp.get("company"), 42) || "Прямой работодатель";
  const sal = clean(sp.get("sal"), 36);
  const wf = clean(sp.get("wf"), 28) || "Удалённо";
  const grade = clean(sp.get("grade"), 18);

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
                display: "flex",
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
            <div style={{ display: "flex", fontSize: "20px", color: "#57534E", fontWeight: 600 }}>
              Прямой найм в команду · без агентств
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "#FFF7ED",
              border: "1px solid #FDBA74",
              color: "#C2410C",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "19px",
              fontWeight: 700,
            }}
          >
            Мы ищем в команду
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            background: "#FFFFFF",
            border: "2px solid #E7E1D6",
            borderRadius: "28px",
            padding: "46px 52px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div
              style={{
                display: "flex",
                background: "#F7F4EE",
                border: "1px solid #D6CFC2",
                color: "#1C1917",
                padding: "6px 16px",
                borderRadius: "10px",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              {company}
            </div>
            <div
              style={{
                display: "flex",
                background: "#F7F4EE",
                color: "#57534E",
                padding: "6px 16px",
                borderRadius: "10px",
                fontSize: "20px",
                fontWeight: 600,
              }}
            >
              {wf}
            </div>
            {grade ? (
              <div
                style={{
                  display: "flex",
                  background: "#FFF7ED",
                  color: "#C2410C",
                  padding: "6px 16px",
                  borderRadius: "10px",
                  fontSize: "20px",
                  fontWeight: 700,
                }}
              >
                {grade}
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "52px",
              fontWeight: 900,
              lineHeight: 1.12,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </div>

          {sal ? (
            <div style={{ display: "flex", fontSize: "34px", fontWeight: 800, color: "#15803D" }}>
              {sal}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: "22px", color: "#57534E", fontWeight: 600 }}>
            Откликнуться напрямую на gitjob.ru
          </div>
          <div style={{ display: "flex", fontSize: "20px", color: "#78716C", fontWeight: 600 }}>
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
        "Content-Disposition": 'inline; filename="gitjob-vacancy-card.png"',
      },
    }
  );
}
