"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CONTRACT_TYPE_OPTIONS, ROLES } from "@/lib/api";

const CONTRACT_CHOICES = CONTRACT_TYPE_OPTIONS.filter((c) => c.value);

export default function DirectPostForm() {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [roleCategory, setRoleCategory] = useState("backend");
  const [grade, setGrade] = useState("middle");
  const [workFormat, setWorkFormat] = useState("remote");
  const [contractTypes, setContractTypes] = useState<string[]>(["tk_rf"]);
  const [location, setLocation] = useState("");
  const [salaryFrom, setSalaryFrom] = useState("");
  const [salaryTo, setSalaryTo] = useState("");
  const [salaryCurrency, setSalaryCurrency] = useState("RUB");
  const [contact, setContact] = useState("");
  const [applyUrl, setApplyUrl] = useState("");
  const [description, setDescription] = useState("");
  const [hpWebsite, setHpWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [benchData, setBenchData] = useState<{ p25: number; median: number; p75: number; sample_size: number } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/salary-calc?role=${encodeURIComponent(roleCategory)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        const m = d?.median_rub || d?.median;
        const p25 = d?.p25_rub || d?.p25;
        const p75 = d?.p75_rub || d?.p75;
        const cnt = d?.with_salary_count || d?.count || 0;
        if (m && p25 && p75) setBenchData({ p25, median: m, p75, sample_size: cnt });
        else setBenchData(null);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [roleCategory]);

  const toggleContract = (code: string) => {
    setContractTypes((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (title.trim().length < 4 || company.trim().length < 2) {
      setErr("Укажите название роли и название компании.");
      return;
    }
    if (!contact.trim() && !applyUrl.trim()) {
      setErr("Укажите Telegram/email для отклика или прямую ссылку на форму.");
      return;
    }
    if (description.trim().length < 80) {
      setErr("Опишите задачи и требования чуть подробнее (минимум 80 символов).");
      return;
    }
    setLoading(true);
    try {
      const r = await fetch("/api/direct-vacancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          company: company.trim(),
          role_category: roleCategory,
          grade,
          work_format: workFormat,
          contract_types: contractTypes,
          location: location.trim() || null,
          salary_from: salaryFrom ? Number(salaryFrom) : null,
          salary_to: salaryTo ? Number(salaryTo) : null,
          salary_currency: salaryCurrency,
          contact: contact.trim() || null,
          apply_url: applyUrl.trim() || null,
          description: description.trim(),
          hp_website: hpWebsite,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setErr(d.detail || "Не удалось отправить вакансию. Проверьте поля.");
      } else {
        setDoneMsg(d.message || "Вакансия отправлена на модерацию.");
      }
    } catch {
      setErr("Ошибка сети. Попробуйте ещё раз.");
    } finally {
      setLoading(false);
    }
  };

  if (doneMsg) {
    const wfMap: Record<string, string> = { remote: "Удалённо", hybrid: "Гибрид", office: "Офис" };
    const wfLabel = [wfMap[workFormat] || workFormat, location.trim()].filter(Boolean).join(" · ");
    const curSym = salaryCurrency === "USD" ? "$" : salaryCurrency === "EUR" ? "€" : "₽";
    const salStr =
      salaryFrom && salaryTo
        ? `${Number(salaryFrom).toLocaleString("ru-RU")} – ${Number(salaryTo).toLocaleString("ru-RU")} ${curSym}`
        : salaryFrom
          ? `от ${Number(salaryFrom).toLocaleString("ru-RU")} ${curSym}`
          : salaryTo
            ? `до ${Number(salaryTo).toLocaleString("ru-RU")} ${curSym}`
            : "";
    const cardUrl = `/card/post?title=${encodeURIComponent(title.trim())}&company=${encodeURIComponent(company.trim())}&wf=${encodeURIComponent(wfLabel)}&grade=${encodeURIComponent(grade)}&sal=${encodeURIComponent(salStr)}`;
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-emerald-950">Заявка принята!</h2>
          <p className="text-sm text-emerald-900">{doneMsg}</p>
          <p className="text-xs text-emerald-800">
            После быстрой проверки вакансия появится в общей ленте, попадёт в рассылку подходящим кандидатам в @gitjobru_bot и в поисковый индекс.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-900">
              Готовая карточка вакансии для репоста в ваш Telegram / LinkedIn
            </span>
            <a
              href={cardUrl}
              download="gitjob-vacancy-card.png"
              className="px-3 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors"
            >
              Скачать PNG (1200×630) ↓
            </a>
          </div>
          <img
            src={cardUrl}
            alt={`Карточка вакансии ${title}`}
            className="w-full max-w-md rounded-lg border border-neutral-200"
          />
        </div>

        <div className="pt-1 flex flex-wrap gap-3 text-sm">
          <Link href="/" className="px-4 py-2 rounded-lg bg-neutral-950 text-white text-xs font-semibold">
            Перейти в ленту
          </Link>
          <button
            type="button"
            onClick={() => {
              setDoneMsg(null);
              setTitle("");
              setDescription("");
            }}
            className="px-4 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-xs font-medium cursor-pointer"
          >
            Отправить ещё одну
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-6">
      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={hpWebsite}
        onChange={(e) => setHpWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="p-title" className="block text-xs font-medium text-neutral-700 mb-1">Название роли *</label>
          <input
            id="p-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например: Senior Go-разработчик в платформенную команду"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 focus:outline-none focus:border-neutral-950"
          />
        </div>
        <div>
          <label htmlFor="p-company" className="block text-xs font-medium text-neutral-700 mb-1">Компания *</label>
          <input
            id="p-company"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Название компании или продукта"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 focus:outline-none focus:border-neutral-950"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="p-role" className="block text-xs font-medium text-neutral-700 mb-1">Направление</label>
          <select
            id="p-role"
            value={roleCategory}
            onChange={(e) => setRoleCategory(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            {ROLES.filter((r) => r.value).map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="p-grade" className="block text-xs font-medium text-neutral-700 mb-1">Уровень</label>
          <select
            id="p-grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            <option value="intern">Intern / Стажёр</option>
            <option value="junior">Junior</option>
            <option value="middle">Middle</option>
            <option value="senior">Senior</option>
            <option value="lead">Lead / Head</option>
          </select>
        </div>
        <div>
          <label htmlFor="p-format" className="block text-xs font-medium text-neutral-700 mb-1">Формат работы</label>
          <select
            id="p-format"
            value={workFormat}
            onChange={(e) => setWorkFormat(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            <option value="remote">Удалённо</option>
            <option value="hybrid">Гибрид</option>
            <option value="office">Офис</option>
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium text-neutral-700 mb-1.5">Способ оформления (можно несколько)</span>
        <div className="flex flex-wrap gap-2">
          {CONTRACT_CHOICES.map((c) => {
            const active = contractTypes.includes(c.value);
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => toggleContract(c.value)}
                className={`px-3 h-8 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-white text-neutral-800 border-neutral-300 hover:border-neutral-900"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label htmlFor="p-loc" className="block text-xs font-medium text-neutral-700 mb-1">Город / страна</label>
          <input
            id="p-loc"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Москва, РФ или удалёнка"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950"
          />
        </div>
        <div>
          <label htmlFor="p-sfrom" className="block text-xs font-medium text-neutral-700 mb-1">Зарплата от</label>
          <input
            id="p-sfrom"
            type="number"
            min={0}
            value={salaryFrom}
            onChange={(e) => setSalaryFrom(e.target.value)}
            placeholder="250000"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950"
          />
        </div>
        <div>
          <label htmlFor="p-sto" className="block text-xs font-medium text-neutral-700 mb-1">Зарплата до</label>
          <input
            id="p-sto"
            type="number"
            min={0}
            value={salaryTo}
            onChange={(e) => setSalaryTo(e.target.value)}
            placeholder="350000"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950"
          />
        </div>
        <div>
          <label htmlFor="p-cur" className="block text-xs font-medium text-neutral-700 mb-1">Валюта</label>
          <select
            id="p-cur"
            value={salaryCurrency}
            onChange={(e) => setSalaryCurrency(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-950"
          >
            <option value="RUB">RUB (₽)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="KZT">KZT (₸)</option>
            <option value="BYN">BYN</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="p-contact" className="block text-xs font-medium text-neutral-700 mb-1">Контакт (@telegram или корпоративный email)</label>
          <input
            id="p-contact"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="@hr_handle или jobs@company.ru"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950"
          />
        </div>
        <div>
          <label htmlFor="p-url" className="block text-xs font-medium text-neutral-700 mb-1">Или прямая ссылка для отклика</label>
          <input
            id="p-url"
            value={applyUrl}
            onChange={(e) => setApplyUrl(e.target.value)}
            placeholder="https://company.ru/careers/go-dev"
            className="w-full h-10 px-3 rounded-lg border border-neutral-300 text-sm text-neutral-950"
          />
        </div>
      </div>

      {benchData && salaryCurrency === "RUB" && (
        <div className="rounded-lg border border-sky-200/80 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-950">
          <div>
            Ориентир рынка по роли ({benchData.sample_size} вилок): коридор{" "}
            <strong>{Math.round(benchData.p25 / 1000)}к - {Math.round(benchData.p75 / 1000)}к ₽</strong>, медиана{" "}
            <strong>{Math.round(benchData.median / 1000)}к ₽</strong>.
          </div>
          {(() => {
            const sMax = Number(salaryTo || salaryFrom || 0);
            if (!sMax || sMax < 30000) return null;
            const diffPct = Math.round(((sMax - benchData.median) / benchData.median) * 100);
            if (diffPct >= 15) {
              return (
                <div className="mt-1 font-medium text-emerald-800">
                  ✓ Ваша вилка выше медианы на +{diffPct}% - вакансия получит акцентную подсветку в ленте!
                </div>
              );
            }
            if (diffPct <= -15) {
              return (
                <div className="mt-1 text-amber-800">
                  Подсказка: указанная сумма ниже медианы примерно на {Math.abs(diffPct)}% - распишите плюсы команды и задач, чтобы привлечь отклики.
                </div>
              );
            }
            return (
              <div className="mt-1 text-sky-900">
                ✓ Ваша вилка в рынке (рядом с медианой) - открытая зарплата увеличивает отклики в 2-3 раза.
              </div>
            );
          })()}
        </div>
      )}

      <div>
        <label htmlFor="p-desc" className="block text-xs font-medium text-neutral-700 mb-1">
          О проекте, задачах, стеке и условиях * (от 80 символов)
        </label>
        <textarea
          id="p-desc"
          required
          rows={6}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Расскажите по-человечески: какой продукт строите, какие 3-4 ключевые инженерные задачи ждут, какой стек и как устроен отбор."
          className="w-full p-3 rounded-lg border border-neutral-300 text-sm text-neutral-950 focus:outline-none focus:border-neutral-950"
        />
      </div>

      {err && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
          {err}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-neutral-500">
          Бесплатно, без регистрации. Публикуем только прямые IT-вакансии после быстрой проверки.
        </span>
        <button
          type="submit"
          disabled={loading}
          className="px-5 h-10 rounded-lg bg-neutral-950 text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Отправляем..." : "Отправить на публикацию"}
        </button>
      </div>
    </form>
  );
}
