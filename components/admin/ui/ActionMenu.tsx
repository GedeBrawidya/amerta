"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface ActionMenuItem {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export function ActionMenu({
  label = "Lainnya",
  items,
  disabled = false,
}: {
  label?: string;
  items: ActionMenuItem[];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((curr) => !curr)}
        className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-2.5 text-[13px] font-medium text-[var(--adm-text)] transition-colors duration-150 hover:bg-[var(--adm-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--adm-primary)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span>{label}</span>
        <ChevronDown className="h-3.5 w-3.5 text-[var(--adm-text-muted)]" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1 min-w-[168px] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] py-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={`flex w-full items-center px-3 py-2 text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                item.danger
                  ? "text-[var(--adm-danger)] hover:bg-[var(--adm-danger-bg)]"
                  : "text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
