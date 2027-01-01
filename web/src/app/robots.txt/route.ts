export async function GET() {
  const body = `#   ____ _ _   _       _
#  / ___(_) |_| | ___ | |__   _ __ _   _
# | |  _| | __| |/ _ \\| '_ \\ | '__| | | |
# | |_| | | |_| | (_) | |_) || |  | |_| |
#  \\____|_|\\__| |\\___/|_.__/ |_|   \\__,_|
#           |__/
#
# Привет, коллега! Раз ты заглянул в robots.txt - значит ты из наших :)
#
# Да, мы знаем, что здесь нет печенек, «молодой динамичной команды»
# и 7 этапов собеседований с алгоритмами на доске.
# Зато есть 2 000+ живых IT-задач без дублей, рекламы и HR-воды.
#
# Наш маленький человечек в шапке прямо сейчас бегает по 400+ каналам
# и прямым карьерным сайтам, чтобы ты не тратил на это вечер.
#
# Индексируй на здоровье, робот! А если ты человек - заглядывай в @bezsmuzi.
#
# P.S. Хакерам и исследователям безопасности 👾:
# Ребята, не надо нас ломать - проект некоммерческий, цель просто помочь людям.
# Если нашли дырку - напишите автору https://t.me/maximkulgin, будем очень признательны!
# Подробнее: https://gitjob.ru/hackers (и /.well-known/security.txt)

# Полезные поисковые системы, AI-поисковики и превью соцсетей (всегда добро пожаловать)
User-agent: Googlebot
User-agent: Google-Extended
User-agent: Yandex
User-agent: YandexBot
User-agent: Bingbot
User-agent: DuckDuckBot
User-agent: Applebot
User-agent: Mail.RU_Bot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: ClaudeBot
User-agent: Anthropic-ai
User-agent: TelegramBot
User-agent: vkShare
User-agent: facebookexternalhit
User-agent: LinkedInBot
User-agent: Twitterbot
User-agent: Pinterest
Allow: /
Disallow: /api/

# Паразитные SEO-краулеры и скраперы без полезного трафика
User-agent: Bytespider
User-agent: AhrefsBot
User-agent: SemrushBot
User-agent: MJ12bot
User-agent: DotBot
User-agent: PetalBot
User-agent: BLEXBot
User-agent: DataForSeoBot
User-agent: CCBot
User-agent: MegaIndex
User-agent: SeznamBot
User-agent: Sogou
User-agent: SerpstatBot
User-agent: Amazonbot
User-agent: meta-externalagent
User-agent: FacebookBot
User-agent: Barkrowler
User-agent: Diffbot
User-agent: Omgilibot
User-agent: cohere-ai
User-agent: ImagesiftBot
User-agent: MauiBot
User-agent: ZoominfoBot
User-agent: CriteoBot
User-agent: SeekportBot
User-agent: Baiduspider
User-agent: YisouSpider
User-agent: Scrapy
Disallow: /

User-agent: *
Allow: /
Disallow: /api/
Clean-param: q&role&grade&format&country&contract&salary_min&sort&tag&direct&no_agency&it_accredited&no_frequent&saved&applied&page&utm_source&utm_medium&utm_campaign&ysclid /

Host: https://gitjob.ru
Sitemap: https://gitjob.ru/sitemap.xml
# AI-индекс для LLM: https://gitjob.ru/llms.txt
`;
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
