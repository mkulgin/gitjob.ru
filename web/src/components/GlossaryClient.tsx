"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  GLOSSARY_CATEGORIES,
  IT_GLOSSARY,
  getCategoryLabel,
  type GlossaryCategory,
} from "@/lib/itGlossary";

export default function GlossaryClient() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<GlossaryCategory | "all">("all");
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const syncHash = () => {
      const h = window.location.hash.replace(/^#/, "").trim();
      setActiveHash(h);
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IT_GLOSSARY.filter((item) => {
      if (cat !== "all" && item.category !== cat) return false;
      if (!q) return true;
      const hay = `${item.term} ${(item.aliases || []).join(" ")} ${item.short} ${item.detail}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, cat]);

  return (
    <div className="space-y-6">
      {/* Search + Category filter */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск термина (например, DWH, Gatling, SIEM, eBPF, CDC)..."
            className="flex-1 h-10 px-3.5 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-900"
          />
          <div className="inline-flex items-center px-3 h-10 rounded-lg bg-neutral-100 text-xs font-mono text-neutral-700 shrink-0">
            Найдено: {filtered.length} из {IT_GLOSSARY.length}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCat("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              cat === "all"
                ? "bg-neutral-950 text-white border-neutral-950"
                : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
            }`}
          >
            Все ({IT_GLOSSARY.length})
          </button>
          {GLOSSARY_CATEGORIES.map((c) => {
            const cnt = IT_GLOSSARY.filter((x) => x.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  cat === c.id
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                {c.label} ({cnt})
              </button>
            );
          })}
        </div>
      </div>

      {/* Terms grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center text-sm text-neutral-600">
          По запросу «{query}» ничего не нашлось. Попробуйте ввести другое название или сбросить категорию.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isHighlighted = activeHash === item.slug;
            const searchQ = item.searchQuery || item.term.split(" / ")[0];
            return (
              <article
                key={item.slug}
                id={item.slug}
                className={`scroll-mt-24 rounded-xl border p-4 sm:p-5 space-y-2.5 transition-colors min-w-0 overflow-hidden ${
                  isHighlighted
                    ? "border-amber-500 bg-amber-50/50 ring-2 ring-amber-200"
                    : "border-neutral-200 bg-white hover:border-neutral-300"
                }`}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 break-words">
                    <h2 className="text-base sm:text-lg font-bold text-neutral-950">
                      <Link href={`/glossary/${item.slug}`} className="hover:underline underline-offset-4">
                        {item.term}
                      </Link>
                    </h2>
                    {item.aliases && item.aliases.length > 1 && (
                      <div className="text-[11px] text-neutral-500 font-mono">
                        {item.aliases.filter((a) => a !== item.term).join(" · ")}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 shrink-0">
                    {getCategoryLabel(item.category)}
                  </span>
                </div>

                <p className="text-sm font-medium text-neutral-900 leading-snug">
                  {item.short}
                </p>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  {item.detail}
                </p>

                <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/?q=${encodeURIComponent(searchQ)}`}
                    className="font-medium text-neutral-900 hover:underline underline-offset-4"
                  >
                    Вакансии с «{searchQ}» →
                  </Link>
                  <Link
                    href={`/glossary/${item.slug}`}
                    className="font-medium text-neutral-600 hover:text-neutral-950 hover:underline underline-offset-4"
                  >
                    Подробнее →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
