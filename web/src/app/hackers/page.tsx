import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Хакерам и исследователям безопасности | gitjob.ru",
  description:
    "Дружеское обращение к пентестерам и исследователям безопасности: gitjob.ru - открытый некоммерческий проект, помогите нам стать лучше.",
  alternates: { canonical: "https://gitjob.ru/hackers" },
};

export default function HackersPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <nav aria-label="Хлебные крошки" className="text-xs text-neutral-600">
        <Link href="/" className="hover:text-black underline underline-offset-4">
          ← Все вакансии
        </Link>
      </nav>

      <header className="space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-neutral-50 px-2.5 py-1 text-xs font-mono text-neutral-700">
          <span>👾</span>
          <span>Responsible Disclosure · без галстуков</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          Привет, хакер! Не ломай нас, пожалуйста :)
        </h1>
        <p className="text-base text-neutral-700 leading-relaxed">
          Если ты заглянул сюда с <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">sqlmap</code>, <code className="font-mono text-xs bg-neutral-100 px-1.5 py-0.5 rounded">ffuf</code> или просто из спортивного интереса - давай на секунду
          по-человечески.
        </p>
      </header>

      <div className="max-w-2xl overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
        <img
          src="/hackers-cat.jpg"
          alt="Кот в чёрном худи за ноутбуком с кофе просит не ломать некоммерческий проект"
          className="w-full h-auto block"
          loading="eager"
        />
      </div>

      <section className="space-y-4 text-sm sm:text-base text-neutral-800 leading-relaxed">
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/75 p-4 sm:p-5 space-y-3">
          <p>
            <strong className="text-neutral-950">gitjob.ru - полностью некоммерческий пет-проект.</strong>{" "}
            Здесь нет платных тарифов, рекламы, базы кредитных карт, личных кабинетов с паролями и даже
            персональных данных пользователей. Мы просто собираем живые IT-вакансии без шума и дублей, чтобы
            людям было проще находить нормальную работу.
          </p>
          <p>
            Ломать нас - это примерно как угонять старый велосипед у волонтёра: профита ноль, а кому-то
            придётся идти пешком.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-mono uppercase tracking-wider text-emerald-900 font-semibold">
            Если ты реально нашёл дырку
          </h2>
          <p className="text-neutral-800">
            Будем искренне признательны! Напиши напрямую автору проекта - разберёмся, быстро поправим и скажем
            большое человеческое спасибо (и при желании впишем твой ник в благодарности на этой странице).
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href="https://t.me/maximkulgin"
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-neutral-950 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              Написать автору в Telegram (@maximkulgin) ↗
            </a>
            <a
              href="/.well-known/security.txt"
              className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900 hover:text-black transition-colors"
            >
              security.txt
            </a>
          </div>
        </div>

        <p className="text-xs text-neutral-500">
          P.S. Если сам ищешь работу в AppSec / SOC / Pentest - загляни в наш{" "}
          <Link href="/jobs/security" className="underline underline-offset-4 hover:text-black">
            раздел вакансий по инфобезу
          </Link>
          , там регулярно попадаются живые задачи.
        </p>
      </section>
    </div>
  );
}
