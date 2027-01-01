import type { Metadata } from "next";
import Link from "next/link";
import ForCompaniesForm from "@/components/ForCompaniesForm";
import ForCompaniesBadgeBuilder from "@/components/ForCompaniesBadgeBuilder";

export const metadata: Metadata = {
  title: "Для компаний - подключите карьерный сайт бесплатно | gitjob.ru",
  description:
    "Бесплатное подключение карьерного сайта компании к агрегатору IT-вакансий gitjob.ru. Прямые отклики кандидатов на ваш сайт без оплаты и ручного дублирования.",
  alternates: { canonical: "https://gitjob.ru/for-companies" },
};

export default function ForCompaniesPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">
          ← Все вакансии
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          Для компаний и тимлидов: подключите свой карьерный сайт бесплатно
        </h1>
        <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
          Публикации на классических джоб-бордах стали дорогими, поэтому всё больше IT-команд выкладывают вакансии сначала у себя на сайте.
          gitjob.ru - открытый некоммерческий агрегатор: мы бесплатно подтягиваем свежие IT-позиции с вашего карьерного раздела и ведём кандидатов напрямую к вам.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-1">
          <div className="text-sm font-semibold text-neutral-950">Прямой отклик к вам</div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Кнопка отклика ведёт прямо на карточку вакансии на вашем сайте или в вашу ATS - без посредников и закрытых баз.
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-1">
          <div className="text-sm font-semibold text-neutral-950">Автообновление</div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Бот бережно проверяет новые IT-вакансии, структурирует стек и вилку и снимает позицию с ленты, как только вы закрываете её на сайте.
          </p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-1">
          <div className="text-sm font-semibold text-neutral-950">Профиль доверия</div>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Вакансии с официального сайта компании получают бейдж «С сайта компании», карточку работодателя и попадают в Telegram-бот подписчиков.
          </p>
        </div>
      </div>

      <ForCompaniesForm />

      <div className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div>
          <div className="font-semibold text-neutral-950">Нет отдельной страницы /careers?</div>
          <p className="text-xs text-neutral-600 mt-0.5">
            Можно бесплатно разместить конкретную IT-вакансию напрямую через короткую форму без регистрации.
          </p>
        </div>
        <a
          href="/post"
          className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 shrink-0"
        >
          Разместить вакансию напрямую →
        </a>
      </div>

      <ForCompaniesBadgeBuilder />

      <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-5 text-xs text-neutral-600 space-y-2 leading-relaxed">
        <div className="font-semibold text-neutral-900">Как это работает технически</div>
        <p>
          Мы читаем открытую микроразметку <code className="px-1 py-0.5 bg-neutral-100 rounded">schema.org/JobPosting</code>,
          публичный <code className="px-1 py-0.5 bg-neutral-100 rounded">sitemap.xml</code>, HTML-списки вакансий и открытые витрины
          (<strong>Huntflow</strong>, <strong>Potok</strong>, <strong>FriendWork</strong>, <strong>Talantix</strong>, <strong>Skillaz</strong>, <strong>TeamForce</strong>, <strong>Greenhouse</strong>, <strong>Ashby</strong>) со строгим соблюдением <code className="px-1 py-0.5 bg-neutral-100 rounded">robots.txt</code>.
        </p>
        <p>
          Если нужно быстро снять конкретную вакансию или отключить сайт - напишите на{" "}
          <a href="mailto:abuse@gitjob.ru" className="text-neutral-900 underline underline-offset-4">abuse@gitjob.ru</a>,
          убираем в течение 24 часов. По любым вопросам о проекте и подключении также можно написать напрямую автору - Максиму в Telegram:{" "}
          <a href="https://t.me/maximkulgin" target="_blank" rel="nofollow noopener noreferrer" className="text-neutral-900 font-medium underline underline-offset-4">@maximkulgin ↗</a>.
        </p>
      </div>
    </div>
  );
}
