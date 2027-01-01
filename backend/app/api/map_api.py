"""Live Russia IT Vacancy Map API (/api/map) with 45s in-memory cache."""

from __future__ import annotations

import math
import re
import time
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from statistics import median
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.currency import to_rub
from app.db import get_session
from app.models import Vacancy

router = APIRouter()

# Canonical Russian cities with exact (lat, lon) and alias patterns
RU_CITIES: dict[str, tuple[float, float, tuple[str, ...]]] = {
    "Москва": (55.7558, 37.6173, ("москва", "moscow", "мск", "зеленоград", "химки", "мытищи", "королев", "королёв", "одинцово", "красногорск", "подольск", "балашиха", "люберцы", "сколково")),
    "Санкт-Петербург": (59.9343, 30.3351, ("санкт-петербург", "спб", "петербург", "питер", "saint petersburg", "st. petersburg", "st petersburg")),
    "Новосибирск": (55.0084, 82.9357, ("новосибирск", "novosibirsk", "нск", "академгородок")),
    "Екатеринбург": (56.8389, 60.6057, ("екатеринбург", "yekaterinburg", "ekaterinburg", "екб")),
    "Казань": (55.7961, 49.1064, ("казань", "kazan")),
    "Иннополис": (55.7520, 48.7446, ("иннополис", "innopolis")),
    "Нижний Новгород": (56.3269, 44.0059, ("нижний новгород", "nizhny novgorod", "н. новгород", "н.новгород")),
    "Краснодар": (45.0355, 38.9753, ("краснодар", "krasnodar")),
    "Самара": (53.1959, 50.1002, ("самара", "samara")),
    "Ростов-на-Дону": (47.2357, 39.7015, ("ростов-на-дону", "ростов на дону", "rostov-on-don")),
    "Уфа": (54.7388, 55.9721, ("уфа", "ufa")),
    "Красноярск": (56.0153, 92.8932, ("красноярск", "krasnoyarsk")),
    "Пермь": (58.0105, 56.2502, ("пермь", "perm")),
    "Воронеж": (51.6720, 39.1843, ("воронеж", "voronezh")),
    "Челябинск": (55.1644, 61.4368, ("челябинск", "chelyabinsk")),
    "Омск": (54.9885, 73.3242, ("омск", "omsk")),
    "Тюмень": (57.1522, 65.5272, ("тюмень", "tyumen")),
    "Томск": (56.4977, 84.9744, ("томск", "tomsk")),
    "Ижевск": (56.8619, 53.2324, ("ижевск", "izhevsk")),
    "Саратов": (51.5336, 46.0343, ("саратов", "saratov")),
    "Волгоград": (48.7080, 44.5133, ("волгоград", "volgograd")),
    "Владивосток": (43.1155, 131.8855, ("владивосток", "vladivostok")),
    "Хабаровск": (48.4827, 135.0838, ("хабаровск", "khabarovsk")),
    "Иркутск": (52.2869, 104.3050, ("иркутск", "irkutsk")),
    "Калининград": (54.7104, 20.4522, ("калининград", "kaliningrad")),
    "Сочи": (43.6028, 39.7342, ("сочи", "sochi", "сириус", "адлер")),
    "Ярославль": (57.6261, 39.8845, ("ярославль", "yaroslavl")),
    "Тула": (54.1931, 37.6173, ("тула", "tula")),
    "Рязань": (54.6269, 39.6916, ("рязань", "ryazan")),
    "Калуга": (54.5293, 36.2754, ("калуга", "kaluga", "обнинск")),
    "Тверь": (56.8587, 35.9176, ("тверь", "tver")),
    "Владимир": (56.1290, 40.4066, ("владимир", "vladimir")),
    "Иваново": (56.9994, 40.9728, ("иваново", "ivanovo")),
    "Кострома": (57.7679, 40.9269, ("кострома", "kostroma")),
    "Смоленск": (54.7818, 32.0401, ("смоленск", "smolensk")),
    "Брянск": (53.2436, 34.3634, ("брянск", "bryansk")),
    "Орёл": (52.9651, 36.0785, ("орёл", "орел", "orel")),
    "Курск": (51.7373, 36.1873, ("курск", "kursk")),
    "Белгород": (50.5957, 36.5872, ("белгород", "belgorod")),
    "Липецк": (52.6088, 39.5992, ("липецк", "lipetsk")),
    "Елец": (52.6239, 38.5018, ("елец", "yelets")),
    "Тамбов": (52.7212, 41.4523, ("тамбов", "tambov")),
    "Пенза": (53.1950, 45.0183, ("пенза", "penza")),
    "Ульяновск": (54.3142, 48.4031, ("ульяновск", "ulyanovsk")),
    "Тольятти": (53.5078, 49.4204, ("тольятти", "tolyatti")),
    "Чебоксары": (56.1463, 47.2511, ("чебоксары", "cheboksary")),
    "Йошкар-Ола": (56.6344, 47.8999, ("йошкар-ола", "йошкар ола")),
    "Саранск": (54.1874, 45.1839, ("саранск", "saransk")),
    "Киров": (58.6036, 49.6680, ("киров", "kirov")),
    "Набережные Челны": (55.7436, 52.3958, ("набережные челны", "челны")),
    "Оренбург": (51.7682, 55.0970, ("оренбург", "orenburg")),
    "Магнитогорск": (53.4071, 58.9791, ("магнитогорск",)),
    "Сургут": (61.2540, 73.3962, ("сургут", "surgut")),
    "Ханты-Мансийск": (61.0042, 69.0019, ("ханты-мансийск",)),
    "Новый Уренгой": (66.0845, 76.6809, ("новый уренгой",)),
    "Барнаул": (53.3548, 83.7698, ("барнаул", "barnaul")),
    "Кемерово": (55.3547, 86.0873, ("кемерово", "kemerovo")),
    "Новокузнецк": (53.7575, 87.1360, ("новокузнецк",)),
    "Улан-Удэ": (51.8348, 107.5845, ("улан-удэ", "улан удэ")),
    "Чита": (52.0336, 113.5010, ("чита", "chita")),
    "Благовещенск": (50.2906, 127.5272, ("благовещенск",)),
    "Якутск": (62.0397, 129.7422, ("якутск", "yakutsk")),
    "Южно-Сахалинск": (46.9591, 142.7380, ("южно-сахалинск", "сахалин")),
    "Петропавловск-Камчатский": (53.0245, 158.6435, ("петропавловск-камчатский", "камчатка")),
    "Магадан": (59.5612, 150.8301, ("магадан",)),
    "Мурманск": (68.9585, 33.0827, ("мурманск", "murmansk")),
    "Архангельск": (64.5399, 40.5158, ("архангельск", "arkhangelsk")),
    "Петрозаводск": (61.7850, 34.3469, ("петрозаводск", "petrozavodsk")),
    "Сыктывкар": (61.6688, 50.8364, ("сыктывкар",)),
    "Вологда": (59.2205, 39.8915, ("вологда", "vologda")),
    "Череповец": (59.1226, 37.9034, ("череповец",)),
    "Великий Новгород": (58.5229, 31.2698, ("великий новгород",)),
    "Псков": (57.8194, 28.3318, ("псков", "pskov")),
    "Ставрополь": (45.0445, 41.9690, ("ставрополь", "stavropol")),
    "Астрахань": (46.3479, 48.0336, ("астрахань", "astrakhan")),
    "Махачкала": (42.9831, 47.5047, ("махачкала",)),
    "Владикавказ": (43.0246, 44.6818, ("владикавказ",)),
    "Новороссийск": (44.7239, 37.7687, ("новороссийск",)),
    "Симферополь": (44.9521, 34.1024, ("симферополь", "крым")),
    "Севастополь": (44.6167, 33.5254, ("севастополь",)),
}

# Build fast alias -> canonical city lookup
_ALIAS_MAP: dict[str, str] = {}
for _cname, (_lat, _lon, _aliases) in RU_CITIES.items():
    _ALIAS_MAP[_cname.lower()] = _cname
    for _al in _aliases:
        _ALIAS_MAP[_al.lower()] = _cname

_SPLIT_RE = re.compile(r"[,;/|·]+")
_MAP_CACHE: dict[tuple, tuple[float, dict[str, Any]]] = {}
_CACHE_TTL_SEC = 45.0


def _match_ru_cities(location: str | None, geo_lat: float | None, geo_lon: float | None, country_code: str | None) -> list[str]:
    found: list[str] = []
    seen: set[str] = set()
    loc = (location or "").strip()
    if loc:
        for part in _SPLIT_RE.split(loc):
            p = re.sub(r"\(.*?\)", "", part).strip().lower()
            p = re.sub(r"^(?:г\.|город)\s+", "", p).strip()
            if not p:
                continue
            cname = _ALIAS_MAP.get(p)
            if not cname:
                # Substring check for longer city names
                for al, cn in _ALIAS_MAP.items():
                    if len(al) >= 5 and al in p:
                        cname = cn
                        break
            if cname and cname not in seen:
                seen.add(cname)
                found.append(cname)
                if len(found) >= 3:
                    break
    if found:
        return found

    # Fallback: nearest Russian city by geo_lat/geo_lon (within ~90 km)
    if geo_lat is not None and geo_lon is not None and (country_code in (None, "", "RU")):
        best_c = None
        best_d = 999.0
        for cname, (clat, clon, _) in RU_CITIES.items():
            d = math.hypot(geo_lat - clat, (geo_lon - clon) * math.cos(math.radians(clat)))
            if d < best_d:
                best_d = d
                best_c = cname
        if best_c and best_d <= 1.0:  # ~110 km
            return [best_c]
    return []


def _serialize_card(v: Vacancy, city: str) -> dict[str, Any]:
    lat, lon = RU_CITIES[city][0], RU_CITIES[city][1]
    is_site = bool(v.source_url and not v.source_url.startswith("https://t.me/"))
    return {
        "id": v.id,
        "title": v.title,
        "company": v.company,
        "city": city,
        "lat": lat,
        "lon": lon,
        "salary_from": v.salary_from,
        "salary_to": v.salary_to,
        "salary_currency": v.salary_currency,
        "work_format": v.work_format,
        "role_category": v.role_category,
        "published_at": v.published_at.isoformat() if v.published_at else None,
        "source_kind": "career_site" if is_site else "telegram",
    }


@router.get("/api/map")
async def get_russia_map(
    role: str = Query(default="", max_length=40),
    with_salary: bool = Query(default=False),
    hours: int = Query(default=0, ge=0, le=720),
    session: AsyncSession = Depends(get_session),
):
    cache_key = (role.strip().lower(), bool(with_salary), int(hours))
    now_ts = time.monotonic()
    cached = _MAP_CACHE.get(cache_key)
    if cached and (now_ts - cached[0]) < _CACHE_TTL_SEC:
        return cached[1]

    now = datetime.now(timezone.utc)
    cut_24h = now - timedelta(hours=24)
    cut_2h = now - timedelta(hours=2)

    stmt = select(Vacancy).where(Vacancy.expires_at > now)
    if role.strip():
        stmt = stmt.where(Vacancy.role_category == role.strip().lower())
    if with_salary:
        stmt = stmt.where((Vacancy.salary_from.is_not(None)) | (Vacancy.salary_to.is_not(None)))
    if hours > 0:
        stmt = stmt.where(Vacancy.published_at >= now - timedelta(hours=hours))
    stmt = stmt.order_by(Vacancy.published_at.desc())

    rows = (await session.execute(stmt)).scalars().all()

    city_vacs: dict[str, list[Vacancy]] = defaultdict(list)
    remote_ru_vacs: list[Vacancy] = []
    live_feed: list[dict[str, Any]] = []
    all_ru_sals: list[int] = []
    total_ru_ids: set[int] = set()
    fresh_24h_ids: set[int] = set()
    fresh_2h_ids: set[int] = set()

    for v in rows:
        cities = _match_ru_cities(v.location, v.geo_lat, v.geo_lon, v.country_code)
        is_ru = bool(cities) or v.country_code == "RU"
        if not is_ru:
            continue

        total_ru_ids.add(v.id)
        if v.published_at and v.published_at >= cut_24h:
            fresh_24h_ids.add(v.id)
        if v.published_at and v.published_at >= cut_2h:
            fresh_2h_ids.add(v.id)

        sal_val = v.salary_to or v.salary_from
        if sal_val:
            rub = to_rub(sal_val, v.salary_currency or "RUB")
            if rub and 25_000 <= rub <= 2_500_000:
                all_ru_sals.append(int(rub))

        if cities:
            for c in cities:
                city_vacs[c].append(v)
            if len(live_feed) < 20:
                live_feed.append(_serialize_card(v, cities[0]))
        elif v.work_format == "remote":
            remote_ru_vacs.append(v)

    cities_out: list[dict[str, Any]] = []
    for cname, vlist in city_vacs.items():
        lat, lon = RU_CITIES[cname][0], RU_CITIES[cname][1]
        sals: list[int] = []
        roles_cnt: Counter[str] = Counter()
        f24 = 0
        f2 = 0
        rem = 0
        direct = 0
        for v in vlist:
            if v.published_at and v.published_at >= cut_24h:
                f24 += 1
            if v.published_at and v.published_at >= cut_2h:
                f2 += 1
            if v.work_format == "remote":
                rem += 1
            if v.source_url and not v.source_url.startswith("https://t.me/"):
                direct += 1
            if v.role_category:
                roles_cnt[v.role_category] += 1
            sv = v.salary_to or v.salary_from
            if sv:
                rub = to_rub(sv, v.salary_currency or "RUB")
                if rub and 25_000 <= rub <= 2_500_000:
                    sals.append(int(rub))
        med = int(median(sals)) if len(sals) >= 2 else (sals[0] if sals else None)
        cities_out.append({
            "city": cname,
            "lat": lat,
            "lon": lon,
            "count": len(vlist),
            "fresh_24h": f24,
            "fresh_2h": f2,
            "remote_count": rem,
            "direct_count": direct,
            "median_rub": med,
            "top_roles": [r for r, _ in roles_cnt.most_common(3)],
            "recent": [_serialize_card(v, cname) for v in vlist[:5]],
        })

    cities_out.sort(key=lambda x: (-x["count"], -x["fresh_24h"], x["city"]))

    rem_sals: list[int] = []
    rem_24 = 0
    for v in remote_ru_vacs:
        if v.published_at and v.published_at >= cut_24h:
            rem_24 += 1
        sv = v.salary_to or v.salary_from
        if sv:
            rub = to_rub(sv, v.salary_currency or "RUB")
            if rub and 25_000 <= rub <= 2_500_000:
                rem_sals.append(int(rub))

    result = {
        "generated_at": now.isoformat(),
        "totals": {
            "total_ru": len(total_ru_ids),
            "cities_count": len(cities_out),
            "fresh_24h": len(fresh_24h_ids),
            "fresh_2h": len(fresh_2h_ids),
            "median_rub": int(median(all_ru_sals)) if all_ru_sals else None,
        },
        "cities": cities_out,
        "remote_ru": {
            "count": len(remote_ru_vacs),
            "fresh_24h": rem_24,
            "median_rub": int(median(rem_sals)) if rem_sals else None,
            "recent": [
                {
                    "id": v.id,
                    "title": v.title,
                    "company": v.company,
                    "salary_from": v.salary_from,
                    "salary_to": v.salary_to,
                    "salary_currency": v.salary_currency,
                    "work_format": v.work_format,
                    "role_category": v.role_category,
                    "published_at": v.published_at.isoformat() if v.published_at else None,
                }
                for v in remote_ru_vacs[:5]
            ],
        },
        "live_feed": live_feed,
    }

    _MAP_CACHE[cache_key] = (now_ts, result)
    return result
