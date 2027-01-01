"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const KEY = "gitjob_cookie_ok";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setVisible(true);
    } catch {}
  }, []);

  if (!visible) return null;

  const accept = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setVisible(false);
  };

  const isVacancyPage = Boolean(pathname && pathname.startsWith("/vacancy/"));
  const bottomPos = isVacancyPage ? "bottom-[116px] sm:bottom-3" : "bottom-[62px] sm:bottom-3";

  return (
    <div
      role="region"
      aria-label="Уведомление о cookie"
      className={`fixed ${bottomPos} left-3 right-3 sm:left-4 sm:right-auto sm:max-w-md z-40 rounded-lg border border-neutral-300 bg-white/95 backdrop-blur px-3 py-2 shadow-md text-[11px] sm:text-xs text-neutral-700 flex items-center justify-between gap-2.5`}
    >
      <p className="leading-snug">
        Cookie для фильтров и лёгкая аналитика без Вебвизора.{" "}
        <Link href="/privacy" className="underline text-neutral-950 hover:text-black">
          Подробнее
        </Link>
      </p>
      <button
        type="button"
        onClick={accept}
        className="shrink-0 px-2.5 py-1 rounded-md bg-black text-white font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
      >
        Понятно
      </button>
    </div>
  );
}
