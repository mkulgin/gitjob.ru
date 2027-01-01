"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export default function SuggestSourceDrawer({
  label = "Предложить канал",
  variant = "header",
}: {
  label?: string;
  variant?: "header" | "footer";
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/suggest-source", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), note: note.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("done");
        setErrMsg("");
        setUrl("");
        setNote("");
      } else {
        setErrMsg(data?.detail || "Не удалось отправить - попробуйте чуть позже или напишите на abuse@gitjob.ru.");
        setStatus("error");
      }
    } catch {
      setErrMsg("Не удалось отправить - попробуйте чуть позже или напишите на abuse@gitjob.ru.");
      setStatus("error");
    }
  };

  const btnCls =
    variant === "header"
      ? "inline-flex items-center justify-center px-2.5 h-8 text-xs font-medium border border-neutral-300 text-neutral-800 rounded-lg hover:border-neutral-900 hover:text-black transition-colors whitespace-nowrap cursor-pointer"
      : "inline-flex items-center text-sm text-neutral-700 hover:text-black underline underline-offset-4 py-1 cursor-pointer";

  return (
    <>
      <button type="button" title="Предложить Telegram-канал или карьерный сайт" onClick={() => { setStatus("idle"); setOpen(true); }} className={btnCls}>
        {label}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="suggest-source-title"
              className="w-full max-w-md bg-white rounded-xl border border-neutral-200 shadow-xl p-6 text-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 id="suggest-source-title" className="text-lg font-bold text-neutral-950">
                    Подключить карьерный сайт или канал
                  </h2>
                  <p className="text-xs text-neutral-600 mt-1">
                    Присылайте открытые Telegram-каналы с IT-вакансиями или карьерную страницу вашей компании - проверим и подключим бесплатно.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Закрыть окно"
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-neutral-600 hover:text-black hover:bg-neutral-100 text-xl leading-none cursor-pointer"
                >
                  ×
                </button>
              </div>

              {status === "done" ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-2">
                  <p className="font-medium">Спасибо! Источник отправлен на проверку.</p>
                  <p className="text-xs text-emerald-800">Обычно мы добавляем подходящие IT-источники в течение 1–2 дней.</p>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="mt-2 px-4 py-2 bg-black text-white text-xs font-medium rounded-lg hover:bg-neutral-800 cursor-pointer"
                  >
                    Готово
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-3">
                  <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-neutral-800 leading-relaxed">
                    <span className="font-semibold text-neutral-950">Для HR и тимлидов:</span> не переплачивайте агрегаторам - укажите ссылку на раздел <code className="px-1 py-0.5 bg-white/80 rounded text-[11px]">/careers</code> вашего сайта. Бот сам подтянет свежие IT-вакансии в ленту и Telegram с прямым откликом к вам.
                  </div>
                  <div>
                    <label htmlFor="suggest-url" className="block text-xs font-medium text-neutral-700 mb-1">
                      Ссылка или @username канала
                    </label>
                    <input
                      id="suggest-url"
                      type="text"
                      required
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://t.me/channel или https://company.ru/careers"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="suggest-note" className="block text-xs font-medium text-neutral-700 mb-1">
                      Комментарий (необязательно)
                    </label>
                    <input
                      id="suggest-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Например: прямой канал с вакансиями Go и DevOps"
                      className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-900 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  {status === "error" && (
                    <p className="text-xs text-red-700">{errMsg || "Не удалось отправить - попробуйте чуть позже или напишите на abuse@gitjob.ru."}</p>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="px-4 h-10 rounded-lg border border-neutral-300 text-neutral-700 hover:border-neutral-900 text-sm cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="px-4 h-10 rounded-lg bg-black text-white font-medium hover:bg-neutral-800 disabled:opacity-50 text-sm cursor-pointer"
                    >
                      {status === "sending" ? "Отправка…" : "Отправить"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
