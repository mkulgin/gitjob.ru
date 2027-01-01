import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCardFonts } from "@/lib/cardFonts";

export const runtime = "nodejs";

function clean(val: string | null, max = 64): string {
  return (val || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const hitsRaw = Number(sp.get("hits") || "0");
  const totalRaw = Number(sp.get("total") || "5");
  const accRaw = Number(sp.get("acc") || "0");
  const hits = Number.isFinite(hitsRaw) ? Math.max(0, Math.min(10, Math.round(hitsRaw))) : 0;
  const total = Number.isFinite(totalRaw) ? Math.max(1, Math.min(10, Math.round(totalRaw))) : 5;
  const acc = Number.isFinite(accRaw) ? Math.max(0, Math.min(100, Math.round(accRaw))) : 0;
  const rank = clean(sp.get("rank"), 54) || "Чувствуешь рынок IT";
  const seed = clean(sp.get("seed"), 16);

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
              }}
            >
              gitjob.ru
            </div>
            <div style={{ fontSize: "20px", color: "#57534E", fontWeight: 600 }}>
              Угадай зарплату по стеку · реальные вакансии
            </div>
          </div>
          {seed ? (
            <div style={{ fontSize: "19px", color: "#78716C", fontWeight: 600 }}>
              {`Раунд #${seed}`}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#FFFFFF",
            border: "2px solid #E7E1D6",
            borderRadius: "28px",
            padding: "44px 52px",
            gap: "36px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", flex: 1 }}>
            <div style={{ fontSize: "22px", color: "#C2410C", fontWeight: 700 }}>
              Результат проверки чутья рынка
            </div>
            <div style={{ fontSize: "48px", fontWeight: 900, lineHeight: 1.12, letterSpacing: "-0.02em" }}>
              {rank}
            </div>
            <div style={{ fontSize: "26px", color: "#57534E", fontWeight: 600 }}>
              {`Точных попаданий: ${hits} из ${total} · Точность ${acc}%`}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              background: "#F0FDF4",
              border: "2px solid #BBF7D0",
              borderRadius: "24px",
              width: "240px",
              height: "240px",
            }}
          >
            <div style={{ fontSize: "18px", color: "#15803D", fontWeight: 700 }}>Точность</div>
            <div style={{ fontSize: "78px", fontWeight: 900, color: "#15803D", lineHeight: 1.05 }}>
              {`${acc}%`}
            </div>
            <div style={{ fontSize: "19px", color: "#166534", fontWeight: 600 }}>
              {`${hits}/${total} в цель`}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "22px", color: "#57534E", fontWeight: 600 }}>
            {`Сможешь лучше? Сыграй на gitjob.ru/guess${seed ? `?seed=${seed}` : ""}`}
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
        "Content-Disposition": 'inline; filename="gitjob-guess-result.png"',
      },
    }
  );
}
