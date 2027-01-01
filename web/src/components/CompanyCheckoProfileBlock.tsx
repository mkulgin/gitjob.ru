"use client";

import { useState } from "react";
import type {
  Fnsregistry_providerFinances,
  FnsEnforcementsSummary,
  FnsRisksSummary,
  FnsInspectionsSummary,
  FnsContractsSummary,
} from "@/components/TrustBadge";

interface registry_providerProfileResponse {
  inn?: string;
  legal_name?: string | null;
  available?: boolean;
  reason?: string;
  cached?: boolean;
  partial?: boolean;
  quota_exhausted?: boolean;
  finances?: Fnsregistry_providerFinances | null;
  enforcements?: FnsEnforcementsSummary | null;
  risks?: FnsRisksSummary | null;
  inspections?: FnsInspectionsSummary | null;
  contracts?: FnsContractsSummary | null;
}

function fmtMlnShort(val: number | null | undefined): string {
  if (val === null || val === undefined) return "-";
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)} млрд`;
  if (abs >= 10) return `${sign}${Math.round(abs)} млн`;
  if (abs >= 0.1) return `${sign}${abs.toFixed(1)} млн`;
  return "0";
}

function fmtRubCompact(val: number | undefined | null): string {
  if (!val || val <= 0) return "0 ₽";
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)} млрд ₽`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)} млн ₽`;
  if (val >= 1_000) return `${Math.round(val / 1_000)} тыс. ₽`;
  return `${Math.round(val)} ₽`;
}

function fmtDateRu(iso: string): string {
  if (!iso || iso.length < 10) return iso || "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export default function Companyregistry_providerProfileBlock({
  inn,
  initialFinances,
  initialEnforcements,
  initialRisks,
  initialInspections,
  initialContracts,
}: {
  inn: string;
  initialFinances?: Fnsregistry_providerFinances | null;
  initialEnforcements?: FnsEnforcementsSummary | null;
  initialRisks?: FnsRisksSummary | null;
  initialInspections?: FnsInspectionsSummary | null;
  initialContracts?: FnsContractsSummary | null;
}) {
  const hasFullInitial = Boolean(
    initialFinances && initialEnforcements && initialRisks && initialInspections && initialContracts
  );
  const hasAnyInitial = Boolean(
    initialFinances || initialEnforcements || initialRisks || initialInspections || initialContracts
  );

  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<registry_providerProfileResponse | null>(
    hasAnyInitial
      ? {
          available: true,
          cached: true,
          partial: !hasFullInitial,
          finances: initialFinances ?? null,
          enforcements: initialEnforcements ?? null,
          risks: initialRisks ?? null,
          inspections: initialInspections ?? null,
          contracts: initialContracts ?? null,
        }
      : null
  );
  const [loaded, setLoaded] = useState(hasFullInitial);
  const [failedReason, setFailedReason] = useState<string | null>(null);

  const loadProfile = async () => {
    if (loaded || loading) return;
    setLoading(true);
    setFailedReason(null);
    try {
      const res = await fetch(`/api/company/registry_provider-profile?inn=${encodeURIComponent(inn)}`);
      if (res.ok) {
        const d: registry_providerProfileResponse = await res.json();
        if (d.available) {
          setData(d);
        } else {
          setFailedReason(d.reason || "unavailable");
        }
      } else {
        setFailedReason("http_error");
      }
    } catch {
      setFailedReason("network_error");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && !loaded) {
      loadProfile();
    }
  };

  // Compute compact preview pill for toggle button when cached
  const risks = data?.risks;
  const fssp = data?.enforcements;
  const fin = data?.finances;
  const insp = data?.inspections;
  const contr = data?.contracts;

  const hasCriticalRisk = Boolean(
    risks && (risks.efrsb_count > 0 || risks.rnp || risks.disqualified || risks.illegal_fin)
  );
  const hasActiveFssp = Boolean(fssp && fssp.active_debt_rub > 0);
  const hasLaborViol = Boolean(insp && insp.labor_violations > 0);
  const hasWarnRisk = Boolean(
    hasLaborViol || (risks && (risks.mass_director || risks.mass_founder || (risks.tax_debt_rub || 0) >= 500_000))
  );

  let shortBadge: { text: string; cls: string } | null = null;
  if (data) {
    if (hasCriticalRisk) {
      shortBadge = { text: "есть риски", cls: "bg-rose-50 border-rose-200 text-rose-800" };
    } else if (hasActiveFssp && (fssp?.active_debt_rub || 0) >= 500_000) {
      shortBadge = {
        text: `ФССП ${fmtRubCompact(fssp?.active_debt_rub)}`,
        cls: "bg-rose-50 border-rose-200 text-rose-800",
      };
    } else if (hasLaborViol) {
      shortBadge = {
        text: `Роструд: наруш. (${insp?.labor_violations})`,
        cls: "bg-amber-50 border-amber-200 text-amber-900",
      };
    } else if (hasActiveFssp || hasWarnRisk) {
      shortBadge = { text: "есть нюансы", cls: "bg-amber-50 border-amber-200 text-amber-900" };
    } else if (fin?.rev_growth_pct != null && fin.rev_growth_pct >= 10) {
      shortBadge = {
        text: `выручка +${Math.round(fin.rev_growth_pct)}%`,
        cls: "bg-emerald-50 border-emerald-200 text-emerald-800",
      };
    } else if (fin || fssp || risks || insp || contr) {
      shortBadge = { text: "в норме", cls: "bg-emerald-50 border-emerald-200 text-emerald-800" };
    }
  }

  const years = fin?.years || [];
  const maxRev = years.reduce((mx, r) => Math.max(mx, Math.abs(r.revenue_mln || 0)), 0);

  // Build risk pills list
  const riskPills: { tone: "bad" | "warn" | "good" | "neutral"; label: string }[] = [];
  if (risks) {
    if (risks.efrsb_count > 0) riskPills.push({ tone: "bad", label: `ЕФРСБ: банкротство (${risks.efrsb_count})` });
    if (risks.rnp) riskPills.push({ tone: "bad", label: "РНП ФАС (недобросовестный поставщик)" });
    if (risks.disqualified) riskPills.push({ tone: "bad", label: "Дисквалифицированный руководитель" });
    if (risks.illegal_fin) riskPills.push({ tone: "bad", label: "Чёрный список ЦБ РФ" });
    if (risks.mass_director) riskPills.push({ tone: "warn", label: "Массовый руководитель" });
    if (risks.mass_founder) riskPills.push({ tone: "warn", label: "Массовый учредитель" });
    if ((risks.tax_debt_rub || 0) >= 100_000) {
      riskPills.push({ tone: "warn", label: `Налоговая недоимка ${fmtRubCompact(risks.tax_debt_rub)}` });
    }
    if (riskPills.length === 0) {
      riskPills.push({ tone: "good", label: "Банкротство, РНП, дисквалификация: не найдены" });
    }
    if (risks.mass_address) riskPills.push({ tone: "neutral", label: "Адрес массовой регистрации (БЦ)" });
    if (risks.sanctions) riskPills.push({ tone: "neutral", label: "В санкционных списках" });
    else if (risks.sanctions_founders) riskPills.push({ tone: "neutral", label: "Учредитель в санкционных списках" });
    if (risks.trademarks_count > 0) {
      riskPills.push({ tone: "neutral", label: `Товарные знаки: ${risks.trademarks_count}` });
    }
  }

  const pillCls = {
    good: "bg-emerald-50 border-emerald-200 text-emerald-800",
    warn: "bg-amber-50 border-amber-200 text-amber-900",
    bad: "bg-rose-50 border-rose-300 text-rose-800 font-semibold",
    neutral: "bg-neutral-50 border-neutral-200 text-neutral-700",
  };

  return (
    <div className="mt-2 pt-2 border-t border-neutral-200/80 text-xs">
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex flex-wrap items-center gap-1.5 font-medium text-neutral-700 hover:text-black cursor-pointer select-none"
      >
        <span>📊 Финансы, ФССП, проверки и госзаказ</span>
        {shortBadge && (
          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${shortBadge.cls}`}>
            {shortBadge.text}
          </span>
        )}
        <span className="text-[10px] text-neutral-400">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="mt-2.5 rounded-lg border border-neutral-200 bg-white p-3 space-y-3">
          {loading ? (
            <div className="py-3 text-center text-xs text-neutral-500">
              Загружаем отчётность ФНС, ФССП и реестры рисков…
            </div>
          ) : !data ? (
            <div className="py-1.5 text-xs text-neutral-600 space-y-1.5">
              <div>
                {failedReason === "daily_quota"
                  ? "Дневной лимит автопроверки на сегодня исчерпан - обновится завтра."
                  : "Не удалось загрузить расширенную сводку по компании."}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                <a
                  href="https://bo.nalog.ru/"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="underline decoration-dotted font-medium text-neutral-800 hover:text-black"
                >
                  Отчётность ФНС (bo.nalog.ru) ↗
                </a>
                <a
                  href="https://fssp.gov.ru/iss/ip"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="underline decoration-dotted font-medium text-neutral-800 hover:text-black"
                >
                  База ФССП ↗
                </a>
              </div>
            </div>
          ) : (
            <>
              {/* 1. Multi-year Revenue & Profit Sparkline */}
              {fin && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Динамика выручки и прибыли (ФНС)
                    </span>
                    {fin.rev_growth_pct != null && (
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium ${
                          fin.rev_growth_pct >= 0
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        {fin.rev_growth_pct >= 0 ? "+" : ""}
                        {fin.rev_growth_pct}% г/г
                      </span>
                    )}
                  </div>

                  {years.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-md bg-neutral-50 border border-neutral-200/70 p-2.5">
                      {years.map((row) => {
                        const rev = row.revenue_mln ?? 0;
                        const pct = maxRev > 0 ? Math.max(10, Math.round((Math.abs(rev) / maxRev) * 100)) : 12;
                        const profPos = (row.profit_mln ?? 0) >= 0;
                        return (
                          <div key={row.year} className="flex flex-col justify-end gap-1">
                            <div className="h-12 flex items-end">
                              <div
                                className="w-full rounded-t bg-neutral-900/80 transition-all"
                                style={{ height: `${pct}%` }}
                                title={`Выручка ${row.year}: ${fmtMlnShort(row.revenue_mln)} ₽`}
                              />
                            </div>
                            <div className="text-[10px] font-mono font-semibold text-neutral-500">
                              {row.year}
                            </div>
                            <div className="text-[11px] font-mono font-semibold text-neutral-900 leading-tight">
                              {fmtMlnShort(row.revenue_mln)}
                            </div>
                            {row.profit_mln !== null && row.profit_mln !== undefined && (
                              <div
                                className={`text-[10px] font-mono leading-tight ${
                                  profPos ? "text-emerald-700" : "text-amber-800"
                                }`}
                              >
                                {row.profit_mln > 0 ? "+" : ""}
                                {fmtMlnShort(row.profit_mln)} приб.
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px] text-neutral-500">
                      Бухгалтерская отчётность в открытой базе ФНС отсутствует (часто у банков, ИП и новых юрлиц).
                    </div>
                  )}
                </div>
              )}

              {/* 2. FSSP Enforcements */}
              {fssp && (
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Судебные приставы (ФССП)
                    </span>
                    {fssp.total_count > 0 && (
                      <span className="text-[10px] text-neutral-400">
                        Всего записей: {fssp.total_count}
                      </span>
                    )}
                  </div>

                  {fssp.active_debt_rub <= 0 ? (
                    <div className="inline-flex items-center px-2 py-0.5 rounded-md border bg-emerald-50 border-emerald-200 text-emerald-800 text-[11px]">
                      Непогашенных долгов у приставов не найдено
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                          fssp.active_debt_rub >= 500_000
                            ? "bg-rose-50 border-rose-300 text-rose-800"
                            : "bg-amber-50 border-amber-200 text-amber-900"
                        }`}
                      >
                        Непогашенный остаток долга: {fmtRubCompact(fssp.active_debt_rub)}
                      </div>
                      {fssp.recent && fssp.recent.length > 0 && (
                        <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-md">
                          {fssp.recent.slice(0, 3).map((item, idx) => (
                            <div key={`${item.number}-${idx}`} className="px-2.5 py-1.5 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-neutral-600">{fmtDateRu(item.date)}</span>
                                <span className="font-mono font-medium text-neutral-900">
                                  {fmtRubCompact(item.remaining_rub > 0 ? item.remaining_rub : item.sum_rub)}
                                </span>
                              </div>
                              {item.subject && (
                                <div className="text-neutral-600 leading-snug mt-0.5">{item.subject}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Risk Registries & Trademarks */}
              {risks && (
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <div className="text-[11px] font-semibold text-neutral-700">
                    Реестры рисков (ЕФРСБ, РНП, ФНС, санкции)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {riskPills.map((p) => (
                      <span
                        key={p.label}
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] ${pillCls[p.tone]}`}
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Inspections (ERP / Prosecutor General / Rostrud) */}
              {insp && (
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Проверки надзорных органов (ЕРП / Роструд)
                    </span>
                    {insp.total_count > 0 && (
                      <span className="text-[10px] text-neutral-400">
                        Всего проверок: {insp.total_count}
                      </span>
                    )}
                  </div>
                  {insp.total_count === 0 ? (
                    <div className="inline-flex items-center px-2 py-0.5 rounded-md border bg-emerald-50 border-emerald-200 text-emerald-800 text-[11px]">
                      Проверки в ЕРП не зафиксированы
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {insp.labor_violations > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border bg-rose-50 border-rose-300 text-rose-800 text-[11px] font-medium">
                            Роструд / ГИТ: выявлены нарушения ({insp.labor_violations})
                          </span>
                        ) : insp.labor_count > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border bg-neutral-50 border-neutral-200 text-neutral-700 text-[11px]">
                            Проверки Роструда / ГИТ: {insp.labor_count} (без нарушений)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border bg-emerald-50 border-emerald-200 text-emerald-800 text-[11px]">
                            Нарушений Роструда не найдено
                          </span>
                        )}
                        {insp.violations_count > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md border bg-amber-50 border-amber-200 text-amber-900 text-[11px]">
                            Нарушения (из последних {insp.sampled_count || 50}): {insp.violations_count}
                          </span>
                        )}
                      </div>
                      {insp.recent && insp.recent.length > 0 && (
                        <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-md">
                          {insp.recent.slice(0, 3).map((item, idx) => (
                            <div key={`${item.date}-${idx}`} className="px-2.5 py-1.5 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-neutral-600">
                                  {fmtDateRu(item.date)}
                                  {item.type ? ` · ${item.type}` : ""}
                                </span>
                                <span
                                  className={`text-[10px] font-medium ${
                                    item.has_violation ? "text-rose-700" : "text-emerald-700"
                                  }`}
                                >
                                  {item.is_labor ? "Роструд · " : ""}
                                  {item.has_violation ? "нарушения" : "без нарушений"}
                                </span>
                              </div>
                              {(item.authority || item.goal) && (
                                <div className="text-neutral-600 leading-snug mt-0.5">
                                  {item.authority ? `${item.authority}: ` : ""}
                                  {item.goal || ""}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 5. Government Contracts 44-FZ */}
              {contr && (
                <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      Госконтракты 44-ФЗ (поставщик)
                    </span>
                    {contr.total_count > 0 && (
                      <span className="text-[10px] text-neutral-500 font-mono">
                        Всего: {contr.total_count}
                      </span>
                    )}
                  </div>
                  {contr.total_count === 0 ? (
                    <div className="inline-flex items-center px-2 py-0.5 rounded-md border bg-neutral-50 border-neutral-200 text-neutral-600 text-[11px]">
                      Госконтрактов по 44-ФЗ не найдено (коммерческий рынок)
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {contr.top_customers && contr.top_customers.length > 0 && (
                        <div className="text-[11px] text-neutral-600">
                          <span className="text-neutral-500">Заказчики: </span>
                          {contr.top_customers.join(", ")}
                        </div>
                      )}
                      {contr.recent && contr.recent.length > 0 && (
                        <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-md">
                          {contr.recent.slice(0, 3).map((item, idx) => (
                            <div key={`${item.date}-${idx}`} className="px-2.5 py-1.5 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-neutral-600">{fmtDateRu(item.date)}</span>
                                <span className="font-mono font-medium text-neutral-900">
                                  {fmtRubCompact(item.price_rub)}
                                </span>
                              </div>
                              <div className="text-neutral-700 leading-snug mt-0.5 flex flex-wrap items-center justify-between gap-1">
                                <span>
                                  {item.customer ? `${item.customer}` : ""}
                                  {item.subject ? ` - ${item.subject}` : ""}
                                </span>
                                {item.eis_url && (
                                  <a
                                    href={item.eis_url}
                                    target="_blank"
                                    rel="nofollow noopener noreferrer"
                                    className="text-[10px] underline decoration-dotted text-neutral-600 hover:text-black shrink-0"
                                  >
                                    ЕИС ↗
                                  </a>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Partial quota notice */}
              {data.quota_exhausted && data.partial && (
                <div className="pt-1.5 border-t border-neutral-100 text-[11px] text-amber-800">
                  Часть разделов не загрузилась из-за дневного лимита API - обновится завтра.
                </div>
              )}

              <p className="text-[10px] text-neutral-400 leading-snug">
                Открытые государственные реестры (ФНС, Росстат, ФССП, ЕФРСБ, ФАС, ЕРП Генпрокуратуры, ЕИС Закупки). Данные кэшируются на 30-180 дней.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
