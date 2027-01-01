"use client";

import { useState } from "react";

export interface ShareKitSummary {
  totalActive: number;
  added7d: number;
  medianRub: number | null;
  remotePct: number;
  directPct: number;
  withSalaryPct: number;
  topRoleLabel: string;
  topRoleCount: number;
  topPaidRoleLabel: string;
  topPaidRoleMedian: number | null;
  rareRoleLabel: string;
  rareRoleCount: number;
  topCompaniesNames: string[];
  facts: string[];
}

const SLIDES = [
  { id: "cover", num: "01", title: "Главные цифры" },
  { id: "demand", num: "02", title: "Кого ищут" },
  { id: "salaries", num: "03", title: "Сколько платят" },
  { id: "grades", num: "04", title: "Джуны vs Сеньоры" },
  { id: "companies", num: "05", title: "Кто нанимает" },
  { id: "skills", num: "06", title: "Стек и оформление" },
] as const;

type SlideId = (typeof SLIDES)[number]["id"];
type PostTemplate = "tg" | "vc" | "short";

function fmtK(n: number | null | undefined): string {
  if (!n) return "-";
  return `${Math.round(n / 1000)}к руб.`;
}

export default function PulseShareKit({ summary }: { summary: ShareKitSummary }) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [format, setFormat] = useState<"portrait" | "wide">("portrait");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [template, setTemplate] = useState<PostTemplate>("tg");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);

  const current = SLIDES[slideIdx];
  const imgUrl = `/card/deck/${current.id}?format=${format}&theme=${theme}`;
  const fullImgUrl = `https://gitjob.ru${imgUrl}`;

  const factsBullets = summary.facts.map((f) => `- ${f}`).join("\n");
  const topComps = summary.topCompaniesNames.slice(0, 5).join(", ");

  const postTexts: Record<PostTemplate, string> = {
    tg: `Свежий пульс IT-рынка РФ и СНГ (${summary.totalActive} активных вакансий, +${summary.added7d} за неделю):

${factsBullets}

Чаще всего сейчас нанимают: ${topComps}.
Реже всего открывают роли в направлении «${summary.rareRoleLabel}» (${summary.rareRoleCount} вак.).

Все 6 слайдов и живые графики (обновляются каждый день): https://gitjob.ru/pulse`,

    vc: `Как выглядит русскоязычный IT-рынок прямо сейчас: свежий срез по ${summary.totalActive} открытым вакансиям

Собрали актуальную статистику без шума и дублей (доля прямых сайтов компаний - ${summary.directPct}%):
- Медиана по рынку: ${fmtK(summary.medianRub)} (вилку открыто указывают в ${summary.withSalaryPct}% вакансий).
- Доля полной удалёнки: ${summary.remotePct}%.
- Лидер по числу вакансий: ${summary.topRoleLabel} (${summary.topRoleCount} открытых позиций).
- Самая высокая медианная вилка: ${summary.topPaidRoleLabel} (${fmtK(summary.topPaidRoleMedian)}).
- Лидеры найма среди компаний: ${topComps}.

Ключевые наблюдения недели:
${factsBullets}

Интерактивная версия и автообновляемые слайды для репостов: https://gitjob.ru/pulse`,

    short: `IT-рынок сейчас (${summary.totalActive} вакансий):
- Медиана: ${fmtK(summary.medianRub)}, удалёнка: ${summary.remotePct}%
- Больше всех ищут: ${summary.topRoleLabel} (${summary.topRoleCount}), меньше всех: ${summary.rareRoleLabel} (${summary.rareRoleCount})
- ${summary.facts[0] || ""}

Живые слайды и цифры: https://gitjob.ru/pulse`,
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {}
  };

  const downloadSlide = async (id: SlideId, num: string) => {
    const url = `/card/deck/${id}?format=${format}&theme=${theme}`;
    const res = await fetch(url);
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objUrl;
    a.download = `gitjob-pulse-${num}-${id}-${format}-${theme}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  };

  const downloadAll = async () => {
    if (downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (const s of SLIDES) {
        await downloadSlide(s.id, s.num);
        await new Promise((r) => setTimeout(r, 320));
      }
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <section
      id="share-kit"
      className="rounded-xl border border-neutral-300 bg-white p-4 sm:p-6 space-y-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-900">
              Для соцсетей и СМИ
            </span>
            <span className="text-xs text-neutral-500">Обновляется автоматически</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-neutral-950">
            Готовая презентация (6 слайдов PNG) + текст поста
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-2xl">
            Берите любые слайды и тексты для Telegram-каналов, VK, LinkedIn, VC.ru, Хабра и презентаций.
            Картинки генерируются на лету из свежих данных - можно свободно репостить со ссылкой на gitjob.ru/pulse.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-neutral-300 p-0.5 bg-neutral-50 text-xs">
            <button
              type="button"
              onClick={() => setFormat("portrait")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                format === "portrait" ? "bg-neutral-900 text-white" : "text-neutral-700 hover:text-black"
              }`}
            >
              4:5 (TG / VK / Insta)
            </button>
            <button
              type="button"
              onClick={() => setFormat("wide")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                format === "wide" ? "bg-neutral-900 text-white" : "text-neutral-700 hover:text-black"
              }`}
            >
              16:9 (VC / Хабр / X)
            </button>
          </div>
          <div className="inline-flex rounded-lg border border-neutral-300 p-0.5 bg-neutral-50 text-xs">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                theme === "dark" ? "bg-neutral-900 text-white" : "text-neutral-700 hover:text-black"
              }`}
            >
              Тёмная
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                theme === "light" ? "bg-neutral-900 text-white" : "text-neutral-700 hover:text-black"
              }`}
            >
              Светлая
            </button>
          </div>
        </div>
      </div>

      {/* Slide selector pills */}
      <div className="flex flex-wrap gap-1.5">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlideIdx(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              idx === slideIdx
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
            }`}
          >
            <span className="font-mono opacity-70 mr-1.5">{s.num}</span>
            {s.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Preview column */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative rounded-xl border border-neutral-200 bg-neutral-100 overflow-hidden flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={imgUrl}
              src={imgUrl}
              alt={`Слайд ${current.num}: ${current.title}`}
              className={`w-full h-auto block ${format === "portrait" ? "max-h-[540px] object-contain" : "object-contain"}`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
                className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-800 hover:border-neutral-900 cursor-pointer"
                aria-label="Предыдущий слайд"
              >
                ← Назад
              </button>
              <span className="text-xs font-mono text-neutral-500 px-1">
                {slideIdx + 1} / {SLIDES.length}
              </span>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => (i + 1) % SLIDES.length)}
                className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-semibold text-neutral-800 hover:border-neutral-900 cursor-pointer"
                aria-label="Следующий слайд"
              >
                Дальше →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadSlide(current.id, current.num)}
                className="px-3 py-1.5 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                Скачать слайд PNG
              </button>
              <button
                type="button"
                onClick={downloadAll}
                disabled={downloadingAll}
                className="px-3 py-1.5 rounded-lg border border-neutral-400 bg-neutral-100 text-neutral-900 text-xs font-semibold hover:bg-neutral-200 disabled:opacity-50 cursor-pointer"
              >
                {downloadingAll ? "Скачиваю 6 PNG..." : "Скачать все 6 PNG"}
              </button>
            </div>
          </div>
        </div>

        {/* Copyable text + direct embed column */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-neutral-900 uppercase tracking-wide">
                Готовый текст поста
              </span>
              <div className="inline-flex rounded-lg border border-neutral-300 p-0.5 bg-white text-xs">
                {(
                  [
                    ["tg", "Telegram / VK"],
                    ["vc", "VC / Хабр / LinkedIn"],
                    ["short", "Короткий"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTemplate(key)}
                    className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                      template === key ? "bg-neutral-900 text-white" : "text-neutral-700 hover:text-black"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              readOnly
              value={postTexts[template]}
              rows={11}
              className="w-full rounded-lg border border-neutral-200 bg-white p-3 text-xs text-neutral-800 font-sans leading-relaxed focus:outline-none resize-y"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText("post", postTexts[template])}
                className="px-3.5 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                {copiedKey === "post" ? "✓ Текст скопирован!" : "Скопировать текст поста"}
              </button>
              <button
                type="button"
                onClick={() => copyText("img", fullImgUrl)}
                className="px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-800 text-xs font-medium hover:border-neutral-900 cursor-pointer"
              >
                {copiedKey === "img" ? "✓ Ссылка скопирована" : "Ссылка на этот PNG"}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-4 space-y-2">
            <div className="text-xs font-bold text-neutral-900">
              Автообновляемая вставка для блогов, README и СМИ
            </div>
            <p className="text-xs text-neutral-600">
              Вставьте прямую ссылку на любой слайд - картинка сама обновится по мере выхода новых вакансий:
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-[11px] bg-neutral-100 border border-neutral-200 rounded-md px-2.5 py-1.5 text-neutral-800 overflow-x-auto whitespace-nowrap">
                {`<img src="${fullImgUrl}" alt="Пульс IT-рынка GitJob.ru" />`}
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText("embed", `<img src="${fullImgUrl}" alt="Пульс IT-рынка GitJob.ru" />`)
                }
                className="px-2.5 py-1.5 rounded-md border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 shrink-0 cursor-pointer"
              >
                {copiedKey === "embed" ? "✓" : "Код"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
