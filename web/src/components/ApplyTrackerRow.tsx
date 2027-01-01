"use client";

import { useState } from "react";

export type ApplyStage = "applied" | "test" | "interview" | "offer" | "rejected";

export interface ApplyMeta {
  stage: ApplyStage;
  note?: string;
  updatedAt: string;
}

export const APPLIED_META_KEY = "gitjob_applied_meta_v1";

const STAGES: { value: ApplyStage; label: string; cls: string }[] = [
  { value: "applied", label: "Откликнулся", cls: "border-emerald-300 bg-emerald-50 text-emerald-900" },
  { value: "test", label: "Тестовое", cls: "border-sky-300 bg-sky-50 text-sky-900" },
  { value: "interview", label: "Собес", cls: "border-indigo-300 bg-indigo-50 text-indigo-900" },
  { value: "offer", label: "Оффер", cls: "border-amber-300 bg-amber-50 text-amber-950 font-semibold" },
  { value: "rejected", label: "Отказ", cls: "border-neutral-300 bg-neutral-100 text-neutral-600" },
];

function daysSince(iso?: string): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

export function getStageMeta(stage: ApplyStage) {
  return STAGES.find((s) => s.value === stage) || STAGES[0];
}

export default function ApplyTrackerRow({
  vacancyId,
  appliedIso,
  meta,
  onChange,
  compact = false,
}: {
  vacancyId: number;
  appliedIso: string;
  meta?: ApplyMeta;
  onChange: (vacancyId: number, next: ApplyMeta) => void;
  compact?: boolean;
}) {
  const stage: ApplyStage = meta?.stage || "applied";
  const [note, setNote] = useState(meta?.note || "");
  const [editingNote, setEditingNote] = useState(false);
  const days = daysSince(appliedIso);
  const needsFollowUp = stage === "applied" && days >= 5;
  const st = getStageMeta(stage);

  const commitNote = () => {
    setEditingNote(false);
    const trimmed = note.trim().slice(0, 180);
    if (trimmed !== (meta?.note || "")) {
      onChange(vacancyId, { stage, note: trimmed || undefined, updatedAt: new Date().toISOString() });
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`rounded-lg border border-emerald-200/80 bg-emerald-50/40 px-3 py-2 flex flex-wrap items-center gap-2 text-xs ${
        compact ? "mt-3" : "mt-2"
      }`}
    >
      <span className="text-[11px] font-medium text-emerald-900">Мой отклик:</span>
      <select
        value={stage}
        onChange={(e) =>
          onChange(vacancyId, {
            stage: e.target.value as ApplyStage,
            note: meta?.note,
            updatedAt: new Date().toISOString(),
          })
        }
        aria-label="Статус отклика"
        className={`h-7 px-2 rounded-md border text-xs cursor-pointer focus:outline-none ${st.cls}`}
      >
        {STAGES.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <span className="text-[11px] text-neutral-600 font-mono">
        {days === 0 ? "сегодня" : `${days} дн. назад`}
      </span>

      {needsFollowUp && (
        <span
          className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-medium"
          title="Прошло 5+ дней после отклика - имеет смысл вежливо напомнить о себе"
        >
          пора напомнить
        </span>
      )}

      {editingNote ? (
        <input
          type="text"
          value={note}
          autoFocus
          maxLength={180}
          placeholder="Короткая заметка (только в вашем браузере)..."
          onChange={(e) => setNote(e.target.value)}
          onBlur={commitNote}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitNote();
            if (e.key === "Escape") {
              setNote(meta?.note || "");
              setEditingNote(false);
            }
          }}
          className="flex-1 min-w-[180px] h-7 px-2 rounded-md border border-neutral-300 bg-white text-xs text-neutral-900 focus:outline-none focus:border-neutral-900"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setNote(meta?.note || "");
            setEditingNote(true);
          }}
          className="text-[11px] text-neutral-600 hover:text-black underline underline-offset-2 cursor-pointer truncate max-w-[260px]"
          title="Личная заметка хранится только в localStorage вашего браузера"
        >
          {meta?.note ? `✎ ${meta.note}` : "+ заметка"}
        </button>
      )}
    </div>
  );
}
