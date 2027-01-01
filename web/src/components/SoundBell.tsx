"use client";

import { useEffect, useState } from "react";

export const SOUND_KEY = "gitjob_sound_enabled";

let sharedAudioCtx: AudioContext | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let audioCtxUnlocked = false;
let audioElUnlocked = false;
let audiblePlayInFlight = false;
let lastPingAt = 0;

function getSharedAudioEl(): HTMLAudioElement | null {
  try {
    if (typeof window === "undefined") return null;
    if (!sharedAudioEl) {
      const el = new Audio("/ping.wav");
      el.preload = "auto";
      sharedAudioEl = el;
    }
    return sharedAudioEl;
  } catch {
    return null;
  }
}

function getAudioCtx(): AudioContext | null {
  try {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playWebAudioChime(ctx: AudioContext): boolean {
  try {
    if (ctx.state !== "running") return false;
    const now = ctx.currentTime;
    const notes = [659.25, 880.0];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t0 = now + i * 0.095;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.42, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.27);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.29);
    });
    return true;
  } catch {
    return false;
  }
}

function unlockAudioEngines(skipAudioEl = false): void {
  // 1. Unlock WebAudio API
  try {
    const ctx = getAudioCtx();
    if (ctx) {
      if (ctx.state === "suspended" || (ctx.state as string) === "interrupted") {
        ctx.resume().catch(() => {});
      }
      if (!audioCtxUnlocked) {
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        audioCtxUnlocked = true;
      }
    }
  } catch {}

  // 2. Unlock persistent HTMLAudioElement silently on first page interaction (never interrupt an audible chime!)
  if (skipAudioEl || audioElUnlocked || audiblePlayInFlight) return;
  try {
    const el = getSharedAudioEl();
    if (el) {
      el.muted = true;
      el.volume = 0;
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          audioElUnlocked = true;
          if (!audiblePlayInFlight) {
            el.pause();
            el.currentTime = 0;
            el.muted = false;
            el.volume = 0.85;
          }
        }).catch(() => {
          if (!audiblePlayInFlight) {
            el.muted = false;
            el.volume = 0.85;
          }
        });
      }
    }
  } catch {}
}

export async function playSoftPing(force = false): Promise<boolean> {
  const nowMs = Date.now();
  if (!force && nowMs - lastPingAt < 1500) return false;
  lastPingAt = nowMs;

  // 1. Try persistent same-origin HTMLAudioElement (/ping.wav) first — works reliably in Safari & background tabs
  try {
    const el = getSharedAudioEl();
    if (el) {
      audiblePlayInFlight = true;
      el.muted = false;
      el.volume = 0.85;
      try {
        el.currentTime = 0;
      } catch {}
      const p = el.play();
      if (p && typeof p.then === "function") {
        await p;
      }
      audioElUnlocked = true;
      setTimeout(() => {
        audiblePlayInFlight = false;
      }, 450);
      return true;
    }
  } catch {
    audiblePlayInFlight = false;
  }

  // 2. Fallback to WebAudio synthesizer chime
  try {
    const ctx = getAudioCtx();
    if (ctx) {
      if (ctx.state === "suspended" || (ctx.state as string) === "interrupted") {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((r) => setTimeout(r, 250)),
        ]);
      }
      if (playWebAudioChime(ctx)) {
        return true;
      }
    }
  } catch {}

  return false;
}

export default function SoundBell() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    try {
      setOn(localStorage.getItem(SOUND_KEY) === "1");
    } catch {}
    // Eagerly instantiate /ping.wav so it is preloaded before click
    getSharedAudioEl();

    const onPlay = () => {
      try {
        if (localStorage.getItem(SOUND_KEY) === "1") {
          playSoftPing();
        }
      } catch {}
    };
    const unlock = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("[data-sound-bell='1']")) {
        // Bell button handles its own audible play on click; don't run silent pause-unlock on it
        unlockAudioEngines(true);
        return;
      }
      unlockAudioEngines(false);
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    window.addEventListener("gitjob:play-sound", onPlay);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("gitjob:play-sound", onPlay);
    };
  }, []);

  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "1" : "0");
    } catch {}
    if (next) {
      audiblePlayInFlight = true;
      unlockAudioEngines(true);
      playSoftPing(true);
    }
  };

  return (
    <button
      type="button"
      data-sound-bell="1"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Выключить звуковые уведомления" : "Включить звук при выходе новых вакансий"}
      title={on ? "Звук новых вакансий включён" : "Включить мягкий звук при выходе новых вакансий"}
      className={`h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer shrink-0 ${
        on
          ? "border-neutral-950 bg-neutral-950 text-white"
          : "border-neutral-300 text-neutral-700 hover:border-neutral-900 hover:text-black"
      }`}
    >
      {on ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          <path d="M18.63 13A17.89 17.89 0 0 1 18 8" />
          <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
          <path d="M18 8a6 6 0 0 0-9.33-5" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      )}
    </button>
  );
}
