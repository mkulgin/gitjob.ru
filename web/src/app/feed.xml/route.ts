import { NextRequest } from "next/server";
import { API_INTERNAL, Vacancy, formatSalary, formatWorkFormat } from "@/lib/api";

export const dynamic = "force-dynamic";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const qs = new URLSearchParams({ limit: "30" });
  for (const k of ["role", "format", "employment", "city", "grade", "tag", "q", "with_salary", "source_kind"]) {
    const v = sp.get(k);
    if (v) qs.set(k, v);
  }
  let items: Vacancy[] = [];
  try {
    const res = await fetch(`${API_INTERNAL}/api/vacancies?${qs.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      items = d.items || [];
    }
  } catch {}

  const xmlItems = items
    .map((v) => {
      const sal = formatSalary(v);
      const wf = formatWorkFormat(v.work_format);
      const meta = [v.company, wf, v.location, sal].filter(Boolean).join(" · ");
      const link = `https://gitjob.ru/vacancy/${v.id}`;
      const descHtml = `${esc(v.task_summary)}<br/><br/>Прямая IT-вакансия без кадровых агентств. Оригинал, проверка работодателя по ФНС и похожие позиции: <a href="${link}">${link}</a> (источник: <a href="https://gitjob.ru">gitjob.ru</a>).`;
      return `    <item>
      <title>${esc(meta ? `${v.title} (${meta})` : v.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(v.published_at).toUTCString()}</pubDate>
      <description><![CDATA[${descHtml}]]></description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>gitjob.ru — IT-вакансии и разовые заказы</title>
    <link>https://gitjob.ru</link>
    <description>Свежие IT-вакансии из Telegram и с карьерных сайтов компаний</description>
    <language>ru</language>
${xmlItems}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=300" },
  });
}
