import type { MetadataRoute } from "next";
import { API_INTERNAL } from "@/lib/api";
import { SALARY_PAGES } from "@/lib/salaryPages";
import { IT_GLOSSARY } from "@/lib/itGlossary";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const base: MetadataRoute.Sitemap = [
    { url: "https://gitjob.ru", lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: "https://gitjob.ru/jobs", lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: "https://gitjob.ru/pulse", lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: "https://gitjob.ru/open-data", lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: "https://gitjob.ru/map", lastModified: now, changeFrequency: "hourly", priority: 0.85 },
    { url: "https://gitjob.ru/career", lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: "https://gitjob.ru/lucky", lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: "https://gitjob.ru/check", lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: "https://gitjob.ru/hiring-now", lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: "https://gitjob.ru/salary", lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: "https://gitjob.ru/guess", lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: "https://gitjob.ru/glossary", lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: "https://gitjob.ru/match", lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: "https://gitjob.ru/chat", lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: "https://gitjob.ru/post", lastModified: now, changeFrequency: "monthly", priority: 0.65 },
    { url: "https://gitjob.ru/changelog", lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: "https://gitjob.ru/for-companies", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: "https://gitjob.ru/guide/scam-alert", lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: "https://gitjob.ru/about", lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: "https://gitjob.ru/privacy", lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: "https://gitjob.ru/hackers", lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  for (const c of ["remote-350k", "remote-300k", "ai-llm", "foreign-currency", "junior-intern", "direct-employers", "fintech", "it-accredited", "relocation", "1c-erp", "tk-rf", "ip-gph-sz"]) {
    base.push({ url: `https://gitjob.ru/collections/${c}`, lastModified: now, changeFrequency: "daily", priority: 0.7 });
  }

  for (const sp of SALARY_PAGES) {
    base.push({ url: `https://gitjob.ru/salary/${sp.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.75 });
  }

  for (const g of IT_GLOSSARY) {
    base.push({ url: `https://gitjob.ru/glossary/${g.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.65 });
  }

  try {
    const res = await fetch(`${API_INTERNAL}/api/hubs`, { next: { revalidate: 300 } });
    if (res.ok) {
      const data = await res.json();
      for (const h of data.hubs || []) {
        if (h.indexable) {
          base.push({ url: `https://gitjob.ru/jobs/${h.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
        }
      }
    }
  } catch {}

  try {
    const cres = await fetch(`${API_INTERNAL}/api/companies?days=30&limit=400`, { next: { revalidate: 300 } });
    if (cres.ok) {
      const cdata = await cres.json();
      for (const c of cdata.companies || []) {
        base.push({ url: `https://gitjob.ru/company/${c.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.65 });
      }
    }
  } catch {}

  try {
    const vres = await fetch(`${API_INTERNAL}/api/sitemap-vacancies`, { next: { revalidate: 300 } });
    if (vres.ok) {
      const vdata = await vres.json();
      for (const v of vdata.items || []) {
        base.push({ url: `https://gitjob.ru/vacancy/${v.id}`, lastModified: new Date(v.published_at), changeFrequency: "daily", priority: 0.6 });
      }
    }
  } catch {}

  return base;
}
