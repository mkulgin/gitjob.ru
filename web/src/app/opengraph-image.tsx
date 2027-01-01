import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#ffffff",
          color: "#0a0a0a",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          fontFamily: "sans-serif",
          border: "12px solid #0a0a0a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 14, background: "#0a0a0a", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800, letterSpacing: "-1px" }}>
              <span>GJ</span>
              <span style={{ color: "#f59e0b" }}>.</span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", fontSize: 64, letterSpacing: "-1.5px" }}>
              <span style={{ fontWeight: 800, color: "#0a0a0a" }}>Git</span>
              <span style={{ fontWeight: 600, color: "#525252" }}>Job</span>
              <span style={{ fontWeight: 800, color: "#f59e0b" }}>.</span>
              <span style={{ fontWeight: 500, color: "#a3a3a3", fontSize: 50 }}>ru</span>
            </div>
          </div>
          <div style={{ fontSize: 24, color: "#666666" }}>проект @bezsmuzi</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 54,
              fontWeight: 700,
              background: "#fef3c7",
              padding: "10px 20px",
              alignSelf: "flex-start",
            }}
          >
            Живая лента IT-задач
          </div>
          <div style={{ fontSize: 30, color: "#333333", lineHeight: 1.4 }}>
            Свежие вакансии и разовые IT-заказы с 230+ сайтов компаний и из Telegram.
            Без дублей, без рекламы, с проверкой компаний по ФНС.
          </div>
        </div>

        <div style={{ display: "flex", gap: 24, fontSize: 22, color: "#666666" }}>
          <span>Backend</span>
          <span>·</span>
          <span>Frontend</span>
          <span>·</span>
          <span>DevOps</span>
          <span>·</span>
          <span>QA</span>
          <span>·</span>
          <span>Data / AI</span>
          <span>·</span>
          <span>Дизайн</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
