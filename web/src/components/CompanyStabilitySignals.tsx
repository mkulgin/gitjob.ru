"use client";

import type { CompanyInfoData } from "@/components/TrustBadge";

interface SignalPill {
  tone: "good" | "warn" | "bad" | "neutral";
  label: string;
  title?: string;
}

const SMB_LABELS: Record<string, string> = {
  MICRO: "Реестр МСП: микропредприятие",
  SMALL: "Реестр МСП: малое предприятие",
  MEDIUM: "Реестр МСП: среднее предприятие",
};

function fmtMlnShort(val: number): string {
  if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)} млрд ₽`;
  if (Math.abs(val) >= 10) return `${Math.round(val)} млн ₽`;
  return `${val.toFixed(1)} млн ₽`;
}

export default function CompanyStabilitySignals({
  company,
}: {
  company: CompanyInfoData | null | undefined;
}) {
  if (!company || !company.matched) return null;

  const extra = company.fns_extra || {};
  const nowYear = new Date().getFullYear();
  const pills: SignalPill[] = [];

  // 1. Critical EGRUL stop-signals
  const st = (company.status || "").toUpperCase();
  if (st === "LIQUIDATING" || st === "LIQUIDATED") {
    pills.push({ tone: "bad", label: "Статус ЕГРЮЛ: ликвидация" });
  } else if (st === "BANKRUPT") {
    pills.push({ tone: "bad", label: "Статус ЕГРЮЛ: банкротство" });
  }
  if (extra.invalid) {
    pills.push({ tone: "bad", label: "Отметка ФНС: недостоверные сведения" });
  }
  if (extra.address_invalid) {
    pills.push({ tone: "bad", label: "ФНС: недостоверный юрадрес" });
  }
  if (extra.director_disqualified) {
    pills.push({ tone: "bad", label: "Дисквалификация руководителя (ФНС)" });
  }

  // 2. Attention signals (strictly factual)
  if (st === "REORGANIZING") {
    pills.push({ tone: "warn", label: "В процессе реорганизации" });
  }
  if (company.reg_year && nowYear - company.reg_year <= 1) {
    pills.push({ tone: "warn", label: `Молодое юрлицо (${company.reg_year} г.)` });
  }
  if (typeof extra.debt_mln === "number" && extra.debt_mln >= 1) {
    pills.push({ tone: "warn", label: `Недоимка ФНС ~${fmtMlnShort(extra.debt_mln)}` });
  }
  if (typeof extra.penalty_mln === "number" && extra.penalty_mln >= 0.5) {
    pills.push({ tone: "warn", label: `Штрафы ФНС ~${fmtMlnShort(extra.penalty_mln)}` });
  }
  if (typeof company.profit_mln === "number" && company.profit_mln < 0) {
    const yr = company.finance_year ? ` за ${company.finance_year} г.` : "";
    pills.push({ tone: "warn", label: `Убыток${yr}` });
  }

  // 3. Stability / maturity signals
  if (extra.kpp_largest) {
    pills.push({ tone: "good", label: "Крупнейший налогоплательщик РФ" });
  }
  if (typeof extra.rev_growth_pct === "number" && extra.rev_growth_pct >= 10) {
    pills.push({ tone: "good", label: `Выручка +${extra.rev_growth_pct}% г/г` });
  }
  if (typeof company.profit_mln === "number" && company.profit_mln > 0) {
    const yr = company.finance_year ? ` (${company.finance_year} г.)` : "";
    pills.push({ tone: "good", label: `Чистая прибыль${yr}` });
  }
  if (company.reg_year && nowYear - company.reg_year >= 5) {
    const yrs = nowYear - company.reg_year;
    pills.push({ tone: "good", label: `${yrs} лет в ЕГРЮЛ` });
  }

  const revPerEmp =
    typeof extra.rev_per_emp_mln === "number" && extra.rev_per_emp_mln > 0
      ? extra.rev_per_emp_mln
      : company.revenue_mln && company.employee_count && company.employee_count > 0
      ? Math.round((company.revenue_mln / company.employee_count) * 10) / 10
      : null;

  if (revPerEmp && revPerEmp >= 1 && revPerEmp <= 500) {
    pills.push({ tone: "neutral", label: `~${revPerEmp.toFixed(1)} млн ₽ / сотр.` });
  }

  if (extra.smb_category && SMB_LABELS[extra.smb_category]) {
    pills.push({ tone: "neutral", label: SMB_LABELS[extra.smb_category] });
  }
  if (extra.licenses_count && extra.licenses_count > 0) {
    pills.push({
      tone: "neutral",
      label: `Гослицензии: ${extra.licenses_count}`,
      title: extra.licenses_top?.length ? extra.licenses_top.join("; ") : undefined,
    });
  }
  if (extra.ownership_type === "state") {
    pills.push({ tone: "neutral", label: "Госучастие" });
  }
  if (extra.courts) {
    if (extra.courts.bankruptcy_cases > 0) {
      pills.push({ tone: "bad", label: `КАД: банкротство (${extra.courts.bankruptcy_cases})` });
    } else if (extra.courts.risk_level === "high" && extra.courts.risk_summary) {
      pills.push({ tone: "bad", label: `КАД: ${extra.courts.risk_summary}` });
    } else if (extra.courts.risk_level === "medium" && extra.courts.risk_summary) {
      pills.push({ tone: "warn", label: `КАД: ${extra.courts.risk_summary}` });
    } else if (extra.courts.defendant_12m_count === 0 && extra.courts.active_count === 0) {
      pills.push({ tone: "good", label: "Без арбитражных исков (12 мес)" });
    }
  }
  if (extra.enforcements && extra.enforcements.active_debt_rub > 0) {
    const debtMln = extra.enforcements.active_debt_rub / 1_000_000;
    const tone = extra.enforcements.active_debt_rub >= 500_000 ? "bad" : "warn";
    const lbl =
      debtMln >= 0.5
        ? `ФССП: долг ~${fmtMlnShort(debtMln)}`
        : `ФССП: долг ~${Math.round(extra.enforcements.active_debt_rub / 1000)} тыс. ₽`;
    pills.push({ tone, label: lbl });
  }
  if (extra.risks) {
    if (extra.risks.efrsb_count > 0) {
      pills.push({ tone: "bad", label: `ЕФРСБ: банкротство (${extra.risks.efrsb_count})` });
    }
    if (extra.risks.rnp) {
      pills.push({ tone: "bad", label: "Реестр недобросовестных поставщиков" });
    }
    if (extra.risks.illegal_fin) {
      pills.push({ tone: "bad", label: "Реестр ЦБ: нелегальная деятельность" });
    }
    if (extra.risks.sanctions) {
      pills.push({ tone: "neutral", label: "В санкционных списках" });
    }
  }

  if (pills.length === 0) return null;

  const toneCls: Record<SignalPill["tone"], string> = {
    good: "bg-emerald-50 border-emerald-200 text-emerald-800",
    warn: "bg-amber-50 border-amber-200 text-amber-900",
    bad: "bg-rose-50 border-rose-300 text-rose-800 font-semibold",
    neutral: "bg-neutral-50 border-neutral-200 text-neutral-700",
  };

  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-3 space-y-2">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        Сигналы стабильности по ФНС
      </div>
      <div className="flex flex-wrap gap-1.5">
        {pills.slice(0, 8).map((p) => (
          <span
            key={p.label}
            title={p.title}
            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] ${toneCls[p.tone]}`}
          >
            {p.label}
          </span>
        ))}
      </div>
      <p className="text-[11px] text-neutral-500 leading-snug">
        Открытые данные ЕГРЮЛ и ФНС (ст. 102 НК РФ). У IT-дочек и R&amp;D-центров прибыль может учитываться на головном юрлице.
      </p>
    </div>
  );
}
