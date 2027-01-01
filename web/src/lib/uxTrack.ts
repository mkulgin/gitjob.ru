"use client";

export type UxEventName =
  | "page_view"
  | "search_query"
  | "filter_click"
  | "vacancy_open"
  | "vacancy_read_time"
  | "vacancy_apply"
  | "save_toggle"
  | "compare_open"
  | "bot_cta_click"
  | "glossary_tooltip"
  | "fns_signals_view"
  | "pulse_expand"
  | "sound_bell_toggle"
  | "rage_click"
  | "scroll_depth"
  | "client_js_error"
  | "fit_quiz_open"
  | "fit_quiz_complete"
  | "fit_quiz_gap"
  | "fit_blitz_start"
  | "fit_blitz_complete"
  | "partner_course_view"
  | "partner_course_click"
  | "career_chat_open"
  | "career_chat_auto_open"
  | "career_chat_msg"
  | "career_chat_vac_click"
  | "career_chat_tg_sub"
  | "career_chat_quote"
  | "resume_review_start"
  | "resume_review_ok"
  | "resume_review_download"
  | "resume_review_to_chat";

interface QueuedEvent {
  e: UxEventName;
  p: string;
  l?: string;
  v?: number;
  m?: Record<string, string | number>;
}

const SID_KEY = "gitjob_ux_sid";
const queue: QueuedEvent[] = [];
let humanVerified = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function isBotBrowser(): boolean {
  if (typeof window === "undefined") return true;
  if (navigator.webdriver) return true;
  return false;
}

function getSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SID_KEY);
    if (!sid) {
      sid =
        Date.now().toString(36).slice(-5) +
        Math.random().toString(36).slice(2, 9);
      sessionStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return "s" + Math.random().toString(36).slice(2, 10);
  }
}

export function markHumanVerified(): void {
  if (humanVerified || isBotBrowser()) return;
  humanVerified = true;
  if (queue.length > 0) scheduleFlush();
}

export function isHumanVerified(): boolean {
  return humanVerified;
}

export function flushUxQueue(): void {
  if (!humanVerified || queue.length === 0 || isBotBrowser()) return;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  const batch = queue.splice(0, 20);
  const vw = typeof window !== "undefined" ? window.innerWidth : 0;
  const body = JSON.stringify({
    sid: getSessionId(),
    device: vw > 0 && vw < 768 ? "mobile" : "desktop",
    vw,
    events: batch,
  });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/ux-event", blob);
    } else {
      fetch("/api/ux-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {}
}

function scheduleFlush(): void {
  if (flushTimer || !humanVerified) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flushUxQueue();
  }, 8000);
}

export function uxTrack(
  event: UxEventName,
  opts?: { label?: string; val?: number; meta?: Record<string, string | number>; path?: string }
): void {
  if (typeof window === "undefined" || isBotBrowser()) return;
  if (queue.length >= 40) queue.shift();
  const item: QueuedEvent = {
    e: event,
    p: (opts?.path || window.location.pathname || "/").slice(0, 120),
  };
  if (opts?.label) item.l = opts.label.slice(0, 120);
  if (typeof opts?.val === "number" && Number.isFinite(opts.val)) item.v = Math.round(opts.val);
  if (opts?.meta) item.m = opts.meta;
  queue.push(item);
  if (humanVerified) {
    if (queue.length >= 10) flushUxQueue();
    else scheduleFlush();
  }
}
