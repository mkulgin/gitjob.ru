"use client";

import { useState, type ReactNode } from "react";

export interface RadarProfile {
  role: string;
  tags: string[];
  format: string;
  minSalary: string;
}

const POPULAR_TAGS = [
  "python", "go", "typescript", "react", "java", "c#", "1с", "postgresql",
  "kubernetes", "docker", "qa", "ml", "data", "ios", "android", "flutter", "figma", "product",
];

const RADAR_ROLES = [
  { id: "", label: "Любая роль" },
  { id: "backend", label: "Backend" },
  { id: "frontend", label: "Frontend" },
  { id: "fullstack", label: "Fullstack" },
  { id: "devops", label: "DevOps / SRE" },
  { id: "qa", label: "QA" },
  { id: "data_ml", label: "Data / AI" },
  { id: "mobile", label: "Mobile" },
  { id: "product", label: "Product" },
  { id: "project", label: "Project" },
  { id: "1c", label: "1С" },
  { id: "analytics", label: "Аналитика" },
  { id: "security", label: "ИБ" },
  { id: "design", label: "Дизайн" },
];

export function computeRadarMatch(
  v: { role_category?: string; tags?: string[]; title?: string; task_summary?: string },
  profile: RadarProfile
): { matched: number; total: number } | null {
  if (!profile.tags.length && !profile.role) return null;
  const hay = `${v.title || ""} ${v.task_summary || ""} ${(v.tags || []).join(" ")}`.toLowerCase();
  let matched = 0;
  let total = profile.tags.length;
  for (const t of profile.tags) {
    if (hay.includes(t.toLowerCase())) matched += 1;
  }
  if (profile.role) {
    total += 1;
    if (v.role_category === profile.role) matched += 1;
  }
  if (matched === 0) return null;
  return { matched, total };
}

export default function PersonalRadar({
  profile,
  onChange,
  onApplyToFeed,
  presets,
}: {
  profile: RadarProfile;
  onChange: (next: RadarProfile) => void;
  onApplyToFeed: (p: RadarProfile) => void;
  presets?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [customTag, setCustomTag] = useState("");
  const activeCount = profile.tags.length + (profile.role ? 1 : 0) + (profile.format ? 1 : 0) + (profile.minSalary ? 1 : 0);

  const toggleTag = (tag: string) => {
    const low = tag.trim().toLowerCase();
    if (!low) return;
    const has = profile.tags.includes(low);
    const next = has ? profile.tags.filter((x) => x !== low) : [...profile.tags, low].slice(0, 8);
    onChange({ ...profile, tags: next });
  };

  const addCustom = () => {
    const low = customTag.trim().toLowerCase();
    if (low && !profile.tags.includes(low)) {
      onChange({ ...profile, tags: [...profile.tags, low].slice(0, 8) });
    }
    setCustomTag("");
  };

  const tgQs = new URLSearchParams();
  if (profile.role) tgQs.set("r", profile.role);
  if (profile.format) tgQs.set("f", profile.format);
  if (profile.minSalary) tgQs.set("ms", profile.minSalary);
  if (profile.tags.length) tgQs.set("q", profile.tags[0]);
  const tgHref = `/api/bot/subscribe?${tgQs.toString()}`;

  return (
    <div className="w-full">
      <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 text-xs overflow-x-auto sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`inline-flex items-center gap-1 px-2.5 min-h-[28px] py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeCount > 0
              ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
              : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400"
          }`}
        >
          <span>🎯 Мой радар{activeCount > 0 ? ` (${activeCount})` : ""}</span>
          <span className="text-[10px] opacity-70">{open ? "▴" : "▾"}</span>
        </button>
        {activeCount > 0 && !open && (
          <>
            <button
              type="button"
              onClick={() => onApplyToFeed(profile)}
              className="inline-flex items-center min-h-[28px] text-xs text-neutral-600 underline decoration-dotted hover:text-black cursor-pointer whitespace-nowrap shrink-0"
            >
              Применить
            </button>
            <a
              href={tgHref}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex items-center min-h-[28px] text-xs font-medium text-emerald-800 hover:text-emerald-950 underline decoration-dotted whitespace-nowrap shrink-0"
            >
              🔔 В TG
            </a>
          </>
        )}
        {presets}
      </div>

      {open && (
        <div className="mt-2 rounded-xl border border-neutral-200 bg-neutral-50/80 p-3.5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-neutral-900">
              Настройте свой стек - подходящие вакансии в ленте сразу подсветятся
            </span>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={() => onChange({ role: "", tags: [], format: "", minSalary: "" })}
                className="text-neutral-500 hover:text-black underline cursor-pointer"
              >
                Сбросить
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              aria-label="Роль для радара"
              value={profile.role}
              onChange={(e) => onChange({ ...profile, role: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs text-neutral-900"
            >
              {RADAR_ROLES.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
            <select
              aria-label="Формат для радара"
              value={profile.format}
              onChange={(e) => onChange({ ...profile, format: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs text-neutral-900"
            >
              <option value="">Любой формат</option>
              <option value="remote">Удалённо</option>
              <option value="hybrid">Гибрид</option>
              <option value="office">Офис</option>
            </select>
            <select
              aria-label="Желаемая вилка для радара"
              value={profile.minSalary}
              onChange={(e) => onChange({ ...profile, minSalary: e.target.value })}
              className="h-9 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs text-neutral-900"
            >
              <option value="">Любая ЗП</option>
              <option value="150000">от 150к ₽</option>
              <option value="250000">от 250к ₽</option>
              <option value="350000">от 350к ₽</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {POPULAR_TAGS.map((t) => {
              const on = profile.tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                    on
                      ? "bg-emerald-700 text-white border-emerald-700"
                      : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {on ? `✓ ${t}` : `+ ${t}`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customTag}
                onChange={(e) => setCustomTag(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }}
                placeholder="Свой тег (например, Rust)"
                className="h-8 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs text-neutral-900 w-44"
              />
              <button
                type="button"
                onClick={addCustom}
                className="h-8 px-2.5 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 hover:bg-neutral-100 cursor-pointer"
              >
                Добавить
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => { onApplyToFeed(profile); setOpen(false); }}
                className="h-8 px-3 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-900 hover:bg-neutral-100 cursor-pointer"
              >
                Отфильтровать ленту
              </button>
              <a
                href={tgHref}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="h-8 px-3 inline-flex items-center rounded-lg bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800"
              >
                🔔 Получать в Telegram
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
