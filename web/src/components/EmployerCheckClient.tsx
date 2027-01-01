"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CompanyAffiliatesGraph from "@/components/CompanyAffiliatesGraph";
import CompanyCourtsBlock from "@/components/CompanyCourtsBlock";
import Companyregistry_providerProfileBlock from "@/components/Companyregistry_providerProfileBlock";
import type { FnsExtraData } from "@/components/TrustBadge";
import { uxTrack } from "@/lib/uxTrack";

export interface CheckedCompany {
  name: string;
  slug: string;
  legal_name?: string | null;
  inn: string;
  okved?: string | null;
  okved_name?: string | null;
  is_it_okved?: boolean;
  is_it_accredited?: boolean;
  reg_year?: number | null;
  city?: string | null;
  status?: string | null;
  employee_count?: number | null;
  revenue_mln?: number | null;
  profit_mln?: number | null;
  finance_year?: number | null;
  website_url?: string | null;
  site_summary?: string | null;
  company_type?: string | null;
  fns_extra?: FnsExtraData | null;
  active_vacancies: number;
}

function fmtMln(val: number | null | undefined): string {
  if (val === null || val === undefined) return "—";
  if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)} млрд ₽`;
  return `${Math.round(val).toLocaleString("ru-RU")} млн ₽`;
}

export default function EmployerCheckClient({ initialFeatured }: { initialFeatured: CheckedCompany[] }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<CheckedCompany[]>(initialFeatured);
  const [selected, setSelected] = useState<CheckedCompany | null>(initialFeatured[0] || null);
  const [copied, setCopied] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareQuery, setCompareQuery] = useState("");
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResults, setCompareResults] = useState<CheckedCompany[]>(initialFeatured);
  const [compared, setCompared] = useState<CheckedCompany | null>(null);

  const runSearch = async (qStr: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/check-company?q=${encodeURIComponent(qStr.trim())}`);
      if (res.ok) {
        const d = await res.json();
        const items: CheckedCompany[] = d.items || [];
        setResults(items);
        setSelected(items[0] || null);
        if (qStr.trim()) {
          uxTrack("search_query", { label: `check_company:${qStr.trim().slice(0, 40)}`, val: items.length });
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const runCompareSearch = async (qStr: string) => {
    setCompareLoading(true);
    try {
      const res = await fetch(`/api/check-company?q=${encodeURIComponent(qStr.trim())}`);
      if (res.ok) {
        const d = await res.json();
        const items: CheckedCompany[] = d.items || [];
        setCompareResults(items);
        setCompared(items[0] || null);
        if (qStr.trim()) {
          uxTrack("filter_click", { label: `check_compare:${qStr.trim().slice(0, 40)}` });
        }
      }
    } catch {
      // ignore
    } finally {
      setCompareLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q");
    const cmpParam = params.get("compare");
    if (qParam) {
      setQuery(qParam);
      runSearch(qParam);
    }
    if (cmpParam) {
      setCompareOpen(true);
      setCompareQuery(cmpParam);
      runCompareSearch(cmpParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  const shareUrl =
    selected && compared
      ? `https://gitjob.ru/check?q=${encodeURIComponent(selected.inn)}&compare=${encodeURIComponent(compared.inn)}`
      : selected
      ? `https://gitjob.ru/check?q=${encodeURIComponent(selected.inn)}`
      : "https://gitjob.ru/check";
  const shareText =
    selected && compared
      ? `Сравнил ${selected.name} vs ${compared.name} по ФНС, судам и связям на GitJob.ru`
      : selected
      ? `Проверил ${selected.name} (ИНН ${selected.inn}) по ФНС, судам и связям учредителей на GitJob.ru`
      : "Проверь любого IT-работодателя по ФНС, судам КАД, ФССП и связям учредителей за 5 секунд";

  return (
    <div className="space-y-6">
      {/* Search hero */}
      <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-7 shadow-2xs space-y-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74]/70 text-[#9A3412] text-[11px] font-semibold">
            Бесплатно · ЕГРЮЛ, КАД Арбитр, ФССП, Роструд
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
            Проверьте IT-работодателя за 5 секунд
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] max-w-2xl">
            Введите название любой компании РФ, ИП или ИНН (даже если их нет на GitJob) - покажем ЕГРЮЛ/ЕГРИП, выручку и прибыль, ИТ-аккредитацию, суды КАД Арбитр, долги ФССП, проверки Роструда, госконтракты и граф связанных юрлиц.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: Яндекс, ИП Исаев, ООО Ромашка или ИНН 7810945525..."
            className="w-full sm:flex-1 h-11 px-4 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2410C] focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-sm transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {loading ? "Ищем..." : "Проверить"}
          </button>
        </form>

        {/* Quick company pills */}
        {results.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-[#78716C] mr-1">
              {query.trim() ? "Найдено:" : "Популярные проверки:"}
            </span>
            {results.map((item) => {
              const active = selected?.inn === item.inn && selected?.name === item.name;
              return (
                <button
                  key={`${item.inn}-${item.name}`}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#C2410C] text-white border-[#C2410C]"
                      : "bg-[#F7F4EE] border-[#E7E1D6] text-[#44403C] hover:border-[#C2410C] hover:text-[#9A3412]"
                  }`}
                >
                  {item.name}
                  {item.active_vacancies > 0 ? ` (${item.active_vacancies})` : ""}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected company dossier */}
      {selected ? (
        <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E7E1D6] pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-[#1C1917]">{selected.name}</h2>
                {selected.is_it_accredited && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] text-xs font-semibold">
                    ИТ-аккредитация
                  </span>
                )}
                {selected.status === "ACTIVE" ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#F7F4EE] border border-[#E7E1D6] text-[#57534E] text-xs">
                    Действует{selected.reg_year ? ` с ${selected.reg_year} г.` : ""}
                  </span>
                ) : selected.status ? (
                  <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {selected.status === "LIQUIDATED" ? "Ликвидирована" : selected.status === "BANKRUPT" ? "Банкротство" : selected.status === "LIQUIDATING" ? "В ликвидации" : selected.status}
                  </span>
                ) : null}
                {selected.active_vacancies === 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74]/70 text-[#9A3412] text-xs">
                    ЕГРЮЛ / ЕГРИП · живой поиск
                  </span>
                )}
              </div>
              <div className="text-xs font-mono text-[#78716C]">
                {selected.legal_name || selected.name} · ИНН {selected.inn}
                {selected.city ? ` · ${selected.city}` : ""}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="nofollow noopener noreferrer"
                onClick={() => uxTrack("filter_click", { label: "check_share_tg" })}
                className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors"
              >
                Поделиться досье в TG ↗
              </a>
              <button
                type="button"
                onClick={() => {
                  setCompareOpen((v) => !v);
                  if (!compared && initialFeatured.length > 1) {
                    const alt = initialFeatured.find((x) => x.inn !== selected.inn) || null;
                    if (alt) setCompared(alt);
                  }
                }}
                className={`inline-flex items-center justify-center h-9 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                  compareOpen
                    ? "border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]"
                    : "border-[#E7E1D6] bg-[#F7F4EE] text-[#44403C] hover:border-[#C2410C]"
                }`}
              >
                ⚖️ {compareOpen ? "Скрыть сравнение" : "Сравнить 2 компании"}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center justify-center h-9 px-3 rounded-xl border border-[#E7E1D6] bg-[#F7F4EE] text-[#44403C] hover:border-[#C2410C] text-xs font-medium cursor-pointer transition-colors"
              >
                {copied ? "Скопировано ✓" : "Ссылка"}
              </button>
              {selected.active_vacancies > 0 && (
                <Link
                  href={`/company/${selected.slug}`}
                  className="inline-flex items-center justify-center h-9 px-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7] text-xs font-semibold transition-colors"
                >
                  Вакансии ({selected.active_vacancies}) →
                </Link>
              )}
            </div>
          </div>

          {/* Key KPI grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
              <div className="text-[11px] text-[#78716C]">Выручка {selected.finance_year || ""}</div>
              <div className="text-base sm:text-lg font-mono font-bold text-[#1C1917] mt-0.5">
                {fmtMln(selected.revenue_mln)}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
              <div className="text-[11px] text-[#78716C]">Чистая прибыль</div>
              <div className={`text-base sm:text-lg font-mono font-bold mt-0.5 ${(selected.profit_mln ?? 0) >= 0 ? "text-[#15803D]" : "text-rose-700"}`}>
                {fmtMln(selected.profit_mln)}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
              <div className="text-[11px] text-[#78716C]">Сотрудников (ФНС)</div>
              <div className="text-base sm:text-lg font-mono font-bold text-[#1C1917] mt-0.5">
                {selected.employee_count ? selected.employee_count.toLocaleString("ru-RU") : "—"}
              </div>
            </div>
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
              <div className="text-[11px] text-[#78716C]">Открытых IT-вакансий</div>
              <div className="text-base sm:text-lg font-mono font-bold text-[#C2410C] mt-0.5">
                {selected.active_vacancies}
              </div>
            </div>
          </div>

          {selected.site_summary && (
            <p className="text-sm text-[#44403C] leading-relaxed">{selected.site_summary}</p>
          )}

          {/* Side-by-side comparison block */}
          {compareOpen && (
            <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1C1917]">
                  ⚖️ Сравнение двух работодателей (выберите вторую компанию или ИНН)
                </div>
                {compared && (
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="text-xs font-semibold text-[#C2410C] hover:underline"
                  >
                    Поделиться сравнением в TG ↗
                  </a>
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runCompareSearch(compareQuery);
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={compareQuery}
                  onChange={(e) => setCompareQuery(e.target.value)}
                  placeholder="Вторая компания или ИНН (например, Т-Банк, Ozon, 7704217370)..."
                  className="w-full sm:flex-1 h-9 px-3 rounded-lg border border-[#D6CFC2] bg-white text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2410C]"
                />
                <button
                  type="submit"
                  disabled={compareLoading}
                  className="h-9 px-4 rounded-lg bg-[#1C1917] hover:bg-[#44403C] text-white text-xs font-semibold cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {compareLoading ? "Ищем..." : "Найти 2-ю"}
                </button>
              </form>
              {compareResults.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {compareResults.slice(0, 6).map((item) => {
                    const isCmp = compared?.inn === item.inn;
                    return (
                      <button
                        key={`cmp-${item.inn}-${item.name}`}
                        type="button"
                        onClick={() => setCompared(item)}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                          isCmp
                            ? "bg-[#1C1917] text-white border-[#1C1917]"
                            : "bg-white border-[#E7E1D6] text-[#44403C] hover:border-[#C2410C]"
                        }`}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              )}
              {compared && (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E7E1D6] text-left text-[#78716C]">
                        <th className="py-2 pr-2 font-medium">Показатель</th>
                        <th className="py-2 px-2 font-bold text-[#1C1917]">{selected.name}</th>
                        <th className="py-2 pl-2 font-bold text-[#1C1917]">{compared.name}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E1D6]/70 text-[#292524]">
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">ИНН / Город</td>
                        <td className="py-2 px-2 font-mono">{selected.inn}{selected.city ? ` · ${selected.city}` : ""}</td>
                        <td className="py-2 pl-2 font-mono">{compared.inn}{compared.city ? ` · ${compared.city}` : ""}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">Статус</td>
                        <td className="py-2 px-2">{selected.status === "ACTIVE" ? `Действует${selected.reg_year ? ` с ${selected.reg_year}` : ""}` : (selected.status || "—")}</td>
                        <td className="py-2 pl-2">{compared.status === "ACTIVE" ? `Действует${compared.reg_year ? ` с ${compared.reg_year}` : ""}` : (compared.status || "—")}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">ИТ-аккредитация</td>
                        <td className="py-2 px-2">{selected.is_it_accredited ? <span className="text-[#15803D] font-semibold">Да ✓</span> : "Нет данных"}</td>
                        <td className="py-2 pl-2">{compared.is_it_accredited ? <span className="text-[#15803D] font-semibold">Да ✓</span> : "Нет данных"}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">Выручка</td>
                        <td className="py-2 px-2 font-mono font-semibold">{fmtMln(selected.revenue_mln)}</td>
                        <td className="py-2 pl-2 font-mono font-semibold">{fmtMln(compared.revenue_mln)}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">Чистая прибыль</td>
                        <td className="py-2 px-2 font-mono">{fmtMln(selected.profit_mln)}</td>
                        <td className="py-2 pl-2 font-mono">{fmtMln(compared.profit_mln)}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">Штат (ФНС)</td>
                        <td className="py-2 px-2 font-mono">{selected.employee_count ? selected.employee_count.toLocaleString("ru-RU") : "—"}</td>
                        <td className="py-2 pl-2 font-mono">{compared.employee_count ? compared.employee_count.toLocaleString("ru-RU") : "—"}</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 text-[#78716C]">Открытых IT-вакансий</td>
                        <td className="py-2 px-2 font-mono font-semibold text-[#C2410C]">{selected.active_vacancies}</td>
                        <td className="py-2 pl-2 font-mono font-semibold text-[#C2410C]">{compared.active_vacancies}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Live deep registries */}
          <div className="space-y-1">
            <CompanyAffiliatesGraph
              key={`aff-${selected.inn}`}
              inn={selected.inn}
              legalName={selected.legal_name}
              initialParents={selected.fns_extra?.parent_founders}
              initialAffiliates={selected.fns_extra?.affiliates}
              defaultOpen={true}
            />
            <CompanyCourtsBlock
              key={`crt-${selected.inn}`}
              inn={selected.inn}
              initialCourts={selected.fns_extra?.courts}
            />
            <Companyregistry_providerProfileBlock
              key={`chk-${selected.inn}`}
              inn={selected.inn}
              initialFinances={selected.fns_extra?.registry_provider_finances}
              initialEnforcements={selected.fns_extra?.enforcements}
              initialRisks={selected.fns_extra?.risks}
              initialInspections={selected.fns_extra?.inspections}
              initialContracts={selected.fns_extra?.contracts}
            />
          </div>
        </section>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E7E1D6] p-8 text-center text-sm text-[#57534E]">
          Ничего не найдено по этому запросу в ЕГРЮЛ и ЕГРИП. Попробуйте указать точный 10- или 12-значный ИНН или часть названия (например, «Сбер», «Таймвэб», «ИП Исаев»).
        </div>
      )}
    </div>
  );
}
