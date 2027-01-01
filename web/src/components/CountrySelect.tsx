"use client";

import { useEffect, useRef, useState } from "react";
import { CountryFlag, getCountryLabel } from "./CountryFlag";

const CIS_OPTIONS = [
  { code: "RU", label: "Россия", alwaysShow: true },
  { code: "KZ", label: "Казахстан", alwaysShow: true },
  { code: "BY", label: "Беларусь", alwaysShow: true },
  { code: "UZ", label: "Узбекистан", alwaysShow: true },
  { code: "AM", label: "Армения", alwaysShow: false },
  { code: "GE", label: "Грузия", alwaysShow: false },
  { code: "KG", label: "Киргизия", alwaysShow: false },
  { code: "AZ", label: "Азербайджан", alwaysShow: false },
  { code: "CIS", label: "Все СНГ (без РФ)", alwaysShow: true },
];

const RELOC_OPTIONS = [
  { code: "CY", label: "Кипр" },
  { code: "RS", label: "Сербия" },
  { code: "AE", label: "ОАЭ" },
  { code: "ABROAD", label: "Все зарубежные (не РФ)" },
];

export default function CountrySelect({
  value,
  onChange,
  counts,
  variant = "desktop",
}: {
  value: string;
  onChange: (code: string) => void;
  counts?: Record<string, number>;
  variant?: "desktop" | "mobile" | "chip";
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const isChip = variant === "chip";
  const isMobile = variant === "mobile";

  const updatePos = () => {
    if (!isChip || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const menuW = 240;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
    const left = Math.max(8, Math.min(rect.left, vw - menuW - 8));
    setMenuPos({ top: rect.bottom + 6, left, width: menuW });
  };

  useEffect(() => {
    if (!open) return;
    if (isChip) updatePos();
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onScrollOrResize() {
      if (isChip) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    if (isChip) {
      window.addEventListener("scroll", onScrollOrResize, true);
      window.addEventListener("resize", onScrollOrResize);
    }
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      if (isChip) {
        window.removeEventListener("scroll", onScrollOrResize, true);
        window.removeEventListener("resize", onScrollOrResize);
      }
    };
  }, [open, isChip]);

  const btnCls = isChip
    ? `inline-flex items-center gap-1.5 min-h-[28px] px-2.5 py-1 rounded-md border cursor-pointer transition-colors whitespace-nowrap shrink-0 text-xs ${
        value
          ? "border-neutral-900 bg-neutral-900 text-white font-medium"
          : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-900 hover:text-black"
      }`
    : isMobile
    ? `w-full h-10 px-3 text-sm rounded-lg border bg-white flex items-center justify-between gap-2 cursor-pointer ${
        value ? "border-neutral-950 text-neutral-950 font-medium" : "border-neutral-300 text-neutral-800"
      }`
    : `h-9 px-2.5 text-sm rounded-lg border bg-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
        value ? "border-neutral-950 text-neutral-950 font-medium" : "border-neutral-300 text-neutral-700 hover:border-neutral-900"
      }`;

  const visibleCis = CIS_OPTIONS.filter((opt) => {
    if (opt.alwaysShow || value === opt.code) return true;
    if (!counts || Object.keys(counts).length === 0) return true;
    return (counts[opt.code] ?? 0) > 0;
  });

  const renderCount = (code: string) => {
    const n = counts?.[code];
    if (typeof n !== "number" || n <= 0) return null;
    return <span className="ml-auto text-[11px] tabular-nums text-neutral-400">{n}</span>;
  };

  return (
    <div ref={rootRef} className={isMobile ? "relative w-full" : "relative shrink-0"}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open && isChip) updatePos();
          setOpen((o) => !o);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Фильтр по стране"
        className={btnCls}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {value ? (
            <>
              <CountryFlag code={value} size={isChip ? "xs" : "sm"} />
              <span className="truncate">{getCountryLabel(value)}</span>
            </>
          ) : (
            <span>{isChip ? "🌍 Страна" : "Любая страна"}</span>
          )}
        </span>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`shrink-0 transition-transform ${
            isChip && value ? "text-white/80" : "text-neutral-500"
          } ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          style={isChip && menuPos ? { position: "fixed", top: menuPos.top, left: menuPos.left, width: menuPos.width } : undefined}
          className={
            isChip
              ? "z-[70] rounded-xl border border-neutral-200 bg-white shadow-xl py-1.5 max-h-80 overflow-y-auto"
              : `absolute left-0 mt-1.5 z-50 rounded-xl border border-neutral-200 bg-white shadow-lg py-1.5 max-h-80 overflow-y-auto ${
                  isMobile ? "w-full" : "w-60"
                }`
          }
        >
          <button
            type="button"
            role="option"
            aria-selected={!value}
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={`w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-neutral-100 cursor-pointer ${
              !value ? "font-semibold text-neutral-950 bg-neutral-50" : "text-neutral-700"
            }`}
          >
            <span>🌍 Любая страна</span>
          </button>

          <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Россия и СНГ
          </div>
          {visibleCis.map((opt) => (
            <button
              key={opt.code}
              type="button"
              role="option"
              aria-selected={value === opt.code}
              onClick={() => {
                onChange(opt.code);
                setOpen(false);
              }}
              className={`w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-neutral-100 cursor-pointer ${
                value === opt.code ? "font-semibold text-neutral-950 bg-neutral-50" : "text-neutral-700"
              }`}
            >
              <CountryFlag code={opt.code} size="sm" />
              <span className="truncate">{opt.label}</span>
              {renderCount(opt.code)}
            </button>
          ))}

          <div className="my-1 border-t border-neutral-100" />
          <div className="px-3 pt-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Релокация и мир
          </div>
          {RELOC_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              type="button"
              role="option"
              aria-selected={value === opt.code}
              onClick={() => {
                onChange(opt.code);
                setOpen(false);
              }}
              className={`w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-neutral-100 cursor-pointer ${
                value === opt.code ? "font-semibold text-neutral-950 bg-neutral-50" : "text-neutral-700"
              }`}
            >
              <CountryFlag code={opt.code} size="sm" />
              <span className="truncate">{opt.label}</span>
              {renderCount(opt.code)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
