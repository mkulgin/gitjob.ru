"use client";

import { useState } from "react";

interface SubmitResult {
  ok: boolean;
  probe_ok: boolean;
  company: string;
  found_count: number;
  sample_titles: string[];
  probe_error: string;
}

export default function ForCompaniesForm() {
  const [company, setCompany] = useState("");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResult(null);
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Укажите ссылку на раздел вакансий вашей компании");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/for-companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          url: trimmedUrl,
          note: note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.detail || "Не удалось отправить заявку. Проверьте ссылку и попробуйте ещё раз.");
      } else {
        setResult(data as SubmitResult);
        setCompany("");
        setUrl("");
        setNote("");
      }
    } catch {
      setError("Ошибка сети. Попробуйте ещё раз чуть позже.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-neutral-950">Подключить карьерный сайт</h2>
        <p className="text-sm text-neutral-600 mt-1">
          Вставьте ссылку на раздел вакансий компании из России или СНГ (или публичную витрину Huntflow / Potok / FriendWork / Talantix / Skillaz / Greenhouse / Ashby) - мы сразу проверим доступность и подключим автосбор бесплатно.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="fc-company" className="block text-xs font-medium text-neutral-700 mb-1">
            Название компании (необязательно)
          </label>
          <input
            id="fc-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Например, Selectel или СберТех"
            maxLength={120}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-black"
          />
        </div>

        <div>
          <label htmlFor="fc-url" className="block text-xs font-medium text-neutral-700 mb-1">
            Ссылка на страницу вакансий *
          </label>
          <input
            id="fc-url"
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://company.ru/career/vacancies"
            maxLength={300}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-black"
          />
        </div>

        <div>
          <label htmlFor="fc-note" className="block text-xs font-medium text-neutral-700 mb-1">
            Комментарий или Telegram для связи (необязательно)
          </label>
          <textarea
            id="fc-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Например: публикуем вакансии в РФ, Казахстане и Беларуси, есть удалёнка"
            maxLength={400}
            className="w-full p-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-black resize-y"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        {result && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-950 space-y-1.5">
            <div className="font-semibold">
              {result.probe_ok
                ? `Отлично! Нашли IT-вакансии на сайте ${result.company} (${result.found_count} шт.)`
                : `Заявка для ${result.company} принята!`}
            </div>
            {result.sample_titles?.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-emerald-900 space-y-0.5">
                {result.sample_titles.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            <p className="text-xs text-emerald-900/80">
              {result.probe_ok
                ? "Мы отправили сайт на быструю проверку модератору - обычно подключение занимает несколько часов."
                : "Похоже, список вакансий подгружается через JS или закрытый виджет - посмотрим вручную и подключим аккуратно, если сайт открыт в robots.txt."}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-black text-white text-sm font-medium hover:bg-neutral-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? "Проверяем сайт…" : "Проверить и отправить"}
          </button>
          <span className="text-xs text-neutral-500">
            Бесплатно · Без регистрации · Уважаем robots.txt
          </span>
        </div>
      </form>
    </div>
  );
}
