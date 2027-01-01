"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatSalary, formatWorkFormat, ROLES, timeAgo, Vacancy } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";

export interface LuckyCompanyInfo {
  matched?: boolean;
  inn?: string | null;
  legal_name?: string | null;
  is_it_accredited?: boolean;
  reg_year?: number | null;
  employee_count?: number | null;
  revenue_mln?: number | null;
}

export interface LuckyItem {
  salary_rub?: number;
  above_market_pct?: number;
  tier?: "top10" | "above_market";
  company_info?: LuckyCompanyInfo | null;
  vacancy: Vacancy;
}

export interface LuckyPayload {
  found: boolean;
  pool_size: number;
  market_median_rub?: number;
  salary_rub?: number;
  above_market_pct?: number;
  tier?: "top10" | "above_market";
  company_info?: LuckyCompanyInfo | null;
  vacancy?: Vacancy;
  items?: LuckyItem[];
}

const LUCKY_ROLES = [
  { value: "", label: "Любое направление" },
  { value: "backend", label: "Backend" },
  { value: "frontend", label: "Frontend" },
  { value: "fullstack", label: "Fullstack" },
  { value: "devops", label: "DevOps / SRE" },
  { value: "data_ml", label: "Data / AI" },
  { value: "qa", label: "QA" },
  { value: "mobile", label: "Mobile" },
  { value: "product", label: "Product" },
  { value: "security", label: "ИБ" },
  { value: "management", label: "Управление" },
];

const GRADE_RU: Record<string, string> = {
  intern: "Стажёр",
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
  lead: "Lead",
  staff: "Staff",
};

const MINI_CARD_THEMES = [
  {
    bg: "from-[#0e172a] via-[#172554] to-[#0f172a]",
    glow: "bg-sky-400/20",
    sal: "text-sky-300",
    badge: "bg-sky-400 text-neutral-950",
  },
  {
    bg: "from-[#1a1026] via-[#2e1065] to-[#13111c]",
    glow: "bg-fuchsia-400/20",
    sal: "text-amber-300",
    badge: "bg-amber-400 text-neutral-950",
  },
  {
    bg: "from-[#0a1f1c] via-[#11362e] to-[#0f172a]",
    glow: "bg-emerald-400/20",
    sal: "text-emerald-300",
    badge: "bg-emerald-400 text-neutral-950",
  },
  {
    bg: "from-[#22140c] via-[#431407] to-[#1c1917]",
    glow: "bg-orange-400/20",
    sal: "text-orange-300",
    badge: "bg-orange-400 text-neutral-950",
  },
  {
    bg: "from-[#141a24] via-[#1e293b] to-[#0f172a]",
    glow: "bg-teal-400/20",
    sal: "text-teal-300",
    badge: "bg-teal-300 text-neutral-950",
  },
  {
    bg: "from-[#231018] via-[#4c0519] to-[#18121a]",
    glow: "bg-rose-400/20",
    sal: "text-rose-200",
    badge: "bg-rose-300 text-neutral-950",
  },
];

const SOUND_KEY = "gitjob_lucky_sound";

/**
 * Pure Web Audio API dice rattle & settle sound (zero external audio files).
 * Triggers only on explicit user click so browsers allow playback cleanly.
 */
function playDiceRollSound(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Short percussive dice clacks (accelerating then settling)
    const hitTimes = [0.0, 0.048, 0.105, 0.168, 0.245, 0.335];
    const noiseLen = Math.floor(ctx.sampleRate * 0.032);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.28));
    }

    hitTimes.forEach((offset, idx) => {
      const t = now + offset;
      const intensity = Math.max(0.28, 1 - idx * 0.12);

      // 1. Plastic/wood clack (bandpass noise burst)
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400 + (idx % 3) * 420 + Math.random() * 260, t);
      filter.Q.setValueAtTime(2.6, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22 * intensity, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.032);

      // 2. Short woody knock tone
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      const baseFreq = 540 + (idx % 2) * 190 + Math.random() * 110;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, t + 0.028);
      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(0.11 * intensity, t);
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.032);
    });

    // Subtle bright settle chime when new cards land
    const chimeT = now + 0.37;
    const chime = ctx.createOscillator();
    chime.type = "sine";
    chime.frequency.setValueAtTime(880, chimeT);
    chime.frequency.exponentialRampToValueAtTime(1174.66, chimeT + 0.09);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.055, chimeT);
    cGain.gain.exponentialRampToValueAtTime(0.0008, chimeT + 0.18);
    chime.connect(cGain);
    cGain.connect(ctx.destination);
    chime.start(chimeT);
    chime.stop(chimeT + 0.19);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function getItemsFromPayload(payload: LuckyPayload | null): LuckyItem[] {
  if (!payload || !payload.found) return [];
  if (payload.items && payload.items.length > 0) return payload.items;
  if (payload.vacancy) {
    return [
      {
        salary_rub: payload.salary_rub,
        above_market_pct: payload.above_market_pct,
        tier: payload.tier,
        company_info: payload.company_info,
        vacancy: payload.vacancy,
      },
    ];
  }
  return [];
}

export default function LuckyClient({ initial }: { initial: LuckyPayload | null }) {
  const [data, setData] = useState<LuckyPayload | null>(initial);
  const [role, setRole] = useState<string>("");
  const [spinning, setSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initialItems = getItemsFromPayload(initial);
  const [seenIds, setSeenIds] = useState<number[]>(
    initialItems.map((it) => it.vacancy.id)
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      if (saved === "0") setSoundOn(false);
    } catch {}
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "1" : "0");
    } catch {}
    if (next) {
      playDiceRollSound(audioCtxRef);
    }
  };

  const roll = async (nextRole: string = role) => {
    if (soundOn) {
      playDiceRollSound(audioCtxRef);
    }
    setSpinning(true);
    uxTrack("filter_click", { label: nextRole ? `lucky_spin:${nextRole}` : "lucky_spin:all" });
    const params = new URLSearchParams();
    params.set("count", "10");
    if (nextRole) params.set("role", nextRole);
    if (seenIds.length > 0) params.set("exclude", seenIds.slice(-40).join(","));

    const t0 = Date.now();
    try {
      const res = await fetch(`/api/lucky?${params.toString()}`, { cache: "no-store" });
      const json: LuckyPayload = res.ok ? await res.json() : { found: false, pool_size: 0 };
      const elapsed = Date.now() - t0;
      if (elapsed < 380) {
        await new Promise((r) => setTimeout(r, 380 - elapsed));
      }
      const nextItems = getItemsFromPayload(json);
      if (json.found && nextItems.length > 0) {
        setData(json);
        setSpinCount((c) => c + 1);
        const newIds = nextItems.map((it) => it.vacancy.id);
        setSeenIds((prev) => {
          const merged = [...prev, ...newIds];
          return merged.slice(-44);
        });
      }
    } catch {
      // keep previous cards on network glitch
    } finally {
      setSpinning(false);
    }
  };

  const items = getItemsFromPayload(data);
  const hero = items[0] || null;
  const bonusItems = items.slice(1, 10);

  const v = hero?.vacancy;
  const sal = v ? formatSalary(v) : null;
  const wf = v ? formatWorkFormat(v.work_format) : null;
  const roleLabel = v
    ? ROLES.find((r) => r.value === v.role_category)?.label || v.role_category
    : "";
  const abovePct = typeof hero?.above_market_pct === "number" ? hero.above_market_pct : 0;
  const medianK = data?.market_median_rub ? Math.round(data.market_median_rub / 1000) : 200;
  const salRubK = hero?.salary_rub ? Math.round(hero.salary_rub / 1000) : null;

  const shareText = v
    ? `🎲 Нажал «Мне повезёт» на gitjob.ru/lucky - выпала позиция: ${v.title}${v.company ? ` в ${v.company}` : ""}${sal ? ` (${sal})` : ""}!`
    : "🎲 Случайные IT-вакансии с высокой вилкой выше рынка на gitjob.ru/lucky";
  const shareUrl = v ? `https://gitjob.ru/vacancy/${v.id}` : "https://gitjob.ru/lucky";
  const tgShareHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">
            ← Все вакансии
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {data?.pool_size ? (
              <span className="text-xs font-mono text-neutral-500">
                В пуле: <strong className="text-neutral-900">{data.pool_size}</strong> выше рынка · бросок #{spinCount}
              </span>
            ) : null}
            <button
              type="button"
              onClick={toggleSound}
              data-testid="lucky-sound-toggle"
              aria-pressed={soundOn}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-700 hover:border-neutral-900 hover:text-black transition-colors cursor-pointer"
              title="Включить или выключить звук броска кубиков"
            >
              <span aria-hidden="true">{soundOn ? "🔊" : "🔇"}</span>
              <span>{soundOn ? "Звук кубиков" : "Без звука"}</span>
            </button>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          🎲 Мне повезёт
        </h1>
        <p className="text-[15px] text-neutral-600 leading-relaxed">
          За каждый бросок выпадают сразу 4 свежие IT-вакансии с открытой зарплатой выше медианы рынка (~{medianK}к ₽). Нажмите «Крутить ещё» или выберите своё направление.
        </p>
      </div>

      {/* Role chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Направление для случайного подбора">
        {LUCKY_ROLES.map((r) => {
          const active = role === r.value;
          return (
            <button
              key={r.value || "all"}
              type="button"
              onClick={() => {
                setRole(r.value);
                setSeenIds([]);
                roll(r.value);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? "bg-neutral-950 text-white border-neutral-950"
                  : "bg-white text-neutral-700 border-neutral-300 hover:border-neutral-900 hover:text-black"
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      {/* Main Visual Poster Card */}
      {v ? (
        <div
          data-testid="lucky-poster-card"
          className={`lucky-poster relative overflow-hidden rounded-3xl border border-neutral-800 bg-gradient-to-br from-[#0b1220] via-[#101c2c] to-[#0b2320] text-white p-6 sm:p-8 shadow-2xl transition-all duration-300 ${
            spinning ? "opacity-60 scale-[0.985]" : "opacity-100 scale-100"
          }`}
        >
          {/* Decorative glow & grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl"
          />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.07]"
          >
            <defs>
              <pattern id="lucky-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#lucky-grid)" />
          </svg>

          <div className="relative z-10 space-y-5">
            {/* Top row badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-neutral-950 text-xs font-bold tracking-tight shadow-xs">
                  {hero?.tier === "top10" ? "💎 Топ-10% зарплат" : "🔥 Выше рынка"}
                  {abovePct > 0 ? ` · +${abovePct}% к медиане` : ""}
                </span>
                {roleLabel && (
                  <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-neutral-100">
                    {roleLabel}
                  </span>
                )}
                {v.grade && v.grade !== "any" && (
                  <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-neutral-100">
                    {GRADE_RU[v.grade.toLowerCase()] || v.grade}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono text-neutral-400">
                gitjob.ru/lucky
              </span>
            </div>

            {/* Big Salary Hero */}
            {sal && (
              <div className="space-y-1">
                <div className="text-3xl sm:text-5xl font-mono font-extrabold tracking-tight text-emerald-300">
                  {sal}
                </div>
                {salRubK && (v.salary_currency || "RUB").toUpperCase() !== "RUB" && (
                  <div className="text-xs font-mono text-neutral-300">
                    ≈ {salRubK}к ₽ / мес (медиана рынка ~{medianK}к ₽)
                  </div>
                )}
              </div>
            )}

            {/* Title + Company + Meta */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold leading-snug text-white">
                {v.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-neutral-300">
                {v.company && <span className="font-semibold text-white">{v.company}</span>}
                {hero?.company_info?.is_it_accredited && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 border border-emerald-400/35 text-emerald-200 text-xs font-medium">
                    ✓ ИТ-аккредитация РФ
                  </span>
                )}
                {hero?.company_info?.matched && !hero?.company_info?.is_it_accredited && (
                  <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-neutral-200 text-xs">
                    🏛 Проверена по ФНС
                  </span>
                )}
                {wf && <span>· {wf}</span>}
                {v.location && v.location.toLowerCase() !== "удалённо" && <span>· {v.location}</span>}
                {v.published_at && (
                  <span suppressHydrationWarning className="text-neutral-400">
                    · {timeAgo(v.published_at)}
                  </span>
                )}
              </div>
            </div>

            {/* Task Summary */}
            <p className="text-[15.5px] sm:text-[17px] leading-[1.65] text-neutral-100/95">
              {v.task_summary}
            </p>

            {/* Tags */}
            {v.tags && v.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {v.tags.slice(0, 6).map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-xs font-mono text-neutral-200"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center text-neutral-600">
          Не удалось загрузить вакансию - попробуйте нажать «Крутить ещё».
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => roll(role)}
          disabled={spinning}
          data-testid="lucky-reroll-btn"
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-amber-400 text-neutral-950 font-bold text-sm hover:bg-amber-300 transition-colors cursor-pointer disabled:opacity-60"
        >
          <span className={spinning ? "inline-block animate-spin" : ""}>🎲</span>
          <span>{spinning ? "Бросаю кубики…" : "Крутить ещё раз"}</span>
        </button>

        {v && (
          <>
            <Link
              href={`/vacancy/${v.id}`}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-neutral-950 text-white font-semibold text-sm hover:bg-neutral-800 transition-colors"
            >
              <span>Открыть вакансию и откликнуться →</span>
            </Link>
            <a
              href={`/card/${v.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-medium text-sm hover:border-neutral-900 transition-colors"
              title="Открыть PNG-карточку вакансии для пересылки или сторис"
            >
              <span>🖼 Картинка (PNG)</span>
            </a>
            <a
              href={tgShareHref}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border border-neutral-300 bg-white text-neutral-900 font-medium text-sm hover:border-neutral-900 transition-colors"
            >
              <span>↗ Поделиться в TG</span>
            </a>
          </>
        )}
      </div>

      {/* Bonus 3 visual cards from the same roll */}
      {bonusItems.length > 0 && (
        <section className="space-y-3 pt-2" aria-label="Ещё вакансии из этого броска">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-mono uppercase tracking-wider text-neutral-600 font-semibold">
              Ещё выпало в этом броске ({bonusItems.length})
            </h2>
            <span className="text-xs text-neutral-500">
              Нажмите на любую карточку, чтобы открыть вакансию
            </span>
          </div>
          <div
            data-testid="lucky-bonus-grid"
            className={`grid grid-cols-1 md:grid-cols-3 gap-4 transition-opacity duration-300 ${
              spinning ? "opacity-55" : "opacity-100"
            }`}
          >
            {bonusItems.map((item, idx) => {
              const bv = item.vacancy;
              const bSal = formatSalary(bv);
              const bWf = formatWorkFormat(bv.work_format);
              const bPct = typeof item.above_market_pct === "number" ? item.above_market_pct : 0;
              const theme = MINI_CARD_THEMES[idx % MINI_CARD_THEMES.length];
              return (
                <Link
                  key={bv.id}
                  href={`/vacancy/${bv.id}`}
                  data-testid="lucky-bonus-card"
                  className={`lucky-poster group relative overflow-hidden rounded-2xl border border-neutral-800 bg-gradient-to-br ${theme.bg} text-white p-5 shadow-lg hover:-translate-y-0.5 hover:shadow-xl transition-all flex flex-col justify-between gap-4`}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full ${theme.glow} blur-2xl`}
                  />
                  <div className="relative z-10 space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${theme.badge}`}>
                        {item.tier === "top10" ? "💎 Топ-10%" : "🔥 Выше рынка"}
                        {bPct > 0 ? ` · +${bPct}%` : ""}
                      </span>
                      {bv.grade && bv.grade !== "any" && (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] text-neutral-200">
                          {GRADE_RU[bv.grade.toLowerCase()] || bv.grade}
                        </span>
                      )}
                    </div>

                    {bSal && (
                      <div className={`text-xl sm:text-2xl font-mono font-extrabold tracking-tight ${theme.sal}`}>
                        {bSal}
                      </div>
                    )}

                    <div className="space-y-1">
                      <h3 className="text-base font-bold leading-snug text-white group-hover:underline underline-offset-4 line-clamp-2">
                        {bv.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-300">
                        {bv.company && <span className="font-semibold text-white">{bv.company}</span>}
                        {item.company_info?.is_it_accredited && (
                          <span className="text-emerald-300" title="ИТ-аккредитация РФ">✓ ИТ</span>
                        )}
                        {bWf && <span>· {bWf}</span>}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-neutral-200/90 line-clamp-3">
                      {bv.task_summary}
                    </p>
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
                    <div className="flex flex-wrap gap-1 overflow-hidden">
                      {(bv.tags || []).slice(0, 3).map((t) => (
                        <span key={t} className="font-mono text-[11px] text-neutral-300">
                          #{t}
                        </span>
                      ))}
                    </div>
                    <span className="shrink-0 font-semibold text-white group-hover:translate-x-0.5 transition-transform">
                      Открыть →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Retention CTA to Telegram bot */}
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-sm font-bold text-neutral-950">
            Хотите ловить такие вилки первыми?
          </div>
          <p className="text-xs sm:text-sm text-neutral-600">
            Бот @gitjobru_bot пришлёт свежую прямую вакансию с открытой высокой зарплатой сразу после выхода.
          </p>
        </div>
        <a
          href="https://t.me/gitjobru_bot?start=f_eyJtcyI6MzUwMDAwfQ"
          target="_blank"
          rel="nofollow noopener noreferrer"
          onClick={() => uxTrack("bot_cta_click", { label: "lucky_page_tg" })}
          className="shrink-0 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-neutral-950 text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 transition-colors"
        >
          🔔 Подписаться на 350к+ в TG →
        </a>
      </div>

      {/* Short legal disclaimer (138-FZ / 38-FZ) */}
      <p className="text-[11px] text-neutral-500 leading-relaxed text-center">
        Бесплатный информационно-навигационный инструмент случайного выбора среди открытых IT-вакансий с зарплатой выше рыночной медианы. Не является лотереей, стимулирующей акцией или рекламой (ФЗ № 138-ФЗ, ФЗ № 38-ФЗ).{" "}
        <Link href="/about" className="underline hover:text-neutral-800">
          Правовая информация
        </Link>
      </p>
    </div>
  );
}
