import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import GuessClient from "@/components/GuessClient";

export const metadata: Metadata = {
  title: "Угадай зарплату по стеку - игра на реальных IT-вакансиях | GitJob.ru",
  description:
    "5 свежих прямых IT-вакансий без подсказок: угадай реальную зарплатную вилку по стеку и задачам, проверь чутьё рынка и кинь вызов коллеге.",
  alternates: { canonical: "https://gitjob.ru/guess" },
  openGraph: {
    title: "Угадай зарплату по стеку | GitJob.ru",
    description:
      "Проверь, насколько точно ты чувствуешь реальные зарплаты в IT на 5 свежих вакансиях.",
    url: "https://gitjob.ru/guess",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function GuessPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
          <Link href="/" className="hover:text-[#1C1917] underline underline-offset-4">
            ← Все вакансии
          </Link>
          <Link href="/salary" className="hover:text-[#1C1917] underline underline-offset-4">
            Калькулятор зарплат →
          </Link>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
          Угадай зарплату по стеку
        </h1>
        <p className="text-sm text-[#57534E]">
          5 реальных открытых вакансий из живой базы GitJob.ru. Проверьте глазомер по рынку и отправьте тот же раунд коллеге.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#E7E1D6] bg-white p-8 text-center text-sm text-[#57534E]">
            Загружаем раунд...
          </div>
        }
      >
        <GuessClient />
      </Suspense>
    </div>
  );
}
