"use client";

import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "gold";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--adm-surface-subtle)] text-[var(--adm-text-muted)] border-[var(--adm-border)]",
  success:
    "bg-[var(--adm-success-bg)] text-[var(--adm-success)] border-[var(--adm-success-border)]",
  warning:
    "bg-[var(--adm-warning-bg)] text-[var(--adm-warning)] border-[var(--adm-warning-border)]",
  danger:
    "bg-[var(--adm-danger-bg)] text-[var(--adm-danger)] border-[var(--adm-danger-border)]",
  gold:
    "bg-[#faf5ec] text-[#7a5a2b] border-[#e6d6bc]",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-[6px] border px-2 py-0.5 text-[12px] font-medium leading-tight ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
