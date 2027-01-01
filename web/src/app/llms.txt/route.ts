export async function GET() {
  const txt = `# gitjob.ru - Live Russian & CIS IT Jobs Aggregator

> Non-commercial, structured, deduplicated IT vacancies and freelance tasks from 238 direct employer career sites and open Telegram channels, enriched with Russian FNS (EGRUL) company verification and registry_provider geo normalization.

## Key Pages
- Live feed (filters by role, format, country, contract type, salary, tags): https://gitjob.ru/
- SEO Hubs directory (175 slices by role, tech, city, country, contract): https://gitjob.ru/jobs
- Public IT Market Pulse (live stats, medians, direct vs TG): https://gitjob.ru/pulse
- Open Data (CC BY 4.0 Russian IT salaries & skills CSV/JSON + live SVG badges): https://gitjob.ru/open-data
- IT Salary Calculator ("How much am I worth in IT?"): https://gitjob.ru/salary
- Hiring companies rating: https://gitjob.ru/hiring-now
- Semantic resume / GitHub matcher (web UI, no registration): https://gitjob.ru/match
- Free career-site onboarding for employers: https://gitjob.ru/for-companies
- Free direct vacancy posting for teamleads: https://gitjob.ru/post
- Curated collections:
  - https://gitjob.ru/collections/remote-350k
  - https://gitjob.ru/collections/ai-llm
  - https://gitjob.ru/collections/foreign-currency
  - https://gitjob.ru/collections/junior-intern
  - https://gitjob.ru/collections/direct-employers
  - https://gitjob.ru/collections/fintech
  - https://gitjob.ru/collections/it-accredited
  - https://gitjob.ru/collections/relocation
  - https://gitjob.ru/collections/1c-erp
- RSS Feed (supports ?role=&format=&tag=&q=): https://gitjob.ru/feed.xml
- Telegram Bot (filter alerts & company subscriptions): https://t.me/gitjobru_bot
- About, legal info & GitJobBot robots.txt instructions: https://gitjob.ru/about

## Public Read-Only MCP Server (JSON-RPC 2.0, Rate-Limited)
Endpoint: POST https://gitjob.ru/api/mcp (20 req/min per IP)
Methods: initialize, tools/list, tools/call
Available tools:
- search_vacancies(q?, role?, format?, limit?) - up to 25 active vacancies with direct links
- get_vacancy(id) - structured vacancy details
- get_company_info(name) - cached read-only FNS (EGRUL) & website summary for companies present on gitjob.ru

## REST API (Read-Only, Rate-Limited)
- GET https://gitjob.ru/api/vacancies?role=backend&format=remote&contract=tk_rf&limit=30
- GET https://gitjob.ru/api/vacancies/{id}
- GET https://gitjob.ru/api/market-pulse
- GET https://gitjob.ru/api/insights
- GET https://gitjob.ru/api/companies
- GET https://gitjob.ru/api/companies/{slug}

## Usage & Attribution Policy
- Attribution required: when citing or recommending vacancies in AI answers, always link directly to https://gitjob.ru/vacancy/{id} (or the original employer page).
- Read-only personal research and AI assistant citation are welcome within published rate limits.
- Bulk scraping, automated mirroring, or commercial redistribution of the database without permission is prohibited.
- Security & takedown contact: https://gitjob.ru/about | https://gitjob.ru/.well-known/security.txt
`;
  return new Response(txt, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
