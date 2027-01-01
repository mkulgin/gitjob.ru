"use client";

import { useState } from "react";
import type { CompanyInfoData } from "@/components/TrustBadge";

function fmtRubMln(mln: number | null | undefined, signed = false): string {
  if (mln == null) return "—";
  const sign = signed && mln > 0 ? "+" : mln < 0 ? "−" : "";
  const abs = Math.abs(mln);
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(2)} млрд ₽`;
  if (abs >= 10) return `${sign}${Math.round(abs)} млн ₽`;
  return `${sign}${abs.toFixed(1)} млн ₽`;
}

export default function CompanyHistoryBlock({
  companyInfo,
  defaultOpen = false,
}: {
  companyInfo: CompanyInfoData;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!companyInfo.matched || !companyInfo.inn) return null;

  const extra = companyInfo.fns_extra || null;
  const history = extra?.history || [];
  const hasDetails =
    history.length > 0 ||
    extra?.capital_mln != null ||
    extra?.director ||
    (extra?.licenses_count ?? 0) > 0 ||
    extra?.tax_system ||
    extra?.debt_mln ||
    extra?.penalty_mln;

  const maxRev = Math.max(
    1,
    ...history.map((h) => Math.max(Math.abs(h.revenue_mln || 0), Math.abs(h.profit_mln || 0)))
  );

  return (
    <div className="rounded-lg border border-sky-200/80 bg-white/90 px-3.5 py-2.5 text-xs text-neutral-700 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="font-mono space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-neutral-950 font-semibold">ЕГРЮЛ: {companyInfo.legal_name}</span>
            <span>· ИНН {companyInfo.inn}</span>
            {companyInfo.reg_year && (
              <span>· с {companyInfo.reg_year} г. ({new Date().getFullYear() - companyInfo.reg_year} лет)</span>
            )}
            {companyInfo.city && <span>· {companyInfo.city}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-600">
            {companyInfo.employee_count != null && (
              <span>
                <strong className="text-neutral-950">{companyInfo.employee_count}</strong> сотр. (ФНС)
              </span>
            )}
            {companyInfo.revenue_mln != null && (
              <span>
                · выручка{" "}
                <strong className="text-neutral-950">{fmtRubMln(companyInfo.revenue_mln)}</strong>
                {companyInfo.finance_year ? ` (${companyInfo.finance_year})` : ""}
              </span>
            )}
            {extra?.rev_growth_pct != null && (
              <span
                className={`px-1.5 py-0.5 rounded font-semibold ${
                  extra.rev_growth_pct >= 0
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
              >
                {extra.rev_growth_pct >= 0 ? `+${extra.rev_growth_pct}%` : `${extra.rev_growth_pct}%`} г/г
              </span>
            )}
            {companyInfo.profit_mln != null && (
              <span>
                · чистая прибыль{" "}
                <strong className={companyInfo.profit_mln >= 0 ? "text-emerald-800" : "text-rose-700"}>
                  {fmtRubMln(companyInfo.profit_mln, true)}
                </strong>
              </span>
            )}
            {companyInfo.okved && (
              <span>· {companyInfo.is_it_okved ? "ИТ-ОКВЭД" : "ОКВЭД"} {companyInfo.okved}</span>
            )}
          </div>
        </div>

        {hasDetails && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 text-[11px] font-medium transition-colors cursor-pointer"
          >
            <span>История и ФНС</span>
            <span aria-hidden="true">{open ? "▴" : "▾"}</span>
          </button>
        )}
      </div>

      {open && extra && (
        <div className="pt-2.5 border-t border-sky-100 space-y-3">
          {history.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                Динамика выручки и чистой прибыли по годам (ФНС)
              </div>
              <div className="space-y-2">
                {history.map((row) => {
                  const revW = row.revenue_mln != null ? Math.max(4, Math.round((Math.abs(row.revenue_mln) / maxRev) * 100)) : 0;
                  const profW = row.profit_mln != null ? Math.max(3, Math.round((Math.abs(row.profit_mln) / maxRev) * 100)) : 0;
                  return (
                    <div key={row.year} className="grid grid-cols-[44px_1fr] items-center gap-2.5">
                      <span className="font-mono font-semibold text-neutral-800">{row.year}</span>
                      <div className="space-y-1">
                        {row.revenue_mln != null && (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                              <div className="h-full bg-sky-500 rounded-full" style={{ width: `${revW}%` }} />
                            </div>
                            <span className="w-28 text-right font-mono text-[11px] text-neutral-800">
                              выр. {fmtRubMln(row.revenue_mln)}
                            </span>
                          </div>
                        )}
                        {row.profit_mln != null && (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${row.profit_mln >= 0 ? "bg-emerald-500" : "bg-rose-400"}`}
                                style={{ width: `${profW}%` }}
                              />
                            </div>
                            <span
                              className={`w-28 text-right font-mono text-[11px] ${
                                row.profit_mln >= 0 ? "text-emerald-800" : "text-rose-700"
                              }`}
                            >
                              приб. {fmtRubMln(row.profit_mln, true)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {history[history.length - 1]?.assets_mln != null && (
                <div className="text-[11px] text-neutral-500 font-mono">
                  Активы ({history[history.length - 1].year}): {fmtRubMln(history[history.length - 1].assets_mln)}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-neutral-600 pt-1">
            {extra.capital_mln != null && (
              <span>
                Уставный капитал: <strong className="text-neutral-900">{fmtRubMln(extra.capital_mln)}</strong>
              </span>
            )}
            {extra.branch_count != null && extra.branch_count > 0 && (
              <span>
                Филиалов: <strong className="text-neutral-900">{extra.branch_count}</strong>
              </span>
            )}
            {extra.licenses_count != null && extra.licenses_count > 0 && (
              <span>
                Гослицензий: <strong className="text-neutral-900">{extra.licenses_count}</strong>
              </span>
            )}
            {extra.tax_system && (
              <span>
                Налоги: <strong className="text-neutral-900">{extra.tax_system}</strong>
              </span>
            )}
            {extra.ogrn && (
              <span className="font-mono">ОГРН {extra.ogrn}</span>
            )}
            {extra.director && (
              <span>
                Руководитель: <strong className="text-neutral-900">{extra.director}</strong>
                {extra.director_disqualified && (
                  <span className="ml-1 text-rose-700 font-semibold">(дисквалифицирован!)</span>
                )}
              </span>
            )}
          </div>

          {(extra.debt_mln || extra.penalty_mln) && (
            <div className="px-2.5 py-1.5 rounded-md bg-rose-50 border border-rose-200 text-[11px] text-rose-800">
              ⚠️ ФНС: {extra.debt_mln ? `недоимка ${fmtRubMln(extra.debt_mln)}` : ""}
              {extra.debt_mln && extra.penalty_mln ? " · " : ""}
              {extra.penalty_mln ? `штрафы ${fmtRubMln(extra.penalty_mln)}` : ""}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
