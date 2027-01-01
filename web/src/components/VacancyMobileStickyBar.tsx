"use client";

import { useEffect, useState } from "react";
import { uxTrack } from "@/lib/uxTrack";

const APPLIED_KEY = "gitjob_applied_map";

interface Props {
  vacancyId: number;
  primaryHref: string;
  primaryLabel: string;
  topLine: string;
  hasCompany: boolean;
  hasInn: boolean;
  roleBotHref: string;
}

export default function VacancyMobileStickyBar({
  vacancyId,
  primaryHref,
  primaryLabel,
  topLine,
  hasCompany,
  hasInn,
  roleBotHref,
}: Props) {
  const [applied, setApplied] = useState(false);
  const [showTgHint, setShowTgHint] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(APPLIED_KEY);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && typeof obj === "object" && obj[String(vacancyId)]) setApplied(true);
      }
    } catch {}
  }, [vacancyId]);

  const handleApply = () => {
    setApplied(true);
    setShowTgHint(true);
    try {
      const raw = localStorage.getItem(APPLIED_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      const next = obj && typeof obj === "object" ? { ...obj, [String(vacancyId)]: new Date().toISOString() } : { [String(vacancyId)]: new Date().toISOString() };
      localStorage.setItem(APPLIED_KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#E7E1D6] bg-[#FBF9F5]/95 backdrop-blur px-3 py-2.5 shadow-[0_-4px_16px_rgba(28,25,23,0.08)]">
      {showTgHint && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/90 px-2.5 py-1.5 text-[11px] text-emerald-950">
          <a
            href={roleBotHref}
            target="_blank"
            rel="nofollow noopener noreferrer"
            onClick={() => uxTrack("bot_cta_click", { label: "post_apply_mobile_sticky" })}
            className="font-semibold underline underline-offset-2 truncate"
          >
            🔔 Получать похожие свежие в @gitjobru_bot →
          </a>
          <button
            type="button"
            onClick={() => setShowTgHint(false)}
            aria-label="Скрыть"
            className="shrink-0 text-neutral-500 px-1"
          >
            ×
          </button>
        </div>
      )}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex flex-col">
          <span className="text-xs font-mono font-bold text-neutral-950 truncate">{topLine}</span>
          {hasCompany && (
            <a
              href="#company-fns"
              className="text-[11px] font-medium text-emerald-700 hover:text-emerald-900 truncate"
            >
              {hasInn ? "ФНС и стабильность ↓" : "О компании ↓"}
            </a>
          )}
        </div>
        <a
          href={primaryHref}
          target="_blank"
          rel="nofollow noopener noreferrer"
          onClick={handleApply}
          className="shrink-0 inline-flex items-center justify-center h-10 px-4 text-xs font-semibold bg-[#C2410C] text-white rounded-xl active:bg-[#9A3412] transition-colors"
        >
          {applied ? `${primaryLabel.replace(" ↗", "")} ✓` : primaryLabel}
        </a>
      </div>
    </div>
  );
}
