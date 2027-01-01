"""Privacy-first first-party UX telemetry (zero PII, zero cookies, zero IP storage, 30-day retention)."""
from __future__ import annotations

import json
import re
import time
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session

router = APIRouter()

ALLOWED_EVENTS = frozenset({
    "page_view",
    "search_query",
    "filter_click",
    "vacancy_open",
    "vacancy_read_time",
    "vacancy_apply",
    "save_toggle",
    "compare_open",
    "bot_cta_click",
    "glossary_tooltip",
    "fns_signals_view",
    "pulse_expand",
    "sound_bell_toggle",
    "rage_click",
    "scroll_depth",
    "client_js_error",
    "fit_quiz_open",
    "fit_quiz_complete",
    "fit_quiz_gap",
    "fit_blitz_start",
    "fit_blitz_complete",
    "partner_course_view",
    "partner_course_click",
    "career_chat_open",
    "career_chat_auto_open",
    "career_chat_msg",
    "career_chat_vac_click",
    "career_chat_tg_sub",
    "career_chat_quote",
    "resume_review_start",
    "resume_review_ok",
    "resume_review_download",
    "resume_review_to_chat",
})

BOT_UA_RE = re.compile(
    r"(bot|spider|crawler|slurp|curl|wget|python|httpx|go-http|prometheus|blackbox|uptime|headless|lighthouse|playwright|selenium|phantom)",
    re.I,
)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE_RE = re.compile(r"\+?\d[\d\s\-()]{8,}\d")

# Ephemeral in-memory rate-limiter (IP is NEVER persisted to DB or logs)
_RL_BUCKETS: dict[str, tuple[float, int]] = {}
_RL_MAX_PER_MIN = 80


def _allow_ip(ip: str) -> bool:
    if not ip:
        return True
    now = time.monotonic()
    if len(_RL_BUCKETS) > 3000:
        expired = [k for k, (t, _) in _RL_BUCKETS.items() if now - t > 60.0]
        for k in expired:
            _RL_BUCKETS.pop(k, None)
        if len(_RL_BUCKETS) > 5000:
            _RL_BUCKETS.clear()
    ts, cnt = _RL_BUCKETS.get(ip, (now, 0))
    if now - ts > 60.0:
        _RL_BUCKETS[ip] = (now, 1)
        return True
    if cnt >= _RL_MAX_PER_MIN:
        return False
    _RL_BUCKETS[ip] = (ts, cnt + 1)
    return True


def _clean_str(val: Any, max_len: int = 120) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    if not s:
        return None
    s = EMAIL_RE.sub("[email]", s)
    s = PHONE_RE.sub("[phone]", s)
    return s[:max_len]


@router.post("/api/ux-event", status_code=204)
async def ingest_ux_events(request: Request, session: AsyncSession = Depends(get_session)):
    ua = request.headers.get("user-agent", "")
    if not ua or BOT_UA_RE.search(ua):
        return Response(status_code=204)

    xff = request.headers.get("x-forwarded-for") or request.headers.get("x-real-ip") or ""
    ip = xff.split(",")[-1].strip() if xff else (request.client.host if request.client else "")
    if not _allow_ip(ip):
        return Response(status_code=204)

    try:
        raw = await request.body()
        if not raw or len(raw) > 16384:
            return Response(status_code=204)
        payload = json.loads(raw.decode("utf-8", errors="ignore"))
    except Exception:
        return Response(status_code=204)

    items = payload.get("events") if isinstance(payload, dict) else None
    if not isinstance(items, list) or not items:
        return Response(status_code=204)

    sid = _clean_str(payload.get("sid"), 24) or "anon"
    device = "mobile" if str(payload.get("device", "")).lower() == "mobile" else "desktop"
    try:
        vw = max(0, min(10000, int(payload.get("vw") or 0)))
    except Exception:
        vw = 0

    rows = []
    for item in items[:20]:
        if not isinstance(item, dict):
            continue
        ev = str(item.get("e") or "").strip()
        if ev not in ALLOWED_EVENTS:
            continue
        path = _clean_str(item.get("p") or "/", 120) or "/"
        if not path.startswith("/"):
            path = "/"
        label = _clean_str(item.get("l"), 120)
        val_int = None
        if item.get("v") is not None:
            try:
                val_int = max(-100000, min(1000000, int(item["v"])))
            except Exception:
                val_int = None
        meta_obj = item.get("m")
        meta_json = None
        if isinstance(meta_obj, dict) and meta_obj:
            clean_meta = {}
            for mk, mv in list(meta_obj.items())[:8]:
                ck = _clean_str(mk, 32)
                if ck:
                    clean_meta[ck] = _clean_str(mv, 80) if isinstance(mv, str) else mv
            s_meta = json.dumps(clean_meta, ensure_ascii=False)
            if len(s_meta) <= 512:
                meta_json = s_meta
        rows.append({
            "sid": sid,
            "ev": ev,
            "path": path,
            "device": device,
            "vw": vw,
            "label": label,
            "val_int": val_int,
            "meta": meta_json,
        })

    if rows:
        await session.execute(
            text("""
                INSERT INTO ux_events (session_id, event, path, device, vw, label, val_int, meta)
                VALUES (:sid, :ev, :path, :device, :vw, :label, :val_int, CAST(:meta AS jsonb))
            """),
            rows,
        )
        await session.commit()

    return Response(status_code=204)


@router.get("/api/internal/ux-summary")
async def ux_summary(
    request: Request,
    hours: int = Query(24, ge=1, le=720),
    session: AsyncSession = Depends(get_session),
):
    if request.headers.get("x-forwarded-for"):
        raise HTTPException(status_code=403, detail="Forbidden")
    client_ip = request.client.host if request.client else ""
    if not (client_ip.startswith("10.10.10.") or client_ip in ("127.0.0.1", "::1")):
        raise HTTPException(status_code=403, detail="Forbidden")
    params = {"hours": hours}
    totals = (
        await session.execute(
            text("""
                SELECT
                    count(*) AS events_total,
                    count(DISTINCT session_id) AS sessions_total,
                    count(DISTINCT session_id) FILTER (WHERE device = 'mobile') AS mobile_sessions,
                    count(DISTINCT session_id) FILTER (WHERE device = 'desktop') AS desktop_sessions
                FROM ux_events
                WHERE created_at >= now() - make_interval(hours => :hours)
            """),
            params,
        )
    ).mappings().first()

    funnel_rows = (
        await session.execute(
            text("""
                SELECT event, count(*) AS cnt, count(DISTINCT session_id) AS sessions
                FROM ux_events
                WHERE created_at >= now() - make_interval(hours => :hours)
                GROUP BY event
                ORDER BY cnt DESC
            """),
            params,
        )
    ).mappings().all()

    zero_searches = (
        await session.execute(
            text("""
                SELECT lower(label) AS q, count(*) AS cnt
                FROM ux_events
                WHERE event = 'search_query' AND val_int = 0 AND label IS NOT NULL
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 2 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    top_searches = (
        await session.execute(
            text("""
                SELECT lower(label) AS q, count(*) AS cnt, round(avg(val_int)::numeric, 1) AS avg_res
                FROM ux_events
                WHERE event = 'search_query' AND label IS NOT NULL
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 2 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    rage_clicks = (
        await session.execute(
            text("""
                SELECT path, device, label, count(*) AS cnt
                FROM ux_events
                WHERE event = 'rage_click'
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1, 2, 3
                ORDER BY 4 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    js_errors = (
        await session.execute(
            text("""
                SELECT path, device, label, count(*) AS cnt
                FROM ux_events
                WHERE event = 'client_js_error'
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1, 2, 3
                ORDER BY 4 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    top_filters = (
        await session.execute(
            text("""
                SELECT label, count(*) AS cnt
                FROM ux_events
                WHERE event = 'filter_click' AND label IS NOT NULL
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 2 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    scroll_rows = (
        await session.execute(
            text("""
                SELECT val_int AS depth, count(DISTINCT session_id) AS sessions
                FROM ux_events
                WHERE event = 'scroll_depth' AND val_int IS NOT NULL
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 1
            """),
            params,
        )
    ).mappings().all()

    read_row = (
        await session.execute(
            text("""
                SELECT
                    count(*) AS n,
                    round(percentile_cont(0.5) WITHIN GROUP (ORDER BY val_int)::numeric, 1) AS p50_sec,
                    round(avg(val_int)::numeric, 1) AS avg_sec
                FROM ux_events
                WHERE event = 'vacancy_read_time' AND val_int BETWEEN 2 AND 1800
                  AND created_at >= now() - make_interval(hours => :hours)
            """),
            params,
        )
    ).mappings().first()

    top_fit_gaps = (
        await session.execute(
            text("""
                SELECT label AS skill, count(*) AS cnt
                FROM ux_events
                WHERE event = 'fit_quiz_gap' AND label IS NOT NULL
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 2 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    top_referrers = (
        await session.execute(
            text("""
                SELECT
                    lower(label) AS domain,
                    count(*) AS views,
                    count(DISTINCT session_id) AS sessions
                FROM ux_events
                WHERE event = 'page_view'
                  AND label IS NOT NULL
                  AND label NOT IN ('direct', '')
                  AND label NOT ILIKE '%gitjob.ru%'
                  AND created_at >= now() - make_interval(hours => :hours)
                GROUP BY 1
                ORDER BY 3 DESC, 2 DESC
                LIMIT 15
            """),
            params,
        )
    ).mappings().all()

    backlinks_latest = None
    try:
        from pathlib import Path as _Path
        _bl_path = _Path("/opt/gitjob/data/backlinks_history.jsonl")
        if _bl_path.exists():
            _lines = [ln for ln in _bl_path.read_text(encoding="utf-8", errors="ignore").splitlines() if ln.strip()]
            if _lines:
                _last = json.loads(_lines[-1])
                _gsc = _last.get("gsc") or {}
                _ywm = _last.get("yandex_wm") or {}
                _bwm = _last.get("bing_wm") or {}
                backlinks_latest = {
                    "date": _last.get("date"),
                    "unique_domains_30d": (_last.get("referrers") or {}).get("unique_domains_30d", 0),
                    "search_sessions_7d": (_last.get("referrers") or {}).get("search_sessions_7d", 0),
                    "external_sites_30d": [x.get("domain") for x in ((_last.get("referrers") or {}).get("external_sites_30d") or [])[:10]],
                    "github_ext_repos": len((_last.get("github") or {}).get("external_repos") or []),
                    "vc_count": (_last.get("vc") or {}).get("count", 0),
                    "hn_count": (_last.get("hn") or {}).get("count", 0),
                    "gsc": {
                        "ok": bool(_gsc.get("ok")),
                        "clicks_28d": _gsc.get("clicks_28d", 0),
                        "impressions_28d": _gsc.get("impressions_28d", 0),
                        "position_28d": _gsc.get("position_28d", 0),
                        "sitemap_errors": _gsc.get("sitemap_errors", 0),
                    },
                    "yandex_wm": {
                        "ok": bool(_ywm.get("ok")),
                        "sqi": _ywm.get("sqi", 0),
                        "searchable_pages": _ywm.get("searchable_pages", 0),
                        "excluded_pages": _ywm.get("excluded_pages", 0),
                        "external_links_count": _ywm.get("external_links_count", 0),
                        "problems": [p.get("code") for p in (_ywm.get("problems_present") or [])],
                        "crawl_5xx_48h": _ywm.get("last_crawl_5xx", 0),
                    },
                    "bing_wm": {
                        "ok": bool(_bwm.get("ok")),
                        "in_index": _bwm.get("in_index", 0),
                        "in_links": _bwm.get("in_links", 0),
                        "clicks_28d": _bwm.get("clicks_28d", 0),
                        "impressions_28d": _bwm.get("impressions_28d", 0),
                        "crawl_errors": _bwm.get("crawl_errors", 0),
                        "feeds_count": _bwm.get("feeds_count", 0),
                    },
                }
    except Exception:
        backlinks_latest = None

    return {
        "hours": hours,
        "totals": dict(totals) if totals else {},
        "by_event": [dict(r) for r in funnel_rows],
        "zero_result_searches": [dict(r) for r in zero_searches],
        "top_searches": [dict(r) for r in top_searches],
        "top_filters": [dict(r) for r in top_filters],
        "rage_clicks": [dict(r) for r in rage_clicks],
        "js_errors": [dict(r) for r in js_errors],
        "scroll_depths": [dict(r) for r in scroll_rows],
        "vacancy_read_time": dict(read_row) if read_row else {},
        "top_fit_gaps": [dict(r) for r in top_fit_gaps],
        "top_referrers": [dict(r) for r in top_referrers],
        "backlinks_latest": backlinks_latest,
    }
