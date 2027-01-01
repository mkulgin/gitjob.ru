"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Vacancy, formatSalary, formatWorkFormat } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";

interface MatchedVacancy extends Vacancy {
  match_pct: number;
}

interface MarketSkillItem {
  skill: string;
  pct: number;
}

interface ScoreBreakdownItem {
  key: string;
  label: string;
  score: number;
  max: number;
}

interface ResumeReviewResult {
  role_category: string;
  role_label: string;
  grade: string;
  grade_label: string;
  score: number;
  score_breakdown?: ScoreBreakdownItem[];
  pii_redacted_count: number;
  summary: string;
  target_roles: string[];
  key_skills: string[];
  strengths: string[];
  improvements: string[];
  improved_resume: string;
  market_salary: {
    p25_rub: number | null;
    median_rub: number | null;
    p75_rub: number | null;
    sample_count: number;
  };
  market_context?: {
    active_vacancies_total: number;
    active_role_vacancies: number;
    active_role_grade_vacancies: number;
    remote_share_pct: number;
    top_market_skills: MarketSkillItem[];
    matched_skills: MarketSkillItem[];
    missing_skills: MarketSkillItem[];
  };
  vacancies: {
    id: number;
    title: string;
    company: string | null;
    work_format: string;
    location: string | null;
    salary_from: number | null;
    salary_to: number | null;
    salary_currency: string | null;
    task_summary: string | null;
    matched_skills?: string[];
  }[];
}

const SAMPLE_RESUME = `Middle Backend-разработчик (Python / Go)
Опыт: 4 года

Опыт работы:
2023 - н.в. | Финтех-платформа, Backend-разработчик
- Разрабатывал микросервисы на Python (FastAPI) и PostgreSQL для обработки платежей.
- Поддерживал интеграции с внешними API и очередями сообщений RabbitMQ.
- Настроил Docker-сборку и базовый CI в GitLab.
- Писал unit-тесты на pytest, участвовал в code review.

2021 - 2023 | Веб-студия, Python-разработчик
- Поддерживал Django-проекты для e-commerce, оптимизировал тяжёлые SQL-запросы.
- Работал с Redis для кэширования каталога и Celery для фоновых задач.

Навыки: Python, FastAPI, Django, PostgreSQL, Redis, RabbitMQ, Docker, GitLab CI, Linux, REST API, pytest.`;

const LOADING_STEPS = [
  "Читаем файл в памяти и вырезаем ПДн (152-ФЗ)...",
  "Сверяем стек и опыт с живой базой вакансий GitJob.ru...",
  "Оцениваем вилку, пробелы и собираем улучшенное резюме...",
];

function fmtK(v: number | null | undefined): string {
  if (!v) return "-";
  return `${Math.round(v / 1000).toLocaleString("ru-RU")}к ₽`;
}

function getScoreVerdict(score: number): { label: string; tone: string; bar: string } {
  if (score >= 80) {
    return {
      label: "Сильное резюме",
      tone: "text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]",
      bar: "bg-[#15803D]",
    };
  }
  if (score >= 62) {
    return {
      label: "Хорошая база, есть точки роста",
      tone: "text-[#9A3412] bg-[#FFF7ED] border-[#FDBA74]/80",
      bar: "bg-[#C2410C]",
    };
  }
  return {
    label: "Стоит усилить перед откликами",
    tone: "text-rose-800 bg-rose-50 border-rose-200",
    bar: "bg-rose-600",
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || "");
      const idx = res.indexOf(",");
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error("Ошибка чтения файла"));
    reader.readAsDataURL(file);
  });
}

function renderInlineMd(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**") && tok.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#1C1917]">
          {tok.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <em key={key++} className="italic text-[#57534E]">
          {tok.slice(1, -1)}
        </em>
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function MarkdownResumePreview({ markdown }: { markdown: string }) {
  const lines = markdown.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[#292524]">
      {lines.map((raw, idx) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <div key={idx} className="h-1.5" />;
        if (line.startsWith("# ")) {
          return (
            <h3 key={idx} className="text-lg font-bold text-[#1C1917] pt-1">
              {renderInlineMd(line.slice(2))}
            </h3>
          );
        }
        if (line.startsWith("## ")) {
          return (
            <h4
              key={idx}
              className="text-sm font-bold text-[#9A3412] border-b border-[#E7E1D6] pb-1 pt-3"
            >
              {renderInlineMd(line.slice(3))}
            </h4>
          );
        }
        if (line.startsWith("### ")) {
          return (
            <h5 key={idx} className="text-sm font-semibold text-[#1C1917] pt-1.5">
              {renderInlineMd(line.slice(4))}
            </h5>
          );
        }
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#C2410C] font-bold leading-relaxed">•</span>
              <span>{renderInlineMd(line.slice(2))}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="text-[#44403C]">
            {renderInlineMd(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function MatchClient() {
  const [tab, setTab] = useState<"review" | "match">("review");

  // Tab 1: AI Resume Review (PDF / DOCX / TXT)
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [showPrivacyDetails, setShowPrivacyDetails] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [reviewErr, setReviewErr] = useState<string | null>(null);
  const [review, setReview] = useState<ResumeReviewResult | null>(null);
  const [resumeViewMode, setResumeViewMode] = useState<"pretty" | "raw">("pretty");
  const [copiedNew, setCopiedNew] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  // Tab 2: Vector match by text / Git
  const [text, setText] = useState("");
  const [gitUrl, setGitUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [items, setItems] = useState<MatchedVacancy[] | null>(null);

  useEffect(() => {
    if (!reviewLoading) {
      setLoadingStep(0);
      return;
    }
    const t1 = setTimeout(() => setLoadingStep(1), 2200);
    const t2 = setTimeout(() => setLoadingStep(2), 5500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reviewLoading]);

  const handleFileChange = (f: File | null) => {
    setReviewErr(null);
    if (!f) {
      setFile(null);
      return;
    }
    if (f.size > 4 * 1024 * 1024) {
      setReviewErr("Файл больше 4 МБ - сожмите его или вставьте текст резюме вручную.");
      return;
    }
    setFile(f);
  };

  const runReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewErr(null);
    if (!file && resumeText.trim().length < 80) {
      setReviewErr("Загрузите файл PDF/DOCX или вставьте текст резюме (минимум ~80 символов).");
      return;
    }
    setReviewLoading(true);
    uxTrack("resume_review_start", { label: file ? "file" : "text" });
    try {
      const body: { filename?: string; content_base64?: string; text?: string } = {};
      if (file) {
        body.filename = file.name;
        body.content_base64 = await fileToBase64(file);
      } else {
        body.text = resumeText.trim();
      }
      const res = await fetch("/api/resume-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json();
      if (!res.ok) {
        setReviewErr(d.detail || "Не удалось разобрать резюме. Попробуйте ещё раз.");
        uxTrack("filter_click", { label: `resume_review_err:${res.status}` });
      } else {
        setReview(d);
        uxTrack("resume_review_ok", { label: `${d.role_category}:${d.grade}`, val: d.score });
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    } catch {
      setReviewErr("Ошибка сети - попробуйте ещё раз.");
    } finally {
      setReviewLoading(false);
    }
  };

  const downloadImprovedMd = () => {
    if (!review?.improved_resume) return;
    uxTrack("resume_review_download", { label: review.role_category });
    const blob = new Blob([review.improved_resume], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-improved-${review.role_category}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, git_url: gitUrl }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.detail || "Не удалось подобрать вакансии");
      } else {
        setItems(d.items || []);
      }
    } catch {
      setErr("Ошибка сети - попробуйте ещё раз");
    } finally {
      setLoading(false);
    }
  };

  const shareReviewText = review
    ? `Проверил своё резюме по базе GitJob.ru: ${review.grade_label} ${review.role_label}${
        review.market_salary.median_rub ? `, медиана рынка ${fmtK(review.market_salary.median_rub)}` : ""
      }, оценка резюме ${review.score}/100. Проверить своё бесплатно (PDF/Word, 152-ФЗ):`
    : "";

  const verdict = review ? getScoreVerdict(review.score) : null;
  const mc = review?.market_context;

  return (
    <div className="space-y-6">
      {/* 2-card mode switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#EFEAE0] border border-[#E7E1D6]">
        <button
          type="button"
          onClick={() => setTab("review")}
          className={`text-left px-4 py-3 rounded-xl transition-all cursor-pointer ${
            tab === "review"
              ? "bg-white text-[#1C1917] shadow-sm border border-[#D6CFC2]"
              : "text-[#57534E] hover:text-[#1C1917] border border-transparent"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">ИИ-разбор резюме и новая версия</span>
            {tab === "review" && (
              <span className="w-2 h-2 rounded-full bg-[#C2410C] shrink-0" aria-hidden="true" />
            )}
          </div>
          <div className="text-xs text-[#78716C] mt-0.5">
            PDF / Word / текст · вилка, спрос на стек по базе, советы и готовый .md
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("match")}
          className={`text-left px-4 py-3 rounded-xl transition-all cursor-pointer ${
            tab === "match"
              ? "bg-white text-[#1C1917] shadow-sm border border-[#D6CFC2]"
              : "text-[#57534E] hover:text-[#1C1917] border border-transparent"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold">Быстрый подбор 20 вакансий</span>
            {tab === "match" && (
              <span className="w-2 h-2 rounded-full bg-[#C2410C] shrink-0" aria-hidden="true" />
            )}
          </div>
          <div className="text-xs text-[#78716C] mt-0.5">
            Мгновенный векторный поиск по стеку или GitHub · без дневных лимитов
          </div>
        </button>
      </div>

      {tab === "review" ? (
        <div className="space-y-6">
          <form
            onSubmit={runReview}
            className="space-y-5 rounded-2xl border border-[#E7E1D6] bg-white p-5 sm:p-6 shadow-2xs"
          >
            {/* File upload dropzone */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-semibold text-[#1C1917]">
                  Загрузите файл резюме
                </label>
                <span className="text-xs text-[#78716C]">PDF, Word (.docx), TXT или MD · до 4 МБ</span>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const f = e.dataTransfer.files?.[0] || null;
                  handleFileChange(f);
                }}
                className={`rounded-2xl border-2 border-dashed p-6 sm:p-7 text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-[#C2410C] bg-[#FFF7ED]"
                    : file
                    ? "border-[#15803D] bg-[#F0FDF4]/60"
                    : "border-[#D6CFC2] hover:border-[#C2410C] bg-[#FBF9F5]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
                {file ? (
                  <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-[#1C1917]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#166534]">
                      <span>📎</span>
                      <span className="break-all">{file.name}</span>
                    </span>
                    <span className="text-xs text-[#78716C] font-mono">
                      {Math.max(1, Math.round(file.size / 1024))} КБ
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="text-xs font-medium text-rose-700 hover:underline px-2 py-1 rounded-lg bg-white border border-rose-200 cursor-pointer"
                    >
                      Заменить файл
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-white border border-[#E7E1D6] flex items-center justify-center text-xl shadow-2xs">
                      📄
                    </div>
                    <div className="text-sm sm:text-base font-semibold text-[#1C1917]">
                      Перетащите PDF / Word (.docx) сюда или нажмите, чтобы выбрать
                    </div>
                    <div className="text-xs text-[#78716C]">
                      Если резюме под рукой нет - вставьте текст ниже или попробуйте пример
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!file && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="review-text" className="text-xs font-semibold text-[#57534E]">
                    Или вставьте текст резюме вручную (можно сразу без ФИО и контактов)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResumeText(SAMPLE_RESUME);
                      setReviewErr(null);
                    }}
                    className="text-xs font-medium text-[#C2410C] hover:underline cursor-pointer"
                  >
                    Вставить пример резюме
                  </button>
                </div>
                <textarea
                  id="review-text"
                  rows={6}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Опыт работы, ключевые задачи, стек технологий и достижения..."
                  className="w-full p-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2410C] focus:bg-white transition-colors"
                />
                {resumeText.length > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-[#78716C]">
                    <span>Символов: {resumeText.length}</span>
                    <button
                      type="button"
                      onClick={() => setResumeText("")}
                      className="hover:text-[#1C1917] underline cursor-pointer"
                    >
                      Очистить
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Compact 152-FZ privacy shield */}
            <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3 text-xs text-[#166534]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold">
                  152-ФЗ: файл читается только в RAM, ФИО и контакты вырезаются локально в РФ до ИИ
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrivacyDetails((v) => !v)}
                  className="text-[11px] font-semibold underline underline-offset-2 text-[#15803D] cursor-pointer"
                >
                  {showPrivacyDetails ? "Скрыть детали ▴" : "Как именно обезличиваем ▾"}
                </button>
              </div>
              {showPrivacyDetails && (
                <ul className="list-disc pl-4 mt-2 space-y-1 text-[#166534]/95 leading-relaxed">
                  <li>Файл PDF/DOCX разбирается <strong>строго в оперативной памяти</strong> и никогда не сохраняется на диск, в БД или логи.</li>
                  <li>До отправки в ИИ локальный фильтр на нашем сервере в РФ автоматически вырезает: <strong>ФИО в шапке, телефон, email, Telegram/соцсети, дату рождения, адрес и номера документов</strong>.</li>
                  <li>ИИ получает только обезличенный опыт и стек + свежую статистику базы вакансий GitJob.ru.</li>
                </ul>
              )}
            </div>

            {reviewErr && (
              <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                ⚠️ {reviewErr}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={reviewLoading}
                className="w-full sm:w-auto h-12 px-6 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-70 shadow-2xs"
              >
                {reviewLoading ? LOADING_STEPS[loadingStep] : "Разобрать резюме по базе GitJob.ru"}
              </button>
              <span className="text-xs text-[#78716C]">
                Бесплатно · до 3 разборов в час (100/сутки на всех)
              </span>
            </div>
          </form>

          {review && verdict && (
            <div ref={resultsRef} className="space-y-5 scroll-mt-6">
              {/* 1. Verdict + Score + Market Salary */}
              <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#E7E1D6] pb-5">
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#FFF7ED] border border-[#FDBA74]/80 text-[#9A3412] text-xs font-bold">
                        {review.grade_label} · {review.role_label}
                      </span>
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${verdict.tone}`}>
                        {verdict.label}
                      </span>
                      {review.pii_redacted_count > 0 && (
                        <span className="px-2.5 py-1 rounded-lg bg-[#F7F4EE] border border-[#E7E1D6] text-[#57534E] text-xs">
                          Скрыто ПДн до ИИ: {review.pii_redacted_count}
                        </span>
                      )}
                    </div>
                    <p className="text-sm sm:text-base text-[#1C1917] leading-relaxed">
                      {review.summary}
                    </p>
                  </div>

                  {/* Score badge card */}
                  <div className="shrink-0 sm:w-56 rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3.5 space-y-2.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-medium text-[#78716C]">Оценка резюме</span>
                      <span className="text-2xl font-mono font-bold text-[#1C1917]">
                        {review.score}
                        <span className="text-xs font-normal text-[#78716C]">/100</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#E7E1D6] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${verdict.bar}`}
                        style={{ width: `${Math.min(100, Math.max(8, review.score))}%` }}
                      />
                    </div>
                    {review.score_breakdown && review.score_breakdown.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[#E7E1D6]/80">
                        {review.score_breakdown.map((b) => (
                          <div key={b.key} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#57534E] truncate">{b.label}</span>
                            <span className="font-mono font-semibold text-[#1C1917] shrink-0">
                              {b.score}/{b.max}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <a
                        href={`https://t.me/share/url?url=${encodeURIComponent("https://gitjob.ru/match")}&text=${encodeURIComponent(shareReviewText)}`}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                        className="w-full inline-flex items-center justify-center whitespace-nowrap h-8 px-3 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold transition-colors"
                      >
                        Поделиться в TG ↗
                      </a>
                      <a
                        href={`/card/match?role=${encodeURIComponent(review.role_label || "IT-специалист")}&grade=${encodeURIComponent(review.grade_label || "")}&score=${encodeURIComponent(String(review.score || 0))}&sal=${encodeURIComponent(review.market_salary.p25_rub && review.market_salary.p75_rub ? `${Math.round(review.market_salary.p25_rub / 1000)}–${Math.round(review.market_salary.p75_rub / 1000)}к ₽` : "")}&tags=${encodeURIComponent((review.key_skills || []).slice(0, 4).join(","))}`}
                        download="gitjob-resume-card.png"
                        className="w-full inline-flex items-center justify-center whitespace-nowrap h-8 px-3 rounded-lg border border-[#D6CFC2] bg-white hover:border-[#1C1917] text-[#1C1917] text-xs font-medium transition-colors"
                      >
                        Карточка PNG (без ПДн) ↓
                      </a>
                    </div>
                  </div>
                </div>

                {/* Live market salary corridor */}
                {review.market_salary.median_rub && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs sm:text-sm font-semibold text-[#1C1917]">
                        Реальная вилка по живым вакансиям GitJob.ru за 30 дней
                      </div>
                      <span className="text-xs text-[#78716C]">
                        Выборка: {review.market_salary.sample_count} вилок ({review.role_label})
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3 sm:p-3.5">
                        <div className="text-[11px] text-[#78716C]">Нижний рынок (25%)</div>
                        <div className="text-base sm:text-xl font-mono font-bold text-[#1C1917] mt-0.5">
                          {fmtK(review.market_salary.p25_rub)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3 sm:p-3.5 ring-1 ring-[#15803D]/15">
                        <div className="text-[11px] text-[#166534] font-semibold">Медиана рынка</div>
                        <div className="text-base sm:text-xl font-mono font-bold text-[#15803D] mt-0.5">
                          {fmtK(review.market_salary.median_rub)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3 sm:p-3.5">
                        <div className="text-[11px] text-[#78716C]">Верхний рынок (75%)</div>
                        <div className="text-base sm:text-xl font-mono font-bold text-[#1C1917] mt-0.5">
                          {fmtK(review.market_salary.p75_rub)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {review.target_roles.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
                    <span className="text-[#78716C] font-medium">На какие позиции откликаться:</span>
                    {review.target_roles.map((tr, idx) => (
                      <Link
                        key={idx}
                        href={`/?q=${encodeURIComponent(tr)}`}
                        className="px-2.5 py-1 rounded-lg bg-[#F7F4EE] border border-[#E7E1D6] hover:border-[#C2410C] text-[#1C1917] font-medium transition-colors"
                      >
                        {tr}
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              {/* 2. Live DB Market Knowledge Block */}
              {mc && mc.active_role_vacancies > 0 && (
                <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#1C1917]">
                        Сверка с базой знаний GitJob.ru
                      </h2>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        Реальный спрос работодателей среди {mc.active_vacancies_total.toLocaleString("ru-RU")} активных прямых вакансий прямо сейчас
                      </p>
                    </div>
                    <Link
                      href={`/?role=${encodeURIComponent(review.role_category)}`}
                      className="text-xs font-semibold text-[#C2410C] hover:underline"
                    >
                      Открыть ленту {review.role_label} →
                    </Link>
                  </div>

                  {/* 3 live DB stats */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
                      <div className="text-[11px] text-[#78716C]">Вакансий по роли</div>
                      <div className="text-lg font-mono font-bold text-[#1C1917] mt-0.5">
                        {mc.active_role_vacancies}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
                      <div className="text-[11px] text-[#78716C]">Вашего грейда</div>
                      <div className="text-lg font-mono font-bold text-[#1C1917] mt-0.5">
                        {mc.active_role_grade_vacancies}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FBF9F5] border border-[#E7E1D6] p-3">
                      <div className="text-[11px] text-[#78716C]">Доля удалёнки</div>
                      <div className="text-lg font-mono font-bold text-[#15803D] mt-0.5">
                        {mc.remote_share_pct}%
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {mc.matched_skills.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#166534]">
                          ✅ Востребовано на рынке и уже есть у вас
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {mc.matched_skills.map((sk) => (
                            <span
                              key={sk.skill}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-medium text-[#166534]"
                            >
                              <span>{sk.skill}</span>
                              <span className="font-mono text-[11px] opacity-80">{sk.pct}%</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {mc.missing_skills.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#9A3412]">
                          📈 Часто требуют в вакансиях, но нет в резюме
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {mc.missing_skills.map((sk) => (
                            <Link
                              key={sk.skill}
                              href={`/?q=${encodeURIComponent(sk.skill)}`}
                              title={`Посмотреть вакансии с ${sk.skill}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF7ED] border border-[#FDBA74]/80 hover:border-[#C2410C] text-xs font-medium text-[#9A3412] transition-colors"
                            >
                              <span>{sk.skill}</span>
                              <span className="font-mono text-[11px] opacity-80">{sk.pct}%</span>
                            </Link>
                          ))}
                        </div>
                        <p className="text-[11px] text-[#78716C]">
                          Если вы работали с этими технологиями - обязательно допишите их в резюме.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 3. Strengths & Improvements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 space-y-3">
                  <h2 className="text-sm font-bold text-[#166534] flex items-center gap-1.5">
                    <span>✅</span>
                    <span>Сильные стороны резюме</span>
                  </h2>
                  <ul className="space-y-2.5 text-sm text-[#292524] leading-relaxed">
                    {review.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#15803D] font-bold mt-0.5">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 space-y-3">
                  <h2 className="text-sm font-bold text-[#9A3412] flex items-center gap-1.5">
                    <span>🔧</span>
                    <span>Что улучшить перед откликами</span>
                  </h2>
                  <ul className="space-y-2.5 text-sm text-[#292524] leading-relaxed">
                    {review.improvements.map((imp, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#C2410C] font-bold mt-0.5">•</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* 4. Improved Resume */}
              {review.improved_resume && (
                <section className="rounded-2xl bg-white border border-[#E7E1D6] p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-[#1C1917]">
                        Улучшенная версия резюме
                      </h2>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        Вставьте свои контакты в шапку и уточните цифры в квадратных скобках
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex rounded-lg bg-[#F7F4EE] border border-[#E7E1D6] p-0.5 text-xs">
                        <button
                          type="button"
                          onClick={() => setResumeViewMode("pretty")}
                          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                            resumeViewMode === "pretty"
                              ? "bg-white text-[#1C1917] shadow-2xs"
                              : "text-[#78716C] hover:text-[#1C1917]"
                          }`}
                        >
                          Предпросмотр
                        </button>
                        <button
                          type="button"
                          onClick={() => setResumeViewMode("raw")}
                          className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                            resumeViewMode === "raw"
                              ? "bg-white text-[#1C1917] shadow-2xs"
                              : "text-[#78716C] hover:text-[#1C1917]"
                          }`}
                        >
                          Markdown
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(review.improved_resume).catch(() => {});
                          uxTrack("filter_click", { label: `resume_review_copy:${review.role_category}` });
                          setCopiedNew(true);
                          setTimeout(() => setCopiedNew(false), 2000);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        {copiedNew ? "Скопировано" : "Скопировать"}
                      </button>
                      <button
                        type="button"
                        onClick={downloadImprovedMd}
                        className="h-9 px-3.5 rounded-xl border border-[#E7E1D6] bg-[#F7F4EE] hover:border-[#C2410C] text-[#1C1917] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Скачать .md
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            sessionStorage.setItem(
                              "gitjob_career_chat_resume_v1",
                              JSON.stringify({
                                text: (review.improved_resume || "").slice(0, 4800),
                                label: `резюме (${review.role_category})`,
                              })
                            );
                          } catch {
                            // ignore
                          }
                          uxTrack("resume_review_to_chat", { label: review.role_category });
                          window.location.href = "/chat";
                        }}
                        className="h-9 px-3.5 rounded-xl border border-[#FDBA74] bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Обсудить с ботом
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#FBF9F5] border border-[#E7E1D6] rounded-xl p-4 sm:p-5 max-h-[540px] overflow-y-auto">
                    {resumeViewMode === "pretty" ? (
                      <MarkdownResumePreview markdown={review.improved_resume} />
                    ) : (
                      <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#292524]">
                        {review.improved_resume}
                      </pre>
                    )}
                  </div>
                </section>
              )}

              {/* 5. Matching live vacancies ranked by stack overlap */}
              {review.vacancies.length > 0 && (
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#1C1917]">
                        Подходящие свежие вакансии по вашему стеку
                      </h2>
                      <p className="text-xs text-[#78716C]">
                        Отранжированы по совпадению технологий из резюме, грейду и наличию вилки
                      </p>
                    </div>
                    <Link
                      href={`/?role=${encodeURIComponent(review.role_category)}&grade=${encodeURIComponent(review.grade)}`}
                      className="text-xs font-semibold text-[#C2410C] hover:underline"
                    >
                      Все вакансии по роли →
                    </Link>
                  </div>
                  <div className="divide-y divide-[#E7E1D6] border border-[#E7E1D6] rounded-2xl bg-white overflow-hidden">
                    {review.vacancies.map((v) => {
                      const sal = formatSalary(v as never);
                      return (
                        <Link
                          key={v.id}
                          href={`/vacancy/${v.id}`}
                          className="block p-4 hover:bg-[#FBF9F5] transition-colors space-y-1.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="font-semibold text-[#1C1917]">{v.title}</span>
                            {sal && (
                              <span className="font-mono text-xs font-bold text-[#15803D]">{sal}</span>
                            )}
                          </div>
                          <div className="text-xs text-[#78716C]">
                            {[v.company, formatWorkFormat(v.work_format), v.location].filter(Boolean).join(" · ")}
                          </div>
                          {v.matched_skills && v.matched_skills.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              <span className="text-[11px] text-[#78716C] mr-0.5">Совпало:</span>
                              {v.matched_skills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[11px] font-medium text-[#166534]"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={runMatch}
            className="space-y-4 border border-[#E7E1D6] rounded-2xl p-5 sm:p-6 bg-white shadow-2xs"
          >
            <div>
              <label htmlFor="match-git" className="block text-xs font-semibold text-[#57534E] mb-1">
                Ссылка на GitHub / GitLab / GitVerse (необязательно)
              </label>
              <input
                id="match-git"
                type="url"
                value={gitUrl}
                onChange={(e) => setGitUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full h-11 px-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2410C] focus:bg-white transition-colors"
              />
            </div>
            <div>
              <label htmlFor="match-text" className="block text-xs font-semibold text-[#57534E] mb-1">
                Опыт, стек или текст резюме (данные никуда не сохраняются)
              </label>
              <textarea
                id="match-text"
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Например: Senior Python backend, 5 лет опыта, FastAPI, PostgreSQL, Kafka, Docker, Kubernetes, ищу удалёнку от 300к..."
                className="w-full p-3.5 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-sm text-[#1C1917] focus:outline-none focus:border-[#C2410C] focus:bg-white transition-colors"
              />
            </div>
            {err && (
              <p className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                ⚠️ {err}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-6 h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer transition-colors"
              >
                {loading ? "Ищем совпадения по базе..." : "Подобрать топ-20 вакансий"}
              </button>
              <span className="text-xs text-[#78716C]">Работает без дневных лимитов</span>
            </div>
          </form>

          {items && (
            <div className="space-y-3">
              <div className="text-sm font-semibold text-[#1C1917]">
                Найдено совпадений: {items.length}
              </div>
              <div className="divide-y divide-[#E7E1D6] border border-[#E7E1D6] rounded-2xl bg-white overflow-hidden">
                {items.map((v) => {
                  const sal = formatSalary(v);
                  const wf = formatWorkFormat(v.work_format);
                  return (
                    <Link
                      key={v.id}
                      href={`/vacancy/${v.id}`}
                      className="block p-4 hover:bg-[#FBF9F5] transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#1C1917]">{v.title}</span>
                        <div className="flex items-center gap-2">
                          {sal && (
                            <span className="font-mono text-xs font-semibold text-[#15803D]">
                              {sal}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] font-mono text-xs font-semibold">
                            {v.match_pct}% match
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-[#78716C] mt-1">
                        {[v.company, wf, v.location].filter(Boolean).join(" · ")}
                      </div>
                      <p className="text-sm text-[#44403C] mt-1.5 line-clamp-2">{v.task_summary}</p>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
