"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function HeaderSavedBadge() {
  const [savedCount, setSavedCount] = useState(0);
  const [appliedCount, setAppliedCount] = useState(0);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const readCounts = () => {
      try {
        const rawSaved = localStorage.getItem("gitjob_saved_ids");
        const arr = rawSaved ? JSON.parse(rawSaved) : [];
        setSavedCount(Array.isArray(arr) ? arr.length : 0);
      } catch {
        setSavedCount(0);
      }
      try {
        const rawApp = localStorage.getItem("gitjob_applied_map");
        const obj = rawApp ? JSON.parse(rawApp) : {};
        setAppliedCount(obj && typeof obj === "object" ? Object.keys(obj).length : 0);
      } catch {
        setAppliedCount(0);
      }
    };
    readCounts();
    window.addEventListener("storage", readCounts);
    window.addEventListener("gitjob:saved-change", readCounts);
    return () => {
      window.removeEventListener("storage", readCounts);
      window.removeEventListener("gitjob:saved-change", readCounts);
    };
  }, []);

  if (savedCount === 0 && appliedCount === 0) return null;

  const isSavedMode = savedCount > 0;

  const handleClick = (e: React.MouseEvent) => {
    if (pathname === "/") {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent("gitjob:open-saved", {
          detail: { mode: isSavedMode ? "saved" : "applied" },
        })
      );
      return;
    }
    e.preventDefault();
    router.push(isSavedMode ? "/?saved=1" : "/?applied=1");
  };

  return (
    <a
      href={isSavedMode ? "/?saved=1" : "/?applied=1"}
      onClick={handleClick}
      title={
        isSavedMode
          ? `Избранные вакансии: ${savedCount}${appliedCount > 0 ? ` · Отклики: ${appliedCount}` : ""}`
          : `Отмеченные отклики: ${appliedCount}`
      }
      aria-label={
        isSavedMode
          ? `Избранные вакансии (${savedCount})`
          : `Отмеченные отклики (${appliedCount})`
      }
      className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-colors shrink-0 ${
        isSavedMode
          ? "border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100"
          : "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
      }`}
    >
      <span aria-hidden="true">{isSavedMode ? "★" : "✓"}</span>
      <span>{isSavedMode ? savedCount : appliedCount}</span>
    </a>
  );
}
