"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getActivePromoTeaserAction } from "@/app/(public)/catalog/promo-actions";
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
  const pathname = usePathname();
  const [liveTeaser, setLiveTeaser] = useState<PublicPromoTeaser | null>(
    teaser
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;

    let cancelled = false;
    void getActivePromoTeaserAction().then((fresh) => {
      if (cancelled) return;
      if (fresh) {
        setLiveTeaser(fresh);
        setOpen(true);
      } else if (teaser) {
        setLiveTeaser(teaser);
        setOpen(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pathname, teaser]);

  const handleClose = () => {
    setOpen(false);
  };

  if (!liveTeaser || pathname !== "/") return null;

  const igHref = instagramUrl?.trim() || "https://instagram.com/halo.elve";
  const posterUrl = liveTeaser.popup_image_url?.trim() || null;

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
          aria-label={liveTeaser.title}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[380px] flex-col gap-2"
          >
            {/* Poster Frame (matches reference: clean sharp border + X top-right) */}
            <div className="relative overflow-hidden border border-white/80 bg-[#0f1311] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Tutup pemberitahuan promo"
                className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center bg-black/45 text-white transition-colors hover:bg-black/80"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>

              {posterUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={posterUrl}
                  alt={liveTeaser.title}
                  className="block max-h-[72dvh] w-full object-contain"
                />
              ) : (
                <div className="flex min-h-[420px] flex-col items-center justify-center px-8 py-12 text-center text-[#E7DCCC]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A27A41]">
                    Special Promo
                  </p>
                  <h2 className="mt-3 font-serif text-4xl font-medium leading-tight text-white">
                    {liveTeaser.title}
                  </h2>
                  <p className="mt-5 font-sans text-3xl font-semibold text-[#E7DCCC] tabular-nums">
                    {formatCouponBenefit(liveTeaser)}
                  </p>
                  <p className="mt-2 text-xs text-white/70">
                    {formatCouponScope(liveTeaser, catalogStyles)}
                  </p>
                  <p className="mt-6 text-[11px] text-white/60">
                    Berlaku s.d. {formatCouponExpiry(liveTeaser.expires_at)} WIB
                  </p>
                  <p className="mt-3 text-xs text-white/80">
                    Cek kode promo di Instagram kami & masukkan saat di katalog.
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Full-Width CTA Button (matches reference) */}
            <a
              href={igHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="flex min-h-[46px] w-full items-center justify-center border border-white/80 bg-[#0f1311]/95 px-5 py-3 text-center font-serif text-sm font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#1C4D3C]"
            >
              Lihat Kode Promo di Instagram!
            </a>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
