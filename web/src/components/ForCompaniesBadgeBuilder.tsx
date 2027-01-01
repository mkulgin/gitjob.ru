"use client";

import { useState } from "react";

const EXAMPLES = [
  { label: "Авито", slug: "avito" },
  { label: "Т-Банк", slug: "t-bank" },
  { label: "Selectel", slug: "selectel" },
  { label: "Яндекс", slug: "yandex" },
];

function toSlug(raw: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
    с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sch",
    ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return raw
    .trim()
    .toLowerCase()
    .split("")
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export default function ForCompaniesBadgeBuilder() {
  const [input, setInput] = useState("avito");
  const [copied, setCopied] = useState<string | null>(null);

  const slug = toSlug(input) || "your-company";
  const badgeUrl = `https://gitjob.ru/api/badge/${slug}.svg`;
  const companyUrl = `https://gitjob.ru/company/${slug}`;
  const mdCode = `[![IT-вакансии на gitjob.ru](${badgeUrl})](${companyUrl})`;
  const htmlCode = `<a href="${companyUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="IT-вакансии на gitjob.ru" /></a>`;

  const copy = async (kind: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  };

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-neutral-950">
          Живой бейдж «Мы ищем в команду» для GitHub README и сайта
        </h2>
        <p className="text-xs text-neutral-600 leading-relaxed">
          SVG-бейдж сам показывает актуальное число ваших открытых IT-вакансий на gitjob.ru и ведёт кандидатов на страницу компании.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Название компании или slug (например, selectel)"
          aria-label="Название компании или slug для бейджа"
          className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-neutral-300 bg-white text-xs text-neutral-950 focus:outline-none focus:border-neutral-900"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.slug}
              type="button"
              onClick={() => setInput(ex.slug)}
              className={`h-8 px-2.5 rounded-md text-xs border transition-colors cursor-pointer ${
                slug === ex.slug
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-neutral-50 border border-neutral-200">
        <span className="text-xs text-neutral-600">Предпросмотр:</span>
        <img
          src={`/api/badge/${slug}.svg`}
          alt={`Вакансии ${slug} на gitjob.ru`}
          height={24}
          className="h-6"
        />
        <a
          href={`/company/${slug}`}
          className="text-xs text-neutral-600 hover:text-black underline underline-offset-4 ml-auto"
        >
          Страница компании →
        </a>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700">Markdown (GitHub README)</span>
            <button
              type="button"
              onClick={() => copy("md", mdCode)}
              className="underline text-neutral-700 hover:text-black cursor-pointer"
            >
              {copied === "md" ? "Скопировано ✓" : "Копировать"}
            </button>
          </div>
          <pre className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 overflow-x-auto text-[11px] text-neutral-800">{mdCode}</pre>
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700">HTML (для сайта или блога)</span>
            <button
              type="button"
              onClick={() => copy("html", htmlCode)}
              className="underline text-neutral-700 hover:text-black cursor-pointer"
            >
              {copied === "html" ? "Скопировано ✓" : "Копировать"}
            </button>
          </div>
          <pre className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 overflow-x-auto text-[11px] text-neutral-800">{htmlCode}</pre>
        </div>
      </div>
    </section>
  );
}
