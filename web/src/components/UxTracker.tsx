"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { flushUxQueue, isHumanVerified, markHumanVerified, uxTrack } from "@/lib/uxTrack";

function getElementLabel(el: Element | null): string {
  if (!el) return "unknown";
  const target = el.closest("[data-ux], button, a, input, select, [role='button']");
  const node = target || el;
  const explicit = node.getAttribute("data-ux") || node.getAttribute("aria-label");
  if (explicit) return explicit.slice(0, 80);
  const raw = ("innerText" in node ? (node as HTMLElement).innerText : "") || node.textContent || "";
  const txt = raw.replace(/\s+/g, " ").trim();
  if (txt) return `${node.tagName.toLowerCase()}:${txt.slice(0, 60)}`;
  return node.tagName.toLowerCase();
}

export default function UxTracker() {
  const pathname = usePathname();
  const scrollSentRef = useRef<Set<number>>(new Set());
  const jsErrCountRef = useRef<number>(0);
  const clicksRef = useRef<Array<{ t: number; x: number; y: number }>>([]);
  const firstViewSentRef = useRef<boolean>(false);

  // Track route changes once human is verified
  useEffect(() => {
    scrollSentRef.current = new Set();
    if (isHumanVerified()) {
      uxTrack("page_view", { path: pathname || "/" });
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === "undefined" || navigator.webdriver) return;

    const unlockHuman = () => {
      if (isHumanVerified()) return;
      markHumanVerified();
      if (!firstViewSentRef.current) {
        firstViewSentRef.current = true;
        let refDom = "";
        try {
          if (document.referrer && !document.referrer.includes("gitjob.ru")) {
            refDom = new URL(document.referrer).hostname.replace(/^www\./, "");
          }
        } catch {}
        uxTrack("page_view", {
          path: window.location.pathname || "/",
          label: refDom || "direct",
        });
      }
    };

    const onPointerDown = () => unlockHuman();
    const onKeyDown = () => unlockHuman();

    let scrollTick = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - scrollTick < 400) return;
      scrollTick = now;
      const y = window.scrollY || 0;
      if (y > 100) unlockHuman();
      if (!isHumanVerified()) return;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.round((y / docH) * 100));
      for (const mark of [25, 50, 75, 100]) {
        if (pct >= mark && !scrollSentRef.current.has(mark)) {
          scrollSentRef.current.add(mark);
          uxTrack("scroll_depth", { val: mark });
        }
      }
    };

    const onClick = (ev: MouseEvent) => {
      unlockHuman();
      const target = ev.target as HTMLElement | null;
      if (!target) return;

      // 1. Rage-click detection (3+ rapid clicks within 28px in 900ms)
      const now = Date.now();
      clicksRef.current = clicksRef.current.filter((c) => now - c.t < 900);
      clicksRef.current.push({ t: now, x: ev.clientX, y: ev.clientY });
      if (clicksRef.current.length >= 3) {
        const recent = clicksRef.current.slice(-3);
        const maxDist = Math.max(
          Math.hypot(recent[2].x - recent[0].x, recent[2].y - recent[0].y),
          Math.hypot(recent[2].x - recent[1].x, recent[2].y - recent[1].y)
        );
        if (maxDist <= 28) {
          clicksRef.current = [];
          const ignoreRage = Boolean(target.closest("[data-ux-ignore-rage]"));
          const lbl = getElementLabel(target);
          const isPlayfulUi = lbl.startsWith("Искатель вакансий") || lbl.includes("светлую тему") || lbl.includes("тёмную тему");
          if (!ignoreRage && !isPlayfulUi) {
            uxTrack("rage_click", { label: lbl });
          }
        }
      }

      // 2. Automatic Telegram bot CTA & apply link tracking
      const link = target.closest("a") as HTMLAnchorElement | SVGAElement | null;
      if (link) {
        const href = typeof link.href === "string" ? link.href : (link.getAttribute("href") || "");
        if (href.includes("t.me/gitjobru_bot")) {
          uxTrack("bot_cta_click", { label: getElementLabel(link) });
        } else if (link.getAttribute("target") === "_blank") {
          const txt = ("innerText" in link ? link.innerText : link.textContent || "").toLowerCase();
          if (
            txt.includes("откликнуться") ||
            txt.includes("карьерный сайт") ||
            txt.includes("написать") ||
            txt.includes("перейти к вакансии")
          ) {
            uxTrack("vacancy_apply", { label: txt.slice(0, 60) });
          }
        }
      }
    };

    const onError = (ev: ErrorEvent) => {
      if (!isHumanVerified() || jsErrCountRef.current >= 5) return;
      jsErrCountRef.current += 1;
      uxTrack("client_js_error", { label: (ev.message || "error").slice(0, 110) });
    };

    const onRejection = (ev: PromiseRejectionEvent) => {
      if (!isHumanVerified() || jsErrCountRef.current >= 5) return;
      jsErrCountRef.current += 1;
      const msg = typeof ev.reason === "string" ? ev.reason : ev.reason?.message || "unhandledrejection";
      uxTrack("client_js_error", { label: String(msg).slice(0, 110) });
    };

    const onVis = () => {
      if (document.visibilityState === "hidden") flushUxQueue();
    };
    const onHide = () => flushUxQueue();

    // Standard editorial clipboard attribution for long copies (>=140 chars) on content pages
    const onCopy = (ev: ClipboardEvent) => {
      try {
        const p = window.location.pathname || "/";
        if (
          !p.startsWith("/vacancy/") &&
          !p.startsWith("/glossary/") &&
          p !== "/pulse" &&
          p !== "/open-data"
        ) {
          return;
        }
        const sel = window.getSelection()?.toString() || "";
        if (sel.trim().length < 140 || sel.includes("gitjob.ru")) return;
        const active = document.activeElement;
        if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
        if (ev.clipboardData) {
          ev.preventDefault();
          ev.clipboardData.setData("text/plain", `${sel}\n\nИсточник: https://gitjob.ru${p}`);
        }
      } catch {}
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("keydown", onKeyDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, { passive: true, capture: true });
    document.addEventListener("copy", onCopy);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  return null;
}
