from __future__ import annotations

from typing import Literal
from sqlalchemy import case

CurrencyCode = Literal[
    "RUB", "USD", "EUR",
    "KZT", "BYN", "UZS", "AMD", "GEL", "KGS", "AZN",
    "AED", "RSD", "GBP", "PLN", "TRY",
]

SUPPORTED_CURRENCIES: tuple[str, ...] = (
    "RUB", "USD", "EUR",
    "KZT", "BYN", "UZS", "AMD", "GEL", "KGS", "AZN",
    "AED", "RSD", "GBP", "PLN", "TRY",
)

# Approximate RUB rates for salary sorting, min_salary filter & RUB hints
CURRENCY_TO_RUB: dict[str, float] = {
    "RUB": 1.0,
    "USD": 95.0,
    "EUR": 103.0,
    "KZT": 0.185,
    "BYN": 28.5,
    "UZS": 0.0075,
    "AMD": 0.24,
    "GEL": 34.0,
    "KGS": 1.08,
    "AZN": 55.0,
    "AED": 25.5,
    "RSD": 0.88,
    "GBP": 120.0,
    "PLN": 24.0,
    "TRY": 2.6,
}

CURRENCY_SYMBOLS: dict[str, str] = {
    "RUB": "₽",
    "USD": "$",
    "EUR": "€",
    "KZT": "₸",
    "BYN": "BYN",
    "UZS": "сум",
    "AMD": "֏",
    "GEL": "₾",
    "KGS": "сом",
    "AZN": "₼",
    "AED": "AED",
    "RSD": "RSD",
    "GBP": "£",
    "PLN": "zł",
    "TRY": "₺",
}

_ALIASES: dict[str, str] = {
    "RUR": "RUB",
    "РУБ": "RUB",
    "РУБ.": "RUB",
    "₽": "RUB",
    "$": "USD",
    "USDT": "USD",
    "€": "EUR",
    "₸": "KZT",
    "ТГ": "KZT",
    "ТЕНГЕ": "KZT",
    "BYR": "BYN",
    "BR": "BYN",
    "БЕЛ.РУБ": "BYN",
    "СУМ": "UZS",
    "СЎМ": "UZS",
    "֏": "AMD",
    "ДРАМ": "AMD",
    "₾": "GEL",
    "ЛАРИ": "GEL",
    "СОМ": "KGS",
    "₼": "AZN",
    "МАНАТ": "AZN",
    "£": "GBP",
    "ZŁ": "PLN",
    "₺": "TRY",
}


def normalize_currency(value: str | None) -> str | None:
    if value is None:
        return None
    s = str(value).strip().upper()
    if not s or s in ("NULL", "NONE", "-"):
        return None
    if s in CURRENCY_TO_RUB:
        return s
    mapped = _ALIASES.get(s)
    if mapped and mapped in CURRENCY_TO_RUB:
        return mapped
    return None


def currency_symbol(code: str | None) -> str:
    if not code:
        return ""
    c = code.upper()
    return CURRENCY_SYMBOLS.get(c, c)


def to_rub(amount: int | float | None, code: str | None) -> int:
    if not amount:
        return 0
    c = (code or "RUB").upper()
    rate = CURRENCY_TO_RUB.get(c, 1.0)
    return int(round(float(amount) * rate))


def sql_rub_multiplier(col):
    return case(*[(col == k, v) for k, v in CURRENCY_TO_RUB.items()], else_=1.0)
