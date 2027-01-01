import React from "react";
import GlossaryText from "@/components/GlossaryText";

const INLINE_SECTION_RE =
  /^(?:\*\*)?(Задачи|Требования|Условия|Обязанности|О компании|О команде|Стек|Технологии|Будет плюсом|Плюсом будет|Мы предлагаем|Что предстоит делать|Что ждём|Что мы ждём|Что мы предлагаем|Формат работы|Этапы отбора|Процесс найма|Уровень|Локация)(?:\*\*)?\s*:\s*(.+)$/i;

function getHeadingStyle(title: string): string {
  const low = title.toLowerCase();
  if (/задач|обязанност|что предстоит/.test(low)) {
    return "border-indigo-500 text-indigo-950 bg-indigo-50/70";
  }
  if (/требован|стек|технолог|ждём|плюсом|уровень/.test(low)) {
    return "border-amber-500 text-amber-950 bg-amber-50/70";
  }
  if (/услов|предлагаем|формат|локац|этапы|процесс/.test(low)) {
    return "border-emerald-500 text-emerald-950 bg-emerald-50/70";
  }
  return "border-neutral-800 text-neutral-950 bg-neutral-100/70";
}

function renderInlineBold(text: string, seenSlugs: Set<string>): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-neutral-950">
          <GlossaryText text={part.slice(2, -2)} seenSlugs={seenSlugs} />
        </strong>
      );
    }
    return <GlossaryText key={i} text={part} seenSlugs={seenSlugs} />;
  });
}

export default function StructuredDetails({
  text,
  withTopBorder = true,
}: {
  text: string;
  withTopBorder?: boolean;
}) {
  const seenSlugs = new Set<string>();
  const lines = text.split(/\r?\n/);
  const blocks: { type: "heading" | "bullet" | "para"; content: string }[] = [];

  for (const raw of lines) {
    const ln = raw.trim();
    if (!ln) continue;

    const inlineMatch = ln.match(INLINE_SECTION_RE);
    if (inlineMatch) {
      blocks.push({ type: "heading", content: inlineMatch[1].trim() });
      const rest = inlineMatch[2].trim();
      if (rest) {
        blocks.push({ type: "para", content: rest });
      }
      continue;
    }

    const cleanHeading = ln
      .replace(/^#{1,4}\s*/, "")
      .replace(/^\*\*(.+?)\*\*$/, "$1")
      .trim();
    const isMarkdownH = /^#{1,4}\s+/.test(ln);
    const isBoldOnly = /^\*\*[^*]+\*\*:?$/.test(ln) && cleanHeading.length <= 50;
    const isColonHeading = /^[А-ЯЁA-Z][А-ЯЁа-яёA-Za-z\s/]{2,35}:$/.test(cleanHeading);

    if (isMarkdownH || isBoldOnly || isColonHeading) {
      blocks.push({ type: "heading", content: cleanHeading.replace(/:$/, "") });
    } else if (/^[-•—*▪▸]\s+/.test(ln)) {
      blocks.push({ type: "bullet", content: ln.replace(/^[-•—*▪▸]\s+/, "") });
    } else {
      blocks.push({ type: "para", content: ln });
    }
  }

  return (
    <div
      className={`${
        withTopBorder ? "border-t border-neutral-200 pt-5" : ""
      } space-y-3 text-[15.5px] sm:text-[16.5px] leading-[1.66] text-neutral-800`}
    >
      {blocks.map((b, idx) => {
        if (b.type === "heading") {
          return (
            <h3
              key={idx}
              className={`mt-4 first:mt-0 inline-block pl-2.5 pr-2.5 py-0.5 rounded-r-md border-l-2 text-[11px] font-mono font-semibold uppercase tracking-wider ${getHeadingStyle(b.content)}`}
            >
              {b.content}
            </h3>
          );
        }
        if (b.type === "bullet") {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span className="text-neutral-400 select-none shrink-0 mt-[1px]">•</span>
              <span>{renderInlineBold(b.content, seenSlugs)}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="text-neutral-800">
            {renderInlineBold(b.content, seenSlugs)}
          </p>
        );
      })}
    </div>
  );
}
