"use client";

import React, { useEffect, useRef, useState } from "react";

export interface SuggestItem {
  kind: "tag" | "role" | "company" | "city";
  label: string;
  value: string;
  count: number;
}

const KIND_BADGE: Record<SuggestItem["kind"], { label: string; cls: string }> = {
  tag: { label: "Стек", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  role: { label: "Роль", cls: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  company: { label: "Компания", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  city: { label: "Город", cls: "bg-sky-50 text-sky-800 border-sky-200" },
};

export default function SmartSearchInput({
  value,
  onChange,
  onSelectRole,
  onSelectCity,
  recentSearches = [],
  onRemoveRecent,
  inputRef,
  placeholder = "Поиск по стеку, роли, компании…",
  size = "sm",
  showSlashHint = false,
  className = "",
}: {
  value: string;
  onChange: (next: string) => void;
  onSelectRole?: (roleCode: string) => void;
  onSelectCity?: (cityName: string) => void;
  recentSearches?: string[];
  onRemoveRecent?: (term: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  placeholder?: string;
  size?: "sm" | "md";
  showSlashHint?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<SuggestItem[]>([]);
  const [didYouMean, setDidYouMean] = useState<string | null>(null);
  const [activeIdx, setActiveIdx] = useState(-1);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const refToUse = inputRef || localInputRef;

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search-suggest?q=${encodeURIComponent(value.trim())}`,
          { signal: ctrl.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setItems(Array.isArray(data.items) ? data.items : []);
          setDidYouMean(typeof data.did_you_mean === "string" && data.did_you_mean ? data.did_you_mean : null);
          setActiveIdx(-1);
        }
      } catch {}
    }, value.trim() ? 120 : 0);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [value, open]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const handlePick = (item: SuggestItem) => {
    setOpen(false);
    setActiveIdx(-1);
    if (item.kind === "role" && onSelectRole) {
      onSelectRole(item.value);
      onChange("");
      return;
    }
    if (item.kind === "city" && onSelectCity) {
      onSelectCity(item.value);
      onChange("");
      return;
    }
    onChange(item.label);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (e.key === "ArrowDown") {
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      setOpen(false);
      setActiveIdx(-1);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length > 0) {
        setActiveIdx((i) => (i + 1) % items.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length > 0) {
        setActiveIdx((i) => (i - 1 + items.length) % items.length);
      }
    } else if (e.key === "Enter" && activeIdx >= 0 && activeIdx < items.length) {
      e.preventDefault();
      handlePick(items[activeIdx]);
    }
  };

  const heightCls = size === "md" ? "h-10" : "h-9";
  const showRecent = open && !value.trim() && recentSearches.length > 0;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {/* Search icon */}
      <svg
        viewBox="0 0 20 20"
        fill="none"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" />
        <path d="M13.8 13.8 L17.5 17.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>

      <input
        ref={refToUse}
        type="text"
        inputMode="search"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          if (!open) setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        aria-label="Поиск по вакансиям"
        aria-expanded={open}
        aria-autocomplete="list"
        placeholder={placeholder}
        className={`w-full ${heightCls} pl-9 pr-8 text-sm text-neutral-950 placeholder:text-neutral-500 border border-neutral-300 rounded-lg focus:border-neutral-900 focus:outline-none bg-white`}
      />

      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange("");
            refToUse.current?.focus();
          }}
          aria-label="Очистить поиск"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer text-sm leading-none"
        >
          ×
        </button>
      ) : showSlashHint ? (
        <kbd className="pointer-events-none hidden md:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-neutral-400 bg-neutral-100 border border-neutral-200 rounded">
          /
        </kbd>
      ) : null}

      {open && (items.length > 0 || showRecent) && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-40 rounded-xl border border-neutral-200 bg-white shadow-xl overflow-hidden text-sm"
        >
          {showRecent && (
            <div className="px-3 py-2 border-b border-neutral-100 bg-neutral-50/70">
              <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1.5">
                Недавние запросы
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentSearches.slice(0, 5).map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center rounded-md border border-neutral-200 bg-white text-xs text-neutral-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(term);
                        setOpen(false);
                      }}
                      className="px-2 py-0.5 hover:text-black cursor-pointer"
                    >
                      {term}
                    </button>
                    {onRemoveRecent && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveRecent(term);
                        }}
                        aria-label={`Удалить ${term}`}
                        className="pr-1.5 text-neutral-400 hover:text-neutral-800 cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {didYouMean && (
            <div className="px-3 py-2 bg-amber-50/80 border-b border-amber-200/70 flex items-center justify-between gap-2">
              <span className="text-xs text-amber-900">
                ⌨️ Неверная раскладка? Искать{" "}
                <span className="font-semibold">«{didYouMean}»</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange(didYouMean);
                  setDidYouMean(null);
                  setOpen(false);
                }}
                className="text-xs font-medium px-2 py-0.5 rounded bg-amber-900 text-white hover:opacity-90 shrink-0 cursor-pointer"
              >
                Исправить
              </button>
            </div>
          )}

          {items.length > 0 && (
            <div className="py-1">
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                {value.trim() ? "Подсказки по базе" : "Популярное сейчас"}
              </div>
              {items.map((item, idx) => {
                const badge = KIND_BADGE[item.kind];
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={`${item.kind}-${item.value}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => handlePick(item)}
                    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isActive ? "bg-neutral-100 text-neutral-950" : "text-neutral-800 hover:bg-neutral-50"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="truncate font-medium">
                        {item.kind === "tag" ? `#${item.label}` : item.label}
                      </span>
                    </span>
                    <span className="text-xs font-mono text-neutral-500 shrink-0">
                      {item.count} вак.
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
