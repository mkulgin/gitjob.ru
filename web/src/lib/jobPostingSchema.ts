import type { Vacancy } from "@/lib/api";

const ISO_TO_COUNTRY_NAME: Record<string, string> = {
  RU: "Russia",
  BY: "Belarus",
  KZ: "Kazakhstan",
  UZ: "Uzbekistan",
  KG: "Kyrgyzstan",
  AM: "Armenia",
  GE: "Georgia",
  AZ: "Azerbaijan",
  TJ: "Tajikistan",
  MD: "Moldova",
  CY: "Cyprus",
  RS: "Serbia",
  ME: "Montenegro",
  AE: "United Arab Emirates",
  PT: "Portugal",
  ES: "Spain",
  DE: "Germany",
  NL: "Netherlands",
  PL: "Poland",
  GB: "United Kingdom",
  US: "United States",
  TR: "Turkey",
  KH: "Cambodia",
  TH: "Thailand",
  VN: "Vietnam",
  ID: "Indonesia",
  IL: "Israel",
  SG: "Singapore",
};

const COUNTRY_FALLBACK_LOCALITY: Record<string, { locality: string; region?: string }> = {
  RU: { locality: "Москва", region: "Москва" },
  BY: { locality: "Минск", region: "Минск" },
  KZ: { locality: "Алматы", region: "Алматы" },
  UZ: { locality: "Ташкент", region: "Ташкент" },
  KG: { locality: "Бишкек", region: "Бишкек" },
  AM: { locality: "Ереван", region: "Ереван" },
  GE: { locality: "Тбилиси", region: "Тбилиси" },
  AZ: { locality: "Баку", region: "Баку" },
  TJ: { locality: "Душанбе", region: "Душанбе" },
  MD: { locality: "Кишинёв", region: "Кишинёв" },
  CY: { locality: "Лимасол", region: "Limassol" },
  RS: { locality: "Белград", region: "Belgrade" },
  ME: { locality: "Подгорица", region: "Podgorica" },
  AE: { locality: "Дубай", region: "Dubai" },
  PT: { locality: "Лиссабон", region: "Lisbon" },
  ES: { locality: "Мадрид", region: "Madrid" },
  DE: { locality: "Берлин", region: "Berlin" },
  NL: { locality: "Амстердам", region: "North Holland" },
  PL: { locality: "Варшава", region: "Masovian" },
  GB: { locality: "Лондон", region: "London" },
  US: { locality: "Нью-Йорк", region: "NY" },
  TR: { locality: "Стамбул", region: "Istanbul" },
  KH: { locality: "Пномпень" },
  TH: { locality: "Бангкок" },
  VN: { locality: "Хошимин" },
  ID: { locality: "Джакарта" },
  IL: { locality: "Тель-Авив", region: "Tel Aviv" },
  SG: { locality: "Сингапур", region: "Singapore" },
};

const TEXT_CITY_PATTERNS: [RegExp, string][] = [
  [/\bмоскв[аеуы]/i, "москва"],
  [/\bсанкт-петербург[аеу]?\b|\bпетербург[аеу]?\b|\bспб\b/i, "санкт-петербург"],
  [/\bекатеринбург[аеу]?\b/i, "екатеринбург"],
  [/\bновосибирск[аеу]?\b/i, "новосибирск"],
  [/\bказан[ьи]\b/i, "казань"],
  [/\bиннополис[аеу]?\b/i, "иннополис"],
  [/\bнижн\w+\s+новгород[аеу]?\b/i, "нижний новгород"],
  [/\bсамар[аеу]\b/i, "самара"],
  [/\bростов[аеу]?-на-дону\b/i, "ростов-на-дону"],
  [/\bкраснодар[аеу]?\b/i, "краснодар"],
  [/\bминск[аеу]?\b/i, "минск"],
  [/\bалматы\b|\bалма-ат[аеу]\b/i, "алматы"],
  [/\bастан[аеу]\b/i, "астана"],
  [/\bташкент[аеу]?\b/i, "ташкент"],
  [/\bереван[аеу]?\b/i, "ереван"],
  [/\bтбилиси\b/i, "тбилиси"],
  [/\bлимасс?ол[аеу]?\b/i, "лимасол"],
  [/\bбелград[аеу]?\b/i, "белград"],
  [/\bдуба[йея]\b/i, "дубай"],
];

const COUNTRY_TOKEN_TO_ISO: Record<string, string> = {
  "россия": "RU",
  "рф": "RU",
  "russia": "RU",
  "беларусь": "BY",
  "рб": "BY",
  "белоруссия": "BY",
  "belarus": "BY",
  "казахстан": "KZ",
  "рк": "KZ",
  "kazakhstan": "KZ",
  "узбекистан": "UZ",
  "uzbekistan": "UZ",
  "кыргызстан": "KG",
  "киргизия": "KG",
  "kyrgyzstan": "KG",
  "армения": "AM",
  "armenia": "AM",
  "грузия": "GE",
  "georgia": "GE",
  "азербайджан": "AZ",
  "таджикистан": "TJ",
  "кипр": "CY",
  "cyprus": "CY",
  "сербия": "RS",
  "serbia": "RS",
  "черногория": "ME",
  "оаэ": "AE",
  "uae": "AE",
  "португалия": "PT",
  "portugal": "PT",
  "испания": "ES",
  "spain": "ES",
  "германия": "DE",
  "germany": "DE",
  "нидерланды": "NL",
  "польша": "PL",
  "турция": "TR",
  "камбоджа": "KH",
  "таиланд": "TH",
  "вьетнам": "VN",
  "израиль": "IL",
};

const CITY_INFO: Record<string, { region: string; country: string; canonical?: string }> = {
  "москва": { region: "Москва", country: "RU", canonical: "Москва" },
  "зеленоград": { region: "Москва", country: "RU", canonical: "Зеленоград" },
  "санкт-петербург": { region: "Санкт-Петербург", country: "RU", canonical: "Санкт-Петербург" },
  "спб": { region: "Санкт-Петербург", country: "RU", canonical: "Санкт-Петербург" },
  "екатеринбург": { region: "Свердловская область", country: "RU", canonical: "Екатеринбург" },
  "новосибирск": { region: "Новосибирская область", country: "RU", canonical: "Новосибирск" },
  "казань": { region: "Республика Татарстан", country: "RU", canonical: "Казань" },
  "иннополис": { region: "Республика Татарстан", country: "RU", canonical: "Иннополис" },
  "нижний новгород": { region: "Нижегородская область", country: "RU", canonical: "Нижний Новгород" },
  "самара": { region: "Самарская область", country: "RU", canonical: "Самара" },
  "тольятти": { region: "Самарская область", country: "RU", canonical: "Тольятти" },
  "ростов-на-дону": { region: "Ростовская область", country: "RU", canonical: "Ростов-на-Дону" },
  "таганрог": { region: "Ростовская область", country: "RU", canonical: "Таганрог" },
  "уфа": { region: "Республика Башкортостан", country: "RU", canonical: "Уфа" },
  "красноярск": { region: "Красноярский край", country: "RU", canonical: "Красноярск" },
  "пермь": { region: "Пермский край", country: "RU", canonical: "Пермь" },
  "воронеж": { region: "Воронежская область", country: "RU", canonical: "Воронеж" },
  "волгоград": { region: "Волгоградская область", country: "RU", canonical: "Волгоград" },
  "краснодар": { region: "Краснодарский край", country: "RU", canonical: "Краснодар" },
  "сочи": { region: "Краснодарский край", country: "RU", canonical: "Сочи" },
  "челябинск": { region: "Челябинская область", country: "RU", canonical: "Челябинск" },
  "омск": { region: "Омская область", country: "RU", canonical: "Омск" },
  "томск": { region: "Томская область", country: "RU", canonical: "Томск" },
  "тюмень": { region: "Тюменская область", country: "RU", canonical: "Тюмень" },
  "саратов": { region: "Саратовская область", country: "RU", canonical: "Саратов" },
  "ижевск": { region: "Удмуртская Республика", country: "RU", canonical: "Ижевск" },
  "барнаул": { region: "Алтайский край", country: "RU", canonical: "Барнаул" },
  "ульяновск": { region: "Ульяновская область", country: "RU", canonical: "Ульяновск" },
  "иркутск": { region: "Иркутская область", country: "RU", canonical: "Иркутск" },
  "хабаровск": { region: "Хабаровский край", country: "RU", canonical: "Хабаровск" },
  "владивосток": { region: "Приморский край", country: "RU", canonical: "Владивосток" },
  "ярославль": { region: "Ярославская область", country: "RU", canonical: "Ярославль" },
  "рязань": { region: "Рязанская область", country: "RU", canonical: "Рязань" },
  "пенза": { region: "Пензенская область", country: "RU", canonical: "Пенза" },
  "тула": { region: "Тульская область", country: "RU", canonical: "Тула" },
  "тверь": { region: "Тверская область", country: "RU", canonical: "Тверь" },
  "калининград": { region: "Калининградская область", country: "RU", canonical: "Калининград" },
  "липецк": { region: "Липецкая область", country: "RU", canonical: "Липецк" },
  "елец": { region: "Липецкая область", country: "RU", canonical: "Елец" },
  "домодедово": { region: "Московская область", country: "RU", canonical: "Домодедово" },
  "химки": { region: "Московская область", country: "RU", canonical: "Химки" },
  "мытищи": { region: "Московская область", country: "RU", canonical: "Мытищи" },
  "королёв": { region: "Московская область", country: "RU", canonical: "Королёв" },
  "королев": { region: "Московская область", country: "RU", canonical: "Королёв" },
  "одинцово": { region: "Московская область", country: "RU", canonical: "Одинцово" },
  "подольск": { region: "Московская область", country: "RU", canonical: "Подольск" },
  "минск": { region: "Минск", country: "BY", canonical: "Минск" },
  "брест": { region: "Брестская область", country: "BY", canonical: "Брест" },
  "гродно": { region: "Гродненская область", country: "BY", canonical: "Гродно" },
  "гомель": { region: "Гомельская область", country: "BY", canonical: "Гомель" },
  "алматы": { region: "Алматы", country: "KZ", canonical: "Алматы" },
  "астана": { region: "Астана", country: "KZ", canonical: "Астана" },
  "ташкент": { region: "Ташкент", country: "UZ", canonical: "Ташкент" },
  "бишкек": { region: "Бишкек", country: "KG", canonical: "Бишкек" },
  "ереван": { region: "Ереван", country: "AM", canonical: "Ереван" },
  "тбилиси": { region: "Тбилиси", country: "GE", canonical: "Тбилиси" },
  "батуми": { region: "Аджария", country: "GE", canonical: "Батуми" },
  "лимассол": { region: "Limassol", country: "CY", canonical: "Limassol" },
  "лимасол": { region: "Limassol", country: "CY", canonical: "Limassol" },
  "limassol": { region: "Limassol", country: "CY", canonical: "Limassol" },
  "никосия": { region: "Nicosia", country: "CY", canonical: "Nicosia" },
  "пафос": { region: "Paphos", country: "CY", canonical: "Paphos" },
  "белград": { region: "Belgrade", country: "RS", canonical: "Belgrade" },
  "нови-сад": { region: "Vojvodina", country: "RS", canonical: "Novi Sad" },
  "дубай": { region: "Dubai", country: "AE", canonical: "Dubai" },
  "dubai": { region: "Dubai", country: "AE", canonical: "Dubai" },
  "лиссабон": { region: "Lisbon", country: "PT", canonical: "Lisbon" },
};

const REMOTE_TOKENS = new Set([
  "удалённо",
  "удаленно",
  "удаленка",
  "удалёнка",
  "remote",
  "worldwide",
  "любая точка мира",
  "весь мир",
  "мир",
  "везде",
]);

const BROAD_REGION_TOKENS = new Set([
  "снг",
  "cis",
  "европа",
  "europe",
  "eu",
  "мир",
  "весь мир",
  "любая точка мира",
  "worldwide",
]);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDescriptionHtml(summary: string, details: string): string {
  const blocks: string[] = [];
  if (summary && summary.trim()) {
    blocks.push(`<p>${escapeHtml(summary.trim())}</p>`);
  }
  if (details && details.trim()) {
    const paragraphs = details
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    for (const p of paragraphs) {
      const lines = p
        .split(/\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const isBulletList = lines.length >= 2 && lines.every((l) => /^[·•\-*]/.test(l));
      if (isBulletList) {
        const items = lines
          .map((l) => `<li>${escapeHtml(l.replace(/^[·•\-*]\s*/, ""))}</li>`)
          .join("");
        blocks.push(`<ul>${items}</ul>`);
      } else {
        blocks.push(`<p>${lines.map(escapeHtml).join("<br />")}</p>`);
      }
    }
  }
  return blocks.join("") || `<p>${escapeHtml(summary || "IT-вакансия")}</p>`;
}

function parseRemoteCountries(v: Vacancy): { "@type": "Country"; name: string }[] {
  const countries: string[] = [];
  const addIso = (iso: string | null | undefined) => {
    if (!iso) return;
    const up = iso.trim().toUpperCase();
    const name = ISO_TO_COUNTRY_NAME[up];
    if (name && !countries.includes(name)) {
      countries.push(name);
    }
  };

  addIso(v.country_code);

  const loc = (v.location || "").trim();
  if (loc) {
    const tokens = loc
      .split(/[,;/]+|\s+и\s+|\s+или\s+/i)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    for (const tok of tokens) {
      if (COUNTRY_TOKEN_TO_ISO[tok]) {
        addIso(COUNTRY_TOKEN_TO_ISO[tok]);
      } else if (CITY_INFO[tok]) {
        addIso(CITY_INFO[tok].country);
      } else if (BROAD_REGION_TOKENS.has(tok)) {
        addIso("RU");
        addIso("BY");
        addIso("KZ");
      }
    }
  }

  if (countries.length === 0) {
    countries.push("Russia");
  }
  return countries.map((name) => ({ "@type": "Country", name }));
}

interface ParsedPlace {
  locality?: string;
  region?: string;
  country: string;
  streetAddress?: string;
  postalCode?: string;
}

function parsePhysicalPlaces(v: Vacancy): ParsedPlace[] {
  let defaultCountry = (v.country_code || "").trim().toUpperCase();
  if (!ISO_TO_COUNTRY_NAME[defaultCountry]) {
    defaultCountry = "";
  }

  const loc = (v.location || "").trim();
  const cities: { locality: string; region?: string; country?: string }[] = [];

  if (loc) {
    const parts = loc
      .split(/[,;/]+|\s+или\s+/i)
      .map((p) => p.replace(/^г\.\s*/i, "").trim())
      .filter(Boolean);

    for (const part of parts) {
      const low = part.toLowerCase();
      if (REMOTE_TOKENS.has(low) || BROAD_REGION_TOKENS.has(low)) {
        continue;
      }
      if (COUNTRY_TOKEN_TO_ISO[low]) {
        if (!defaultCountry) defaultCountry = COUNTRY_TOKEN_TO_ISO[low];
        continue;
      }
      const known = CITY_INFO[low];
      if (known) {
        if (!defaultCountry) defaultCountry = known.country;
        const locName = known.canonical || part;
        if (!cities.some((c) => c.locality.toLowerCase() === locName.toLowerCase())) {
          cities.push({ locality: locName, region: known.region, country: known.country });
        }
      } else if (part.length >= 2 && !/^\d+$/.test(part)) {
        cities.push({ locality: part });
      }
    }
  }

  const finalCountry = defaultCountry || "RU";

  // Fallback 1: employer FNS / site office city when post omitted city
  if (cities.length === 0 && v.company_city && finalCountry === "RU") {
    const cClean = v.company_city.replace(/^г\.?\s*/i, "").trim();
    const known = CITY_INFO[cClean.toLowerCase()];
    if (known) {
      cities.push({ locality: known.canonical || cClean, region: known.region, country: "RU" });
    } else if (cClean) {
      cities.push({ locality: cClean, country: "RU" });
    }
  }

  // Extract optional postalCode & streetAddress when office_address is explicitly known
  let streetAddr: string | undefined;
  let postal: string | undefined;
  if (v.office_address && v.office_address.trim()) {
    let rawAddr = v.office_address.trim();
    const zipMatch = rawAddr.match(/^(\d{6})\s*,\s*(.+)$/);
    if (zipMatch) {
      postal = zipMatch[1];
      rawAddr = zipMatch[2].trim();
    }
    streetAddr = rawAddr;
  }

  // Fallback 2: extract known city from office_address or vacancy text
  if (cities.length === 0) {
    const textHaystack = [v.office_address, v.task_summary, v.details].filter(Boolean).join(" ");
    if (textHaystack) {
      for (const [rx, cityKey] of TEXT_CITY_PATTERNS) {
        if (rx.test(textHaystack)) {
          const known = CITY_INFO[cityKey];
          if (known) {
            cities.push({ locality: known.canonical || cityKey, region: known.region, country: known.country });
          } else {
            cities.push({ locality: cityKey, country: finalCountry });
          }
          break;
        }
      }
    }
  }

  // Fallback 3: guarantee addressLocality for Google JobPosting structured data compliance
  if (cities.length === 0) {
    const fb = COUNTRY_FALLBACK_LOCALITY[finalCountry];
    return [
      {
        locality: fb?.locality || ISO_TO_COUNTRY_NAME[finalCountry] || "Москва",
        ...(fb?.region ? { region: fb.region } : {}),
        country: finalCountry,
        ...(streetAddr ? { streetAddress: streetAddr } : {}),
        ...(postal ? { postalCode: postal } : {}),
      },
    ];
  }

  return cities.map((c, idx) => ({
    locality: c.locality,
    region: c.region,
    country: c.country || finalCountry,
    ...(idx === 0 && streetAddr ? { streetAddress: streetAddr } : {}),
    ...(idx === 0 && postal ? { postalCode: postal } : {}),
  }));
}

export function buildJobPostingJsonLd(v: Vacancy): Record<string, unknown> {
  const lowLoc = (v.location || "").trim().toLowerCase();
  const isRemote =
    v.work_format === "remote" ||
    (v.work_format === "unknown" && Boolean(lowLoc) && REMOTE_TOKENS.has(lowLoc));

  const ctSet = new Set(v.contract_types || []);
  const empTypes = new Set<string>();
  if (ctSet.has("internship") || v.grade === "intern") empTypes.add("INTERN");
  if (ctSet.has("gph") || ctSet.has("ip") || ctSet.has("self_employed") || ctSet.has("b2b") || v.employment_type === "freelance") {
    empTypes.add("CONTRACTOR");
  }
  if (ctSet.has("tk_rf") || v.employment_type === "fulltime") empTypes.add("FULL_TIME");
  if (v.employment_type === "parttime") empTypes.add("PART_TIME");
  if (empTypes.size === 0) empTypes.add("FULL_TIME");
  const empList = Array.from(empTypes);
  const employmentType = empList.length === 1 ? empList[0] : empList;

  const hiringOrg: Record<string, unknown> = {
    "@type": "Organization",
    name: v.company || "Прямой работодатель",
  };
  if (v.company_website) {
    hiringOrg.sameAs = v.company_website;
  }

  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    identifier: {
      "@type": "PropertyValue",
      name: v.company || "gitjob.ru",
      value: String(v.id),
    },
    title: v.title,
    description: formatDescriptionHtml(v.task_summary, v.details),
    datePosted: v.published_at,
    validThrough: new Date(new Date(v.published_at).getTime() + 30 * 86400000).toISOString(),
    employmentType,
    hiringOrganization: hiringOrg,
  };

  if (isRemote) {
    const reqCountries = parseRemoteCountries(v);
    ld.jobLocationType = "TELECOMMUTE";
    ld.applicantLocationRequirements = reqCountries.length === 1 ? reqCountries[0] : reqCountries;
  } else {
    const places = parsePhysicalPlaces(v).map((p) => ({
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...(p.streetAddress ? { streetAddress: p.streetAddress } : {}),
        ...(p.locality ? { addressLocality: p.locality } : {}),
        ...(p.region ? { addressRegion: p.region } : {}),
        ...(p.postalCode ? { postalCode: p.postalCode } : {}),
        addressCountry: p.country,
      },
    }));
    ld.jobLocation = places.length === 1 ? places[0] : places;
  }

  const hasFrom = typeof v.salary_from === "number" && v.salary_from > 0;
  const hasTo = typeof v.salary_to === "number" && v.salary_to > 0;
  if (v.salary_currency && (hasFrom || hasTo)) {
    const quant: Record<string, unknown> = {
      "@type": "QuantitativeValue",
      unitText: "MONTH",
    };
    if (hasFrom && hasTo) {
      const lo = Math.min(v.salary_from!, v.salary_to!);
      const hi = Math.max(v.salary_from!, v.salary_to!);
      if (lo === hi) {
        quant.value = lo;
      } else {
        quant.minValue = lo;
        quant.maxValue = hi;
      }
    } else if (hasFrom) {
      quant.value = v.salary_from;
    } else if (hasTo) {
      quant.value = v.salary_to;
    }
    ld.baseSalary = {
      "@type": "MonetaryAmount",
      currency: v.salary_currency,
      value: quant,
    };
  }

  return ld;
}
