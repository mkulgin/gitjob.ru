import { NextRequest, NextResponse } from "next/server";

const GOOD_BOT_RE =
  /Googlebot|Google-InspectionTool|Yandex|Bingbot|DuckDuckBot|Applebot|Mail\.RU_Bot|TelegramBot|Pinterest|vkShare|facebookexternalhit|LinkedInBot|Twitterbot|Slackbot|WhatsApp|Blackbox Exporter/i;

const WINDOW_MS = 60_000;
const MAX_HTML_PER_MIN = 120;
const MAX_PREFETCH_PER_MIN = 400;
const MAX_BUCKETS = 5_000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function checkHtmlRateLimit(ip: string, limit: number): boolean {
  const now = Date.now();
  if (buckets.size > 2_000) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k);
    }
    if (buckets.size >= MAX_BUCKETS) buckets.clear();
  }
  const cur = buckets.get(ip);
  if (!cur || cur.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  cur.count += 1;
  return cur.count <= limit;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/internal/") || pathname === "/api/internal" || pathname === "/api/metrics") {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (pathname === "/") {
    const job = req.nextUrl.searchParams.get("job");
    if (job && /^\d+$/.test(job)) {
      const target = new URL(`/vacancy/${job}`, req.url);
      return NextResponse.redirect(target, 301);
    }
  }

  // Soft HTML rate-limit against aggressive scrapers (never affects search engines, API, static assets, or real users)
  if (
    !pathname.startsWith("/_next") &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/card/") &&
    !pathname.startsWith("/.well-known") &&
    pathname !== "/robots.txt" &&
    pathname !== "/sitemap.xml" &&
    pathname !== "/feed.xml" &&
    pathname !== "/llms.txt" &&
    pathname !== "/icon.svg" &&
    pathname !== "/favicon.ico" &&
    pathname !== "/manifest.webmanifest"
  ) {
    const ua = req.headers.get("user-agent") || "";
    if (!GOOD_BOT_RE.test(ua)) {
      const xff = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "";
      const ip = xff.split(",")[0]?.trim() || "";
      if (ip && !ip.startsWith("10.10.10.") && ip !== "127.0.0.1" && ip !== "::1") {
        const isPrefetch = req.headers.get("next-router-prefetch") === "1" || req.headers.get("purpose") === "prefetch";
        const rlKey = isPrefetch ? `pf:${ip}` : ip;
        const rlLimit = isPrefetch ? MAX_PREFETCH_PER_MIN : MAX_HTML_PER_MIN;
        if (!checkHtmlRateLimit(rlKey, rlLimit)) {
          return new NextResponse(
            "Слишком много запросов с вашего IP. Подождите минуту и обновите страницу.",
            {
              status: 429,
              headers: {
                "Retry-After": "60",
                "Content-Type": "text/plain; charset=utf-8",
              },
            }
          );
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
