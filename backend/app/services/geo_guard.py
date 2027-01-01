"""Centralized 4-layer geographic exclusion guard for Ukraine (UA) jobs, domains, and currencies."""

import re
from urllib.parse import urlparse

UA_PLATFORMS = (
    "djinni.co",
    "dou.ua",
    "jobs.dou.ua",
    "work.ua",
    "robota.ua",
    "rabota.ua",
    "grc.ua",
    "jooble.ua",
    "happy-monday.ua",
    "happymonday.ua",
    "lobbyx.army",
    "thelobbyx.com",
)

# Cities & country markers (word-boundary safe: never matches 'Lua', 'dual', 'manual', 'Guard', etc.)
UA_GEO_RE = re.compile(
    r"(?:\b(?:украин\w*|україн\w*|ukraine|ukrainian|"
    r"киев\w*|київ\w*|kyiv|kiev|"
    r"львов\w*|львів\w*|lviv|"
    r"харьков\w*|харків\w*|kharkiv|kharkov|"
    r"одесс\w*|одес[аі]\b|odesa|odessa|"
    r"днепр(?:опетровск\w*|а|е|у)?|дніпро\w*|dnipro|dnepr|"
    r"запорожь\w*|запоріж\w*|zaporizhzhia|"
    r"винниц\w*|вінниц\w*|vinnytsia|"
    r"ивано-франковск\w*|івано-франківськ\w*|ivano-frankivsk|"
    r"ужгород\w*|uzhhorod|"
    r"полтав\w*|poltava|"
    r"черкасс\w*|черкас[иах]\b|cherkasy|"
    r"житомир\w*|zhytomyr|"
    r"тернопол\w*|тернопіл\w*|ternopil|"
    r"черновц\w*|чернівц\w*|chernivtsi|"
    r"ровно\b|рівне\w*|rivne|"
    r"луцк\w*|луцьк\w*|lutsk|"
    r"хмельницк\w*|хмельницьк\w*|khmelnytskyi|"
    r"николаев(?:е|у)?\s*\(\s*укр|mykolaiv)\b)",
    re.IGNORECASE,
)

# Explicit Ukrainian-language job posting vocabulary & UAH currency
UA_LANG_OR_CUR_RE = re.compile(
    r"(?:\b(?:вакансія|шукаємо|віддалено|розробник|пропонуємо|обов['’]язки|вимоги|співбесід\w*|зарплатня|грн|гривн\w*|uah)\b)",
    re.IGNORECASE,
)

# URL regex inside raw text (catches https://foo.com.ua/..., https://djinni.co/..., etc.)
UA_TEXT_URL_RE = re.compile(
    r"https?://(?:[a-z0-9-]+\.)*(?:ua(?=/|$|\?|#|:)|djinni\.co|thelobbyx\.com)",
    re.IGNORECASE,
)


def is_ukraine_url(url: str | None) -> bool:
    if not url:
        return False
    u = url.strip()
    if not u:
        return False
    low = u.lower()
    if any(p in low for p in UA_PLATFORMS):
        return True
    if "://" not in low and "." in low and not low.startswith("@"):
        low = "https://" + low
    try:
        host = (urlparse(low).hostname or "").lower().rstrip(".")
        if host.endswith(".ua") or host == "ua":
            return True
        if any(host == p or host.endswith("." + p) for p in UA_PLATFORMS):
            return True
    except Exception:
        pass
    return False


def is_ukraine_excluded(
    text: str = "",
    *,
    url: str | None = None,
    apply_url: str | None = None,
    location: str | None = None,
    currency: str | None = None,
    country_code: str | None = None,
) -> bool:
    if (country_code or "").strip().upper() == "UA":
        return True
    if (currency or "").strip().upper() in ("UAH", "ГРН"):
        return True
    if is_ukraine_url(url) or is_ukraine_url(apply_url):
        return True
    if location and (UA_GEO_RE.search(location) or UA_LANG_OR_CUR_RE.search(location)):
        return True
    if text:
        if UA_TEXT_URL_RE.search(text):
            return True
        if UA_LANG_OR_CUR_RE.search(text):
            return True
        if UA_GEO_RE.search(text):
            return True
    return False
