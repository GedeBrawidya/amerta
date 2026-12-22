"use client";

import { X } from "lucide-react";

export function Toast({
  notice,
  onClose,
}: {
  notice: { ok: boolean; message: string } | null;
  onClose: () => void;
}) {
  if (!notice) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-[8px] border px-4 py-3 text-[14px] shadow-lg sm:max-w-[420px] ${
        notice.ok
          ? "border-[var(--adm-success-border)] bg-[var(--adm-success-bg)] text-[var(--adm-success)]"
          : "border-[var(--adm-danger-border)] bg-[var(--adm-danger-bg)] text-[var(--adm-danger)]"
      }`}
    >
      <p className="min-w-0 flex-1 font-medium">{notice.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] opacity-75 hover:opacity-100"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
