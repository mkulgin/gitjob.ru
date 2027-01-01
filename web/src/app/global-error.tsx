"use client";

export default function GlobalError() {
  return (
    <html lang="ru">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#fff", color: "#0a0a0a", margin: 0, display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "24px" }}>
        <div style={{ maxWidth: "460px", textAlign: "center" }}>
          <div style={{ fontFamily: "monospace", fontSize: "12px", color: "#737373", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            gitjob.ru · техническая пауза
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, margin: "0 0 12px" }}>
            Что-то пошло не так - стараемся быстро поправить
          </h1>
          <p style={{ fontSize: "14px", color: "#525252", lineHeight: 1.6, margin: "0 0 24px" }}>
            Возможно, мы прямо сейчас выкатываем обновление. Обновите страницу - обычно этого достаточно.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: "10px 22px", background: "#0a0a0a", color: "#fff", border: "none", fontSize: "14px", cursor: "pointer" }}
          >
            ↻ Обновить страницу
          </button>
        </div>
      </body>
    </html>
  );
}
