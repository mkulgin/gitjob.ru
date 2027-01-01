import type { Metadata } from "next";
import EmployerCheckClient, { CheckedCompany } from "@/components/EmployerCheckClient";
import { API_INTERNAL } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const yr = new Date().getFullYear();

  if (q) {
    try {
      const res = await fetch(`${API_INTERNAL}/api/check-company?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = await res.json();
        const c = (d.items || [])[0];
        if (c) {
          const title = `Проверка ${c.name} (ИНН ${c.inn}) - ФНС, суды и связи | GitJob.ru`;
          const desc = `Досье ${c.legal_name || c.name} (ИНН ${c.inn}): выручка и прибыль ФНС, ИТ-аккредитация, арбитражные суды КАД, долги ФССП, проверки Роструда и граф связанных юрлиц.`;
          const ogImg = `https://gitjob.ru/card/check?q=${encodeURIComponent(c.inn || q)}`;
          return {
            title,
            description: desc,
            alternates: { canonical: "https://gitjob.ru/check" },
            openGraph: {
              title,
              description: desc,
              url: `https://gitjob.ru/check?q=${encodeURIComponent(c.inn || q)}`,
              siteName: "GitJob.ru",
              type: "website",
              images: [{ url: ogImg, width: 1200, height: 630 }],
            },
          };
        }
      }
    } catch {
      // fallback to default metadata
    }
  }

  return {
    title: `Проверить IT-работодателя по ИНН, ФНС, судам и связям в ${yr} | GitJob.ru`,
    description:
      "Бесплатная проверка IT-компании перед оффером: выручка и прибыль за 4 года (ФНС), арбитражные суды КАД, долги ФССП, проверки Роструда, госконтракты 44-ФЗ и граф связанных юрлиц.",
    alternates: { canonical: "https://gitjob.ru/check" },
    openGraph: {
      title: "Проверить IT-работодателя по ФНС, судам и связям за 5 секунд | GitJob.ru",
      description:
        "Выручка, прибыль, ИТ-аккредитация, суды КАД, ФССП, проверки Роструда и граф учредителей по открытым госреестрам.",
      url: "https://gitjob.ru/check",
      siteName: "GitJob.ru",
      type: "website",
      images: [{ url: "https://gitjob.ru/card/check", width: 1200, height: 630 }],
    },
  };
}

async function fetchFeatured(): Promise<CheckedCompany[]> {
  try {
    const res = await fetch(`${API_INTERNAL}/api/check-company`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return data.items || [];
  } catch {
    return [];
  }
}

export default async function CheckEmployerPage() {
  const featured = await fetchFeatured();
  return <EmployerCheckClient initialFeatured={featured} />;
}
