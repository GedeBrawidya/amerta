"use client";

import {
  CheckCircle2,
  FastForward,
  MessageCircle,
  SkipForward,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { ClientGuestItem } from "@/lib/types";

interface FastQueueWaModalProps {
  open: boolean;
  onClose: () => void;
  guests: ClientGuestItem[];
  onSendGuest: (guest: ClientGuestItem) => void;
}

export function FastQueueWaModal({
  open,
  onClose,
  guests,
  onSendGuest,
}: FastQueueWaModalProps) {
  const [skippedIds, setSkippedIds] = useState<string[]>([]);

  const queue = useMemo(
    () => guests.filter((g) => !g.sent && !skippedIds.includes(g.id)),
    [guests, skippedIds]
  );

  const totalUnsentInitial = useMemo(
    () => guests.filter((g) => !g.sent).length + guests.filter((g) => g.sent).length,
    [guests]
  );
  const sentCount = useMemo(
    () => guests.filter((g) => g.sent).length,
    [guests]
  );

  if (!open) return null;

  const current = queue[0] ?? null;
  const pct =
    totalUnsentInitial > 0
      ? Math.round((sentCount / totalUnsentInitial) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-hairline bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F6F4] text-[#1C4D3C]">
              <FastForward className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-midnight">
                Antrean Cepat WhatsApp
              </h3>
              <p className="text-[11px] text-ink-muted">
                100% dari nomor WA Anda · Gratis &amp; aman
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSkippedIds([]);
              onClose();
            }}
            className="rounded-lg p-1 text-ink-muted hover:bg-paper"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] text-ink-muted">
            <span>Progres terkirim: {sentCount} tamu</span>
            <span>Sisa antrean: {queue.length} tamu</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1C4D3C] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {current ? (
          <div className="mt-5 rounded-2xl border border-hairline bg-paper/50 p-4 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Tamu Berikutnya
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-midnight">
              {current.name}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              {current.phone || "Tanpa nomor WA (pilih kontak manual di WA)"}
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSendGuest(current)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1C4D3C] px-4 py-2.5 text-sm font-semibold text-[#E7DCCC] hover:bg-[#092119]"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim ke {current.name}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSkippedIds((prev) => [...prev, current.id])
                }
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-hairline bg-white px-4 py-2 text-xs font-medium text-ink-muted hover:bg-paper"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Lewati sementara
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
            <p className="mt-2 font-serif text-lg font-bold text-emerald-900">
              Antrean Selesai!
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              {skippedIds.length > 0
                ? `${skippedIds.length} tamu sempat dilewati. Tutup dan buka lagi jika ingin mengirim ke mereka.`
                : "Semua tamu belum terkirim sudah selesai diproses."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
