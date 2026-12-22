"use client";

import { MessageCircle } from "lucide-react";

export interface AmertaWatermarkTheme {
  bg: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  isDark?: boolean;
}

interface AmertaWatermarkFooterProps {
  coupleTitle: string;
  theme: AmertaWatermarkTheme;
  instagramUrl?: string;
  whatsappUrl?: string;
  tiktokUrl?: string;
  message?: string;
}

const DEFAULT_INSTAGRAM = "https://instagram.com/amerta.invitation";
const DEFAULT_WHATSAPP = "https://wa.me/6281234567890";
const DEFAULT_TIKTOK = "https://tiktok.com/@amerta.invitation";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3 0 .59.04.86.12V9.4a6.34 6.34 0 0 0-.86-.06A6.33 6.33 0 0 0 3 15.67 6.33 6.33 0 0 0 9.33 22a6.33 6.33 0 0 0 6.33-6.33V8.76a8.26 8.26 0 0 0 4.82 1.55V6.86a4.84 4.84 0 0 1-.89-.17Z" />
    </svg>
  );
}

export function AmertaWatermarkFooter({
  coupleTitle,
  theme,
  instagramUrl = DEFAULT_INSTAGRAM,
  whatsappUrl = DEFAULT_WHATSAPP,
  tiktokUrl = DEFAULT_TIKTOK,
  message,
}: AmertaWatermarkFooterProps) {
  const isDark = theme.isDark ?? true;
  const logoSrc = isDark ? "/images/amerta-white.png" : "/images/amerta-dark.webp";
  const wishText =
    message ||
    `Selamat menempuh hidup baru, ${coupleTitle}. Semoga langkah kalian selalu dipenuhi kebahagiaan & berkah.`;

  return (
    <div
      className="relative z-20 w-full px-4 py-4"
      style={{
        backgroundColor: theme.bg,
        borderTop: `1px solid ${theme.border}`,
        color: theme.text,
      }}
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        {/* Kiri: Logo Amerta */}
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Amerta Studio"
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Amerta Studio"
            className="h-7 w-auto max-w-[68px] object-contain"
          />
        </a>

        {/* Tengah: Ucapan dari Amerta untuk Mempelai */}
        <div className="min-w-0 flex-1 text-center">
          <p
            className="text-[10px] leading-snug"
            style={{ color: theme.muted }}
          >
            {wishText}
          </p>
          <p
            className="mt-1 font-mono text-[8px] uppercase tracking-[0.2em]"
            style={{ color: theme.accent }}
          >
            Made with love · Amerta
          </p>
        </div>

        {/* Kanan: Instagram, WhatsApp, TikTok */}
        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram Amerta"
            className="flex h-7 w-7 items-center justify-center rounded-full transition-opacity hover:opacity-80"
            style={{
              border: `1px solid ${theme.border}`,
              color: theme.accent,
            }}
          >
            <InstagramIcon className="h-3.5 w-3.5" />
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Amerta"
            className="flex h-7 w-7 items-center justify-center rounded-full transition-opacity hover:opacity-80"
            style={{
              border: `1px solid ${theme.border}`,
              color: theme.accent,
            }}
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </a>
          <a
            href={tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok Amerta"
            className="flex h-7 w-7 items-center justify-center rounded-full transition-opacity hover:opacity-80"
            style={{
              border: `1px solid ${theme.border}`,
              color: theme.accent,
            }}
          >
            <TikTokIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
