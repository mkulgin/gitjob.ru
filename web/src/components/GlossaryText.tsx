"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { uxTrack } from "@/lib/uxTrack";
import {
  GLOSSARY_MATCH_RE,
  findGlossaryEntry,
  getCategoryLabel,
  type GlossaryEntry,
} from "@/lib/itGlossary";

interface TooltipPos {
  left: number;
  top?: number;
  bottom?: number;
  width: number;
}

function GlossaryTermBadge({
  matchedText,
  entry,
}: {
  matchedText: string;
  entry: GlossaryEntry;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<TooltipPos | null>(null);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const tipRef = useRef<HTMLSpanElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedAtRef = useRef<number>(0);

  const computePos = () => {
    const el = wrapRef.current;
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const width = Math.min(288, vw - margin * 2);
    const center = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(margin, Math.min(vw - width - margin, center));
    if (rect.top > 185) {
      setPos({ left, bottom: vh - rect.top + 8, width });
    } else {
      setPos({ left, top: rect.bottom + 8, width });
    }
  };

  const handleOpen = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    computePos();
    openedAtRef.current = Date.now();
    setOpen(true);
    uxTrack("glossary_tooltip", { label: entry.slug });
  };

  const handleScheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 160);
  };

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        wrapRef.current &&
        !wrapRef.current.contains(target) &&
        (!tipRef.current || !tipRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="inline"
      onMouseEnter={handleOpen}
      onMouseLeave={handleScheduleClose}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          computePos();
          if (open && Date.now() - openedAtRef.current > 250) {
            setOpen(false);
          } else {
            openedAtRef.current = Date.now();
            setOpen(true);
          }
        }}
        onFocus={handleOpen}
        onBlur={handleScheduleClose}
        className="inline p-0 m-0 border-0 border-b border-dotted border-neutral-400 hover:border-neutral-900 hover:text-neutral-950 text-inherit font-inherit leading-inherit cursor-help transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-neutral-900 rounded-[2px]"
        aria-label={`${entry.term}: ${entry.short}`}
      >
        {matchedText}
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            ref={tipRef}
            role="tooltip"
            onMouseEnter={handleOpen}
            onMouseLeave={handleScheduleClose}
            style={{
              position: "fixed",
              left: pos.left,
              top: pos.top,
              bottom: pos.bottom,
              width: pos.width,
              zIndex: 9999,
            }}
            className="rounded-xl border border-neutral-800 bg-neutral-950 text-white p-3 shadow-2xl text-left text-xs leading-relaxed font-normal not-italic"
          >
            <span className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-amber-300 text-[13px]">{entry.term}</span>
              <span className="text-[10px] text-neutral-400 font-mono shrink-0">
                {getCategoryLabel(entry.category)}
              </span>
            </span>
            <span className="block text-neutral-200">{entry.short}</span>
            <Link
              href={`/glossary/${entry.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 mt-2 text-[11px] font-medium text-sky-300 hover:text-sky-200 underline underline-offset-2"
            >
              Подробнее в словаре →
            </Link>
          </span>,
          document.body
        )}
    </span>
  );
}

export default function GlossaryText({
  text,
  seenSlugs,
}: {
  text: string;
  seenSlugs?: Set<string>;
}) {
  if (!text) return null;

  const localSeen = seenSlugs || new Set<string>();
  const re = new RegExp(GLOSSARY_MATCH_RE.source, GLOSSARY_MATCH_RE.flags);
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = re.exec(text)) !== null) {
    const token = match[0];
    const start = match.index;
    const entry = findGlossaryEntry(token);

    if (!entry || localSeen.has(entry.slug)) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(<React.Fragment key={`t-${keyIdx++}`}>{text.slice(lastIndex, start)}</React.Fragment>);
    }

    localSeen.add(entry.slug);
    nodes.push(
      <GlossaryTermBadge key={`g-${keyIdx++}`} matchedText={token} entry={entry} />
    );
    lastIndex = start + token.length;
  }

  if (lastIndex === 0) {
    return <>{text}</>;
  }

  if (lastIndex < text.length) {
    nodes.push(<React.Fragment key={`t-${keyIdx++}`}>{text.slice(lastIndex)}</React.Fragment>);
  }

  return <>{nodes}</>;
}
