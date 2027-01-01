import type { Metadata } from "next";
import Link from "next/link";
import GlossaryClient from "@/components/GlossaryClient";
import { IT_GLOSSARY } from "@/lib/itGlossary";
import { safeJsonLd } from "@/lib/api";

export const metadata: Metadata = {
  title: "Словарь редких IT-терминов из вакансий (DWH, Gatling, eBPF, SIEM) - GitJob.ru",
  description:
    "Человеческие объяснения редких и узкопрофильных IT-терминов, которые встречаются в описаниях вакансий: DWH, CDC, dbt, Gatling, k6, eBPF, Istio, SIEM, SOAR, CQRS, ERP, WMS и другие.",
  alternates: { canonical: "https://gitjob.ru/glossary" },
  openGraph: {
    title: "Словарь редких IT-терминов из вакансий - GitJob.ru",
    description: "Короткие и понятные объяснения специфичных IT-терминов и аббревиатур без канцелярита.",
    url: "https://gitjob.ru/glossary",
    siteName: "GitJob.ru",
    type: "website",
    images: [{ url: "https://gitjob.ru/opengraph-image", width: 1200, height: 630 }],
  },
};

export default function GlossaryPage() {
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "GitJob.ru", item: "https://gitjob.ru" },
      { "@type": "ListItem", position: 2, name: "Словарь IT-терминов", item: "https://gitjob.ru/glossary" },
    ],
  };

  const definedTermSetLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: "Словарь редких IT-терминов из вакансий GitJob.ru",
    url: "https://gitjob.ru/glossary",
    hasDefinedTerm: IT_GLOSSARY.map((item) => ({
      "@type": "DefinedTerm",
      name: item.term,
      description: item.short,
      url: `https://gitjob.ru/glossary/${item.slug}`,
    })),
  };

  return (
    <div className="space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(definedTermSetLd) }} />

      <header className="space-y-2 border-b border-neutral-200 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
            Словарь IT-терминов из вакансий
          </h1>
          <Link
            href="/"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:border-neutral-900"
          >
            ← К ленте вакансий
          </Link>
        </div>
        <p className="text-sm text-neutral-600 max-w-3xl">
          Собрали {IT_GLOSSARY.length} специфичных терминов и аббревиатур, которые часто встречаются в описаниях вакансий,
          но не всегда очевидны с первого взгляда. В карточках вакансий эти термины аккуратно подчёркнуты пунктиром -
          достаточно навести мышку (или нажать на телефоне), чтобы сразу увидеть короткую подсказку.
        </p>
      </header>

      <GlossaryClient />
    </div>
  );
}
