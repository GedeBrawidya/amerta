"use client";

import { ArrowUpRight, TicketPercent, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  formatCouponBenefit,
  formatCouponExpiry,
  formatCouponScope,
} from "@/lib/promo-coupon";
import type { ProductStyleItem, PublicPromoTeaser } from "@/lib/types";

interface PromoWelcomePopupProps {
  teaser: PublicPromoTeaser | null;
  instagramUrl?: string;
  catalogStyles?: ProductStyleItem[];
}

export function PromoWelcomePopup({
  teaser,
  instagramUrl,
  catalogStyles,
}: PromoWelcomePopupProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!teaser) return;
    const storageKey = `elve_promo_seen_${teaser.id}`;
    let alreadySeen = false;
    try {
      alreadySeen = window.localStorage.getItem(storageKey) === "1";
    } catch {
      alreadySeen = false;
    }
    if (alreadySeen) return;

    const timer = window.setTimeout(() => {
      setOpen(true);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [teaser]);

  const handleClose = () => {
    setOpen(false);
    if (!teaser) return;
    try {
      window.localStorage.setItem(`elve_promo_seen_${teaser.id}`, "1");
    } catch {
      // ignore storage errors
    }
  };

  if (!teaser) return null;

  const igHref = instagramUrl?.trim() || "https://instagram.com/halo.elve";
  const benefitLabel = formatCouponBenefit(teaser);
  const scopeLabel = formatCouponScope(teaser, catalogStyles);
  const expiryLabel = formatCouponExpiry(teaser.expires_at);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="promo-welcome-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#092119]/70 p-4 backdrop-blur-xs"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[420px] overflow-hidden rounded-[10px] border border-[#A27A41]/60 bg-[#F7F3EC] text-[#092119] shadow-[0_28px_60px_-15px_rgba(9,33,25,0.55)]"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup pemberitahuan promo"
              className="absolute top-3.5 right-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[#DDD2C1] bg-[#F7F3EC]/90 text-[#092119] transition-colors hover:border-[#A27A41] hover:bg-[#092119] hover:text-[#E7DCCC]"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Ticket Body (Warm Cotton Paper) */}
            <div className="relative px-7 pt-8 pb-7 text-center">
              <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#A27A41]/40 bg-[#EFE8DC] text-[#A27A41]">
                <TicketPercent className="h-5 w-5" />
              </div>

              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A27A41]">
                // Penawaran Terbatas
              </p>

              <h2
                id="promo-welcome-title"
                className="mt-2 font-serif text-3xl font-medium leading-tight tracking-tight text-[#092119]"
              >
                {teaser.title}
              </h2>

              <div className="my-5 border-y border-[#DDD2C1] py-4">
                <p className="font-sans text-3xl font-bold tracking-tight text-[#1C4D3C] tabular-nums sm:text-[2.15rem]">
                  {benefitLabel}
                </p>
                <p className="mt-1.5 text-xs font-medium text-[#5B6B58]">
                  {scopeLabel}
                </p>
              </div>

              <p className="mx-auto max-w-[300px] text-[13px] leading-relaxed text-[#5B6B58]">
                Kode kupon hanya tersedia di Instagram kami. Cek highlight{" "}
                <span className="font-semibold text-[#092119]">PROMO</span>,
                lalu masukkan kodenya di halaman Katalog.
              </p>

              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#A27A41]">
                Berlaku s.d. {expiryLabel} WIB
              </p>
            </div>

            {/* Perforated Tear Line with Semicircular Ticket Cutouts */}
            <div className="relative flex items-center bg-[#1C4D3C]">
              <span
                aria-hidden="true"
                className="absolute -left-3 h-6 w-6 rounded-full bg-[#092119]/70"
              />
              <div className="w-full border-t border-dashed border-[#A27A41]/60" />
              <span
                aria-hidden="true"
                className="absolute -right-3 h-6 w-6 rounded-full bg-[#092119]/70"
              />
            </div>

            {/* Ticket Stub CTA (Deep Emerald) */}
            <div className="bg-[#1C4D3C] px-7 py-5 text-center">
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleClose}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#A27A41]/50 bg-[#092119] px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-[0.08em] text-[#E7DCCC] transition-all hover:bg-[#A27A41] hover:text-white active:scale-[0.98]"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Lihat Kode Promo di Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={handleClose}
                className="mt-3 font-mono text-[10px] uppercase tracking-[0.12em] text-[#E7DCCC]/75 transition-colors hover:text-white"
              >
                Nanti Saja
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
