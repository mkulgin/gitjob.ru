"use client";

import { useEffect, useState } from "react";
import ExternalFavicon from "@/components/ExternalFavicon";
import { safeExternalUrl, slugifyCompany } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";
import TrustBadge, { CompanyInfoData } from "@/components/TrustBadge";
import CompanyStabilitySignals from "@/components/CompanyStabilitySignals";
import CompanyAffiliatesGraph from "@/components/CompanyAffiliatesGraph";
import CompanyCourtsBlock from "@/components/CompanyCourtsBlock";
import Companyregistry_providerProfileBlock from "@/components/Companyregistry_providerProfileBlock";

function fmtMln(val: number): string {
  if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(2)} млрд ₽`;
  return `${Math.round(val)} млн ₽`;
}

export default function VacancyCompanyCard({
  company,
  sourceKind,
  contactPosts30d,
  contactEntity,
  initialInfo,
  vacancyId,
}: {
  company: string;
  sourceKind?: string;
  contactPosts30d?: number;
  contactEntity?: string | null;
  initialInfo?: CompanyInfoData | null;
  vacancyId?: number;
}) {
  const [info, setInfo] = useState<CompanyInfoData | null>(initialInfo ?? null);

  useEffect(() => {
    if (initialInfo !== undefined) {
      setInfo(initialInfo);
      return;
    }
    let active = true;
    fetch(`/api/company?name=${encodeURIComponent(company)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d?.found && d.company) setInfo(d.company);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [company, initialInfo]);

  const eng = info?.engineering_links || {};
  const benefits = info?.hiring_benefits?.benefits || [];
  const stages = info?.hiring_benefits?.stages || null;
  const history = (info?.fns_extra?.history || []).filter(
    (h) => h && (h.revenue_mln != null || h.profit_mln != null)
  );

  return (
    <div className="space-y-3">
      <TrustBadge
        companyInfo={info}
        sourceKind={sourceKind}
        contactPosts30d={contactPosts30d}
        contactEntity={contactEntity}
      />
      <CompanyStabilitySignals company={info} />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-neutral-50/70 px-3.5 py-2 text-xs">
        <span className="text-neutral-700">
          Хотите узнавать о новых IT-вакансиях <strong>{company}</strong> первым?
        </span>
        <a
          href={`https://t.me/gitjobru_bot?start=${vacancyId ? `vc_${vacancyId}` : `co_${slugifyCompany(company)}`}`}
          target="_blank"
          rel="nofollow noopener noreferrer"
          onClick={() => uxTrack("bot_cta_click", { label: "vacancy_company_follow" })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-950 text-white font-medium hover:bg-neutral-800 transition-colors shrink-0"
        >
          🔔 Следить в TG
        </a>
      </div>

      {info && (info.site_summary || info.website_url) && (
        <section className="border border-neutral-200 rounded-lg p-4 bg-white text-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-neutral-950">О компании</span>
              {info.company_type && (
                <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-xs">
                  {info.company_type}
                </span>
              )}
              {info.is_it_accredited && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                  ИТ-аккредитация
                </span>
              )}
            </div>
            {safeExternalUrl(info.website_url) && (
              <a
                href={safeExternalUrl(info.website_url)!}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-800 hover:text-black underline underline-offset-4"
              >
                <ExternalFavicon url={info.website_url!} size={14} />
                <span>{info.website_url!.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗</span>
              </a>
            )}
          </div>

          {info.site_summary && (
            <p className="text-neutral-800 leading-relaxed">{info.site_summary}</p>
          )}

          {benefits.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {benefits.map((b, i) => (
                <span key={i} className="px-2 py-0.5 rounded-md border border-neutral-200 bg-neutral-50 text-xs text-neutral-700">
                  {b}
                </span>
              ))}
            </div>
          )}

          {stages && (
            <p className="text-xs text-neutral-600">
              <strong className="text-neutral-800">Этапы найма:</strong> {stages}
            </p>
          )}

          {Object.keys(eng).length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              {eng.careers && (
                <a href={eng.careers} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={eng.careers} size={14} /> Карьера ↗
                </a>
              )}
              {eng.github && (
                <a href={eng.github} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={eng.github} size={14} /> GitHub / Git ↗
                </a>
              )}
              {eng.blog && (
                <a href={eng.blog} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={eng.blog} size={14} /> Техблог ↗
                </a>
              )}
              {eng.docs && (
                <a href={eng.docs} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={eng.docs} size={14} /> Документация ↗
                </a>
              )}
              {eng.telegram && (
                <a href={eng.telegram} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-neutral-700 hover:text-black underline underline-offset-4">
                  <ExternalFavicon url={eng.telegram} size={14} /> Telegram ↗
                </a>
              )}
            </div>
          )}

          <div className="text-[11px] text-neutral-500">По данным официального сайта компании</div>
        </section>
      )}

      {info && info.matched && info.inn && (
        <section className="border border-neutral-200 rounded-lg p-4 bg-neutral-50/70 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <span className="font-semibold text-neutral-900">Данные ЕГРЮЛ (ФНС)</span>
            <span className="text-xs font-mono text-neutral-600">
              ИНН {info.inn}
              {info.fns_extra?.ogrn ? ` · ОГРН ${info.fns_extra.ogrn}` : ""}
            </span>
          </div>
          <div className="text-neutral-800 font-medium">{info.legal_name}</div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-700">
            {info.reg_year && <span>Регистрация: {info.reg_year} г.</span>}
            {info.city && <span>Город: {info.city}</span>}
            {info.employee_count != null && <span>Штат: ~{info.employee_count} чел.</span>}
            {info.revenue_mln != null && (
              <span>
                Выручка{info.finance_year ? ` (${info.finance_year})` : ""}: {fmtMln(info.revenue_mln)}
              </span>
            )}
            {info.profit_mln != null && (
              <span>Прибыль: {fmtMln(info.profit_mln)}</span>
            )}
          </div>
          {info.okved && (
            <div className="mt-1.5 text-xs text-neutral-600">
              ОКВЭД {info.okved}{info.okved_name ? ` - ${info.okved_name}` : ""}
            </div>
          )}
          {info.fns_extra?.parent_founders && info.fns_extra.parent_founders.length > 0 && (
            <div className="mt-1.5 text-xs text-neutral-700">
              <span className="text-neutral-500">Учредитель: </span>
              {info.fns_extra.parent_founders
                .map((f) => `${f.name}${f.share_pct ? ` (${f.share_pct}%)` : ""}`)
                .join(", ")}
            </div>
          )}
          {info.fns_extra?.licenses_top && info.fns_extra.licenses_top.length > 0 && (
            <div className="mt-1 text-xs text-neutral-600">
              <span className="text-neutral-500">Лицензии ({info.fns_extra.licenses_count || info.fns_extra.licenses_top.length}): </span>
              {info.fns_extra.licenses_top.join("; ")}
            </div>
          )}
          <CompanyAffiliatesGraph
            inn={info.inn}
            legalName={info.legal_name}
            initialParents={info.fns_extra?.parent_founders}
            initialAffiliates={info.fns_extra?.affiliates}
          />
          <CompanyCourtsBlock
            inn={info.inn}
            initialCourts={info.fns_extra?.courts}
          />
          <Companyregistry_providerProfileBlock
            inn={info.inn}
            initialFinances={info.fns_extra?.registry_provider_finances}
            initialEnforcements={info.fns_extra?.enforcements}
            initialRisks={info.fns_extra?.risks}
            initialInspections={info.fns_extra?.inspections}
            initialContracts={info.fns_extra?.contracts}
          />
          <div className="mt-2 pt-2 border-t border-neutral-200/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-600">
            <span className="text-neutral-500">Независимая проверка:</span>
            <a
              href={`/check?q=${encodeURIComponent(info.inn)}`}
              className="underline decoration-dotted hover:text-black font-medium text-neutral-800"
            >
              Полное досье и сравнение →
            </a>
            <a
              href="https://www.gosuslugi.ru/itorgs"
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="underline decoration-dotted hover:text-black"
            >
              ИТ-аккредитация (Госуслуги) ↗
            </a>
            <a
              href="https://kad.arbitr.ru/"
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="underline decoration-dotted hover:text-black"
            >
              Арбитраж (КАД) ↗
            </a>
          </div>
          {history.length > 1 && (
            <details className="mt-2 pt-2 border-t border-neutral-200/80 text-xs text-neutral-600">
              <summary className="cursor-pointer select-none font-medium text-neutral-700 hover:text-black">
                Финансовая история по годам ({history.length})
              </summary>
              <div className="mt-1.5 space-y-1">
                {history.map((row) => (
                  <div key={row.year} className="flex flex-wrap gap-x-3 text-neutral-700">
                    <span className="font-mono font-semibold">{row.year}:</span>
                    {row.revenue_mln != null && <span>выручка {fmtMln(row.revenue_mln)}</span>}
                    {row.profit_mln != null && <span>прибыль {fmtMln(row.profit_mln)}</span>}
                  </div>
                ))}
              </div>
            </details>
          )}
        </section>
      )}
    </div>
  );
}
