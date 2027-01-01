import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto py-16 px-4 text-center">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-xl border border-neutral-200 mb-6">
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="text-black">
          <circle cx="22" cy="14" r="3.5" fill="currentColor" />
          <path d="M22 18 L22 29 L17 39 M22 29 L27 39" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 21 L14 18 M22 21 L30 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <text x="33" y="15" fontSize="12" fontFamily="monospace" fontWeight="bold" fill="#f59e0b">?</text>
        </svg>
      </div>

      <p className="font-mono text-xs uppercase tracking-widest text-neutral-400 mb-2">
        404 · страница не найдена
      </p>
      <h1 className="text-2xl font-bold tracking-tight text-black mb-3">
        Такой страницы здесь нет
      </h1>
      <p className="text-sm text-neutral-600 leading-relaxed mb-7">
        Возможно, вакансия уже закрылась или ссылка устарела.
        В живой ленте прямо сейчас сотни свежих IT-задач.
      </p>

      <Link
        href="/"
        className="inline-block px-5 py-2.5 bg-black text-white text-sm font-medium hover:opacity-85 transition"
      >
        → Перейти к живой ленте
      </Link>
    </div>
  );
}
