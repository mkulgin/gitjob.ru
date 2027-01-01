import { ImageResponse } from "next/og";
import { getCardFonts } from "@/lib/cardFonts";
import { API_INTERNAL } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let total = 0;
  let med = 200000;
  let roles: { label: string; count: number; median_rub: number | null; remote_pct: number }[] = [];
  try {
    const res = await fetch(`${API_INTERNAL}/api/insights`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      total = d.windows?.["7d"]?.count || d.total_vacancies || 0;
      med = d.windows?.["7d"]?.median_rub || 200000;
      roles = (d.roles || []).slice(0, 5);
    }
  } catch {}

  const img = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0a0a0a",
          color: "#fafafa",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>gitjob.ru</span>
            <span style={{ fontSize: 22, color: "#a3a3a3", border: "1px solid #333", padding: "8px 18px", borderRadius: 10 }}>
              ПУЛЬС ИТ-РЫНКА · 7 ДНЕЙ
            </span>
          </div>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08, marginTop: 20 }}>
            Кого и за сколько ищут в IT прямо сейчас
          </div>
          <div style={{ display: "flex", gap: 28, marginTop: 14 }}>
            <div style={{ display: "flex", flexDirection: "column", background: "#171717", border: "1px solid #2a2a2a", borderRadius: 16, padding: "24px 32px", flex: 1 }}>
              <span style={{ fontSize: 22, color: "#a3a3a3" }}>Новых вакансий за неделю</span>
              <span style={{ fontSize: 54, fontWeight: 800, color: "#fbbf24", marginTop: 6 }}>{total}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", background: "#171717", border: "1px solid #2a2a2a", borderRadius: 16, padding: "24px 32px", flex: 1 }}>
              <span style={{ fontSize: 22, color: "#a3a3a3" }}>Медиана рынка</span>
              <span style={{ fontSize: 54, fontWeight: 800, color: "#34d399", marginTop: 6 }}>{Math.round(med / 1000)}к руб.</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span style={{ fontSize: 22, color: "#a3a3a3", letterSpacing: "0.08em" }}>ТОП-5 НАПРАВЛЕНИЙ</span>
          {roles.map((r, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#141414",
                border: "1px solid #262626",
                borderRadius: 14,
                padding: "20px 28px",
              }}
            >
              <span style={{ fontSize: 30, fontWeight: 700 }}>{idx + 1}. {r.label}</span>
              <div style={{ display: "flex", gap: 22, alignItems: "center" }}>
                <span style={{ fontSize: 24, color: "#a3a3a3" }}>{r.count} вак. · {r.remote_pct}% удалёнка</span>
                {r.median_rub ? (
                  <span style={{ fontSize: 28, fontWeight: 700, color: "#fbbf24" }}>{Math.round(r.median_rub / 1000)}к руб.</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #262626", paddingTop: 28 }}>
          <span style={{ fontSize: 26, color: "#d4d4d4" }}>gitjob.ru · бот @gitjobru_bot</span>
          <span style={{ fontSize: 24, color: "#a3a3a3" }}>проект @bezsmuzi</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts: getCardFonts() }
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
