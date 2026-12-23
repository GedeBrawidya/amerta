"use client";

import { ArrowUpRight, CheckCircle2, Crown, Download } from "lucide-react";
import Link from "next/link";
import { downloadQrTicketPng, QrCodeSvg } from "@/lib/qr-svg";
import type { ClientGuestItem, GuestSystemTier } from "@/lib/types";

interface GuestTicketPassClientProps {
  coupleLabel: string;
  eventInfo: string;
  invitationHref: string;
  tier: GuestSystemTier;
  guest: ClientGuestItem;
}

export function GuestTicketPassClient({
  coupleLabel,
  eventInfo,
  invitationHref,
  tier,
  guest,
}: GuestTicketPassClientProps) {
  const isPro = tier === "dashboard-pro";
  const code = guest.qrCode || guest.id;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#092119] px-4 py-10 text-[#092119]">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-[#A27A41]/40 bg-[#F7F3EC] shadow-2xl">
        {/* Top Pass Header */}
        <div className="bg-[#092119] px-6 py-6 text-center text-[#E7DCCC]">
          <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#A27A41]">
            E-Ticket QR Check-In
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-white">
            {coupleLabel}
          </h1>
          {eventInfo && (
            <p className="mt-2 text-xs leading-relaxed text-[#E7DCCC]/80">
              {eventInfo}
            </p>
          )}
        </div>

        {/* Perforation Divider */}
        <div className="relative flex items-center justify-between bg-[#F7F3EC] px-2">
          <span className="-ml-4 h-6 w-6 rounded-full bg-[#092119]" />
          <div className="mx-2 flex-1 border-t-2 border-dashed border-[#DDD2C1]" />
          <span className="-mr-4 h-6 w-6 rounded-full bg-[#092119]" />
        </div>

        {/* Ticket Body */}
        <div className="flex flex-col items-center px-6 pb-7 pt-4 text-center">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#5B6B58]">
            Kepada Yth.
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold text-[#092119]">
            {guest.name}
          </h2>

          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-xs">
            {isPro && guest.category && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#092119] px-3 py-0.5 font-semibold text-[#E7DCCC]">
                {guest.category === "VIP" && (
                  <Crown className="h-3 w-3 text-[#A27A41]" />
                )}
                {guest.category}
              </span>
            )}
            {isPro && guest.tableNumber && (
              <span className="rounded-full bg-[#A27A41] px-3 py-0.5 font-semibold text-white">
                Meja {guest.tableNumber}
              </span>
            )}
            <span className="rounded-full border border-[#DDD2C1] bg-white px-3 py-0.5 text-[#5B6B58]">
              Berlaku {guest.maxPax ?? 2} Orang
            </span>
          </div>

          <div className="mt-5 rounded-2xl border border-[#DDD2C1] bg-white p-4 shadow-xs">
            <QrCodeSvg value={code} size={210} />
          </div>

          <p className="mt-3 font-mono text-sm font-bold tracking-widest text-[#1C4D3C]">
            {code}
          </p>
          <p className="mt-1 text-[11px] text-[#5B6B58]">
            Tunjukkan QR Code ini kepada staf penerima tamu di pintu masuk.
          </p>

          {guest.checkedIn && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Sudah Tercatat Check-In
            </div>
          )}

          <div className="mt-6 grid w-full grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() =>
                downloadQrTicketPng({
                  qrValue: code,
                  guestName: guest.name,
                  coupleLabel,
                  code,
                  metaLine:
                    isPro && guest.tableNumber
                      ? `${guest.category ?? "Tamu"} · Meja ${guest.tableNumber}`
                      : undefined,
                })
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#092119] px-4 text-xs font-semibold text-white transition hover:bg-[#1C4D3C]"
            >
              <Download className="h-4 w-4" />
              Simpan Gambar Tiket QR
            </button>
            <Link
              href={invitationHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DDD2C1] bg-white px-4 text-xs font-semibold text-[#092119] hover:border-[#1C4D3C]"
            >
              Buka Undangan Pernikahan
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
