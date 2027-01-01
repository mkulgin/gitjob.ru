import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Как распознать скам в IT-вакансиях - практический гайд | gitjob.ru",
  description: "Чек-лист для разработчиков: как проверить работодателя по ЕГРЮЛ, распознать фейковые тестовые, крипто-скам и подозрительные предложения в Telegram.",
  alternates: { canonical: "https://gitjob.ru/guide/scam-alert" },
  openGraph: { title: "Как распознать скам в IT-вакансиях | gitjob.ru", description: "Практический чек-лист безопасности для IT-соискателей в Telegram.", url: "https://gitjob.ru/guide/scam-alert", siteName: "gitjob.ru", type: "website", images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }] },
};

export default function ScamAlertPage() {
  return (
    <article className="max-w-3xl space-y-6 text-[15px] sm:text-[16px] leading-[1.68] text-neutral-800">
      <div>
        <Link href="/" className="text-xs text-neutral-600 hover:text-black underline underline-offset-4">← Все вакансии</Link>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 mt-2">
          Как распознать скам в IT-вакансиях
        </h1>
        <p className="text-xs text-neutral-600 mt-1">Практический чек-лист безопасности для соискателей в Telegram</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-neutral-950">1. Никогда не запускайте незнакомый код на основной машине</h2>
        <p>
          Самая частая схема 2025–2026 годов - «тестовое задание» с приватным репозиторием, в котором спрятан вредоносный <code>postinstall</code>-скрипт (npm/pip) или бинарник, ворующий SSH-ключи, куки браузера и криптокошельки. Открывайте чужие репозитории только в изолированном контейнере/ВМ.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-neutral-950">2. Проверяйте юрлицо по ЕГРЮЛ и официальный сайт</h2>
        <p>
          На <strong>gitjob.ru</strong> рядом с каждой компанией мы автоматически показываем данные ЕГРЮЛ (ИНН, год регистрации, ИТ-ОКВЭД, штат, выручка) и сводку с официального сайта. Если обещают «крупный финтех на $8000», а сайта и юрлица нет - повод насторожиться.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-neutral-950">3. Никаких предоплат, «верификации карты» и установки сторонних мессенджеров</h2>
        <p>
          Настоящий работодатель никогда не просит оплатить «обучение», «пропуск», «выпуск корпоративной карты» или установить малоизвестный видеозвонок по ссылке из архива.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-bold text-neutral-950">4. Быстрая проверка через @gitjobru_bot</h2>
        <p>
          Если нашли вакансию в стороннем Telegram-канале - просто перешлите её нашему боту{" "}
          <a href="https://t.me/gitjobru_bot" target="_blank" rel="nofollow noopener noreferrer" className="underline font-medium text-neutral-950">
            @gitjobru_bot ↗
          </a>
          . За 3 секунды он проверит компанию по ФНС, сравнит вилку с медианой рынка и покажет, как часто этот контакт публикует объявления.
        </p>
      </section>
    </article>
  );
}
