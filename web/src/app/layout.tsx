import type { Metadata, Viewport } from "next";
import { Onest, JetBrains_Mono } from "next/font/google";
import Link from "next/link";

const onest = Onest({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-onest",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono-cyr",
  display: "swap",
});
import Script from "next/script";
import PwaRegister from "@/components/PwaRegister";
import CookieBanner from "@/components/CookieBanner";
import UxTracker from "@/components/UxTracker";
import SuggestSourceDrawer from "@/components/SuggestSourceDrawer";
import LivePulse from "@/components/LivePulse";
import FooterPulse from "@/components/FooterPulse";
import SoundBell from "@/components/SoundBell";
import ThemeToggle from "@/components/ThemeToggle";
import RunnerToggle from "@/components/RunnerToggle";
import HeaderSavedBadge from "@/components/HeaderSavedBadge";
import SiteNavMenu from "@/components/SiteNavMenu";
import CareerChatWidget from "@/components/CareerChatWidget";
import { isHolidaySeason } from "@/lib/runnerActions";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#000000",
};

export const metadata: Metadata = {
  appleWebApp: { capable: true, statusBarStyle: "default", title: "GitJob.ru" },
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  title: "gitjob.ru - IT-вакансии и разовые заказы из Telegram и сайтов компаний",
  description:
    "Свежие IT-вакансии с карьерных сайтов компаний и из Telegram без дублей и шума. На первом месте - реальные задачи проекта и проверка компаний по ФНС.",
  metadataBase: new URL("https://gitjob.ru"),
  alternates: { canonical: "https://gitjob.ru" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "https://gitjob.ru",
    siteName: "GitJob.ru",
    title: "gitjob.ru - IT-вакансии и разовые заказы",
    description:
      "Свежие IT-вакансии с карьерных сайтов компаний и из Telegram без дублей и шума.",
  },
  twitter: {
    card: "summary_large_image",
  },
};

const ROLE_HUBS: [string, string][] = [
  ["remote", "Удалённые вакансии"],
  ["backend", "Backend"],
  ["backend-remote", "Backend удалённо"],
  ["frontend", "Frontend"],
  ["frontend-remote", "Frontend удалённо"],
  ["devops", "DevOps и SRE"],
  ["devops-remote", "DevOps удалённо"],
  ["qa", "QA / Тестирование"],
  ["qa-remote", "QA удалённо"],
  ["data-ml", "Data Science / ML"],
  ["mobile", "Mobile (iOS / Android)"],
  ["design", "UX/UI и Product-дизайн"],
  ["product", "Product Manager"],
  ["project", "Project / Delivery Manager"],
  ["1c", "1С-разработка и аналитика"],
  ["analytics", "Аналитика"],
  ["management", "Управление в IT (CTO / Lead)"],
  ["security", "Информационная безопасность"],
  ["architecture", "IT-архитектура"],
  ["support", "Техподдержка (L1–L3)"],
  ["gamedev", "GameDev (игры)"],
];

const TECH_GEO_HUBS: [string, string][] = [
  ["ai", "AI и LLM"],
  ["junior", "Junior и стажировки"],
  ["python", "Python"],
  ["python-remote", "Python удалённо"],
  ["go", "Go (Golang)"],
  ["java", "Java"],
  ["nodejs", "Node.js"],
  ["react", "React"],
  ["vue", "Vue.js"],
  ["kubernetes", "Kubernetes"],
  ["moscow", "Москва"],
  ["spb", "Санкт-Петербург"],
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${onest.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#1C1917] overflow-x-clip">
        <a
          href="#vacancies-feed"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-black focus:text-white focus:rounded-lg focus:text-sm"
        >
          Перейти к вакансиям
        </a>
        <PwaRegister />
        <CookieBanner />
        <UxTracker />
        <CareerChatWidget />

        <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur border-b border-[#E7E1D6]">
          <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-3">
              <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                <Link
                  href="/"
                  aria-label="GitJob.ru - на главную"
                  className="group inline-flex items-center gap-1.5 sm:gap-2 shrink-0 focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="relative overflow-visible inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-neutral-950 text-white shadow-xs group-hover:bg-neutral-800 transition-colors"
                  >
                    {isHolidaySeason() && (
                      <svg
                        viewBox="0 0 36 28"
                        className="pointer-events-none absolute -top-2.5 -left-1.5 w-6 h-5 -rotate-12 drop-shadow-xs"
                        fill="none"
                      >
                        <path
                          d="M5 19 C9 4, 22 2, 29 12 C24 12, 23 16, 23 19 Z"
                          fill="#dc2626"
                        />
                        <path
                          d="M25 9 C29 9, 32 12, 31 16"
                          stroke="#dc2626"
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        <circle cx="31.5" cy="17.5" r="3.4" fill="#ffffff" stroke="#e5e5e5" strokeWidth="1" />
                        <rect x="3" y="17.5" width="22" height="5" rx="2.5" fill="#ffffff" stroke="#e5e5e5" strokeWidth="1" />
                      </svg>
                    )}
                    <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
                      <text
                        x="7"
                        y="44"
                        fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
                        fontSize="32"
                        fontWeight="800"
                        letterSpacing="-1.5"
                        fill="#ffffff"
                      >
                        GJ
                      </text>
                      <circle cx="53" cy="42" r="4.5" fill="#f59e0b" />
                    </svg>
                  </span>
                  <span className="text-[15px] sm:text-[21px] leading-none tracking-[-0.02em] select-none">
                    <span className="font-extrabold text-neutral-950">Git</span>
                    <span className="font-semibold text-neutral-600">Job</span>
                    <span className="font-extrabold text-amber-500">.</span>
                    <span className="font-medium text-neutral-400 text-[0.78em]">ru</span>
                  </span>
                </Link>
                <SiteNavMenu />
                <Link
                  href="/lucky"
                  data-testid="header-lucky-btn"
                  aria-label="Мне повезёт - случайная IT-вакансия выше рынка"
                  className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-lg border border-[#FDBA74] bg-[#FFF7ED] text-[#9A3412] text-xs sm:text-[13px] font-semibold hover:bg-[#FFEDD5] hover:border-[#C2410C] transition-colors whitespace-nowrap shrink-0"
                  title="Случайная свежая IT-вакансия с зарплатой выше рынка"
                >
                  <span aria-hidden="true">🎲</span>
                  <span className="hidden sm:inline">Мне повезёт</span>
                  <span className="hidden min-[460px]:inline sm:hidden">Повезёт</span>
                </Link>
                <Link
                  href="/match"
                  data-testid="header-resume-btn"
                  aria-label="Бесплатный ИИ-разбор резюме PDF/Word и оценка вилки"
                  className="hidden md:inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] text-xs sm:text-[13px] font-semibold hover:bg-[#DCFCE7] hover:border-[#15803D] transition-colors whitespace-nowrap shrink-0"
                  title="Загрузите PDF/Word - обезличим ПДн по 152-ФЗ, оценим вилку и сделаем новую версию"
                >
                  <span aria-hidden="true">📄</span>
                  <span>Разбор резюме</span>
                </Link>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <HeaderSavedBadge />
                <div className="hidden md:block">
                  <SuggestSourceDrawer label="Предложить" variant="header" />
                </div>
                <RunnerToggle />
                <ThemeToggle />
                <SoundBell />
              </div>
            </div>
            <LivePulse />
          </div>
        </header>

        <main id="vacancies-feed" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-3 sm:py-5 min-w-0">
          {children}
        </main>

        <footer className="border-t border-[#E7E1D6] bg-[#EFECE4]/70 mt-14">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
            <FooterPulse />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold mb-3">
                  Направления
                </h3>
                <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-1">
                  {ROLE_HUBS.map(([slug, label]) => (
                    <li key={slug}>
                      <Link
                        href={`/jobs/${slug}`}
                        className="inline-flex items-center py-1 text-neutral-700 hover:text-black transition-colors"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold mb-3">
                  Технологии и города
                </h3>
                <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-1">
                  {TECH_GEO_HUBS.map(([slug, label]) => (
                    <li key={slug}>
                      <Link
                        href={`/jobs/${slug}`}
                        className="inline-flex items-center py-1 text-neutral-700 hover:text-black transition-colors"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold mb-3">
                  Проект и контакты
                </h3>
                <div className="flex flex-col items-start gap-1">
                  <Link href="/jobs" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Все подборки вакансий</Link>
                  <Link href="/pulse" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Пульс IT-рынка</Link>
                  <Link href="/hiring-now" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Кто сейчас нанимает</Link>
                  <Link href="/salary" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Сколько я стою? (вилки)</Link>
                  <Link href="/match" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Подбор по резюме / Git</Link>
                  <Link href="/collections/remote-350k" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Подборки (от 350к, AI, $)</Link>
                  <Link href="/guide/scam-alert" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Как распознать скам</Link>
                  <a href="/llms.txt" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">MCP / llms.txt</a>
                  <Link href="/open-data" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">Открытые данные и бейджи (CSV/API)</Link>
                  <a href="/feed.xml" className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4">RSS-фид</a>
                  <Link href="/about" className="inline-flex items-center text-sm text-neutral-700 hover:text-black underline underline-offset-4 py-1">О проекте и правовая информация</Link>
                  <Link href="/for-companies" className="inline-flex items-center text-sm text-neutral-700 hover:text-black underline underline-offset-4 py-1">Для компаний (подключить сайт)</Link>
                  <Link href="/post" className="inline-flex items-center text-sm text-neutral-700 hover:text-black underline underline-offset-4 py-1">Разместить вакансию бесплатно</Link>
                  <SuggestSourceDrawer label="Предложить канал или сайт" variant="footer" />
                  <a
                    href="https://t.me/bezsmuzi"
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    Telegram-канал @bezsmuzi ↗
                  </a>
                  <Link
                    href="/privacy"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    Политика обработки ПДн
                  </Link>
                  <Link
                    href="/hackers"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    Хакерам 👾
                  </Link>
                  <Link
                    href="/glossary"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    Словарь IT-терминов
                  </Link>
                  <Link
                    href="/changelog"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    Changelog (Что нового)
                  </Link>
                  <a
                    href="https://github.com/mkulgin/gitjob.ru"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center py-1 text-neutral-900 font-medium hover:text-black underline underline-offset-4"
                  >
                    Исходный код на GitHub ↗
                  </a>
                  <a
                    href="https://t.me/maximkulgin"
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="inline-flex items-center py-1 text-neutral-900 font-medium hover:text-black underline underline-offset-4"
                  >
                    Написать автору - Максим (@maximkulgin) ↗
                  </a>
                  <a
                    href="mailto:abuse@gitjob.ru"
                    className="inline-flex items-center py-1 text-neutral-700 hover:text-black underline underline-offset-4"
                  >
                    abuse@gitjob.ru
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-neutral-200 text-xs text-neutral-600 flex flex-wrap items-center justify-between gap-2">
              <span>
                Некоммерческий проект в помощь IT-сообществу · автор Максим (
                <a
                  href="https://t.me/maximkulgin"
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  className="text-neutral-900 hover:text-black underline underline-offset-2"
                >
                  @maximkulgin
                </a>
                ) - по любым вопросам можно писать напрямую.
              </span>
              <span>Серверы в РФ · ст. 1259, 1274 ГК РФ · Удаление за 24ч</span>
            </div>
          </div>
        </footer>

        <Script id="yandex-metrika" strategy="afterInteractive">{`
          (function(m,e,t,r,i,k,a){
            m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
            m[i].l=1*new Date();
            for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
            k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
          })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=115191239', 'ym');
          ym(115191239, 'init', {ssr:true, clickmap:false, webvisor:false, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
        `}</Script>
        <noscript>
          <div>
            <img src="https://mc.yandex.ru/watch/115191239" style={{ position: "absolute", left: "-9999px" }} alt="" />
          </div>
        </noscript>
      </body>
    </html>
  );
}
