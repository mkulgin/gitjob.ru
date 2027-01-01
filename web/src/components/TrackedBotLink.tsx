"use client";

import type { ReactNode } from "react";
import { uxTrack } from "@/lib/uxTrack";

interface Props {
  href: string;
  trackLabel: string;
  className?: string;
  title?: string;
  children: ReactNode;
}

export default function TrackedBotLink({ href, trackLabel, className, title, children }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="nofollow noopener noreferrer"
      title={title}
      onClick={() => uxTrack("bot_cta_click", { label: trackLabel })}
      className={className}
    >
      {children}
    </a>
  );
}
