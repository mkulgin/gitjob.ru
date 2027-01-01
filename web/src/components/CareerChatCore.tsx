"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatSalary, formatWorkFormat } from "@/lib/api";
import { uxTrack } from "@/lib/uxTrack";
import {
  WAITING_PHRASES_GENERAL,
  WAITING_PHRASES_RESUME,
  createShuffleBag,
} from "@/lib/chatWaitingPhrases";
import BotAvatar from "@/components/BotAvatar";

export interface ChatVacancyCard {
  id: number;
  title: string;
  company: string | null;
  work_format: string;
  location: string | null;
  salary_from: number | null;
  salary_to: number | null;
  salary_currency: string | null;
  tags?: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  vacancies?: ChatVacancyCard[];
  followups?: string[];
  piiRedacted?: number;
  fileName?: string;
  tgSubscribeUrl?: string | null;
}

const STORAGE_KEY = "gitjob_career_chat_v1";
const RESUME_CTX_KEY = "gitjob_career_chat_resume_v1";

function buildWelcomeMsg(pathname: string, vacancyId: number | null): ChatMessage {
  if (vacancyId) {
    return {
      id: "welcome",
      role: "assistant",
      content:
        "Привет! Я карьерный робот GitJob.ru (бета) и вижу открытую вакансию на экране.\n\nМогу написать живой отклик под неё, разобрать возможные риски компании или провести мини-собеседование. Можно прикрепить резюме (📎) - только, пожалуйста, уберите из него ФИО, телефон и личную почту заранее (мы стараемся вырезать ПДн автоматически, но так надёжнее).",
      followups: [
        "Написать отклик под эту вакансию",
        "Риски компании и этой позиции",
        "3 вопроса на собес по этой вакансии",
      ],
    };
  }
  if (pathname.startsWith("/salary")) {
    return {
      id: "welcome",
      role: "assistant",
      content:
        "Привет! Я карьерный робот GitJob.ru (бета). Вижу, что вы смотрите вилки зарплат - могу помочь оценить вашу реальную стоимость по нашей базе или отрепетировать торг на +30-50к к офферу.",
      followups: [
        "Потренировать торг по зарплате",
        "На какую вилку я могу претендовать?",
        "Не отвечают на отклики - почему?",
      ],
    };
  }
  return {
    id: "welcome",
    role: "assistant",
    content:
      "Привет! Я карьерный робот GitJob.ru (бета-версия - я ещё учусь и могу иногда ошибаться).\n\nМогу подобрать живые прямые вакансии, разобрать почему молчат на отклики, отрепетировать собеседование или проверить резюме (PDF/Word через 📎). Пожалуйста, не пишите в чат личные данные (ФИО, телефон, почту, паспорт) - мы стараемся вырезать их автоматически до ИИ и ничего не храним, но лучше убрать их заранее.",
    followups: [
      "Не отвечают на отклики - почему?",
      "Какая сейчас вилка в моей роли?",
      "Потренировать собес / торг",
    ],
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

function isSafeChatHref(url: string): boolean {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  if (url.startsWith("https://gitjob.ru/") || url === "https://gitjob.ru") return true;
  if (url.startsWith("https://t.me/gitjobru_bot") || url.startsWith("https://t.me/bezsmuzi")) return true;
  return false;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  // Supports [label](safe-url), **bold**, `code`, *italic* / _italic_
  const tokenRe = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|_[^_\n]+_)/g;
  const out: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("[") && tok.includes("](")) {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (lm && isSafeChatHref(lm[2].trim())) {
        const href = lm[2].trim();
        const isExt = href.startsWith("https://t.me/");
        out.push(
          isExt ? (
            <a
              key={k++}
              href={href}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="underline decoration-[#C2410C]/60 underline-offset-2 text-[#C2410C] hover:text-[#9A3412] font-medium"
            >
              {lm[1]}
            </a>
          ) : (
            <Link
              key={k++}
              href={href.replace(/^https:\/\/gitjob\.ru/, "") || "/"}
              className="underline decoration-[#C2410C]/60 underline-offset-2 text-[#C2410C] hover:text-[#9A3412] font-medium"
            >
              {lm[1]}
            </Link>
          )
        );
      } else {
        out.push(tok);
      }
    } else if (tok.startsWith("**") && tok.endsWith("**")) {
      out.push(
        <strong key={k++} className="font-semibold">
          {tok.slice(2, -2)}
        </strong>
      );
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      out.push(
        <code
          key={k++}
          className="px-1 py-0.5 rounded bg-[#F5F0E6] border border-[#E7E1D6] font-mono text-[12px] text-[#9A3412]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    } else if ((tok.startsWith("*") && tok.endsWith("*")) || (tok.startsWith("_") && tok.endsWith("_"))) {
      out.push(
        <em key={k++} className="italic opacity-90">
          {tok.slice(1, -1)}
        </em>
      );
    } else {
      out.push(tok);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function renderChatText(text: string) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1.5" />;
    // Italic self-ironic beta footnote (_..._)
    if (trimmed.startsWith("_") && trimmed.endsWith("_") && trimmed.length > 4 && !trimmed.slice(1, -1).includes("_")) {
      return (
        <p key={i} className="text-[11px] italic text-[#78716C] pt-1">
          {trimmed.slice(1, -1)}
        </p>
      );
    }
    if (trimmed.startsWith("### ")) {
      return (
        <h5 key={i} className="text-xs font-bold text-[#9A3412] pt-1.5">
          {renderInlineMarkdown(trimmed.slice(4))}
        </h5>
      );
    }
    if (trimmed.startsWith("## ")) {
      return (
        <h4 key={i} className="text-sm font-bold text-[#1C1917] pt-1.5">
          {renderInlineMarkdown(trimmed.slice(3))}
        </h4>
      );
    }
    const numMatch = trimmed.match(/^(\d{1,2})\.\s+(.+)$/);
    if (numMatch) {
      return (
        <div key={i} className="flex items-start gap-1.5 pl-0.5">
          <span className="text-[#C2410C] font-mono text-xs font-bold pt-0.5 shrink-0">{numMatch[1]}.</span>
          <span>{renderInlineMarkdown(numMatch[2])}</span>
        </div>
      );
    }
    const isBullet = /^[-•*]\s+/.test(trimmed);
    if (isBullet) {
      const bodyLine = trimmed.replace(/^[-•*]\s+/, "");
      return (
        <div key={i} className="flex items-start gap-1.5 pl-0.5">
          <span className="text-[#C2410C] font-bold">•</span>
          <span>{renderInlineMarkdown(bodyLine)}</span>
        </div>
      );
    }
    return <p key={i}>{renderInlineMarkdown(line)}</p>;
  });
}

export default function CareerChatCore({
  compact = false,
  onClose,
}: {
  compact?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname() || "/";
  const vacMatch = pathname.match(/^\/vacancy\/(\d+)/);
  const pageVacancyId = vacMatch ? Number(vacMatch[1]) : null;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [buildWelcomeMsg(pathname, pageVacancyId)]);
  const [resumeContext, setResumeContext] = useState<string | null>(null);
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [sendingWithFile, setSendingWithFile] = useState(false);
  const [waitPhrase, setWaitPhrase] = useState<string>("");
  const [typingMsgId, setTypingMsgId] = useState<string | null>(null);
  const [typedChars, setTypedChars] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [selPopup, setSelPopup] = useState<{ text: string; x: number; y: number } | null>(null);
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "transcribing">("idle");
  const [voiceSec, setVoiceSec] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesBoxRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const generalBagRef = useRef<(() => string) | null>(null);
  const resumeBagRef = useRef<(() => string) | null>(null);
  const speechRecRef = useRef<{ stop: () => void; abort?: () => void } | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceBaseInputRef = useRef<string>("");
  const voiceSessionIdRef = useRef<number>(0);

  // Safe ?q= prefill on /chat (prefills input without auto-sending to prevent URL-based AI abuse)
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const qParam = (sp.get("q") || "").trim().slice(0, 300);
      if (qParam) {
        setInput((prev) => (prev.trim() ? prev : qParam));
        setTimeout(() => inputRef.current?.focus(), 120);
      }
    } catch {}
  }, []);

  // Voice recording timer + hard 35s auto-stop
  useEffect(() => {
    if (voiceState !== "listening") {
      setVoiceSec(0);
      return;
    }
    const id = setInterval(() => {
      setVoiceSec((s) => {
        if (s + 1 >= 35) {
          stopVoiceInput();
          return 35;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [voiceState]);

  // Cleanup mic on unmount
  useEffect(() => {
    return () => {
      try {
        speechRecRef.current?.abort?.();
        speechRecRef.current?.stop?.();
      } catch {}
      try {
        if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
          mediaRecRef.current.stop();
        }
      } catch {}
      try {
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      } catch {}
    };
  }, []);

  const abortVoiceInput = () => {
    voiceSessionIdRef.current += 1;
    voiceBaseInputRef.current = "";
    if (speechRecRef.current) {
      try {
        speechRecRef.current.abort?.();
        speechRecRef.current.stop();
      } catch {}
      speechRecRef.current = null;
    }
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      try {
        mediaRecRef.current.stop();
      } catch {}
    }
    try {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    } catch {}
    mediaStreamRef.current = null;
    mediaRecRef.current = null;
    voiceChunksRef.current = [];
    setVoiceState("idle");
  };

  const stopVoiceInput = () => {
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {}
      speechRecRef.current = null;
      setVoiceState("idle");
    }
    if (mediaRecRef.current && mediaRecRef.current.state !== "inactive") {
      try {
        mediaRecRef.current.stop();
      } catch {}
    }
  };

  const toggleVoiceInput = async () => {
    if (sending || voiceState === "transcribing") return;
    if (voiceState === "listening") {
      stopVoiceInput();
      return;
    }
    setError(null);
    const sid = ++voiceSessionIdRef.current;
    voiceBaseInputRef.current = input.trim();

    // Layer 1: Free in-browser Web Speech API ($0, instant streaming in Chrome/Safari/Edge/Yandex)
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
      abort: () => void;
    };
    const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "ru-RU";
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 1;
        speechRecRef.current = rec;
        setVoiceState("listening");

        rec.onresult = (ev) => {
          if (sid !== voiceSessionIdRef.current) return;
          let spoken = "";
          for (let i = 0; i < ev.results.length; i++) {
            spoken += ev.results[i][0]?.transcript || "";
          }
          const combined = [voiceBaseInputRef.current, spoken.trim()].filter(Boolean).join(" ");
          setInput(combined);
        };
        rec.onerror = (ev) => {
          if (sid !== voiceSessionIdRef.current) return;
          speechRecRef.current = null;
          voiceBaseInputRef.current = "";
          setVoiceState("idle");
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setError("Нет доступа к микрофону - разрешите микрофон в браузере или напишите текстом.");
          } else if (ev.error && ev.error !== "no-speech" && ev.error !== "aborted") {
            setError("Не удалось распознать голос в браузере - попробуйте ещё раз или напишите текстом.");
          }
        };
        rec.onend = () => {
          if (sid !== voiceSessionIdRef.current) return;
          speechRecRef.current = null;
          voiceBaseInputRef.current = "";
          setVoiceState("idle");
          setTimeout(() => inputRef.current?.focus(), 60);
        };
        rec.start();
        return;
      } catch {
        speechRecRef.current = null;
        setVoiceState("idle");
      }
    }

    // Layer 2: Server fallback via MediaRecorder -> /api/career-chat/transcribe (RAM-only, rate-limited)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Голосовой ввод не поддерживается этим браузером - напишите вопрос текстом.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";
      const mr = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
      voiceChunksRef.current = [];
      mediaRecRef.current = mr;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        try {
          mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
        } catch {}
        mediaStreamRef.current = null;
        mediaRecRef.current = null;

        if (sid !== voiceSessionIdRef.current) {
          voiceChunksRef.current = [];
          return;
        }
        const mime = (mr.mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(voiceChunksRef.current, { type: mime });
        voiceChunksRef.current = [];
        if (blob.size < 800) {
          voiceBaseInputRef.current = "";
          setVoiceState("idle");
          return;
        }
        if (blob.size > 1_500_000) {
          voiceBaseInputRef.current = "";
          setVoiceState("idle");
          setError("Запись получилась слишком длинной (лимит 35 секунд).");
          return;
        }
        setVoiceState("transcribing");
        try {
          const fd = new FormData();
          fd.append("audio", blob, mime === "audio/mp4" ? "voice.m4a" : "voice.webm");
          const res = await fetch("/api/career-chat/transcribe", { method: "POST", body: fd });
          if (sid !== voiceSessionIdRef.current) return;
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data?.detail || "Не удалось распознать голос - напишите текстом.");
          } else if (data?.text) {
            const combined = [voiceBaseInputRef.current, String(data.text).trim()].filter(Boolean).join(" ");
            setInput(combined);
            setTimeout(() => inputRef.current?.focus(), 60);
          } else {
            setError("Речь не распознана - попробуйте сказать чуть громче.");
          }
        } catch {
          if (sid === voiceSessionIdRef.current) {
            setError("Не удалось отправить аудио - попробуйте написать текстом.");
          }
        } finally {
          if (sid === voiceSessionIdRef.current) {
            voiceBaseInputRef.current = "";
            setVoiceState("idle");
          }
        }
      };

      mr.start();
      setVoiceState("listening");
    } catch {
      setVoiceState("idle");
      setError("Нет доступа к микрофону - разрешите микрофон в браузере или напишите текстом.");
    }
  };

  // Rotate 100 unique friendly waiting phrases via non-repeating shuffle-bag
  useEffect(() => {
    if (!sending) {
      setWaitPhrase("");
      return;
    }
    if (!generalBagRef.current) generalBagRef.current = createShuffleBag(WAITING_PHRASES_GENERAL);
    if (!resumeBagRef.current) resumeBagRef.current = createShuffleBag(WAITING_PHRASES_RESUME);
    const pickNext = () =>
      sendingWithFile ? resumeBagRef.current!() : generalBagRef.current!();

    setWaitPhrase(pickNext());
    const id = setInterval(() => {
      setWaitPhrase(pickNext());
    }, 2200);
    return () => clearInterval(id);
  }, [sending, sendingWithFile]);

  // Emulate natural human-like typing for the newest bot reply
  useEffect(() => {
    if (!typingMsgId) return;
    const msg = messages.find((m) => m.id === typingMsgId);
    if (!msg) {
      setTypingMsgId(null);
      return;
    }
    const fullLen = msg.content.length;
    if (typedChars >= fullLen) {
      setTypingMsgId(null);
      return;
    }
    // Crisp natural typing effect (~0.4-0.8s total so replies feel snappy, never sluggish)
    const step = Math.max(8, Math.ceil(fullLen / 35));
    const timer = setTimeout(() => {
      setTypedChars((c) => Math.min(fullLen, c + step));
    }, 14);
    return () => clearTimeout(timer);
  }, [typingMsgId, typedChars, messages]);

  // Restore session-only history from sessionStorage (zero server retention)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
      const savedCtx = sessionStorage.getItem(RESUME_CTX_KEY);
      if (savedCtx) {
        const parsedCtx = JSON.parse(savedCtx);
        if (parsedCtx?.text) {
          setResumeContext(parsedCtx.text);
          setResumeLabel(parsedCtx.label || "Резюме в контексте");
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      if (messages.length > 1) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
      }
    } catch {
      // ignore
    }
    // Scroll ONLY the inner messages box, and only once a conversation has started (keeps top of welcome visible on 320x568)
    if (messagesBoxRef.current && (messages.length > 1 || sending)) {
      messagesBoxRef.current.scrollTop = messagesBoxRef.current.scrollHeight;
    }
  }, [messages, sending, typedChars]);

  // Update welcome chips when navigating to a vacancy/salary page if chat hasn't started yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0]?.id === "welcome") {
        return [buildWelcomeMsg(pathname, pageVacancyId)];
      }
      return prev;
    });
  }, [pathname, pageVacancyId]);

  const clearChat = () => {
    abortVoiceInput();
    setInput("");
    setMessages([buildWelcomeMsg(pathname, pageVacancyId)]);
    setResumeContext(null);
    setResumeLabel(null);
    setPendingFile(null);
    setError(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(RESUME_CTX_KEY);
    } catch {
      // ignore
    }
  };

  const handleSelectionCheck = () => {
    if (typeof window === "undefined" || !rootRef.current) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setSelPopup(null);
      return;
    }
    const rawText = sel.toString().replace(/\s+/g, " ").trim();
    if (rawText.length < 4 || rawText.length > 320) {
      setSelPopup(null);
      return;
    }
    const anchorEl =
      sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
    if (!anchorEl || !anchorEl.closest("[data-bot-msg='1']")) {
      setSelPopup(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const rRect = range.getBoundingClientRect();
    const rootRect = rootRef.current.getBoundingClientRect();
    if (!rRect.width && !rRect.height) {
      setSelPopup(null);
      return;
    }
    const centerX = rRect.left + rRect.width / 2 - rootRect.left;
    const clampedX = Math.max(105, Math.min(rootRect.width - 105, centerX));
    const topY = Math.max(52, rRect.top - rootRect.top - 42);
    setSelPopup({ text: rawText, x: clampedX, y: topY });
  };

  const applyQuoteToInput = () => {
    if (!selPopup) return;
    const quoted = `«${selPopup.text}» - `;
    setInput((prev) => (prev.trim() ? `${prev.trim()}\n${quoted}` : quoted));
    setSelPopup(null);
    window.getSelection()?.removeAllRanges();
    uxTrack("career_chat_quote", { label: "insert" });
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const askAboutSelection = () => {
    if (!selPopup) return;
    const q = `«${selPopup.text}» - расскажи подробнее про этот момент`;
    setSelPopup(null);
    window.getSelection()?.removeAllRanges();
    uxTrack("career_chat_quote", { label: "ask" });
    sendMessage(q);
  };

  const handleFilePick = (f: File | null) => {
    setError(null);
    if (!f) {
      setPendingFile(null);
      return;
    }
    if (f.size > 3 * 1024 * 1024) {
      setError("Файл больше 3 МБ - не принимаем тяжёлые файлы. Сожмите PDF/Word или вставьте текст резюме прямо в чат.");
      return;
    }
    setPendingFile(f);
  };

  const sendMessage = async (overrideText?: string, overrideVacancyId?: number | null) => {
    if (sending) return;
    const textToSend = (overrideText !== undefined ? overrideText : input).trim();
    const fileToSend = overrideText !== undefined ? null : pendingFile;
    const targetVacancyId = overrideVacancyId !== undefined ? overrideVacancyId : pageVacancyId;

    if (!textToSend && !fileToSend) return;

    setError(null);
    setSelPopup(null);
    if (overrideText === undefined) {
      abortVoiceInput();
    }
    setSending(true);
    setSendingWithFile(Boolean(fileToSend));
    setTypingMsgId(null);
    if (overrideText === undefined) {
      setInput("");
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }

    const userDisplay = textToSend || (fileToSend ? `Прикрепил резюме: ${fileToSend.name}` : "");
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: userDisplay,
      fileName: fileToSend?.name,
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));

    setMessages((prev) => [...prev, userMsg]);
    uxTrack("career_chat_msg", {
      label: fileToSend
        ? "upload_resume"
        : overrideVacancyId
        ? "cover_letter"
        : "msg",
    });

    try {
      const body: Record<string, unknown> = {
        message: textToSend,
        history: historyPayload,
        resume_context: resumeContext || undefined,
        page_path: pathname,
        vacancy_id: targetVacancyId || undefined,
      };
      if (fileToSend) {
        body.attachment_filename = fileToSend.name;
        body.attachment_base64 = await fileToBase64(fileToSend);
      }

      const res = await fetch("/api/career-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Не удалось получить ответ - попробуйте ещё раз.");
        uxTrack("filter_click", { label: `career_chat_err:${res.status}` });
      } else {
        if (data.resume_context) {
          const lbl = fileToSend ? `📎 ${fileToSend.name}` : resumeLabel || "Резюме в контексте";
          setResumeContext(data.resume_context);
          setResumeLabel(lbl);
          try {
            sessionStorage.setItem(RESUME_CTX_KEY, JSON.stringify({ text: data.resume_context, label: lbl }));
          } catch {
            // ignore
          }
        }
        const botId = `a_${Date.now()}`;
        const botMsg: ChatMessage = {
          id: botId,
          role: "assistant",
          content: data.reply || "Готово!",
          vacancies: Array.isArray(data.vacancies) ? data.vacancies : [],
          followups: Array.isArray(data.suggested_followups) ? data.suggested_followups : [],
          piiRedacted: data.pii_redacted_count || 0,
          tgSubscribeUrl: data.tg_subscribe_url || null,
        };
        setMessages((prev) => [...prev, botMsg]);
        setTypedChars(0);
        setTypingMsgId(botId);
      }
    } catch {
      setError("Ошибка сети - попробуйте ещё раз.");
    } finally {
      setSending(false);
      setSendingWithFile(false);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`relative flex flex-col min-h-0 bg-[#FBF9F5] text-[#1C1917] ${
        compact
          ? "flex-1 h-full min-h-0"
          : "h-[calc(100dvh-200px)] min-h-[440px] max-h-[740px] rounded-2xl border border-[#E7E1D6] shadow-sm overflow-hidden isolate"
      }`}
    >
      {/* Text-selection floating quote/reply tooltip */}
      {selPopup && (
        <div
          style={{ left: `${selPopup.x}px`, top: `${selPopup.y}px` }}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-30 -translate-x-1/2 flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#1C1917] text-white shadow-lg border border-white/10 text-[11px] font-semibold whitespace-nowrap"
        >
          <button
            type="button"
            onClick={applyQuoteToInput}
            className="px-2 py-1 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
          >
            Цитата
          </button>
          <span className="w-px h-3.5 bg-white/20" aria-hidden="true" />
          <button
            type="button"
            onClick={askAboutSelection}
            className="px-2 py-1 rounded-lg text-[#FDBA74] hover:bg-white/15 transition-colors cursor-pointer"
          >
            Ответь на это
          </button>
        </div>
      )}
      {/* Header (Safari-safe flex spacing: compact title never collides with Очистить) */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-white border-b border-[#E7E1D6]">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <BotAvatar size={34} thinking={sending} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-bold text-[#1C1917] truncate">
                {compact ? "Бот GitJob" : "Карьерный бот GitJob"}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#FFF7ED] border border-[#FDBA74]/80 text-[#C2410C] text-[10px] font-semibold lowercase shrink-0">
                Бета
              </span>
            </div>
            <div className="text-[11px] text-[#78716C] truncate">
              ~2 000 вакансий · 152-ФЗ без хранения
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={clearChat}
              title="Очистить диалог"
              className="px-2 py-1 rounded-lg text-[11px] font-medium text-[#78716C] hover:text-[#1C1917] hover:bg-[#F7F4EE] cursor-pointer transition-colors whitespace-nowrap"
            >
              Очистить
            </button>
          )}
          {compact && (
            <Link
              href="/chat"
              onClick={onClose}
              title="Открыть на весь экран"
              aria-label="Открыть на весь экран"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#57534E] hover:text-[#C2410C] hover:bg-[#F7F4EE] transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 2h4v4M6 14H2v-4M14 2L9.5 6.5M2 14l4.5-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть чат"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-[#F7F4EE] cursor-pointer transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Active resume context indicator */}
      {resumeContext && (
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-1.5 bg-[#F0FDF4] border-b border-[#BBF7D0] text-[11px] text-[#166534]">
          <span className="truncate">
            В диалоге учтено обезличенное резюме ({resumeLabel || "в памяти вкладки"})
          </span>
          <button
            type="button"
            onClick={() => {
              setResumeContext(null);
              setResumeLabel(null);
              try {
                sessionStorage.removeItem(RESUME_CTX_KEY);
              } catch {
                // ignore
              }
            }}
            className="shrink-0 underline hover:text-rose-700 cursor-pointer"
          >
            Убрать
          </button>
        </div>
      )}

      {/* Messages area (min-h-0 required for Safari flexbox scrolling) */}
      <div
        ref={messagesBoxRef}
        onMouseUp={handleSelectionCheck}
        onTouchEnd={() => setTimeout(handleSelectionCheck, 80)}
        onScroll={() => selPopup && setSelPopup(null)}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-4 py-3.5 space-y-3"
      >
        {messages.map((m, idx) => {
          const isUser = m.role === "user";
          const isLast = idx === messages.length - 1;
          const isTypingThis = !isUser && m.id === typingMsgId;
          const visibleContent = isTypingThis ? m.content.slice(0, typedChars) : m.content;
          return (
            <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"} space-y-2`}>
              <div
                data-bot-msg={isUser ? undefined : "1"}
                className={`max-w-[90%] sm:max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed space-y-1 ${
                  isUser
                    ? "bg-[#C2410C] text-white rounded-br-md"
                    : "bg-white border border-[#E7E1D6] text-[#292524] rounded-bl-md shadow-2xs"
                }`}
              >
                {m.fileName && (
                  <div className="text-[11px] opacity-90 font-medium pb-0.5">📎 {m.fileName}</div>
                )}
                {isUser ? (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                ) : (
                  <div>
                    {renderChatText(visibleContent)}
                    {isTypingThis && (
                      <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#C2410C]/80 animate-pulse rounded-xs" />
                    )}
                  </div>
                )}
                {!isUser && !isTypingThis && m.piiRedacted && m.piiRedacted > 0 ? (
                  <div className="pt-1 text-[10px] text-[#15803D] font-medium">
                    Локально скрыто ПДн до ИИ: {m.piiRedacted}
                  </div>
                ) : null}
              </div>

              {/* Grounded live vacancy cards (shown right after typing completes) */}
              {!isUser && !isTypingThis && m.vacancies && m.vacancies.length > 0 && (
                <div className="w-full max-w-[95%] space-y-1.5">
                  {m.vacancies.map((v) => {
                    const sal = formatSalary(v as never);
                    return (
                      <div
                        key={v.id}
                        className="rounded-xl bg-white border border-[#E7E1D6] hover:border-[#C2410C]/70 px-3 py-2.5 transition-colors shadow-2xs space-y-1.5"
                      >
                        <Link
                          href={`/vacancy/${v.id}`}
                          onClick={() => uxTrack("career_chat_vac_click", { label: String(v.id) })}
                          className="block"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                            <span className="text-xs sm:text-sm font-semibold text-[#1C1917] hover:text-[#C2410C] transition-colors">
                              {v.title}
                            </span>
                            {sal && (
                              <span className="font-mono text-[11px] font-bold text-[#15803D] shrink-0">
                                {sal}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#78716C] mt-0.5">
                            {[v.company, formatWorkFormat(v.work_format), v.location].filter(Boolean).join(" · ")}
                          </div>
                        </Link>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F2EDE4]">
                          <Link
                            href={`/vacancy/${v.id}`}
                            onClick={() => uxTrack("career_chat_vac_click", { label: String(v.id) })}
                            className="text-[11px] font-medium text-[#57534E] hover:text-[#1C1917]"
                          >
                            Открыть вакансию →
                          </Link>
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              sendMessage(`Напиши короткий живой отклик под вакансию «${v.title}»`, v.id)
                            }
                            className="text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer disabled:opacity-50"
                          >
                            Черновик отклика
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {m.tgSubscribeUrl && (
                    <a
                      href={m.tgSubscribeUrl}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      onClick={() => uxTrack("career_chat_tg_sub", { label: "chat_card" })}
                      className="flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] hover:border-[#15803D] text-[#166534] text-xs font-semibold transition-colors"
                    >
                      <span>🔔</span>
                      <span>Присылать новые такие вакансии в @gitjobru_bot ↗</span>
                    </a>
                  )}
                </div>
              )}

              {/* Quick follow-up chips on the latest assistant message */}
              {!isUser && isLast && !sending && !isTypingThis && m.followups && m.followups.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-w-[95%] pt-0.5">
                  {m.followups.map((chip, cIdx) => (
                    <button
                      key={cIdx}
                      type="button"
                      onClick={() => sendMessage(chip)}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-[#D6CFC2] hover:border-[#C2410C] hover:text-[#C2410C] text-xs font-medium text-[#44403C] transition-colors cursor-pointer text-left"
                    >
                      {chip}
                    </button>
                  ))}
                  {idx === 0 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] hover:border-[#15803D] text-xs font-semibold text-[#166534] transition-colors cursor-pointer"
                    >
                      📎 Загрузить резюме (PDF / Word)
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-md bg-white border border-[#E7E1D6] px-3.5 py-2.5 text-xs text-[#57534E] flex items-center gap-2 shadow-2xs">
              <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C]/80 animate-bounce [animation-delay:-0.25s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C]/80 animate-bounce [animation-delay:-0.12s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C]/80 animate-bounce" />
              </span>
              <span>
                {waitPhrase || "Секунду ещё - ищу ответ по базе GitJob.ru..."}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Input composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="shrink-0 bg-white border-t border-[#E7E1D6] p-3 space-y-2"
      >
        {pendingFile && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
            <span className="truncate">📎 {pendingFile.name} (ПДн вырежем до ИИ)</span>
            <button
              type="button"
              onClick={() => {
                setPendingFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="text-rose-700 font-bold px-1 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={sending}
            title="Прикрепить резюме (PDF, Word .docx, TXT до 3 МБ)"
            aria-label="Прикрепить резюме"
            className="shrink-0 w-10 h-10 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] hover:border-[#C2410C] text-[#57534E] hover:text-[#C2410C] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M21.44 11.05l-8.49 8.49a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={toggleVoiceInput}
            disabled={sending || voiceState === "transcribing"}
            title={
              voiceState === "listening"
                ? "Остановить запись"
                : voiceState === "transcribing"
                  ? "Распознаём речь..."
                  : "Голосовой ввод (русский, до 35 сек)"
            }
            aria-label={voiceState === "listening" ? "Остановить голосовой ввод" : "Голосовой ввод"}
            className={`shrink-0 h-10 rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50 ${
              voiceState === "listening"
                ? "px-2.5 border-[#C2410C] bg-[#FFF7ED] text-[#C2410C]"
                : "w-10 border-[#D6CFC2] bg-[#FBF9F5] hover:border-[#C2410C] text-[#57534E] hover:text-[#C2410C]"
            }`}
          >
            {voiceState === "transcribing" ? (
              <span className="text-[11px] font-mono">...</span>
            ) : voiceState === "listening" ? (
              <>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
                <span className="text-[11px] font-mono font-semibold">
                  0:{String(voiceSec).padStart(2, "0")}
                </span>
              </>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="9" y="2" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.9" />
                <path
                  d="M5 10a7 7 0 0014 0M12 17v4M9 21h6"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>

          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Напишите вопрос..."
            className="flex-1 min-w-0 appearance-none resize-none h-10 max-h-24 px-3 py-2 rounded-xl border border-[#D6CFC2] bg-[#FBF9F5] text-base sm:text-sm leading-6 text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#C2410C] focus:bg-white transition-colors"
          />

          <button
            type="submit"
            disabled={sending || (!input.trim() && !pendingFile)}
            aria-label="Отправить сообщение"
            className="shrink-0 w-10 h-10 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-[#78716C] px-0.5">
          <span className="truncate" title="Мы стараемся вырезать ПДн автоматически и не храним историю, но лучше убрать ФИО, телефон и почту заранее">
            Не пишите ФИО, телефон и почту (лучше убрать заранее)
          </span>
          <span className="shrink-0">Бета · 20/час</span>
        </div>
      </form>
    </div>
  );
}
