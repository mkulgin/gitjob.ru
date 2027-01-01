"use client";

import { useState } from "react";

function extractHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.startsWith("http") ? url : `https://${url}`);
    return u.hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

export default function ExternalFavicon({
  url,
  size = 16,
  className = "",
}: {
  url: string | null | undefined;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const host = extractHost(url);

  if (!host || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center rounded-sm bg-neutral-200/80 text-neutral-600 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <svg width={Math.round(size * 0.72)} height={Math.round(size * 0.72)} viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.3" />
          <path d="M2.2 8h11.6M8 1.75c1.7 1.8 2.6 3.9 2.6 6.25S9.7 12.45 8 14.25M8 1.75C6.3 3.55 5.4 5.65 5.4 8s.9 4.45 2.6 6.25" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </span>
    );
  }

  return (
    <img
      src={`https://favicon.yandex.net/favicon/v2/https://${encodeURIComponent(host)}?size=32&stub=1`}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`inline-block rounded-sm shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
