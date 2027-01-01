"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavIconKind =
  | "jobs"
  | "companies"
  | "check"
  | "match"
  | "chat"
  | "salary"
  | "map"
  | "pulse"
  | "career"
  | "lucky"
  | "saved";

interface NavItem {
  href: string;
  label: string;
  desc: string;
  icon: NavIconKind;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Вакансии",
    desc: "Живая лента прямых IT-позиций",
    icon: "jobs",
  },
  {
    href: "/hiring-now",
    label: "Компании",
    desc: "Кто сейчас нанимает и проверка ФНС",
    icon: "companies",
    matchPrefix: "/company",
  },
  {
    href: "/check",
    label: "Проверка компании",
    desc: "ФНС, суды, ФССП, Роструд и граф связей",
    icon: "check",
    matchPrefix: "/check",
  },
  {
    href: "/match",
    label: "Разбор резюме (ИИ)",
    desc: "PDF/Word: оценка, вилка рынка и новая версия",
    icon: "match",
    matchPrefix: "/match",
  },
  {
    href: "/chat",
    label: "Карьерный чат (бета)",
    desc: "Диалог с роботом по базе ~2 000 вакансий и резюме",
    icon: "chat",
    matchPrefix: "/chat",
  },
  {
    href: "/salary",
    label: "Зарплаты",
    desc: "Вилки за 30 дней и калькулятор НДФЛ 13%-22%",
    icon: "salary",
    matchPrefix: "/salary",
  },
  {
    href: "/guess",
    label: "Угадай зарплату",
    desc: "5 реальных вакансий: проверь чутьё рынка и кинь вызов",
    icon: "lucky",
    matchPrefix: "/guess",
  },
  {
    href: "/map",
    label: "Карта",
    desc: "Живая карта IT-вакансий России",
    icon: "map",
    matchPrefix: "/map",
  },
  {
    href: "/pulse",
    label: "Пульс",
    desc: "Аналитика и тренды рынка",
    icon: "pulse",
    matchPrefix: "/pulse",
  },
  {
    href: "/career",
    label: "Кем стать?",
    desc: "Навигатор по 17 IT-профессиям",
    icon: "career",
    matchPrefix: "/career",
  },
  {
    href: "/lucky",
    label: "Мне повезёт",
    desc: "Случайная вакансия с вилкой выше рынка",
    icon: "lucky",
    matchPrefix: "/lucky",
  },
  {
    href: "/?saved=1",
    label: "Избранное и отклики",
    desc: "Сохранённые вакансии и трекер статусов",
    icon: "saved",
  },
];

function NavIcon({ kind, active }: { kind: NavIconKind; active: boolean }) {
  const cls = active ? "text-[#C2410C]" : "text-[#78716C]";
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: `mt-0.5 shrink-0 ${cls}`,
    "aria-hidden": true,
  };
  switch (kind) {
    case "jobs":
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case "companies":
      return (
        <svg {...common}>
          <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
          <path d="M9 9h.01M9 13h.01M9 17h.01" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "match":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M9 13h6M9 17h4" />
        </svg>
      );
    case "chat":
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "salary":
      return (
        <svg {...common}>
          <path d="M6 4h8a4 4 0 0 1 0 8H6zM6 12v8M4 16h9" />
        </svg>
      );
    case "map":
      return (
        <svg {...common}>
          <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z" />
          <path d="M9 3v15M15 6v15" />
        </svg>
      );
    case "pulse":
      return (
        <svg {...common}>
          <path d="M3 12h4l3-7 4 14 3-7h4" />
        </svg>
      );
    case "career":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z" />
        </svg>
      );
    case "lucky":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <circle cx="9" cy="9" r="1" fill="currentColor" />
          <circle cx="15" cy="9" r="1" fill="currentColor" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
          <circle cx="9" cy="15" r="1" fill="currentColor" />
          <circle cx="15" cy="15" r="1" fill="currentColor" />
        </svg>
      );
    case "saved":
      return (
        <svg {...common}>
          <path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z" />
        </svg>
      );
  }
}

export default function SiteNavMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() || "/";
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  const isActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/" || pathname.startsWith("/jobs");
    if (pathname === item.href) return true;
    if (item.matchPrefix && pathname.startsWith(item.matchPrefix)) return true;
    return false;
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="site-nav-dropdown"
        data-testid="site-nav-menu-btn"
        className={`inline-flex items-center gap-1 sm:gap-2 h-8 sm:h-9 px-2 sm:px-3 rounded-lg border text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer select-none shrink-0 ${
          open
            ? "border-[#1C1917] bg-[#1C1917] text-white"
            : "border-[#D6CFC2] bg-white text-[#1C1917] hover:border-[#1C1917] hover:bg-[#F7F4EE]"
        }`}
      >
        {open ? (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
        <span>Меню</span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <nav
        id="site-nav-dropdown"
        aria-label="Основная навигация"
        className={
          open
            ? "fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto top-[54px] sm:top-full sm:mt-2 sm:w-[340px] z-50 rounded-2xl border border-[#E7E1D6] bg-white p-2 shadow-xl"
            : "hidden"
        }
      >
        <div className="grid grid-cols-1 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                  active
                    ? "bg-[#F7F4EE] text-[#1C1917]"
                    : "text-[#292524] hover:bg-[#FBF9F5] hover:text-[#1C1917]"
                }`}
              >
                <NavIcon kind={item.icon} active={active} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold leading-snug">
                    <span>{item.label}</span>
                    {active && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C] inline-block" aria-hidden="true" />
                    )}
                  </span>
                  <span className="block text-xs text-[#78716C] leading-snug mt-0.5">
                    {item.desc}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
