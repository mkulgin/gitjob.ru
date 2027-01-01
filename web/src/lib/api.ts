import type { CompanyInfoData } from "@/components/TrustBadge";
export interface FitQuizQuestion {
  q: string;
  options: [string, string, string] | string[];
  correct: number;
  why: string;
  skill: string;
}

export interface PartnerCourse {
  id: string;
  title: string;
  provider: string;
  matched_skills: string[];
  duration?: string;
  benefit?: string;
  affiliate_url: string;
  erid: string;
  advertiser_name: string;
  advertiser_inn: string;
}

export interface Vacancy {
  id: number;
  title: string;
  task_summary: string;
  company: string | null;
  role_category: string;
  grade: string;
  work_format: string;
  employment_type?: string;
  contract_types?: string[];
  location: string | null;
  country_code?: string | null;
  office_address?: string | null;
  geo_lat?: number | null;
  geo_lon?: number | null;
  metro?: string | null;
  salary_from: number | null;
  salary_to: number | null;
  salary_currency: string | null;
  is_english: boolean;
  tags: string[];
  details: string;
  apply_url: string | null;
  contact: string | null;
  source_url: string;
  source_kind?: "telegram" | "career_site";
  published_at: string;
  published_at_exact?: boolean;
  has_fit_quiz?: boolean;
  fit_quiz?: FitQuizQuestion[];
  contact_posts_30d?: number;
  contact_repeats_30d?: number;
  contact_entity?: "contact" | "company" | null;
  contact_key?: string | null;
  is_archived?: boolean;
  company_city?: string | null;
  company_website?: string | null;
  company_info?: CompanyInfoData | null;
  similar?: Vacancy[];
  market_salary_hint?: {
    p25: number;
    median: number;
    p75: number;
  } | null;
  salary_vs_median_pct?: number | null;
  salary_benchmark?: {
    p25: number;
    median: number;
    p75: number;
    sample_size: number;
    scope: "role_grade" | "role";
    role_category: string;
    grade: string;
  } | null;
}

export interface HubResponse {
  slug: string;
  h1: string;
  group?: string;
  filters?: Record<string, string>;
  seo_title: string;
  seo_description: string;
  total: number;
  indexable: boolean;
  stats: {
    median_rub: number | null;
  corrected_query?: string | null;
    remote_count: number;
    direct_count?: number;
  };
  related_hubs?: { slug: string; h1: string; count?: number }[];
  items: Vacancy[];
}

export const API_INTERNAL = process.env.API_INTERNAL_URL || "http://127.0.0.1:8000";

export const ROLES: { value: string; label: string }[] = [
  { value: "", label: "Все" },
  { value: "backend", label: "Backend" },
  { value: "frontend", label: "Frontend" },
  { value: "fullstack", label: "Fullstack" },
  { value: "devops", label: "DevOps / SRE" },
  { value: "qa", label: "QA" },
  { value: "data_ml", label: "Data / AI" },
  { value: "mobile", label: "Mobile" },
  { value: "product", label: "Product" },
  { value: "project", label: "Project" },
  { value: "1c", label: "1С" },
  { value: "design", label: "Дизайн" },
  { value: "analytics", label: "Аналитика" },
  { value: "security", label: "ИБ" },
  { value: "management", label: "Управление IT" },
  { value: "architecture", label: "Архитектура" },
  { value: "support", label: "Поддержка" },
  { value: "gamedev", label: "GameDev" },
];

export const FORMATS: { value: string; label: string }[] = [
  { value: "", label: "Любой формат" },
  { value: "remote", label: "Удалённо" },
  { value: "hybrid", label: "Гибрид" },
  { value: "office", label: "Офис" },
];

export const CURRENCY_SYMBOLS: Record<string, string> = {
  RUB: "₽",
  USD: "$",
  EUR: "€",
  KZT: "₸",
  BYN: "BYN",
  UZS: "сум",
  AMD: "֏",
  GEL: "₾",
  KGS: "сом",
  AZN: "₼",
  AED: "AED",
  RSD: "RSD",
  GBP: "£",
  PLN: "zł",
  TRY: "₺",
};

export const CURRENCY_TO_RUB: Record<string, number> = {
  RUB: 1,
  USD: 95,
  EUR: 103,
  KZT: 0.185,
  BYN: 28.5,
  UZS: 0.0075,
  AMD: 0.24,
  GEL: 34,
  KGS: 1.08,
  AZN: 55,
  AED: 25.5,
  RSD: 0.88,
  GBP: 120,
  PLN: 24,
  TRY: 2.6,
};

export function formatSalary(v: Vacancy): string | null {
  if (!v.salary_from && !v.salary_to) return null;
  const code = (v.salary_currency || "").toUpperCase();
  const cur = code ? (CURRENCY_SYMBOLS[code] ?? code) : "";
  const fmt = (n: number) => n.toLocaleString("ru-RU");
  if (v.salary_from && v.salary_to) return `${fmt(v.salary_from)} – ${fmt(v.salary_to)} ${cur}`.trim();
  if (v.salary_from) return `от ${fmt(v.salary_from)} ${cur}`.trim();
  return `до ${fmt(v.salary_to!)} ${cur}`.trim();
}

export function formatWorkFormat(f: string): string {
  if (f === "remote") return "Удалённо";
  if (f === "hybrid") return "Гибрид";
  if (f === "office") return "Офис";
  return "";
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins} мин назад`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ч назад`;
  const days = Math.floor(hrs / 24);
  return `${days} дн назад`;
}

export const ROLE_TO_HUB: Record<string, { slug: string; label: string }> = {
  backend: { slug: "backend", label: "Backend" },
  frontend: { slug: "frontend", label: "Frontend" },
  fullstack: { slug: "fullstack", label: "Fullstack" },
  devops: { slug: "devops", label: "DevOps / SRE" },
  qa: { slug: "qa", label: "QA" },
  data_ml: { slug: "data-ml", label: "Data / AI" },
  mobile: { slug: "mobile", label: "Mobile" },
  product: { slug: "product", label: "Product" },
  project: { slug: "project", label: "Project" },
  "1c": { slug: "1c", label: "1С" },
  design: { slug: "design", label: "Дизайн" },
  analytics: { slug: "analytics", label: "Аналитика" },
  security: { slug: "security", label: "ИБ" },
  management: { slug: "management", label: "Управление IT" },
  architecture: { slug: "architecture", label: "Архитектура" },
  support: { slug: "support", label: "Поддержка" },
  gamedev: { slug: "gamedev", label: "GameDev" },
};

const RU_TR: Record<string, string> = {
  а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",
  н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"ts",ч:"ch",ш:"sh",щ:"sch",
  ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya",
};
export function slugifyCompany(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .split("")
      .map((c) => RU_TR[c] ?? c)
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "company"
  );
}


const COUNTRY_NAMES_RU: Record<string, string> = {
  TJ: "Таджикистан",
  UZ: "Узбекистан",
  KZ: "Казахстан",
  BY: "Беларусь",
  KG: "Кыргызстан",
  AM: "Армения",
  GE: "Грузия",
  AZ: "Азербайджан",
  MD: "Молдова",
  CY: "Кипр",
  ME: "Черногория",
  OM: "Оман",
  RS: "Сербия",
  AE: "ОАЭ",
  TR: "Турция",
  DE: "Германия",
  PL: "Польша",
  NL: "Нидерланды",
  ES: "Испания",
  PT: "Португалия",
  GB: "Великобритания",
  US: "США",
  CA: "Канада",
  IL: "Израиль",
  EE: "Эстония",
  LV: "Латвия",
  LT: "Литва",
  CZ: "Чехия",
  AT: "Австрия",
  CH: "Швейцария",
  FI: "Финляндия",
  SE: "Швеция",
  AU: "Австралия",
  SG: "Сингапур",
  KH: "Камбоджа",
  TH: "Таиланд",
  VN: "Вьетнам",
  ID: "Индонезия",
};

const FOREIGN_LOC_FALLBACK_RE =
  /(сша|usa|uk|великобрит|лондон|герман|берлин|польш|варшав|warsaw|кипр|лимассол|лимасол|limassol|cyprus|оаэ|дуба|dubai|серби|белград|грузи|тбилиси|армени|ереван|европ|europe|worldwide|global|нидерланд|амстердам|испан|барселон|мадрид|португал|лиссабон|эстони|латви|литв|чехи|прага|израил|канад|австрал|сингапур|турци|таджикистан|душанб|узбекистан|ташкент|казахстан|алмат|астан|беларус|минск|кыргызстан|бишкек|азербайджан|баку|молдов|кишин|камбодж|финлянди|швеци|швейцар|австри|вне рф|вне россии|за рубеж|abroad)/i;

export function foreignCountryLabel(code?: string | null): string | null {
  if (!code) return null;
  const c = code.trim().toUpperCase();
  if (!c || c === "RU") return null;
  return COUNTRY_NAMES_RU[c] || c;
}

export const CIS_COUNTRY_CODES = new Set(["BY", "KZ", "UZ", "AM", "GE", "KG", "AZ", "TJ", "MD"]);

const ABROAD_ONLY_LOC_RE =
  /(сша|usa|uk|великобрит|лондон|герман|берлин|польш|варшав|warsaw|кипр|лимассол|лимасол|limassol|cyprus|оаэ|дуба|dubai|серби|белград|европ|europe|worldwide|global|нидерланд|амстердам|испан|барселон|мадрид|португал|лиссабон|эстони|латви|литв|чехи|прага|израил|канад|австрал|сингапур|турци|камбодж|финлянди|швеци|швейцар|австри|оман|маскат|румыни|вне рф|вне россии|за пределами рф|за рубеж|abroad|релокац)/i;

const RELOC_HINT_RE = /(релокац|relocat)/i;

export type VacancyGeoKind = "ru" | "cis" | "abroad_reloc" | "abroad_remote";

export function getVacancyGeoKind(
  v: Pick<Vacancy, "country_code" | "salary_currency" | "location" | "work_format" | "title">
): VacancyGeoKind {
  const cc = (v.country_code || "").trim().toUpperCase();
  const loc = (v.location || "").trim();
  const title = (v.title || "").trim();
  const hasReloc = RELOC_HINT_RE.test(loc) || RELOC_HINT_RE.test(title);

  if (cc && cc !== "RU") {
    if (CIS_COUNTRY_CODES.has(cc)) {
      return "cis";
    }
    // Far abroad country
    if (hasReloc || v.work_format === "office" || v.work_format === "hybrid") {
      return "abroad_reloc";
    }
    return "abroad_remote";
  }
  if (cc === "RU") {
    return "ru";
  }
  // country_code is NULL
  if (loc && ABROAD_ONLY_LOC_RE.test(loc)) {
    if (hasReloc || v.work_format === "office" || v.work_format === "hybrid") {
      return "abroad_reloc";
    }
    return "abroad_remote";
  }
  if (v.salary_currency === "USD" || v.salary_currency === "EUR") {
    return hasReloc ? "abroad_reloc" : "abroad_remote";
  }
  if (loc && FOREIGN_LOC_FALLBACK_RE.test(loc)) {
    return "cis";
  }
  return "ru";
}

export function isForeignVacancy(v: Pick<Vacancy, "country_code" | "salary_currency" | "location">): boolean {
  if (v.country_code) {
    const cc = v.country_code.trim().toUpperCase();
    if (cc && cc !== "RU") return true;
  }
  if (v.salary_currency === "USD" || v.salary_currency === "EUR") return true;
  if (v.location && FOREIGN_LOC_FALLBACK_RE.test(v.location)) return true;
  return false;
}

export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

const TAG_TO_HUB_SLUG: Record<string, string> = {
  python: "python",
  fastapi: "python",
  django: "python",
  asyncio: "python",
  go: "go",
  golang: "go",
  java: "java",
  spring: "java",
  "spring boot": "java",
  "node.js": "nodejs",
  nodejs: "nodejs",
  nestjs: "nodejs",
  react: "react",
  "react.js": "react",
  reactjs: "react",
  "next.js": "react",
  nextjs: "react",
  vue: "vue",
  "vue.js": "vue",
  vuejs: "vue",
  nuxt: "vue",
  kubernetes: "kubernetes",
  k8s: "kubernetes",
  typescript: "typescript",
  ts: "typescript",
  php: "php",
  laravel: "php",
  symfony: "php",
  "c++": "cpp",
  cpp: "cpp",
  "c#": "csharp",
  csharp: "csharp",
  ".net": "csharp",
  dotnet: "csharp",
  rust: "rust",
  kotlin: "kotlin",
  swift: "swift",
  flutter: "flutter",
  dart: "flutter",
  sql: "sql",
  postgresql: "postgresql",
  postgres: "postgresql",
  docker: "docker",
  linux: "linux",
  llm: "llm",
  rag: "llm",
  genai: "llm",
  ai: "ai",
  ml: "data-ml",
  "machine learning": "data-ml",
  "data science": "data-ml",
  "deep learning": "data-ml",
  pytorch: "data-ml",
  devops: "devops",
  sre: "devops",
  "ci/cd": "devops",
  qa: "qa",
  "qa automation": "qa",
  "тестирование": "qa",
  "ручное тестирование": "qa",
  "автотесты": "qa",
  "1c": "1c",
  "1с": "1c",
  "1с:предприятие": "1c",
  "1с:erp": "1c",
  "1c:erp": "1c",
  backend: "backend",
  frontend: "frontend",
  fullstack: "fullstack",
  "full-stack": "fullstack",
  mobile: "mobile",
  ios: "mobile",
  android: "mobile",
  design: "design",
  "дизайн": "design",
  "ui/ux": "design",
  "ux/ui": "design",
  figma: "design",
  "product design": "design",
  gamedev: "gamedev",
  unity: "gamedev",
  "unreal engine": "gamedev",
  unreal: "gamedev",
  analytics: "analytics",
  "аналитика": "analytics",
  "системный аналитик": "analytics",
  "бизнес-аналитик": "analytics",
  "system analyst": "analytics",
  security: "security",
  infosec: "security",
  appsec: "security",
  "иб": "security",
  "кибербезопасность": "security",
  soc: "security",
  product: "product",
  "product manager": "product",
  "product owner": "product",
  project: "project",
  "project manager": "project",
  scrum: "project",
  architecture: "architecture",
  "архитектор": "architecture",
  "solution architect": "architecture",
  "system architect": "architecture",
  support: "support",
  "техподдержка": "support",
  helpdesk: "support",
  servicedesk: "support",
  junior: "junior",
};

export function tagToHubSlug(tag: string): string | null {
  const norm = tag.trim().toLowerCase().replace(/^#+/, "");
  return TAG_TO_HUB_SLUG[norm] || null;
}

export const CONTRACT_TYPE_OPTIONS: { value: string; label: string; shortLabel: string }[] = [
  { value: "", label: "Любое оформление", shortLabel: "" },
  { value: "tk_rf", label: "ТК РФ", shortLabel: "ТК РФ" },
  { value: "gph", label: "ГПХ", shortLabel: "ГПХ" },
  { value: "ip", label: "ИП", shortLabel: "ИП" },
  { value: "self_employed", label: "Самозанятый", shortLabel: "СЗ" },
  { value: "b2b", label: "B2B / Зарубежный", shortLabel: "B2B" },
  { value: "internship", label: "Стажировка", shortLabel: "Стажировка" },
];

export function formatContractBadge(code: string): string {
  return CONTRACT_TYPE_OPTIONS.find((x) => x.value === code)?.shortLabel || code;
}

export function formatContractLabel(code: string): string {
  return CONTRACT_TYPE_OPTIONS.find((x) => x.value === code)?.label || code;
}

const RU_MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

export function formatSourceDateMsk(iso?: string | null): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  try {
    const parts = new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Europe/Moscow",
      day: "numeric",
      month: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(dt);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
    const day = get("day");
    const mIdx = Math.max(0, Math.min(11, Number(get("month")) - 1));
    const hh = get("hour");
    const mm = get("minute");
    return `${day} ${RU_MONTHS_SHORT[mIdx]}, ${hh}:${mm} МСК`;
  } catch {
    return "";
  }
}

export function formatSourcePublishedLabel(v: {
  published_at?: string | null;
  source_kind?: string | null;
  published_at_exact?: boolean;
  has_fit_quiz?: boolean;
  fit_quiz?: FitQuizQuestion[];
}): string {
  const msk = formatSourceDateMsk(v.published_at);
  if (!msk) return "";
  const isExact = v.published_at_exact === true || (v.published_at_exact !== false && v.source_kind === "telegram");
  return isExact ? `В первоисточнике: ${msk}` : `Найдено на сайте компании: ${msk}`;
}
