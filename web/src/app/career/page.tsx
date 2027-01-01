import type { Metadata } from "next";
import Link from "next/link";
import { API_INTERNAL, safeJsonLd } from "@/lib/api";
import CareerClient, { type InsightsData } from "@/components/CareerClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Кем стать в IT - выбор профессии по живым вакансиям и зарплатам | GitJob.ru",
  description:
    "На кого учиться в IT прямо сейчас: честный рейтинг 17 IT-направлений по реальному спросу, медианным зарплатам, доле удалёнки и числу вакансий для Junior и стажёров.",
  alternates: { canonical: "https://gitjob.ru/career" },
  openGraph: {
    title: "Кем стать в IT - живой гайд по рынку вакансий | GitJob.ru",
    description:
      "Интерактивный подбор IT-профессии и рейтинг 17 направлений на основе реальных открытых вакансий без рекламы курсов.",
    url: "https://gitjob.ru/career",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

const FAQ_ITEMS = [
  {
    q: "На какое направление проще всего войти новичку (Junior / стажёр)?",
    a: "Ориентируйтесь на вкладку «Джунам и стажёрам» в рейтинге выше - она в реальном времени считает открытые стажировки и Junior-вакансии по каждому направлению. Традиционно больше всего входных ролей в Backend, аналитике, QA и техподдержке (L1-L3).",
  },
  {
    q: "Где в IT сейчас больше всего удалённых вакансий?",
    a: "Переключите сортировку на «По % удалёнки». Наибольшая доля удалённой работы стабильно держится в разработке (Backend, Frontend, Fullstack, Mobile), DevOps/SRE и Data/AI.",
  },
  {
    q: "Откуда берутся цифры по спросу и зарплатам на этой странице?",
    a: "Все показатели считаются автоматически по актуальным открытым вакансиям в базе GitJob.ru (из прямых карьерных сайтов компаний и профильных IT-каналов). Медианная вилка рассчитывается только по вакансиям с открытой зарплатой в рублях.",
  },
  {
    q: "Как понять, подхожу ли я под конкретную вакансию уже сейчас?",
    a: "Откройте любую интересную вакансию на GitJob.ru и нажмите «⚡ Подхожу ли я? (15 сек)» - там есть быстрый чек-лист навыков и 3 практических инженерных кейса по реальным задачам этой роли.",
  },
];

async function getInsights(): Promise<InsightsData | null> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/insights`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function CareerPage() {
  const data = await getInsights();

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const bcLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Главная", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Кем стать в IT", item: "https://gitjob.ru/career" },
    ],
  };

  return (
    <div className="py-4 sm:py-6 space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(bcLd) }} />

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <Link href="/" className="hover:text-neutral-900 dark:hover:text-white transition-colors">
            ← Все вакансии
          </Link>
          <span>/</span>
          <span>Кем стать в IT</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100">
          Кем стать в IT? Живой срез рынка
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl">
          {data
            ? `Честный рейтинг 17 направлений на основе ${data.total_vacancies} актуальных открытых вакансий GitJob.ru. Данные пересчитываются автоматически.`
            : "Честный рейтинг IT-направлений на основе актуальных открытых вакансий GitJob.ru."}
        </p>
      </div>

      {data ? (
        <CareerClient data={data} />
      ) : (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-8 text-center text-sm text-neutral-500">
          Временно не удалось загрузить срез рынка - попробуйте обновить страницу через пару секунд.
        </div>
      )}

      {/* Honest FAQ */}
      <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
        <h2 className="text-lg font-bold text-neutral-950 dark:text-neutral-100">
          Частые вопросы о выборе IT-профессии
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 p-4 space-y-1.5"
            >
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-neutral-100">
                {item.q}
              </h3>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
