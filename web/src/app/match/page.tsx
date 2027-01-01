import type { Metadata } from "next";
import Link from "next/link";
import MatchClient from "@/components/MatchClient";

export const metadata: Metadata = {
  title: "ИИ-разбор резюме (PDF / Word), оценка вилки и подбор IT-вакансий | gitjob.ru",
  description:
    "Загрузите резюме PDF или Word (.docx): автоматически вырежем личные данные по 152-ФЗ, сверим с базой живых вакансий gitjob.ru, оценим грейд и вилку, дадим советы и улучшенную версию резюме бесплатно.",
  alternates: { canonical: "https://gitjob.ru/match" },
  openGraph: {
    title: "ИИ-разбор резюме (PDF / Word) и сверка с рынком | gitjob.ru",
    description:
      "Бесплатный разбор резюме PDF/DOCX без сохранения ПДн: реальная вилка рынка, пробелы в стеке по базе вакансий, советы и улучшенная версия.",
    url: "https://gitjob.ru/match",
    siteName: "gitjob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function MatchPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4"
          >
            ← Все вакансии
          </Link>
          <a
            href="https://t.me/gitjobru_bot"
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] hover:border-[#15803D] px-3 py-1 rounded-full transition-colors"
          >
            <span>🤖</span>
            <span>Можно и в Telegram-боте (/resume) ↗</span>
          </a>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
            Разбор резюме и сверка с рынком IT
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] leading-relaxed max-w-2xl">
            Загрузите PDF или Word - сверим ваш опыт с живой базой прямых вакансий GitJob.ru, покажем реальную зарплатную вилку, каких навыков не хватает для роста и соберём обновлённую версию резюме.
          </p>
        </div>

        {/* 3-step trust & workflow strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          <div className="flex items-start gap-2.5 rounded-xl bg-white/80 border border-[#E7E1D6] px-3.5 py-2.5">
            <span className="shrink-0 w-6 h-6 rounded-lg bg-[#FFF7ED] border border-[#FDBA74]/70 text-[#C2410C] text-xs font-bold flex items-center justify-center">
              1
            </span>
            <div className="text-xs leading-snug">
              <div className="font-semibold text-[#1C1917]">Без регистрации</div>
              <div className="text-[#78716C]">PDF, Word (.docx), TXT или текст</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl bg-white/80 border border-[#E7E1D6] px-3.5 py-2.5">
            <span className="shrink-0 w-6 h-6 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs font-bold flex items-center justify-center">
              2
            </span>
            <div className="text-xs leading-snug">
              <div className="font-semibold text-[#1C1917]">Обезличивание (152-ФЗ)</div>
              <div className="text-[#78716C]">ФИО и контакты режем до ИИ, не храним</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl bg-white/80 border border-[#E7E1D6] px-3.5 py-2.5">
            <span className="shrink-0 w-6 h-6 rounded-lg bg-[#F7F4EE] border border-[#D6CFC2] text-[#44403C] text-xs font-bold flex items-center justify-center">
              3
            </span>
            <div className="text-xs leading-snug">
              <div className="font-semibold text-[#1C1917]">Живая база GitJob.ru</div>
              <div className="text-[#78716C]">Реальные вилки, спрос на стек и вакансии</div>
            </div>
          </div>
        </div>
      </header>

      <MatchClient />
    </div>
  );
}
