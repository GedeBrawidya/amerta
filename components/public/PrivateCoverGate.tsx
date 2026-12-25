"use client";

import { Lock, MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface PrivateCoverGateProps {
  coupleTitle: string;
  monogram?: string;
  coverPhoto?: string;
  ownerWhatsappNumber?: string;
  reason: "missing" | "invalid";
}

export function PrivateCoverGate({
  coupleTitle,
  monogram,
  coverPhoto,
  ownerWhatsappNumber,
  reason,
}: PrivateCoverGateProps) {
  const waHref = ownerWhatsappNumber
    ? buildWhatsAppUrl(
        ownerWhatsappNumber,
        `Halo, saya ingin meminta link pribadi untuk membuka undangan pernikahan ${coupleTitle}. Terima kasih.`
      )
    : null;

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#111915] px-6 py-16 text-center text-[#F5EFE6]">
      {coverPhoto && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20 blur-[2px] scale-105"
          style={{ backgroundImage: `url(${coverPhoto})` }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#111915]/80 via-[#111915]/75 to-[#111915]/95"
      />

      <section className="relative z-10 w-full max-w-md rounded-3xl border border-[#E7DCCC]/20 bg-[#17231E]/85 px-7 py-10 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 text-[#E7DCCC]">
          <Lock className="h-5 w-5" />
        </div>

        {monogram && (
          <p className="mt-5 font-serif text-sm tracking-[0.35em] text-[#C8B89A]">
            {monogram}
          </p>
        )}

        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.26em] text-[#C8B89A]">
          Undangan Privat
        </p>

        <h1 className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#FAF6EE] sm:text-4xl">
          {coupleTitle}
        </h1>

        <div className="mx-auto my-5 h-px w-16 bg-[#E7DCCC]/25" />

        <p className="text-sm leading-relaxed text-[#DDD2C1]">
          {reason === "invalid"
            ? "Tautan pribadi yang Anda gunakan tidak valid atau sudah diperbarui. Undangan ini hanya dapat dibuka melalui link pribadi dari mempelai."
            : "Undangan ini bersifat privat dan hanya dapat dibuka melalui link pribadi yang dikirimkan oleh mempelai."}
        </p>

        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E7DCCC] px-5 py-3 text-sm font-semibold text-[#111915] transition hover:bg-[#F5EFE6]"
          >
            <MessageCircle className="h-4 w-4" />
            Minta Link Pribadi via WhatsApp
          </a>
        )}
      </section>
    </main>
  );
}
