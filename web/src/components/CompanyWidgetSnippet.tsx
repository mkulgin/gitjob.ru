"use client";

import { useState } from "react";

export default function CompanyWidgetSnippet({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const badgeUrl = `https://gitjob.ru/api/badge/${slug}.svg`;
  const companyUrl = `https://gitjob.ru/company/${slug}`;
  const mdCode = `[![Вакансии ${name} на gitjob.ru](${badgeUrl})](${companyUrl})`;
  const htmlCode = `<a href="${companyUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="Вакансии ${name} на gitjob.ru" /></a>`;

  const copy = async (kind: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  };

  return (
    <section className="border border-neutral-200 rounded-lg p-4 bg-neutral-50/50 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left font-medium text-neutral-800 cursor-pointer"
      >
        <span>🧩 Виджет «Мы ищем в команду» для сайта и GitHub README</span>
        <span className="text-neutral-500">{open ? "Свернуть ▴" : "Получить код ▾"}</span>
      </button>

      {open && (
        <div className="mt-3 pt-3 border-t border-neutral-200 space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-neutral-600">Предпросмотр:</span>
            <img src={`/api/badge/${slug}.svg`} alt={`Вакансии ${name} на gitjob.ru`} height={24} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-neutral-700">Markdown (GitHub README)</span>
              <button type="button" onClick={() => copy("md", mdCode)} className="underline text-neutral-700 hover:text-black cursor-pointer">
                {copied === "md" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="p-2 rounded bg-white border border-neutral-200 overflow-x-auto text-[11px] text-neutral-800">{mdCode}</pre>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-neutral-700">HTML (для сайта)</span>
              <button type="button" onClick={() => copy("html", htmlCode)} className="underline text-neutral-700 hover:text-black cursor-pointer">
                {copied === "html" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="p-2 rounded bg-white border border-neutral-200 overflow-x-auto text-[11px] text-neutral-800">{htmlCode}</pre>
          </div>
        </div>
      )}
    </section>
  );
}
