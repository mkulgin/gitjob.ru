import type { Metadata } from "next";
import Link from "next/link";
import DirectPostForm from "@/components/DirectPostForm";

export const metadata: Metadata = {
  title: "Разместить IT-вакансию бесплатно напрямую - GitJob.ru",
  description:
    "Бесплатная публикация прямой IT-вакансии от тимлида или HR на GitJob.ru без регистрации и комиссий. Быстрая модерация и рассылка целевым кандидатам в Telegram.",
  alternates: { canonical: "https://gitjob.ru/post" },
};

export default function PostVacancyPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <header className="space-y-2 border-b border-neutral-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
          Разместить IT-вакансию бесплатно
        </h1>
        <p className="text-sm text-neutral-600">
          Для тимлидов, CTO, основателей и внутренних HR-команд. Без регистрации, платных тарифов и посредников:
          вакансия проходит быструю ручную проверку, попадает в ленту, в Telegram-подписки кандидатов и в поиск.
        </p>
      </header>

      <DirectPostForm />

      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700 flex flex-wrap items-center justify-between gap-2">
        <span>У компании уже есть свой раздел /careers и много открытых ролей?</span>
        <Link href="/for-companies" className="font-semibold text-neutral-950 hover:underline underline-offset-4">
          Подключить автосбор сайта компании →
        </Link>
      </div>
    </div>
  );
}
