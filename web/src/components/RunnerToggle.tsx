"use client";

import { useEffect, useState } from "react";

export const RUNNER_PAUSED_KEY = "gitjob_runner_paused";

export default function RunnerToggle() {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    try {
      setPaused(localStorage.getItem(RUNNER_PAUSED_KEY) === "1");
    } catch {}
  }, []);

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    try { localStorage.setItem(RUNNER_PAUSED_KEY, next ? "1" : "0"); } catch {}
    window.dispatchEvent(new CustomEvent("gitjob:runner-pause", { detail: next }));
  };

  return (
    <button
      onClick={toggle}
      aria-label={paused ? "Включить анимацию в шапке" : "Остановить анимацию в шапке"}
      title={paused ? "Анимация на паузе (нажмите, чтобы включить)" : "Поставить анимацию на паузу"}
      className={`h-8 w-8 sm:h-9 sm:w-9 hidden min-[370px]:inline-flex items-center justify-center rounded-lg border text-xs transition-colors cursor-pointer shrink-0 ${
        paused
          ? "border-neutral-950 bg-neutral-950 text-white"
          : "border-neutral-300 text-neutral-500 hover:border-neutral-900 hover:text-black"
      }`}
    >
      {paused ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="6,4 20,12 6,20" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16" />
          <rect x="14" y="4" width="4" height="16" />
        </svg>
      )}
    </button>
  );
}
