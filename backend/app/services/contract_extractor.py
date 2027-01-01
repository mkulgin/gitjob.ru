"""Deterministic extractor and validator for employment contract types.

Canonical codes:
  - tk_rf         : ТК РФ (трудовой договор в РФ, официальное оформление в штат РФ)
  - gph           : ГПХ (договор ГПХ / ГПД, гражданско-правовой договор)
  - ip            : ИП (оформление или оплата через ИП)
  - self_employed : Самозанятый (СЗ / НПД)
  - b2b           : B2B / Зарубежный контракт (B2B-контракт, EOR, Deel, иностранное юрлицо)
  - internship    : Стажировка (стажёр, intern / internship)
"""
from __future__ import annotations

import re
from typing import Iterable

VALID_CONTRACT_TYPES: tuple[str, ...] = (
    "tk_rf",
    "gph",
    "ip",
    "self_employed",
    "b2b",
    "internship",
)
VALID_CONTRACT_SET: frozenset[str] = frozenset(VALID_CONTRACT_TYPES)

CONTRACT_LABELS_RU: dict[str, str] = {
    "tk_rf": "ТК РФ",
    "gph": "ГПХ",
    "ip": "ИП",
    "self_employed": "Самозанятый",
    "b2b": "B2B / Зарубежный",
    "internship": "Стажировка",
}

# Explicit negation of ТК РФ (must prevent tk_rf false positives)
_NO_TK_RE = re.compile(
    r"(?:вне|без|не\s+по|помимо)\s+тк(?:\s*рф)?\b|без\s+оформлени[яе]\s+(?:в\s+штат|по\s+тк)|не\s+в\s+штат",
    re.I,
)

# Explicit ТК РФ / Russian labor contract signals
_TK_RF_EXPLICIT_RE = re.compile(
    r"(?:"
    r"\bтк\s*рф\b|"
    r"\bпо\s+тк(?:\s+рф)?(?=\s|[,.;:!?)/]|$)|"
    r"оформлени[ея]\s+(?:по\s+)?тк\b|"
    r"трудово(?:й|му|го|м)\s+договор(?:у|а|ом)?\s+(?:в\s+рф|по\s+тк|рф)|"
    r"официальн(?:ое|ого|ому|ым)\s+(?:трудоустройств|оформлени)\w*\s*(?:по\s+тк|в\s+штат|с\s+первого\s+дня)?|"
    r"бел(?:ая|ую|ой)\s+(?:зарплат|зп)\w*|"
    r"трудов(?:ая|ой|ую)\s+книжк\w*|"
    r"в\s+штат\s+(?:по\s+тк|компании\s+в\s+рф)"
    r")",
    re.I,
)

# Broader labor-contract signal (only used when not clearly foreign/non-RU)
_TK_RF_LABOR_RE = re.compile(
    r"(?:трудово(?:й|му|го)\s+договор|официальн(?:ая|ую|ой)\s+(?:зарплат|зп)|постоянн(?:ая|ую)\s+занятость\s+в\s+штат|занятость:\s*полная,\s*в\s+штат|оформление\s+в\s+штат|штатн(?:ое|ый)\s+оформлен)",
    re.I,
)

# Foreign labor contract guard (so "трудовой договор в ЕС" is not labeled tk_rf)
_FOREIGN_LABOR_RE = re.compile(
    r"трудово\w+\s+договор\w*\s+(?:в\s+ес|в\s+европ|в\s+польш|на\s+кипр|в\s+серби|в\s+оаэ|в\s+сша|в\s+германи|в\s+нидерланд|по\s+законодательству\s+(?:ес|кипр|польш|рб|рк|узбекистан|казахстан|беларус))",
    re.I,
)

# Direct RU employer career site staff signal
_RU_DIRECT_STAFF_RE = re.compile(
    r"(?:в\s+штат\w*|официальн\w*\s+(?:зарплат|зп|доход|трудоустройств|оформлени|занятост)|дмс\b|оплачиваем\w*\s+отпуск|аккредитованн\w*\s+(?:it|ит)[-\s]компан|постоянн\w*\s+(?:контракт|трудов)|льготн\w*\s+ипотек|соцпакет|больничн\w*)",
    re.I,
)

# ГПХ / ГПД
_GPH_RE = re.compile(
    r"(?:\bгпх\b|\bгпд\b|договор\w*\s+гпх|гражданско[-\s]правов\w*\s+договор)",
    re.I,
)

# ИП (in contract/payment context so we do not match random abbreviations)
_IP_RE = re.compile(
    r"(?:"
    r"(?:по|через|как|на|оформлени\w*|сотрудничеств\w*|работ\w*|договор\w*|оплат\w*|выплат\w*|контракт\w*|рассматриваем|возможн\w*)\s+(?:с\s+|по\s+|через\s+|на\s+)?ип\b|"
    r"\bип\s*[/,|]\s*(?:сз|самозанят\w*|гпх|гпд|ооо|тк|b2b)|"
    r"\b(?:сз|самозанят\w*|гпх|гпд|тк(?:\s*рф)?|b2b)\s*[/,|]\s*ип\b|"
    r"\bип\s+(?:или|и)\s+(?:сз|самозанят\w*|гпх|ооо|тк)|"
    r"\b(?:сз|самозанят\w*|гпх|тк(?:\s*рф)?)\s+(?:или|и)\s+ип\b|"
    r"индивидуальн(?:ый|ого|ому|ым)\s+предпринимател\w*"
    r")",
    re.I,
)

# Самозанятый / СЗ / НПД
_SELF_EMPLOYED_RE = re.compile(
    r"(?:"
    r"самозанят\w*|"
    r"\bнпд\b|"
    r"(?:по|через|как|на|оформлени\w*|оплат\w*|выплат\w*|договор\w*)\s+сз\b|"
    r"\bсз\s*[/,|]\s*(?:ип|гпх|гпд|тк)|"
    r"\b(?:ип|гпх|гпд|тк(?:\s*рф)?)\s*[/,|]\s*сз\b|"
    r"\bип\s+(?:или|и)\s+сз\b|"
    r"\bсз\s+(?:или|и)\s+ип\b"
    r")",
    re.I,
)

# B2B / Foreign contract (STRICTLY contract context - never B2B product/sales/marketing, never crypto!)
_B2B_RE = re.compile(
    r"(?:"
    r"\bb2b[-\s]+(?:контракт\w*|договор\w*|оформлени\w*|сотрудничеств\w*|формат\w*|занятост\w*|contract\w*)|"
    r"(?:контракт\w*|договор\w*|оформлени\w*|сотрудничеств\w*|работ\w*|формат\w*|оплат\w*|выплат\w*|по|на|через)\s+b2b\b|"
    r"\bb2b\s*[/,|]\s*(?:ип|гпх|сз|contractor|eor|deel|тк)|"
    r"\b(?:ип|гпх|сз|contractor|eor|deel)\s*[/,|]\s*b2b\b|"
    r"\b(?:eor|deel|remote\.com|oyster\s*hr|papaya\s*global)\b|"
    r"(?:зарубежн\w*|иностранн\w*|международн\w*|валютн\w*)\s+(?:контракт\w*|юрлиц\w*|компани\w*\s+по\s+контракт)|"
    r"контракт\w*\s+с\s+(?:зарубежн\w*|иностранн\w*)|"
    r"оформлени\w*\s+(?:в\s+)?(?:зарубежн\w*|иностранн\w*)\s+(?:юрлиц\w*|компан\w*|штат)|"
    r"(?<!смарт-)(?<!smart\s)\bcontractor\s+(?:agreement|role|position|basis|contract)\b|"
    r"(?:as\s+a|independent)\s+contractor\b"
    r")",
    re.I,
)

# Internship / Стажировка
_INTERNSHIP_RE = re.compile(
    r"(?:\bстажировк\w*|\bстаж[её]р\w*|\binternship\b|\bintern\b|\btrainee\b)",
    re.I,
)

DIRECT_SITE_KINDS = frozenset({"career_site", "custom_career", "custom_career_spa"})
NON_RU_COUNTRIES = frozenset({"BY", "KZ", "UZ", "AM", "GE", "KG", "AZ", "CY", "PL", "RS", "AE", "NL", "DE", "GB", "US", "ES", "PT", "TR", "IL", "CA", "AU"})


def normalize_contract_types(values: Iterable[str] | None) -> list[str]:
    """Validate, deduplicate, and preserve canonical ordering."""
    if not values:
        return []
    seen = {str(v).strip().lower() for v in values if v}
    return [code for code in VALID_CONTRACT_TYPES if code in seen]


def extract_contract_types(
    text: str | None,
    *,
    title: str | None = None,
    grade: str | None = None,
    employment_type: str | None = None,
    country_code: str | None = None,
    source_kind: str | None = None,
) -> list[str]:
    """Extract contract types from vacancy text with strict false-positive guards."""
    body = text or ""
    head = title or ""
    full = f"{head}\n{body}"

    found: set[str] = set()

    has_no_tk = bool(_NO_TK_RE.search(full))
    has_foreign_labor = bool(_FOREIGN_LABOR_RE.search(full))
    cc = (country_code or "").strip().upper()

    # 1. ГПХ
    if _GPH_RE.search(full):
        found.add("gph")

    # 2. ИП
    if _IP_RE.search(full):
        found.add("ip")

    # 3. Самозанятый
    if _SELF_EMPLOYED_RE.search(full):
        found.add("self_employed")

    # 4. B2B / Зарубежный контракт
    if _B2B_RE.search(full):
        found.add("b2b")

    # 5. Стажировка
    if (grade or "").strip().lower() == "intern" or _INTERNSHIP_RE.search(head) or _INTERNSHIP_RE.search(body):
        # Avoid matching "опыт менторства стажёров" when title is Senior/Lead
        if (grade or "").strip().lower() == "intern" or _INTERNSHIP_RE.search(head):
            found.add("internship")
        elif not re.search(r"(?:ментор\w*|обучени\w*|наставнич\w*|курирова\w*)\s+стаж[её]р", body, re.I):
            if (grade or "").strip().lower() not in ("senior", "lead"):
                found.add("internship")

    # 6. ТК РФ
    if not has_no_tk and not has_foreign_labor and cc not in NON_RU_COUNTRIES:
        if _TK_RF_EXPLICIT_RE.search(full):
            found.add("tk_rf")
        elif _TK_RF_LABOR_RE.search(full):
            found.add("tk_rf")
        elif (
            cc == "RU"
            and (employment_type or "fulltime") == "fulltime"
            and not (found & {"gph", "ip", "self_employed", "b2b"})
            and (
                _RU_DIRECT_STAFF_RE.search(full)
                or (source_kind in DIRECT_SITE_KINDS and not head.lower().startswith(("стаж", "intern")))
            )
        ):
            found.add("tk_rf")

    return [code for code in VALID_CONTRACT_TYPES if code in found]
