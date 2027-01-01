"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("gitjob client error:", error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto py-16 px-4 text-center">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-xl border border-neutral-200 mb-6">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="text-black">
          <circle cx="20" cy="14" r="3.5" fill="currentColor" />
          <path d="M20 18 L18 29 L12 38 M18 29 L25 37" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 22 L28 19 L33 23" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M33 23 L37 19" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="11" r="1.5" fill="#f59e0b" />
          <path d="M32 6 V9" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      <p className="font-mono text-xs uppercase tracking-widest text-neutral-400 mb-2">
        небольшая заминка
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-black mb-3">
        Что-то пошло не так - мы уже чиним
      </h1>
      <p className="text-sm text-neutral-600 leading-relaxed mb-7">
        Бывает всякое: иногда мы выкатываем обновление прямо на лету, и браузер держит старую версию.
        Попробуйте обновить страницу - обычно всё возвращается за секунду.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 bg-black text-white text-sm font-medium hover:opacity-85 transition cursor-pointer"
        >
          ↻ Обновить страницу
        </button>
        <button
          onClick={() => reset()}
          className="px-5 py-2.5 rounded-lg border border-neutral-300 text-neutral-900 text-sm hover:border-neutral-900 transition-colors cursor-pointer"
        >
          Попробовать снова
        </button>
      </div>
    </div>
  );
}
