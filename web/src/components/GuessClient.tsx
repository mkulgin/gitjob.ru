"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatWorkFormat } from "@/lib/api";

interface GuessItem {
  id: number;
  title: string;
  company: string;
  role_category: string;
  grade: string;
  work_format: string;
  location: string;
  tags: string[];
  task_summary: string;
  salary_mid_rub: number;
  salary_from_rub: number | null;
  salary_to_rub: number | null;
  salary_display: string;
}

interface RoundAnswer {
  item: GuessItem;
  guessRub: number;
  diffRub: number;
  accuracyPct: number;
  isHit: boolean;
}

function getRankTitle(acc: number, hits: number): string {
  if (acc >= 88 || hits >= 5) return "Снайпер IT-рынка";
  if (acc >= 76 || hits >= 4) return "Тонко чувствуешь рынок";
  if (acc >= 62 || hits >= 3) return "Уверенный ориентир по вилкам";
  if (acc >= 45) return "Есть куда калибровать глазомер";
  return "Рынок сегодня удивил";
}

export default function GuessClient() {
  const searchParams = useSearchParams();
  const initialSeed = searchParams.get("seed") || "";

  const [seed, setSeed] = useState(initialSeed);
  const [items, setItems] = useState<GuessItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [idx, setIdx] = useState(0);
  const [guessK, setGuessK] = useState(250);
  const [revealed, setRevealed] = useState<RoundAnswer | null>(null);
  const [answers, setAnswers] = useState<RoundAnswer[]>([]);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const loadRound = useCallback((customSeed?: string) => {
    setLoading(true);
    setError("");
    setIdx(0);
    setRevealed(null);
    setAnswers([]);
    setGuessK(250);
    setCopiedChallenge(false);
    const qs = customSeed ? `?seed=${encodeURIComponent(customSeed)}` : "";
    fetch(`/api/guess-round${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => {
        if (!d.items || d.items.length === 0) {
          setError("Не удалось подобрать раунд. Попробуйте обновить страницу.");
          return;
        }
        setSeed(d.seed || "");
        setItems(d.items);
      })
      .catch(() => setError("Временно не удалось загрузить вакансии для раунда."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadRound(initialSeed || undefined);
  }, [initialSeed, loadRound]);

  const current = items[idx];
  const isFinished = items.length > 0 && answers.length === items.length && !revealed;

  const submitGuess = () => {
    if (!current || revealed) return;
    const guessRub = guessK * 1000;
    const real = current.salary_mid_rub;
    const diffRub = Math.abs(guessRub - real);
    const relErr = diffRub / Math.max(real, 1);
    const accuracyPct = Math.max(0, Math.round((1 - Math.min(1, relErr)) * 100));
    const inCorridor =
      current.salary_from_rub && current.salary_to_rub
        ? guessRub >= current.salary_from_rub - 20000 && guessRub <= current.salary_to_rub + 20000
        : false;
    const isHit = inCorridor || relErr <= 0.18;
    const ans: RoundAnswer = { item: current, guessRub, diffRub, accuracyPct, isHit };
    setRevealed(ans);
    setAnswers((prev) => [...prev, ans]);
  };

  const nextRound = () => {
    if (idx + 1 < items.length) {
      setIdx(idx + 1);
      setRevealed(null);
      setGuessK(250);
    } else {
      setRevealed(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E7E1D6] bg-white p-8 text-center text-sm text-[#57534E]">
        Подбираем 5 свежих вакансий с открытыми вилками...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#E7E1D6] bg-white p-6 text-center space-y-3">
        <p className="text-sm text-[#57534E]">{error}</p>
        <button
          type="button"
          onClick={() => loadRound()}
          className="px-4 py-2 rounded-lg bg-[#1C1917] text-white text-xs font-semibold cursor-pointer"
        >
          Попробовать ещё раз
        </button>
      </div>
    );
  }

  if (isFinished) {
    const total = answers.length;
    const hits = answers.filter((a) => a.isHit).length;
    const avgAcc = Math.round(answers.reduce((s, a) => s + a.accuracyPct, 0) / Math.max(1, total));
    const rank = getRankTitle(avgAcc, hits);
    const challengeUrl = `https://gitjob.ru/guess?seed=${encodeURIComponent(seed)}`;
    const tgText = `Прошёл «Угадай зарплату по стеку» на GitJob.ru: ${rank} (${hits}/${total} в цель, точность ${avgAcc}%). Сможешь побить мой результат на этих же 5 вакансиях?`;
    const cardUrl = `/card/guess?hits=${hits}&total=${total}&acc=${avgAcc}&rank=${encodeURIComponent(rank)}&seed=${encodeURIComponent(seed)}`;

    const copyChallenge = () => {
      navigator.clipboard?.writeText(challengeUrl).catch(() => {});
      setCopiedChallenge(true);
      setTimeout(() => setCopiedChallenge(false), 2500);
    };

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-[#78716C]">Итог раунда #{seed}</div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1C1917] mt-0.5">{rank}</h2>
            </div>
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2.5 text-center">
              <div className="text-2xl font-mono font-bold text-[#15803D]">{avgAcc}%</div>
              <div className="text-[11px] font-medium text-[#166534]">
                {hits} из {total} в цель
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={copyChallenge}
              className="inline-flex items-center h-9 px-3.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedChallenge ? "Ссылка на вызов скопирована ✓" : "Кинуть вызов коллеге (те же 5 вакансий)"}
            </button>
            <a
              href={`https://t.me/share/url?url=${encodeURIComponent(challengeUrl)}&text=${encodeURIComponent(tgText)}`}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex items-center h-9 px-3.5 rounded-lg border border-[#D6CFC2] bg-white hover:border-[#1C1917] text-[#1C1917] text-xs font-semibold transition-colors"
            >
              Поделиться в Telegram ↗
            </a>
            <a
              href={cardUrl}
              download={`gitjob-guess-${seed}.png`}
              className="inline-flex items-center h-9 px-3.5 rounded-lg border border-[#D6CFC2] bg-[#FBF9F5] hover:border-[#1C1917] text-[#1C1917] text-xs font-semibold transition-colors"
            >
              Скачать карточку (PNG)
            </a>
            <button
              type="button"
              onClick={() => loadRound()}
              className="inline-flex items-center h-9 px-3.5 rounded-lg border border-[#E7E1D6] text-[#57534E] hover:text-[#1C1917] text-xs font-medium cursor-pointer"
            >
              Новый раунд
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#57534E]">Разбор всех 5 вакансий раунда</div>
          {answers.map((a, i) => (
            <div
              key={a.item.id}
              className="rounded-xl border border-[#E7E1D6] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-semibold text-[#1C1917]">
                  {i + 1}.{" "}
                  <Link href={`/vacancy/${a.item.id}`} className="hover:underline underline-offset-4">
                    {a.item.title}
                  </Link>
                </div>
                <div className="text-xs text-[#78716C]">
                  {a.item.company} · {formatWorkFormat(a.item.work_format)}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0 text-xs font-mono">
                <span className="text-[#78716C]">Ваш ответ: {Math.round(a.guessRub / 1000)}к</span>
                <span className="font-bold text-[#15803D]">Факт: {a.item.salary_display}</span>
                <span
                  className={`px-2 py-0.5 rounded font-semibold ${
                    a.isHit ? "bg-[#F0FDF4] text-[#15803D]" : "bg-[#FFF7ED] text-[#C2410C]"
                  }`}
                >
                  {a.accuracyPct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#78716C]">
        <span>
          Вакансия <strong className="text-[#1C1917]">{idx + 1} из {items.length}</strong>
        </span>
        {seed && <span className="font-mono">Раунд #{seed}</span>}
      </div>

      <div className="h-1.5 w-full rounded-full bg-[#E7E1D6] overflow-hidden">
        <div
          className="h-full bg-[#C2410C] transition-all duration-300"
          style={{ width: `${((idx + (revealed ? 1 : 0)) / items.length) * 100}%` }}
        />
      </div>

      <div className="rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="px-2 py-0.5 rounded bg-[#F7F4EE] border border-[#E7E1D6] text-[#44403C] font-medium">
              {current.company}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#F7F4EE] text-[#57534E]">
              {formatWorkFormat(current.work_format)}
            </span>
            {current.grade && (
              <span className="px-2 py-0.5 rounded bg-[#FFF7ED] text-[#C2410C] font-medium">
                {current.grade}
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#1C1917]">{current.title}</h2>
          {current.task_summary && (
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">{current.task_summary}</p>
          )}
        </div>

        {current.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {current.tags.map((t) => (
              <span
                key={t}
                className="px-2.5 py-0.5 rounded-md bg-[#FBF9F5] border border-[#E7E1D6] text-xs font-mono text-[#44403C]"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {!revealed ? (
          <div className="pt-3 border-t border-[#E7E1D6] space-y-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="guess-slider" className="text-xs font-medium text-[#57534E]">
                Сколько здесь платят в месяц (₽)?
              </label>
              <span className="text-2xl font-mono font-bold text-[#1C1917]">
                {guessK.toLocaleString("ru-RU")}к ₽
              </span>
            </div>
            <input
              id="guess-slider"
              type="range"
              min={70}
              max={650}
              step={10}
              value={guessK}
              onChange={(e) => setGuessK(Number(e.target.value))}
              className="w-full accent-[#C2410C] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#78716C]">
              <span>70к</span>
              <span>200к</span>
              <span>350к</span>
              <span>500к</span>
              <span>650к ₽</span>
            </div>
            <button
              type="button"
              onClick={submitGuess}
              className="w-full sm:w-auto px-5 h-10 rounded-xl bg-[#1C1917] hover:bg-[#44403C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Проверить вилку
            </button>
          </div>
        ) : (
          <div className="pt-3 border-t border-[#E7E1D6] space-y-3">
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#78716C]">Реальная вилка в вакансии</div>
                <div className="text-2xl font-mono font-bold text-[#15803D] mt-0.5">
                  {revealed.item.salary_display}
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`text-sm font-bold ${
                    revealed.isHit ? "text-[#15803D]" : "text-[#C2410C]"
                  }`}
                >
                  {revealed.isHit ? "Точно в цель!" : `Разница ${Math.round(revealed.diffRub / 1000)}к ₽`}
                </div>
                <div className="text-xs text-[#78716C]">Точность: {revealed.accuracyPct}%</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/vacancy/${revealed.item.id}`}
                target="_blank"
                className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4"
              >
                Открыть эту вакансию ↗
              </Link>
              <button
                type="button"
                onClick={nextRound}
                className="px-5 h-10 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {idx + 1 < items.length ? "Следующая вакансия →" : "Посмотреть итог"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
