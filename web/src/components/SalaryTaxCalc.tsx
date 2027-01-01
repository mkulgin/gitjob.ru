"use client";

import { useMemo, useState } from "react";

/**
 * Progressive Russian personal income tax (NDFL) scale effective 2025-2026:
 * - up to 2.4M RUB/year: 13%
 * - 2.4M - 5M RUB/year: 15%
 * - 5M - 20M RUB/year: 18%
 * - 20M - 50M RUB/year: 20%
 * - over 50M RUB/year: 22%
 */
const BRACKETS: { limit: number; rate: number }[] = [
  { limit: 2_400_000, rate: 0.13 },
  { limit: 5_000_000, rate: 0.15 },
  { limit: 20_000_000, rate: 0.18 },
  { limit: 50_000_000, rate: 0.20 },
  { limit: Infinity, rate: 0.22 },
];

function calcAnnualNdfl(annualGross: number): number {
  let tax = 0;
  let prev = 0;
  for (const b of BRACKETS) {
    if (annualGross <= prev) break;
    const taxable = Math.min(annualGross, b.limit) - prev;
    tax += taxable * b.rate;
    prev = b.limit;
  }
  return tax;
}

function grossFromAnnualNet(targetAnnualNet: number): number {
  // Binary search (monotonically increasing)
  let lo = targetAnnualNet;
  let hi = targetAnnualNet / 0.75;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const net = mid - calcAnnualNdfl(mid);
    if (net < targetAnnualNet) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function fmtRub(n: number): string {
  return Math.round(n).toLocaleString("ru-RU") + " ₽";
}

export default function SalaryTaxCalc() {
  const [mode, setMode] = useState<"gross_to_net" | "net_to_gross">("gross_to_net");
  const [amount, setAmount] = useState<string>("300000");

  const parsed = useMemo(() => {
    const clean = Number(amount.replace(/\D+/g, ""));
    return Number.isFinite(clean) && clean > 0 ? Math.min(clean, 20_000_000) : 0;
  }, [amount]);

  const result = useMemo(() => {
    if (!parsed) return null;
    const monthlyGross =
      mode === "gross_to_net" ? parsed : grossFromAnnualNet(parsed * 12) / 12;
    const annualGross = monthlyGross * 12;
    const annualTax = calcAnnualNdfl(annualGross);
    const annualNet = annualGross - annualTax;
    const monthlyNetAvg = annualNet / 12;
    const effRate = annualGross > 0 ? (annualTax / annualGross) * 100 : 13;

    // January net (always 13% if monthlyGross <= 2.4M) vs December marginal rate
    const janTax = calcAnnualNdfl(monthlyGross);
    const janNet = monthlyGross - janTax;
    const decTax = calcAnnualNdfl(annualGross) - calcAnnualNdfl(annualGross - monthlyGross);
    const decNet = monthlyGross - decTax;

    // IP USN 6% (approx fixed contributions ~53 658 RUB/yr + 1% over 300k, deductible up to 100% for IP without staff)
    const ipUsn6 = annualGross * 0.06;
    const ipFixed = 53_658 + Math.max(0, annualGross - 300_000) * 0.01;
    // IP without employees can deduct contributions from USN 6% tax
    const ipTotalTax = Math.max(ipUsn6, ipFixed);
    const ipMonthlyNet = (annualGross - ipTotalTax) / 12;

    // Self-employed (NPD 6% for legal entities, 2.4M/year cap)
    const szAllowed = annualGross <= 2_400_000;
    const szMonthlyNet = szAllowed ? monthlyGross * 0.94 : null;

    return {
      monthlyGross,
      monthlyNetAvg,
      effRate,
      janNet,
      decNet,
      ipMonthlyNet,
      szAllowed,
      szMonthlyNet,
    };
  }, [parsed, mode]);

  return (
    <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-6 shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74]/70 text-[#9A3412] text-[11px] font-semibold">
            Прогрессивный НДФЛ 13%-22% · ИП и СЗ
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-[#1C1917] mt-1">
            Калькулятор «Гросс ↔ На руки»
          </h2>
        </div>
        <div className="inline-flex rounded-xl border border-[#E7E1D6] bg-[#F7F4EE] p-0.5 text-xs shrink-0 self-start">
          <button
            type="button"
            onClick={() => setMode("gross_to_net")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              mode === "gross_to_net"
                ? "bg-[#C2410C] text-white"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            Гросс → На руки
          </button>
          <button
            type="button"
            onClick={() => setMode("net_to_gross")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              mode === "net_to_gross"
                ? "bg-[#C2410C] text-white"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            На руки → Гросс
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="300000"
          aria-label="Сумма в месяц в рублях"
          className="w-44 h-10 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] font-mono text-sm font-semibold text-[#1C1917] focus:outline-none focus:border-[#C2410C] focus:bg-white"
        />
        <span className="text-xs text-[#78716C]">₽/мес ({mode === "gross_to_net" ? "до вычета НДФЛ" : "в среднем на руки"})</span>
        <div className="flex flex-wrap gap-1.5 ml-auto">
          {[150000, 250000, 350000, 500000].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setAmount(String(v))}
              className="px-2.5 py-1 rounded-lg border border-[#E7E1D6] bg-[#F7F4EE] hover:border-[#C2410C] text-[11px] font-mono text-[#44403C] cursor-pointer transition-colors"
            >
              {(v / 1000).toFixed(0)}к
            </button>
          ))}
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5">
            <div className="text-[11px] text-[#166534] font-medium">
              {mode === "gross_to_net" ? "ТК РФ · на руки (в среднем)" : "ТК РФ · нужно просить Gross"}
            </div>
            <div className="text-xl font-mono font-bold text-[#15803D] mt-0.5">
              {fmtRub(mode === "gross_to_net" ? result.monthlyNetAvg : result.monthlyGross)}
            </div>
            <div className="text-[11px] text-[#166534]/80 mt-1">
              Эфф. ставка НДФЛ: <b>{result.effRate.toFixed(1)}%</b>
              {Math.abs(result.janNet - result.decNet) > 500 && (
                <> · янв {fmtRub(result.janNet)} → дек {fmtRub(result.decNet)}</>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3.5">
            <div className="text-[11px] text-[#78716C]">ИП УСН 6% (без сотрудников)</div>
            <div className="text-xl font-mono font-bold text-[#1C1917] mt-0.5">
              {fmtRub(result.ipMonthlyNet)}
            </div>
            <div className="text-[11px] text-[#78716C] mt-1">
              С учётом 6% налога и вычета взносов (1% &gt; 300к)
            </div>
          </div>

          <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3.5">
            <div className="text-[11px] text-[#78716C]">Самозанятость (НПД 6%)</div>
            <div className="text-xl font-mono font-bold text-[#1C1917] mt-0.5">
              {result.szMonthlyNet ? fmtRub(result.szMonthlyNet) : "Лимит превышен"}
            </div>
            <div className="text-[11px] text-[#78716C] mt-1">
              {result.szAllowed
                ? "Укладывается в лимит 2,4 млн ₽/год"
                : "Доход выше лимита СЗ (2,4 млн ₽/год)"}
            </div>
          </div>
        </div>
      )}
      <p className="text-[11px] text-[#78716C]">
        Ориентировочный справочный расчёт по прогрессивной шкале НДФЛ (НК РФ), выполняется локально в браузере и не является налоговой консультацией.
      </p>
    </section>
  );
}
