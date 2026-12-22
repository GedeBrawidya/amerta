"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  side = "right",
  children,
  widthClass = "max-w-[560px]",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  side?: "left" | "right";
  children: ReactNode;
  widthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-[#092119]/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 flex h-full w-full ${widthClass} flex-col bg-[var(--adm-surface)] shadow-xl ${
          side === "right" ? "ml-auto border-l" : "mr-auto border-r"
        } border-[var(--adm-border)]`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--adm-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-serif text-[20px] font-semibold text-[var(--adm-text)]">
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 truncate text-[12px] text-[var(--adm-text-muted)]">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] hover:text-[var(--adm-text)] focus-visible:outline-2 focus-visible:outline-[var(--adm-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {children}
        </div>
      </div>
    </div>
  );
}
