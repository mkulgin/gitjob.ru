"use client";

import { useEffect, useState } from "react";
import ExternalFavicon from "@/components/ExternalFavicon";
import { safeExternalUrl } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";

const SAVED_KEY = "gitjob_saved_ids";
const APPLIED_KEY = "gitjob_applied_map";

interface Props {
  id: number;
  title: string;
  company: string | null;
  applyUrl: string | null;
  contact: string | null;
  sourceUrl: string;
  sourceKind?: string;
  roleCategory?: string | null;
  roleLabel?: string | null;
  workFormat?: string | null;
}

function buildRoleBotUrl(roleCategory?: string | null, workFormat?: string | null): string {
  const payload: Record<string, string> = {};
  if (roleCategory && roleCategory !== "other") payload.r = roleCategory;
  if (workFormat === "remote") payload.f = "remote";
  if (Object.keys(payload).length === 0) return "https://t.me/gitjobru_bot?start=f_e30";
  try {
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    if (b64.length <= 60) return `https://t.me/gitjobru_bot?start=f_${b64}`;
  } catch {}
  return "https://t.me/gitjobru_bot?start=f_e30";
}

export default function VacancyShareActions({
  id,
  title,
  company,
  applyUrl,
  contact,
  sourceUrl,
  sourceKind,
  roleCategory,
  roleLabel,
  workFormat,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  const [showPostApplyTg, setShowPostApplyTg] = useState(false);

  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem(SAVED_KEY);
      if (rawSaved) {
        const arr = JSON.parse(rawSaved);
        if (Array.isArray(arr) && arr.includes(id)) setSaved(true);
      }
      const rawApplied = localStorage.getItem(APPLIED_KEY);
      if (rawApplied) {
        const obj = JSON.parse(rawApplied);
        if (obj && typeof obj === "object" && obj[String(id)]) setApplied(true);
      }
    } catch {}
  }, [id]);

  const toggleSave = () => {
    setSaved((prev) => {
      const next = !prev;
      try {
        const raw = localStorage.getItem(SAVED_KEY);
        const arr: number[] = raw ? JSON.parse(raw) : [];
        const clean = Array.isArray(arr) ? arr.filter((x) => x !== id) : [];
        if (next) clean.unshift(id);
        localStorage.setItem(SAVED_KEY, JSON.stringify(clean.slice(0, 200)));
      } catch {}
      return next;
    });
  };

  const handleApplyClick = () => {
    setApplied(true);
    setShowPostApplyTg(true);
    try {
      const raw = localStorage.getItem(APPLIED_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      const next = obj && typeof obj === "object" ? { ...obj, [String(id)]: new Date().toISOString() } : { [String(id)]: new Date().toISOString() };
      localStorage.setItem(APPLIED_KEY, JSON.stringify(next));
    } catch {}
  };

  const pageUrl = `https://gitjob.ru/vacancy/${id}`;
  const tgContact = contact && contact.startsWith("@") ? `https://t.me/${contact.slice(1)}` : null;
  const safeApply = safeExternalUrl(applyUrl);
  const safeSource = safeExternalUrl(sourceUrl) || pageUrl;
  const primaryHref = safeApply || tgContact || safeSource;
  const primaryLabel = safeApply
    ? "Откликнуться ↗"
    : tgContact
      ? `Написать ${contact} ↗`
      : sourceKind === "career_site"
        ? "Открыть на сайте компании ↗"
        : "Открыть в Telegram ↗";

  const shareText = encodeURIComponent(`${title}${company ? ` (${company})` : ""} - на gitjob.ru`);
  const tgShareHref = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${shareText}`;
  const abuseHref = `mailto:abuse@gitjob.ru?subject=${encodeURIComponent(`Удалить / Пожаловаться: вакансия #${id}`)}&body=${encodeURIComponent(`Ссылка: ${pageUrl}\nПричина: `)}`;
  const roleBotHref = buildRoleBotUrl(roleCategory, workFormat);
  const roleHint = [roleLabel, workFormat === "remote" ? "удалённо" : null].filter(Boolean).join(", ");

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-3 pt-4 border-t border-neutral-200">
      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={primaryHref}
          target="_blank"
          rel="nofollow noopener noreferrer"
          onClick={handleApplyClick}
          className="inline-flex items-center justify-center gap-2 h-9 px-4 text-xs font-semibold bg-neutral-950 text-white rounded-lg hover:bg-neutral-800 transition-colors"
        >
          <ExternalFavicon url={primaryHref} size={16} className="bg-white/90 p-0.5" />
          <span>{applied ? `${primaryLabel.replace(" ↗", "")} ✓` : primaryLabel}</span>
        </a>

        <button
          type="button"
          onClick={toggleSave}
          aria-pressed={saved}
          className={`inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-medium border rounded-lg transition-colors cursor-pointer ${
            saved
              ? "border-amber-400 bg-amber-50 text-amber-950"
              : "border-neutral-300 text-neutral-800 hover:border-neutral-900 hover:text-black"
          }`}
        >
          <span>{saved ? "★ Сохранено" : "☆ Сохранить"}</span>
        </button>

        {safeSource && safeSource !== primaryHref && (
          <a
            href={safeSource}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 text-xs font-medium border border-neutral-300 text-neutral-800 rounded-lg hover:border-neutral-900 hover:text-black transition-colors"
          >
            <ExternalFavicon url={safeSource} size={15} />
            <span>{sourceKind === "career_site" ? "Первоисточник ↗" : "Источник в Telegram ↗"}</span>
          </a>
        )}

        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center justify-center h-9 px-3.5 text-xs font-medium border border-neutral-300 text-neutral-800 rounded-lg hover:border-neutral-900 hover:text-black transition-colors cursor-pointer"
        >
          {copied ? "Ссылка скопирована ✓" : "Поделиться"}
        </button>

        <a
          href={tgShareHref}
          target="_blank"
          rel="nofollow noopener noreferrer"
          className="inline-flex items-center justify-center h-9 px-3.5 text-xs font-medium border border-neutral-300 text-neutral-800 rounded-lg hover:border-neutral-900 hover:text-black transition-colors"
        >
          ↗ Другу в TG
        </a>

        <a
          href={abuseHref}
          className="ml-auto text-xs text-neutral-500 hover:text-black underline underline-offset-4 py-2"
        >
          Удалить / Пожаловаться
        </a>
      </div>

      {showPostApplyTg && (
        <div
          data-testid="post-apply-tg-box"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-neutral-800"
        >
          <div className="min-w-0 flex-1 leading-relaxed">
            <span className="font-semibold text-emerald-950">Отклик отмечен в истории ✓</span>{" "}
            <span>
              Хотите получать похожие свежие вакансии{roleHint ? ` (${roleHint})` : ""} в Telegram сразу после выхода?
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={`https://t.me/gitjobru_bot?start=fu_${id}`}
              target="_blank"
              rel="nofollow noopener noreferrer"
              onClick={() => uxTrack("bot_cta_click", { label: "post_apply_followup" })}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-emerald-700 bg-white text-emerald-950 font-semibold hover:bg-emerald-100 transition-colors"
              title="Бот через 4 дня спросит, ответили ли вам, и подскажет мягкий follow-up"
            >
              ⏰ Напомнить через 4 дня
            </a>
            <a
              href={roleBotHref}
              target="_blank"
              rel="nofollow noopener noreferrer"
              onClick={() => uxTrack("bot_cta_click", { label: "post_apply_vacancy" })}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-neutral-950 text-white font-semibold hover:bg-neutral-800 transition-colors"
            >
              🔔 Похожие в TG →
            </a>
            <button
              type="button"
              onClick={() => setShowPostApplyTg(false)}
              aria-label="Скрыть подсказку"
              className="text-neutral-400 hover:text-neutral-800 px-1 py-0.5 cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
