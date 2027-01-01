import type { Metadata } from "next";
import Link from "next/link";
import CareerChatCore from "@/components/CareerChatCore";

export const metadata: Metadata = {
  title: "Карьерный ИИ-чат по базе IT-вакансий (Бета) | gitjob.ru",
  description:
    "Пообщайтесь с карьерным роботом GitJob.ru по базе ~2 000 живых прямых IT-вакансий: подберите роли, узнайте вилки, загрузите резюме (PDF/Word, 152-ФЗ без хранения) или проверьте работодателя.",
  alternates: { canonical: "https://gitjob.ru/chat" },
  openGraph: {
    title: "Карьерный ИИ-чат по базе вакансий (Бета) | gitjob.ru",
    description:
      "Диалог с роботом по ~2 000 живых прямых IT-вакансий, вилкам рынка и вашему резюме (PDF/Word, 152-ФЗ).",
    url: "https://gitjob.ru/chat",
    siteName: "gitjob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function ChatPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/"
            className="text-xs font-medium text-[#57534E] hover:text-[#1C1917] underline underline-offset-4"
          >
            ← Все вакансии
          </Link>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917]">
              Карьерный ИИ-чат по базе GitJob.ru
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74]/80 text-[#C2410C] text-xs font-bold uppercase tracking-wide">
              Бета-версия
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1">
            Робот ищет по живым прямым вакансиям, вилкам и компаниям GitJob.ru. Можно прикрепить резюме (PDF/Word) - ПДн вырезаются до ИИ, история хранится только в вашей вкладке.
          </p>
        </div>
        <Link
          href="/match"
          className="inline-flex items-center h-9 px-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] hover:border-[#15803D] text-[#166534] text-xs font-semibold transition-colors"
        >
          📄 Подробный разбор резюме + .md →
        </Link>
      </div>

      <CareerChatCore />
    </div>
  );
}
