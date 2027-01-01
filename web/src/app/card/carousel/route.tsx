import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slide = searchParams.get("slide") === "cta" ? "cta" : "cover";
  const title = (searchParams.get("title") || "Топ IT-вакансий недели").slice(0, 90);
  const subtitle = (searchParams.get("subtitle") || "Удалёнка · проверены по ФНС · прямой отклик").slice(0, 140);
  const badge = (searchParams.get("badge") || "ПОДБОРКА НЕДЕЛИ").slice(0, 32);
  const url = (searchParams.get("url") || "gitjob.ru").slice(0, 64);
  const count = searchParams.get("count") || "3";

  const width = 1080;
  const height = 1350;

  const img = new ImageResponse(
    slide === "cover" ? (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0a0a0a",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "12px",
                background: "#ffffff",
                color: "#0a0a0a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 800,
              }}
            >
              gj
            </div>
            <span style={{ fontSize: "28px", fontWeight: 800 }}>gitjob.ru · @gitjobru_bot</span>
          </div>
          <div
            style={{
              padding: "10px 20px",
              borderRadius: "8px",
              background: "#f59e0b",
              color: "#0a0a0a",
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "1px",
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "30px" }}>
          <div
            style={{
              fontSize: "74px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-2px",
              color: "#ffffff",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "32px",
              lineHeight: 1.4,
              color: "#a3a3a3",
            }}
          >
            {subtitle}
          </div>
          <div style={{ display: "flex", gap: "16px", marginTop: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "14px 24px",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.16)",
                border: "2px solid #10b981",
                color: "#6ee7b7",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              <div style={{ width: "10px", height: "10px", borderRadius: "99px", background: "#10b981" }} />
              <span>{count + " сильных позиции внутри"}</span>
            </div>
            <div
              style={{
                padding: "14px 24px",
                borderRadius: "8px",
                background: "#171717",
                border: "2px solid #262626",
                color: "#e5e5e5",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              Без дублей и посредников
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "28px 36px",
            borderRadius: "12px",
            background: "#ffffff",
            color: "#0a0a0a",
          }}
        >
          <span style={{ fontSize: "30px", fontWeight: 800 }}>Листай карусель — все вилки на слайдах</span>
          <span style={{ fontSize: "40px", fontWeight: 800 }}>→</span>
        </div>
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0b172a",
          color: "#f8fafc",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              background: "#38bdf8",
              color: "#082f49",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 800,
            }}
          >
            gj
          </div>
          <span style={{ fontSize: "28px", fontWeight: 800 }}>gitjob.ru</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <div style={{ fontSize: "62px", fontWeight: 800, lineHeight: 1.12, letterSpacing: "-1.5px" }}>
            Свежие IT-вакансии без шума и дублей
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", fontSize: "28px", color: "#cbd5e1" }}>
            <span>• Проверка каждой компании по ФНС (registry_provider)</span>
            <span>• Прямой отклик без посредников и регистрации</span>
            <span>• Алерты по твоему стеку в Telegram: @gitjobru_bot</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "28px 36px",
              borderRadius: "12px",
              background: "#38bdf8",
              color: "#082f49",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <span style={{ fontSize: "30px", fontWeight: 800 }}>Смотреть всю подборку</span>
              <span style={{ fontSize: "24px", fontWeight: 700 }}>{url}</span>
            </div>
            <span style={{ fontSize: "42px", fontWeight: 800 }}>→</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px", color: "#94a3b8" }}>
            <span>Бот алертов: @gitjobru_bot</span>
            <span>Некоммерческий проект @bezsmuzi</span>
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
