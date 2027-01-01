import logging
import httpx
from app.config import settings

log = logging.getLogger("gitjob.indexnow")

INDEXNOW_ENDPOINTS = (
    ("yandex", "https://yandex.com/indexnow"),
    ("indexnow", "https://api.indexnow.org/indexnow"),
)


async def notify_indexnow(urls: list[str]) -> dict[str, int]:
    key = (settings.indexnow_key or "").strip()
    if not key or not urls:
        return {}
    seen: set[str] = set()
    unique_urls: list[str] = []
    host_prefix = f"https://{settings.site_domain}"
    for u in urls:
        if u and u.startswith(host_prefix) and u not in seen:
            seen.add(u)
            unique_urls.append(u)
    if not unique_urls:
        return {}

    payload = {
        "host": settings.site_domain,
        "key": key,
        "keyLocation": f"https://{settings.site_domain}/{key}.txt",
        "urlList": unique_urls[:1000],
    }
    results: dict[str, int] = {}
    async with httpx.AsyncClient(timeout=5.0) as client:
        for name, endpoint in INDEXNOW_ENDPOINTS:
            try:
                resp = await client.post(
                    endpoint,
                    json=payload,
                    headers={"Content-Type": "application/json; charset=utf-8"},
                )
                results[name] = resp.status_code
                if resp.status_code in (200, 202):
                    log.info("IndexNow [%s] accepted %d URLs (HTTP %d)", name, len(unique_urls), resp.status_code)
                else:
                    log.warning("IndexNow [%s] returned HTTP %d for %d URLs: %s", name, resp.status_code, len(unique_urls), resp.text[:200])
            except Exception as exc:
                log.warning("IndexNow [%s] request failed: %s", name, exc)
                results[name] = 0
    return results
