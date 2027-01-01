import React from "react";

export const COUNTRY_LABELS: Record<string, string> = {
  RU: "Россия",
  BY: "Беларусь",
  KZ: "Казахстан",
  UZ: "Узбекистан",
  AM: "Армения",
  GE: "Грузия",
  KG: "Киргизия",
  AZ: "Азербайджан",
  CY: "Кипр",
  RS: "Сербия",
  AE: "ОАЭ",
  DE: "Германия",
  NL: "Нидерланды",
  PL: "Польша",
  PT: "Португалия",
  GB: "Великобритания",
  US: "США",
  CA: "Канада",
  EE: "Эстония",
  FI: "Финляндия",
  AT: "Австрия",
  IL: "Израиль",
  AU: "Австралия",
  RO: "Румыния",
  ME: "Черногория",
  TR: "Турция",
  OM: "Оман",
  KH: "Камбоджа",
  TJ: "Таджикистан",
  ES: "Испания",
  CIS: "Страны СНГ",
  ABROAD: "За рубежом (не РФ)",
};

export function getCountryLabel(code?: string | null): string {
  if (!code) return "";
  const cc = code.trim().toUpperCase();
  return COUNTRY_LABELS[cc] || cc;
}

export function CountryFlag({
  code,
  size = "sm",
  title,
  showGlobeFallback = true,
}: {
  code?: string | null;
  size?: "xs" | "sm";
  title?: string;
  showGlobeFallback?: boolean;
}) {
  const cc = (code || "").trim().toUpperCase();
  const w = size === "xs" ? 15 : 16;
  const h = size === "xs" ? 10 : 11;
  const label = title || getCountryLabel(cc) || "Зарубежная вакансия";
  const cls = "inline-block shrink-0 rounded-[2px] ring-1 ring-black/12 align-middle";

  let inner: React.ReactNode = null;
  switch (cc) {
    case "RU":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#FFFFFF" />
          <rect width="21" height="5" y="5" fill="#0039A6" />
          <rect width="21" height="5" y="10" fill="#D52B1E" />
        </>
      );
      break;
    case "BY":
      inner = (
        <>
          <rect width="21" height="10" y="0" fill="#CE1720" />
          <rect width="21" height="5" y="10" fill="#007C30" />
          <rect width="3.2" height="15" x="0" fill="#FFFFFF" />
          <path d="M1.6 1.5L2.6 3L1.6 4.5L0.6 3Z M1.6 6L2.6 7.5L1.6 9L0.6 7.5Z M1.6 10.5L2.6 12L1.6 13.5L0.6 12Z" fill="#CE1720" />
        </>
      );
      break;
    case "KZ":
      inner = (
        <>
          <rect width="21" height="15" fill="#00AFCA" />
          <circle cx="10.5" cy="7.5" r="3" fill="#FEC50C" />
          <rect width="1.6" height="11" x="1.6" y="2" rx="0.5" fill="#FEC50C" />
        </>
      );
      break;
    case "UZ":
      inner = (
        <>
          <rect width="21" height="4.6" y="0" fill="#0099B5" />
          <rect width="21" height="0.8" y="4.6" fill="#CE1126" />
          <rect width="21" height="4.2" y="5.4" fill="#FFFFFF" />
          <rect width="21" height="0.8" y="9.6" fill="#CE1126" />
          <rect width="21" height="4.6" y="10.4" fill="#1EB53A" />
          <circle cx="4.2" cy="2.3" r="1.4" fill="#FFFFFF" />
          <circle cx="4.8" cy="2.3" r="1.15" fill="#0099B5" />
        </>
      );
      break;
    case "AM":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#D90012" />
          <rect width="21" height="5" y="5" fill="#0033A0" />
          <rect width="21" height="5" y="10" fill="#F2A800" />
        </>
      );
      break;
    case "GE":
      inner = (
        <>
          <rect width="21" height="15" fill="#FFFFFF" />
          <rect width="21" height="3" y="6" fill="#FF0000" />
          <rect width="3" height="15" x="9" fill="#FF0000" />
          <rect width="1.4" height="1.4" x="3.5" y="2.3" fill="#FF0000" />
          <rect width="1.4" height="1.4" x="16" y="2.3" fill="#FF0000" />
          <rect width="1.4" height="1.4" x="3.5" y="11.3" fill="#FF0000" />
          <rect width="1.4" height="1.4" x="16" y="11.3" fill="#FF0000" />
        </>
      );
      break;
    case "KG":
      inner = (
        <>
          <rect width="21" height="15" fill="#E8112D" />
          <circle cx="10.5" cy="7.5" r="3.2" fill="#FFEF00" />
          <circle cx="10.5" cy="7.5" r="1.9" fill="#E8112D" />
        </>
      );
      break;
    case "AZ":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#00B5E2" />
          <rect width="21" height="5" y="5" fill="#EF3340" />
          <rect width="21" height="5" y="10" fill="#509E2F" />
          <circle cx="10.2" cy="7.5" r="1.6" fill="#FFFFFF" />
          <circle cx="10.8" cy="7.5" r="1.3" fill="#EF3340" />
        </>
      );
      break;
    case "CY":
      inner = (
        <>
          <rect width="21" height="15" fill="#FFFFFF" />
          <path d="M6.5 9.2 L10.2 6.8 L14.5 5.4 L13.8 8.3 L10.5 9.8 L7.5 10.2 Z" fill="#D57800" />
          <path d="M7.5 11.6 Q10.5 13 13.5 11.6" stroke="#4E5B31" strokeWidth="1.1" fill="none" />
        </>
      );
      break;
    case "RS":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#C6363C" />
          <rect width="21" height="5" y="5" fill="#0C4076" />
          <rect width="21" height="5" y="10" fill="#FFFFFF" />
          <rect width="2.4" height="3.2" x="5.2" y="5.4" rx="0.6" fill="#FFFFFF" />
        </>
      );
      break;
    case "AE":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#00732F" />
          <rect width="21" height="5" y="5" fill="#FFFFFF" />
          <rect width="21" height="5" y="10" fill="#000000" />
          <rect width="5.5" height="15" x="0" fill="#FF0000" />
        </>
      );
      break;
    case "DE":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#000000" />
          <rect width="21" height="5" y="5" fill="#DD0000" />
          <rect width="21" height="5" y="10" fill="#FFCE00" />
        </>
      );
      break;
    case "NL":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#AE1C28" />
          <rect width="21" height="5" y="5" fill="#FFFFFF" />
          <rect width="21" height="5" y="10" fill="#21468B" />
        </>
      );
      break;
    case "PL":
      inner = (
        <>
          <rect width="21" height="7.5" y="0" fill="#FFFFFF" />
          <rect width="21" height="7.5" y="7.5" fill="#DC143C" />
        </>
      );
      break;
    case "PT":
      inner = (
        <>
          <rect width="8.5" height="15" x="0" fill="#006600" />
          <rect width="12.5" height="15" x="8.5" fill="#FF0000" />
          <circle cx="8.5" cy="7.5" r="2.5" fill="#FFCC00" />
        </>
      );
      break;
    case "EE":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#0072CE" />
          <rect width="21" height="5" y="5" fill="#000000" />
          <rect width="21" height="5" y="10" fill="#FFFFFF" />
        </>
      );
      break;
    case "FI":
      inner = (
        <>
          <rect width="21" height="15" fill="#FFFFFF" />
          <rect width="21" height="3.2" y="5.9" fill="#003580" />
          <rect width="3.2" height="15" x="6" fill="#003580" />
        </>
      );
      break;
    case "AT":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#ED2939" />
          <rect width="21" height="5" y="5" fill="#FFFFFF" />
          <rect width="21" height="5" y="10" fill="#ED2939" />
        </>
      );
      break;
    case "IL":
      inner = (
        <>
          <rect width="21" height="15" fill="#FFFFFF" />
          <rect width="21" height="2" y="2" fill="#0038B8" />
          <rect width="21" height="2" y="11" fill="#0038B8" />
          <circle cx="10.5" cy="7.5" r="2" fill="none" stroke="#0038B8" strokeWidth="1" />
        </>
      );
      break;
    case "GB":
      inner = (
        <>
          <rect width="21" height="15" fill="#012169" />
          <path d="M0 0L21 15M21 0L0 15" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M0 0L21 15M21 0L0 15" stroke="#C8102E" strokeWidth="1.2" />
          <path d="M10.5 0V15M0 7.5H21" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M10.5 0V15M0 7.5H21" stroke="#C8102E" strokeWidth="2.2" />
        </>
      );
      break;
    case "US":
      inner = (
        <>
          <rect width="21" height="15" fill="#FFFFFF" />
          <rect width="21" height="2.2" y="0" fill="#B22234" />
          <rect width="21" height="2.2" y="4.3" fill="#B22234" />
          <rect width="21" height="2.2" y="8.6" fill="#B22234" />
          <rect width="21" height="2.2" y="12.8" fill="#B22234" />
          <rect width="9.5" height="8" x="0" y="0" fill="#3C3B6E" />
        </>
      );
      break;
    case "CA":
      inner = (
        <>
          <rect width="5" height="15" x="0" fill="#D80621" />
          <rect width="11" height="15" x="5" fill="#FFFFFF" />
          <rect width="5" height="15" x="16" fill="#D80621" />
          <circle cx="10.5" cy="7.5" r="2.3" fill="#D80621" />
        </>
      );
      break;
    case "ES":
      inner = (
        <>
          <rect width="21" height="3.8" y="0" fill="#AA151B" />
          <rect width="21" height="7.4" y="3.8" fill="#F1BF00" />
          <rect width="21" height="3.8" y="11.2" fill="#AA151B" />
        </>
      );
      break;
    case "RO":
      inner = (
        <>
          <rect width="7" height="15" x="0" fill="#002B7F" />
          <rect width="7" height="15" x="7" fill="#FCD116" />
          <rect width="7" height="15" x="14" fill="#CE1126" />
        </>
      );
      break;
    case "TJ":
      inner = (
        <>
          <rect width="21" height="4.5" y="0" fill="#CC0000" />
          <rect width="21" height="6" y="4.5" fill="#FFFFFF" />
          <rect width="21" height="4.5" y="10.5" fill="#006600" />
          <circle cx="10.5" cy="7.5" r="1.4" fill="#F8C300" />
        </>
      );
      break;
    case "KH":
      inner = (
        <>
          <rect width="21" height="3.8" y="0" fill="#032EA1" />
          <rect width="21" height="7.4" y="3.8" fill="#E00025" />
          <rect width="21" height="3.8" y="11.2" fill="#032EA1" />
          <rect width="5" height="3" x="8" y="6" fill="#FFFFFF" />
        </>
      );
      break;
    case "OM":
      inner = (
        <>
          <rect width="21" height="5" y="0" fill="#FFFFFF" />
          <rect width="21" height="5" y="5" fill="#DB161B" />
          <rect width="21" height="5" y="10" fill="#008000" />
          <rect width="6" height="15" x="0" fill="#DB161B" />
        </>
      );
      break;
    case "TR":
      inner = (
        <>
          <rect width="21" height="15" fill="#E30A17" />
          <circle cx="8.5" cy="7.5" r="3.4" fill="#FFFFFF" />
          <circle cx="9.6" cy="7.5" r="2.7" fill="#E30A17" />
        </>
      );
      break;
    default:
      inner = null;
  }

  if (!inner) {
    if (!showGlobeFallback) return null;
    return (
      <span className="inline-flex items-center shrink-0 text-sky-700 align-middle" title={label} aria-label={label}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
        </svg>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center shrink-0" title={label}>
      <svg
        width={w}
        height={h}
        viewBox="0 0 21 15"
        className={cls}
        role="img"
        aria-label={label}
      >
        {inner}
      </svg>
    </span>
  );
}

export function AbroadBadge({
  geoKind,
  countryCode,
  compact = false,
}: {
  geoKind: "ru" | "cis" | "abroad_reloc" | "abroad_remote";
  countryCode?: string | null;
  compact?: boolean;
}) {
  if (geoKind === "ru") return null;
  const cc = (countryCode || "").trim().toUpperCase();
  const countryName = cc && cc !== "RU" ? getCountryLabel(cc) : "";

  if (geoKind === "cis") {
    const cisLabel = countryName || "СНГ";
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50/80 px-1.5 py-0.5 text-[11px] font-medium text-neutral-700"
        title={countryName ? `${countryName} · СНГ` : "Вакансия в СНГ"}
      >
        {cc && <CountryFlag code={cc} size="xs" showGlobeFallback={false} />}
        {(!compact || !cc) && <span>{cisLabel}</span>}
      </span>
    );
  }

  const isReloc = geoKind === "abroad_reloc";
  const label = countryName || (isReloc ? "Релокация" : "За рубежом");
  const tooltip = isReloc
    ? countryName
      ? `Работа за рубежом · ${countryName} (релокация / офис, подходит для РФ и СНГ)`
      : "Работа за рубежом с релокацией (подходит для РФ и СНГ)"
    : countryName
    ? `Международная удалёнка · ${countryName} (доступно для РФ и СНГ)`
    : "Работа за рубежом / международная удалёнка";

  return (
    <span
      className={
        isReloc
          ? "inline-flex items-center gap-1 rounded-md border border-sky-200/90 bg-sky-50/75 px-1.5 py-0.5 text-[11px] font-medium text-sky-900"
          : "inline-flex items-center gap-1 rounded-md border border-indigo-200/80 bg-indigo-50/65 px-1.5 py-0.5 text-[11px] font-medium text-indigo-900"
      }
      title={tooltip}
    >
      {isReloc ? (
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-sky-700"
          aria-hidden="true"
        >
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        </svg>
      ) : (
        <svg
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-indigo-700"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
        </svg>
      )}
      {cc && cc !== "RU" && <CountryFlag code={cc} size="xs" showGlobeFallback={false} />}
      <span>{label}</span>
    </span>
  );
}
