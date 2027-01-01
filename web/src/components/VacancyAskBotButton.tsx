"use client";

import { uxTrack } from "@/lib/uxTrack";

export default function VacancyAskBotButton({ vacancyId }: { vacancyId: number }) {
  return (
    <div className="my-4">
      <button
        type="button"
        onClick={() => {
          uxTrack("career_chat_open", { label: `vacancy_cta:${vacancyId}` });
          window.dispatchEvent(new CustomEvent("gitjob:open-career-chat"));
        }}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-[#E7E1D6] bg-[#FFFBF5] hover:border-[#C2410C] text-left transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#C2410C] mt-0.5 shrink-0"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#1C1917]">
              Разобрать эту вакансию с карьерным роботом
            </div>
            <div className="text-xs text-[#78716C] mt-0.5">
              Напишет живой отклик, разберёт риски компании или проведёт мини-собес
            </div>
          </div>
        </div>
        <span className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#D6CFC2] text-[#1C1917]">
          Открыть
        </span>
      </button>
    </div>
  );
}
