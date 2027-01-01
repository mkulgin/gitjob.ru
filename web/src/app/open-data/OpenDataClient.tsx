"use client";

import { useState } from "react";

const POPULAR_STACKS = [
  { slug: "python", label: "Python" },
  { slug: "go", label: "Go" },
  { slug: "react", label: "React" },
  { slug: "typescript", label: "TypeScript" },
  { slug: "java", label: "Java" },
  { slug: "devops", label: "DevOps" },
  { slug: "qa", label: "QA" },
  { slug: "ml", label: "ML / AI" },
  { slug: "backend", label: "Backend" },
  { slug: "frontend", label: "Frontend" },
  { slug: "1c", label: "1С" },
  { slug: "kubernetes", label: "Kubernetes" },
];

export default function OpenDataClient() {
  const [badgeMode, setBadgeMode] = useState<"stack" | "company">("stack");
  const [stackSlug, setStackSlug] = useState("python");
  const [companySlug, setCompanySlug] = useState("sber");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cleanCompany = companySlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "") || "sber";
  const imgUrl =
    badgeMode === "stack"
      ? `https://gitjob.ru/api/badge/stack/${stackSlug}.svg`
      : `https://gitjob.ru/api/badge/company/${cleanCompany}.svg`;
  const targetUrl =
    badgeMode === "stack"
      ? `https://gitjob.ru/jobs/${stackSlug}`
      : `https://gitjob.ru/company/${cleanCompany}`;
  const altText =
    badgeMode === "stack"
      ? `Вакансии и медиана зарплат ${stackSlug} на gitjob.ru`
      : `Прямые IT-вакансии на gitjob.ru`;

  const markdownCode = `[![${altText}](${imgUrl})](${targetUrl})`;
  const htmlCode = `<a href="${targetUrl}" target="_blank" rel="noopener"><img src="${imgUrl}" alt="${altText}" /></a>`;

  const pythonSnippet = `import pandas as pd

roles = pd.read_csv("https://gitjob.ru/api/open-data/roles.csv")
print(roles[["role", "vacancies_count", "median_rub", "remote_pct"]].head(10))`;

  const curlSnippet = `curl -s https://gitjob.ru/api/open-data/summary.json | jq '.totals'`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {}
  };

  return (
    <div className="space-y-8">
      {/* Interactive SVG Badge Builder */}
      <section className="rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-neutral-950">
              Живые SVG-бейджи для статей, сайтов и GitHub README
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Цифры обновляются автоматически каждые 30 минут. Вставьте на страницу карьеры, в README проекта или статью на Хабре.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#E7E1D6] bg-[#FAF8F4] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setBadgeMode("stack")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                badgeMode === "stack"
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-700 hover:text-black"
              }`}
            >
              Бейдж по стеку
            </button>
            <button
              type="button"
              onClick={() => setBadgeMode("company")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                badgeMode === "company"
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-700 hover:text-black"
              }`}
            >
              Бейдж компании
            </button>
          </div>
        </div>

        {badgeMode === "stack" ? (
          <div className="flex flex-wrap gap-2">
            {POPULAR_STACKS.map((st) => (
              <button
                key={st.slug}
                type="button"
                onClick={() => setStackSlug(st.slug)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  stackSlug === st.slug
                    ? "bg-[#C2410C] text-white border-[#C2410C]"
                    : "bg-[#FAF8F4] text-neutral-800 border-[#E7E1D6] hover:border-neutral-400"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="company-slug-input" className="text-sm text-neutral-700 font-medium">
              Slug компании (из URL /company/...):
            </label>
            <input
              id="company-slug-input"
              type="text"
              value={companySlug}
              onChange={(e) => setCompanySlug(e.target.value)}
              placeholder="sber, yandex, t-bank..."
              className="rounded-xl border border-[#D8D0C3] bg-white px-3 py-1.5 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900 w-56"
            />
          </div>
        )}

        <div className="rounded-xl bg-[#FAF8F4] border border-[#E7E1D6] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-wider text-neutral-500 font-medium">Превью:</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={badgeMode === "stack" ? `/api/badge/stack/${stackSlug}.svg` : `/api/badge/company/${cleanCompany}.svg`}
              alt={altText}
              height={22}
              className="h-[22px] w-auto"
            />
          </div>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener"
            className="text-xs text-neutral-600 hover:text-black underline underline-offset-4"
          >
            Куда ведёт ссылка ↗
          </a>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">Markdown (GitHub / Хабр / Notion)</span>
              <button
                type="button"
                onClick={() => copyText("md", markdownCode)}
                className="text-xs font-medium px-2.5 py-1 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 shrink-0"
              >
                {copiedKey === "md" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="rounded-xl bg-neutral-950 text-neutral-100 p-3 text-xs overflow-x-auto max-w-full leading-relaxed">
              <code>{markdownCode}</code>
            </pre>
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">HTML (сайт / блог / карьерная страница)</span>
              <button
                type="button"
                onClick={() => copyText("html", htmlCode)}
                className="text-xs font-medium px-2.5 py-1 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 shrink-0"
              >
                {copiedKey === "html" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="rounded-xl bg-neutral-950 text-neutral-100 p-3 text-xs overflow-x-auto max-w-full leading-relaxed">
              <code>{htmlCode}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Code snippets for analysts / journalists */}
      <section className="rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <h2 className="text-lg font-semibold text-neutral-950">
          Быстрый старт для аналитиков, студентов и журналистов
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">Python / pandas</span>
              <button
                type="button"
                onClick={() => copyText("py", pythonSnippet)}
                className="text-xs font-medium px-2.5 py-1 rounded-lg border border-[#D8D0C3] text-neutral-800 hover:bg-[#FAF8F4] shrink-0"
              >
                {copiedKey === "py" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="rounded-xl bg-neutral-950 text-neutral-100 p-3 text-xs overflow-x-auto max-w-full leading-relaxed">
              <code>{pythonSnippet}</code>
            </pre>
          </div>
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-700">curl + jq</span>
              <button
                type="button"
                onClick={() => copyText("curl", curlSnippet)}
                className="text-xs font-medium px-2.5 py-1 rounded-lg border border-[#D8D0C3] text-neutral-800 hover:bg-[#FAF8F4] shrink-0"
              >
                {copiedKey === "curl" ? "Скопировано ✓" : "Копировать"}
              </button>
            </div>
            <pre className="rounded-xl bg-neutral-950 text-neutral-100 p-3 text-xs overflow-x-auto max-w-full leading-relaxed">
              <code>{curlSnippet}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
