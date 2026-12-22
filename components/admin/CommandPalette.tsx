"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClientSubmission } from "@/lib/types";
import { getClientLifecycleStatus, STATUS_LABELS } from "./client-lifecycle";
import { Badge } from "./ui";

export interface NavSearchItem {
  id: string;
  label: string;
  group: string;
}

export function CommandPalette({
  open,
  onClose,
  pages,
  clients,
  referenceTime,
  onSelectPage,
  onSelectClient,
}: {
  open: boolean;
  onClose: () => void;
  pages: NavSearchItem[];
  clients: ClientSubmission[];
  referenceTime?: string;
  onSelectPage: (tabId: string) => void;
  onSelectClient: (clientId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      setQuery("");
      inputRef.current?.focus();
    }, 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const matchedPages = useMemo(
    () =>
      pages.filter(
        (p) =>
          !q ||
          p.label.toLowerCase().includes(q) ||
          p.group.toLowerCase().includes(q)
      ),
    [pages, q]
  );

  const matchedClients = useMemo(
    () =>
      clients
        .filter(
          (c) =>
            !q ||
            c.client_label.toLowerCase().includes(q) ||
            (c.client_slug || "").toLowerCase().includes(q) ||
            c.token.toLowerCase().includes(q) ||
            c.product_name.toLowerCase().includes(q) ||
            (c.whatsapp_number || "").toLowerCase().includes(q)
        )
        .slice(0, 8),
    [clients, q]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat"
    >
      <div
        className="fixed inset-0 bg-[#092119]/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-[540px] overflow-hidden rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] shadow-xl">
        <div className="flex items-center gap-2.5 border-b border-[var(--adm-border)] px-4">
          <Search
            className="h-4 w-4 shrink-0 text-[var(--adm-text-muted)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari halaman atau nama klien..."
            className="h-12 w-full bg-transparent text-[14px] text-[var(--adm-text)] placeholder:text-[#7a847d] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] border border-[var(--adm-border)] px-2 py-0.5 text-[12px] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)]"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {matchedPages.length > 0 ? (
            <div className="mb-2">
              <p className="px-2.5 py-1.5 text-[12px] font-medium text-[var(--adm-text-muted)]">
                Halaman
              </p>
              {matchedPages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPage(p.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-2 text-left text-[14px] text-[var(--adm-text)] transition-colors hover:bg-[var(--adm-surface-subtle)]"
                >
                  <span className="font-medium">{p.label}</span>
                  <span className="text-[12px] text-[var(--adm-text-muted)]">
                    {p.group}
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {matchedClients.length > 0 ? (
            <div>
              <p className="px-2.5 py-1.5 text-[12px] font-medium text-[var(--adm-text-muted)]">
                Klien
              </p>
              {matchedClients.map((c) => {
                const status = getClientLifecycleStatus(c, referenceTime);
                const tone =
                  status === "live"
                    ? "success"
                    : status === "ready"
                      ? "gold"
                      : status === "paused"
                        ? "danger"
                        : status === "pending"
                          ? "warning"
                          : "neutral";
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectClient(c.id);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-[6px] px-2.5 py-2 text-left transition-colors hover:bg-[var(--adm-surface-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[var(--adm-text)]">
                        {c.client_label}
                      </p>
                      <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                        {c.product_name}
                        {c.client_slug ? ` — /${c.client_slug}` : ""}
                      </p>
                    </div>
                    <Badge tone={tone}>{STATUS_LABELS[status]}</Badge>
                  </button>
                );
              })}
            </div>
          ) : null}

          {matchedPages.length === 0 && matchedClients.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-[var(--adm-text-muted)]">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
