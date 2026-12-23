"use client";

import { Crown, Download, QrCode, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ensureGuestTicketFields, makeTicketCodeFromSeed } from "@/lib/guest-ticket";
import { downloadQrTicketPng, QrCodeSvg } from "@/lib/qr-svg";
import type { ClientGuestItem, GuestSystemTier } from "@/lib/types";

interface InvitationQrPassFloatingProps {
  coupleLabel: string;
  tier: GuestSystemTier;
  guests: ClientGuestItem[];
}

export function InvitationQrPassFloating({
  coupleLabel,
  tier,
  guests,
}: InvitationQrPassFloatingProps) {
  const [open, setOpen] = useState(false);
  const [queryParams, setQueryParams] = useState<{ to: string; gid: string }>({
    to: "",
    gid: "",
  });

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const to = sp.get("to")?.trim() ?? "";
      const gid = sp.get("gid")?.trim() ?? "";
      queueMicrotask(() => setQueryParams({ to, gid }));
    } catch {
      // ignore
    }
  }, []);

  const matchedGuest = useMemo(() => {
    const normalized = ensureGuestTicketFields(guests);
    if (queryParams.gid) {
      const byId = normalized.find((g) => g.id === queryParams.gid);
      if (byId) return byId;
    }
    if (queryParams.to) {
      const byName = normalized.find(
        (g) => g.name.trim().toLowerCase() === queryParams.to.toLowerCase()
      );
      if (byName) return byName;
      return {
        id: "guest-link",
        name: queryParams.to,
        phone: "",
        qrCode: makeTicketCodeFromSeed(`adhoc-${coupleLabel}-${queryParams.to}`),
        category: "Reguler" as const,
        maxPax: 2,
      };
    }
    return null;
  }, [coupleLabel, guests, queryParams]);

  if (tier === "default" || !matchedGuest) return null;

  const isPro = tier === "dashboard-pro";
  const code = matchedGuest.qrCode || matchedGuest.id;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-[#A27A41]/50 bg-[#092119]/90 px-4 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#E7DCCC] shadow-xl backdrop-blur-md transition hover:bg-[#1C4D3C]"
      >
        <QrCode className="h-3.5 w-3.5 text-[#A27A41]" />
        <span>Tiket QR</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs overflow-hidden rounded-3xl border border-[#A27A41]/40 bg-[#F7F3EC] text-[#092119] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#092119] px-5 py-3.5 text-[#E7DCCC]">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#A27A41]">
                E-Ticket Check-In
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-white/20 p-1 text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col items-center p-5 text-center">
              <p className="font-serif text-lg font-bold">{matchedGuest.name}</p>
              <div className="mt-1.5 flex flex-wrap justify-center gap-1.5 text-[11px]">
                {isPro && matchedGuest.category && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#092119] px-2.5 py-0.5 font-semibold text-[#E7DCCC]">
                    {matchedGuest.category === "VIP" && (
                      <Crown className="h-3 w-3 text-[#A27A41]" />
                    )}
                    {matchedGuest.category}
                  </span>
                )}
                {isPro && matchedGuest.tableNumber && (
                  <span className="rounded-full bg-[#A27A41] px-2.5 py-0.5 font-semibold text-white">
                    Meja {matchedGuest.tableNumber}
                  </span>
                )}
              </div>

              <div className="mt-4 rounded-2xl border border-[#DDD2C1] bg-white p-3">
                <QrCodeSvg value={code} size={180} />
              </div>

              <p className="mt-2.5 font-mono text-xs font-bold tracking-widest text-[#1C4D3C]">
                {code}
              </p>
              <p className="mt-1 text-[11px] text-[#5B6B58]">
                Tunjukkan QR ini di meja penerima tamu.
              </p>

              <button
                type="button"
                onClick={() =>
                  downloadQrTicketPng({
                    qrValue: code,
                    guestName: matchedGuest.name,
                    coupleLabel,
                    code,
                    metaLine:
                      isPro && matchedGuest.tableNumber
                        ? `${matchedGuest.category ?? "Tamu"} · Meja ${
                            matchedGuest.tableNumber
                          }`
                        : undefined,
                  })
                }
                className="mt-4 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#092119] px-3 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                Simpan Tiket PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
