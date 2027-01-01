"use client";

export interface FnsHistoryRow {
  year: number;
  revenue_mln?: number | null;
  profit_mln?: number | null;
  assets_mln?: number | null;
}

export interface FnsParentFounder {
  name: string;
  inn?: string | null;
  share_pct?: number | null;
}

export interface FnsCourtCase {
  number: string;
  date: string;
  sum_rub: number;
  court: string;
  active: boolean;
  case_type?: string;
  outcome?: string | null;
  plaintiff?: string | null;
  kad_url?: string | null;
}

export interface FnsCourtsSummary {
  checked_at?: string;
  defendant_total: number;
  defendant_sum_total_rub?: number;
  defendant_12m_count: number;
  defendant_12m_sum_rub: number;
  active_count: number;
  active_sum_rub: number;
  bankruptcy_cases: number;
  recent_cases?: FnsCourtCase[];
  risk_level?: "low" | "medium" | "high";
  risk_summary?: string;
}

export interface Fnsregistry_providerFinances {
  checked_at?: string;
  years: FnsHistoryRow[];
  rev_growth_pct?: number | null;
  profit_years_pos?: number | null;
}

export interface FnsEnforcementItem {
  date: string;
  number: string;
  subject: string;
  sum_rub: number;
  remaining_rub: number;
}

export interface FnsEnforcementsSummary {
  checked_at?: string;
  total_count: number;
  total_sum_rub: number;
  active_debt_rub: number;
  recent?: FnsEnforcementItem[];
}

export interface FnsRisksSummary {
  checked_at?: string;
  efrsb_count: number;
  rnp: boolean;
  disqualified: boolean;
  mass_director: boolean;
  mass_founder: boolean;
  mass_address: boolean;
  illegal_fin: boolean;
  sanctions: boolean;
  sanctions_founders: boolean;
  trademarks_count: number;
  tax_debt_rub?: number;
}

export interface FnsAffiliateNode {
  name: string;
  inn: string;
  status: string;
  is_it?: boolean;
  okved?: string;
  reg_year?: number | null;
}

export interface FnsAffiliatesCache {
  v?: number;
  checked_at?: string;
  subsidiaries?: FnsAffiliateNode[];
  siblings?: FnsAffiliateNode[];
  founder_links?: FnsAffiliateNode[];
  founder_count?: number;
}

export interface FnsInspectionItem {
  date: string;
  type: string;
  has_violation: boolean;
  is_labor: boolean;
  authority?: string | null;
  goal?: string | null;
}

export interface FnsInspectionsSummary {
  checked_at?: string;
  total_count: number;
  sampled_count?: number;
  violations_count: number;
  unplanned_count: number;
  labor_count: number;
  labor_violations: number;
  recent?: FnsInspectionItem[];
}

export interface FnsContractItem {
  date: string;
  price_rub: number;
  customer?: string | null;
  subject?: string | null;
  eis_url?: string | null;
}

export interface FnsContractsSummary {
  checked_at?: string;
  law?: string;
  total_count: number;
  recent_sum_rub: number;
  top_customers?: string[];
  recent?: FnsContractItem[];
}

export interface FnsExtraData {
  ogrn?: string | null;
  history?: FnsHistoryRow[];
  rev_growth_pct?: number | null;
  capital_mln?: number | null;
  branch_count?: number | null;
  tax_system?: string | null;
  debt_mln?: number | null;
  penalty_mln?: number | null;
  director?: string | null;
  director_post?: string | null;
  director_disqualified?: boolean;
  invalid?: boolean;
  address_invalid?: boolean;
  kpp_largest?: boolean;
  smb_category?: string | null;
  rev_per_emp_mln?: number | null;
  profit_years_pos?: number | null;
  licenses_count?: number | null;
  licenses_top?: string[];
  parent_founders?: FnsParentFounder[];
  affiliates?: FnsAffiliatesCache | null;
  ownership_type?: string | null;
  has_it_extra_okved?: boolean;
  courts?: FnsCourtsSummary | null;
  registry_provider_finances?: Fnsregistry_providerFinances | null;
  enforcements?: FnsEnforcementsSummary | null;
  risks?: FnsRisksSummary | null;
  inspections?: FnsInspectionsSummary | null;
  contracts?: FnsContractsSummary | null;
}

export interface CompanyInfoData {
  matched?: boolean;
  legal_name?: string | null;
  inn?: string | null;
  okved?: string | null;
  okved_name?: string | null;
  is_it_okved?: boolean;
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
  is_it_accredited?: boolean;
  engineering_links?: Record<string, string> | null;
  hiring_benefits?: { benefits?: string[]; stages?: string | null } | null;
  fns_extra?: FnsExtraData | null;
  site_office_address?: string | null;
  site_office_lat?: number | null;
  site_office_lon?: number | null;
  site_office_metro?: string | null;
  site_office_city?: string | null;
  site_office_source_url?: string | null;
}

function pluralYears(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} год`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} года`;
  return `${n} лет`;
}

export default function TrustBadge({
  companyInfo,
  sourceKind,
  contactPosts30d,
  contactEntity,
}: {
  companyInfo?: CompanyInfoData | null;
  sourceKind?: string;
  contactPosts30d?: number;
  contactEntity?: string | null;
}) {
  const curYear = new Date().getFullYear();
  const ageYears = companyInfo?.reg_year ? Math.max(0, curYear - companyInfo.reg_year) : null;
  const isDirectSite = sourceKind === "career_site";
  const isFrequentContact = (contactPosts30d ?? 0) >= 9 && contactEntity === "contact";

  // Build objective factual signals
  const facts: string[] = [];
  if (isDirectSite) facts.push("Прямой сайт компании");
  else if (contactPosts30d === 1 && contactEntity === "contact") facts.push("Прямой контакт");
  if (companyInfo?.matched && ageYears !== null) {
    facts.push(ageYears >= 1 ? `${pluralYears(ageYears)} по ЕГРЮЛ` : `рег. ${companyInfo.reg_year} г.`);
  }
  if (companyInfo?.is_it_accredited) facts.push("ИТ-аккредитация");
  else if (companyInfo?.is_it_okved) facts.push("ИТ-ОКВЭД");
  if (companyInfo?.employee_count && companyInfo.employee_count >= 50) {
    facts.push(`${companyInfo.employee_count.toLocaleString("ru-RU")} сотр.`);
  }

  if (isFrequentContact) {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs"
        title="Объективная статистика: этот контакт часто публикует вакансии - обычно это кадровое агентство или массовый найм"
      >
        <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
        <span className="font-semibold">Частые публикации контакта ({contactPosts30d}/мес)</span>
        {facts.length > 0 && <span className="text-amber-800">· {facts.slice(0, 2).join(" · ")}</span>}
      </div>
    );
  }

  if ((companyInfo?.matched && (ageYears === null || ageYears >= 2)) || isDirectSite) {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs"
        title="Подтверждено по открытым данным ЕГРЮЛ (ФНС) и/или прямому карьерному сайту"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
        <span className="font-semibold">Проверенный источник</span>
        {facts.length > 0 && (<><span className="hidden sm:inline text-emerald-500">·</span><span className="text-emerald-800">{facts.join(" · ")}</span></>)}
      </div>
    );
  }

  if (companyInfo?.matched && ageYears !== null && ageYears < 2) {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-300 bg-neutral-50 text-neutral-800 text-xs"
        title="По данным ЕГРЮЛ (ФНС) юрлицо зарегистрировано недавно"
      >
        <span className="w-2 h-2 rounded-full bg-neutral-500 shrink-0" />
        <span>По данным ЕГРЮЛ: регистрация {companyInfo.reg_year} г.</span>
      </div>
    );
  }

  return null;
}
