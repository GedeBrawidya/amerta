"use client";

import { MessageCircle } from "lucide-react";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { useBrandSettings } from "@/components/BrandSettingsContext";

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
  message?: string;
}

const DEFAULT_INSTAGRAM = "https://instagram.com/halo.elve";
const DEFAULT_WHATSAPP =
  "https://wa.me/6285190044083?text=" +
  encodeURIComponent(
    "Halo Tim Elve, saya melihat undangan digital By Elve dan ingin berkonsultasi mengenai pembuatan undangan pernikahan digital. Terima kasih."
  );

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

export function AmertaWatermarkFooter({
  coupleTitle,
  theme,
  instagramUrl,
  whatsappUrl,
  message,
}: AmertaWatermarkFooterProps) {
  const brand = useBrandSettings();
  const isDark = theme.isDark ?? true;
  const logoSrc = isDark
    ? BRAND_LOGOS.darkTransparent
    : BRAND_LOGOS.lightTransparent;
  const brandLabel = BRAND_NAME;
  const resolvedInstagram =
    instagramUrl || brand.instagramUrl || DEFAULT_INSTAGRAM;
  const resolvedWhatsapp =
    whatsappUrl || brand.whatsappUrl || DEFAULT_WHATSAPP;
  const wishText = message || `Selamat berbahagia, ${coupleTitle}.`;

  return (
    <div
      className="relative z-20 w-full px-4 py-3.5"
      style={{
        backgroundColor: theme.bg,
        borderTop: `1px solid ${theme.border}`,
        color: theme.text,
      }}
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        {/* Kiri: Logo Brand */}
        <a
          href={resolvedInstagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`By ${brandLabel}`}
          className="flex shrink-0 items-center transition-opacity hover:opacity-90"
        >
          {logoSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoSrc}
              alt={`By ${brandLabel}`}
              className="h-6 w-auto max-w-[72px] object-contain"
            />
          ) : (
            <span className="font-serif text-sm font-semibold tracking-wide">
              {brandLabel}
            </span>
          )}
        </a>

        {/* Tengah: Ucapan singkat */}
        <div className="min-w-0 flex-1 text-center">
          <p
            className="truncate text-[10px] leading-tight"
            style={{ color: theme.muted }}
          >
            {wishText}
          </p>
          <p
            className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.2em]"
            style={{ color: theme.accent }}
          >
            Made with love · By {brandLabel}
          </p>
        </div>

        {/* Kanan: Instagram & WhatsApp */}
        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={resolvedInstagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Instagram By ${brandLabel}`}
            className="flex h-7 w-7 items-center justify-center rounded-full transition-opacity hover:opacity-80"
            style={{
              border: `1px solid ${theme.border}`,
              color: theme.accent,
            }}
          >
            <InstagramIcon className="h-3.5 w-3.5" />
          </a>
          <a
            href={resolvedWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp By ${brandLabel}`}
            className="flex h-7 w-7 items-center justify-center rounded-full transition-opacity hover:opacity-80"
            style={{
              border: `1px solid ${theme.border}`,
              color: theme.accent,
            }}
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
