"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import CareerChatCore from "@/components/CareerChatCore";
import BotAvatar from "@/components/BotAvatar";
import { uxTrack } from "@/lib/uxTrack";

const HINT_DISMISSED_KEY = "gitjob_chat_hint_dismissed_v1";
const AUTO_OPENED_KEY = "gitjob_career_chat_auto_opened_v1";

export default function CareerChatWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  // Auto-open expanded chat widget ONCE per user (first visit) after 5s so visitors notice the bot
  useEffect(() => {
    if (pathname === "/chat") return;
    let alreadyAutoOpened = false;
    try {
      alreadyAutoOpened = localStorage.getItem(AUTO_OPENED_KEY) === "1";
    } catch {
      alreadyAutoOpened = true;
    }
    if (!alreadyAutoOpened) {
      const t = setTimeout(() => {
        try {
          if (localStorage.getItem(AUTO_OPENED_KEY) === "1") return;
          localStorage.setItem(AUTO_OPENED_KEY, "1");
          localStorage.setItem(HINT_DISMISSED_KEY, "1");
        } catch {
          // ignore
        }
        setShowHint(false);
        setOpen(true);
        uxTrack("career_chat_auto_open", { label: pathname.slice(0, 60) });
      }, 5000);
      return () => clearTimeout(t);
    }
    // Returning visitor: show gentle one-time hint bubble if not dismissed
    try {
      if (localStorage.getItem(HINT_DISMISSED_KEY) === "1") return;
    } catch {
      return;
    }
    const t = setTimeout(() => setShowHint(true), 2500);
    return () => clearTimeout(t);
  }, [pathname]);

  // Allow any CTA button on the site (e.g. vacancy page) to open the widget directly
  useEffect(() => {
    const onOpenEvent = () => {
      try {
        localStorage.setItem(AUTO_OPENED_KEY, "1");
        localStorage.setItem(HINT_DISMISSED_KEY, "1");
      } catch {
        // ignore
      }
      setShowHint(false);
      setOpen(true);
    };
    window.addEventListener("gitjob:open-career-chat", onOpenEvent);
    return () => window.removeEventListener("gitjob:open-career-chat", onOpenEvent);
  }, []);

  // Close on Escape or outside click (like chatwoot-rag-bot UX)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [open]);

  // Don't float widget on the dedicated /chat page
  if (pathname === "/chat") return null;

  const dismissHint = () => {
    setShowHint(false);
    try {
      localStorage.setItem(HINT_DISMISSED_KEY, "1");
    } catch {
      // ignore
    }
  };

  const toggleOpen = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      dismissHint();
      try {
        localStorage.setItem(AUTO_OPENED_KEY, "1");
      } catch {
        // ignore
      }
      uxTrack("career_chat_open", { label: "widget_btn" });
    }
  };

  // On /vacancy/[id], mobile has a sticky bottom Apply bar (~60px) -> lift launcher above it
  const isVacancyPage = pathname.startsWith("/vacancy/");

  return (
    <div
      className={`fixed z-50 pointer-events-none ${
        open
          ? "top-2 right-2 bottom-2 left-2 sm:top-auto sm:left-auto sm:bottom-4 sm:right-4 flex flex-col sm:items-end gap-2"
          : `right-3 sm:right-4 flex flex-col items-end gap-2 ${
              isVacancyPage ? "bottom-[72px] sm:bottom-4" : "bottom-3 sm:bottom-4"
            }`
      }`}
    >
      {/* Chat panel: Safari-safe flex/min-h-0 full-height sheet on mobile, crisp floating card on desktop */}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Карьерный бот GitJob.ru (Бета)"
          className="pointer-events-auto flex flex-col min-h-0 w-full flex-1 sm:flex-none sm:w-[400px] sm:h-[min(600px,calc(100dvh-5.5rem))] rounded-2xl border border-[#D6CFC2] shadow-2xl overflow-hidden bg-[#FBF9F5] isolate"
        >
          <CareerChatCore compact onClose={() => setOpen(false)} />
        </div>
      )}

      {/* Gentle one-time welcome hint bubble (desktop/tablet only so mobile stays clean) */}
      {!open && showHint && (
        <div className="hidden sm:block pointer-events-auto max-w-[252px] rounded-2xl rounded-br-md bg-white/95 backdrop-blur border border-[#E7E1D6] shadow-md px-3 py-2 text-xs text-[#292524] leading-snug relative">
          <button
            type="button"
            onClick={dismissHint}
            aria-label="Скрыть подсказку"
            className="absolute top-1.5 right-2 text-[#A8A29E] hover:text-[#1C1917] text-sm cursor-pointer"
          >
            ×
          </button>
          <div onClick={toggleOpen} className="pr-4 cursor-pointer space-y-0.5">
            <div className="font-semibold text-[#1C1917]">
              Бот GitJob <span className="text-[#C2410C] font-semibold">бета</span>
            </div>
            <div className="text-[#57534E]">
              Подскажу вилки, вакансии или разберу резюме. Иногда могу ошибаться, но стараюсь!
            </div>
          </div>
        </div>
      )}

      {/* Compact, soft floating launcher button (hidden on mobile while chat sheet is open) */}
      <button
        ref={btnRef}
        type="button"
        onClick={toggleOpen}
        aria-label={open ? "Свернуть карьерный чат" : "Открыть карьерный чат GitJob (Бета)"}
        className={`pointer-events-auto group items-center gap-1.5 h-9 pl-1.5 pr-2.5 sm:h-10 sm:pl-2 sm:pr-3.5 rounded-full border transition-all cursor-pointer backdrop-blur ${
          open
            ? "hidden sm:inline-flex bg-[#EFEAE0] border-[#D6CFC2] text-[#44403C] shadow-sm hover:bg-[#E7E1D6] px-3"
            : "inline-flex bg-[#1C1917] border-[#292524] text-[#F7F4EE] shadow-[0_6px_20px_rgba(28,25,23,0.28)] hover:bg-[#292524] hover:border-[#C2410C]"
        }`}
      >
        {open ? (
          <span className="text-sm leading-none">×</span>
        ) : (
          <BotAvatar size={24} className="shrink-0 rounded-full" />
        )}
        <span className="text-[11px] sm:text-xs font-semibold whitespace-nowrap">
          {open ? "Свернуть" : (
            <>
              <span className="sm:hidden">Бот</span>
              <span className="hidden sm:inline">Спросить бота</span>
            </>
          )}
        </span>
        {!open && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#C2410C] text-white text-[9px] sm:text-[10px] font-semibold lowercase leading-none">
            бета
          </span>
        )}
      </button>
    </div>
  );
}
