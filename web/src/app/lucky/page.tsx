import type { Metadata } from "next";
import LuckyClient, { LuckyPayload } from "@/components/LuckyClient";
import { API_INTERNAL } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Мне повезёт - случайная IT-вакансия с высокой зарплатой выше рынка | GitJob.ru",
  description:
    "Испытайте удачу: случайная свежая IT-вакансия с открытой высокой вилкой выше медианы рынка, проверкой компании по ФНС и прямым откликом.",
  alternates: { canonical: "https://gitjob.ru/lucky" },
  openGraph: {
    title: "🎲 Мне повезёт - случайная IT-вакансия выше рынка | GitJob.ru",
    description:
      "Выпадают только свежие прямые IT-вакансии с открытой высокой зарплатой выше медианы рынка.",
    url: "https://gitjob.ru/lucky",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

async function fetchInitialLucky(): Promise<LuckyPayload | null> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/lucky?count=10`, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function LuckyPage() {
  const initial = await fetchInitialLucky();
  return <LuckyClient initial={initial} />;
}
