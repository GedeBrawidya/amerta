"use client";

import {
  Check,
  ExternalLink,
  MessageCircle,
  Play,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  getEffectivePrice,
  getPackageTierLabel,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import { parseVideoUrl } from "@/lib/media";
import {
  computeCouponDiscountedPrice,
  markCouponUsedInBrowser,
} from "@/lib/promo-coupon";
import {
  getTemplatePreviewImage,
  hasTemplatePreview,
} from "@/lib/template-previews";
import type { Product, PromoCoupon, SiteSettings } from "@/lib/types";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatRupiahNumber,
  getProductWhatsAppUrl,
} from "@/lib/whatsapp";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface ProductDetailModalProps {
  product: Product | null;
  layoutId: string | null;
  settings: SiteSettings;
  referenceTime?: string;
  appliedCoupon?: PromoCoupon | null;
  onClose: () => void;
}

export function ProductDetailModal({
  product,
  layoutId,
  settings,
  referenceTime,
  appliedCoupon = null,
  onClose,
}: ProductDetailModalProps) {
  const [mediaSelection, setMediaSelection] = useState<{
    productId: string;
    index: number;
  }>({ productId: "", index: 0 });
  const activeMediaIndex =
    product && mediaSelection.productId === product.id
      ? mediaSelection.index
      : 0;
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const { setLocked } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!product) {
      setLocked(false);
      return;
    }

    setLocked(true);
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 80);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      setLocked(false);
    };
  }, [product, onClose, setLocked]);

  const galleryMedia = useMemo(() => {
    if (!product) return [];
    if (hasTemplatePreview(product.slug)) {
      return [
        {
          type: "image" as const,
          url: getTemplatePreviewImage(product.slug, "mobile", ""),
          alt: `${product.nama} — Tampilan Mobile`,
        },
        {
          type: "image" as const,
          url: getTemplatePreviewImage(product.slug, "desktop", ""),
          alt: `${product.nama} — Tampilan Desktop`,
        },
      ];
    }
    return product.media;
  }, [product]);

  const activeMedia = galleryMedia[activeMediaIndex] ?? galleryMedia[0];
  const parsedVideo = useMemo(() => {
    if (!activeMedia || activeMedia.type !== "video") return null;
    return parseVideoUrl(activeMedia.url, {
      autoplay: false,
      muted: false,
      loop: false,
      controls: true,
    });
  }, [activeMedia]);

  const promoActive = product ? isProductPromoActive(product, referenceTime) : false;
  const baseEffectivePrice = product
    ? getEffectivePrice(product, referenceTime)
    : 0;
  const couponResult = product
    ? computeCouponDiscountedPrice(baseEffectivePrice, product, appliedCoupon)
    : null;
  const effectivePrice =
    couponResult && couponResult.eligible
      ? couponResult.finalPrice
      : baseEffectivePrice;
  const waUrl = product
    ? couponResult?.eligible && appliedCoupon
      ? buildWhatsAppUrl(
          settings.whatsapp_number,
          `Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *${product.nama}* dengan kode promo *${appliedCoupon.code}* (harga setelah promo: *Rp${formatRupiahNumber(effectivePrice)}*, normal Rp${formatRupiahNumber(baseEffectivePrice)}). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
        )
      : getProductWhatsAppUrl(settings, product, referenceTime)
    : "";

  return (
    <AnimatePresence>
      {product ? (
        <motion.div
          key={`product-modal-backdrop-${layoutId ?? product.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#092119]/70 p-0 backdrop-blur-md sm:items-center sm:p-5 lg:p-8"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            onClick={(e) => e.stopPropagation()}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 20 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 12 }
            }
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-[0_36px_90px_-20px_rgba(9,33,25,0.55)] sm:h-[88dvh] sm:max-h-[760px] sm:max-w-[1060px] sm:rounded-[30px] lg:grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]"
          >
            {/* Mobile drag hint pill */}
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-sage/40 sm:hidden"
            />

            {/* Floating Circular Close Button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup detail produk"
              className="group absolute top-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-white/95 text-deep shadow-sm backdrop-blur-sm transition-all hover:border-deep hover:bg-deep hover:text-white focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X
                className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90"
                aria-hidden="true"
              />
            </button>

            {/* Left Column: Padded Emerald Media Showcase with Floating Thumbnail Dock */}
            <div className="flex shrink-0 flex-col bg-deep p-3 sm:p-4 lg:col-span-6 lg:min-h-0 lg:p-5">
              <div className="relative isolate aspect-[16/11] w-full overflow-hidden rounded-[22px] bg-[#092119] shadow-inner lg:aspect-auto lg:flex-1 lg:min-h-[420px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${product.id}-${activeMediaIndex}`}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full"
                  >
                    {activeMedia?.type === "video" && parsedVideo ? (
                      parsedVideo.kind === "mp4" || parsedVideo.kind === "gdrive" ? (
                        <video
                          controls
                          playsInline
                          className="h-full w-full object-cover"
                          src={
                            parsedVideo.kind === "gdrive"
                              ? parsedVideo.directSrc
                              : parsedVideo.src
                          }
                        />
                      ) : (
                        <iframe
                          src={parsedVideo.embedUrl}
                          title={`Video preview ${product.nama}`}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      )
                    ) : hasTemplatePreview(product.slug) ? (
                      <div className="relative h-full w-full overflow-hidden bg-[#092119]">
                        <Image
                          src={activeMedia?.url || "/images/catalog-ivory-clean.jpg"}
                          alt=""
                          aria-hidden="true"
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="pointer-events-none scale-110 object-cover opacity-35 blur-xl"
                        />
                        <div className="relative h-full w-full p-4 sm:p-6">
                          <Image
                            src={activeMedia?.url || "/images/catalog-ivory-clean.jpg"}
                            alt={activeMedia?.alt || product.nama}
                            fill
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-contain"
                          />
                        </div>
                      </div>
                    ) : (
                      <Image
                        src={activeMedia?.url || "/images/catalog-ivory-clean.jpg"}
                        alt={activeMedia?.alt || product.nama}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Top-left floating counter pill */}
                {galleryMedia.length > 1 ? (
                  <span className="pointer-events-none absolute top-3.5 left-3.5 z-10 rounded-full border border-white/30 bg-[#092119]/60 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.14em] text-white backdrop-blur-sm tabular-nums">
                    {activeMedia?.type === "video"
                      ? "VIDEO"
                      : `${String(activeMediaIndex + 1).padStart(2, "0")} / ${String(galleryMedia.length).padStart(2, "0")}`}
                  </span>
                ) : null}

                {/* Floating rounded Thumbnail Dock */}
                {galleryMedia.length > 1 ? (
                  <div className="absolute right-3 bottom-3 left-3 z-10 flex justify-center">
                    <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto rounded-2xl border border-white/25 bg-[#092119]/60 p-1.5 backdrop-blur-md">
                      {galleryMedia.map((item, idx) => {
                        const selected = idx === activeMediaIndex;
                        return (
                          <button
                            key={`${item.url}-${idx}`}
                            type="button"
                            onClick={() =>
                              setMediaSelection({
                                productId: product.id,
                                index: idx,
                              })
                            }
                            aria-label={`Lihat media ${idx + 1}`}
                            className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-xl transition-all sm:h-13 sm:w-13 ${
                              selected
                                ? "ring-2 ring-accent opacity-100 scale-[1.03]"
                                : "opacity-65 hover:opacity-100"
                            }`}
                          >
                            {item.type === "video" ? (
                              <div className="flex h-full w-full items-center justify-center bg-deep text-ice">
                                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                              </div>
                            ) : (
                              <Image
                                src={item.url}
                                alt={item.alt || `${product.nama} ${idx + 1}`}
                                fill
                                sizes="52px"
                                className="object-cover"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right Column: Warm Editorial Content (tuned to fit desktop without scroll) */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-paper lg:col-span-6">
              <div
                data-lenis-prevent
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-8 sm:py-6 lg:flex lg:flex-col lg:justify-center lg:overflow-y-auto"
              >
                <p className="micro-label pr-12 text-accent">
                  {getPackageTierLabel(product.gaya)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {promoActive ? (
                    <span className="rounded-full bg-accent px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                      {product.label_promo || "Promo"}
                    </span>
                  ) : null}
                  {product.override_best_seller ? (
                    <span className="rounded-full bg-deep px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ice">
                      Best Seller
                    </span>
                  ) : null}
                  {product.gaya.map((style) => (
                    <span
                      key={style}
                      className="rounded-full border border-hairline bg-white px-3 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-deep"
                    >
                      {getStyleLabel(style)}
                    </span>
                  ))}
                </div>

                <h2
                  id="product-modal-title"
                  className="mt-3 font-serif text-3xl font-medium leading-tight tracking-tight text-midnight sm:text-[2.25rem]"
                >
                  {product.nama}
                </h2>

                {/* Bold clear price row */}
                <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-hairline py-3 tabular-nums">
                  <span className="font-sans text-2xl font-semibold leading-none tracking-tight text-midnight sm:text-[1.75rem]">
                    {formatRupiah(effectivePrice)}
                  </span>
                  {couponResult?.eligible && appliedCoupon ? (
                    <>
                      <span className="text-sm text-ink-muted line-through">
                        {formatRupiah(baseEffectivePrice)}
                      </span>
                      <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                        Kupon {appliedCoupon.code} · Hemat{" "}
                        {formatRupiah(couponResult.discountAmount)}
                      </span>
                    </>
                  ) : promoActive ? (
                    <>
                      <span className="text-sm text-ink-muted line-through">
                        {formatRupiah(product.harga)}
                      </span>
                      <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                        Hemat {formatRupiah(product.harga - effectivePrice)}
                      </span>
                    </>
                  ) : null}
                </div>

                <p className="mt-3 text-[13px] leading-relaxed text-ink-muted sm:text-sm lg:line-clamp-3">
                  {product.deskripsi}
                </p>

                {/* Features Compact 2-Column Grid so all package features fit cleanly */}
                <div className="mt-4 rounded-[18px] border border-hairline/80 bg-white/75 px-4 py-3.5">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-deep">
                    Fitur yang Didapat
                  </h3>
                  <ul className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                    {product.fitur.map((feat, i) => (
                      <li
                        key={`${feat}-${i}`}
                        className="flex items-start gap-2 text-[12px] leading-snug text-midnight/90"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-deep/10 text-deep">
                          <Check className="h-2.5 w-2.5 stroke-[2.5]" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          {feat.replace(/^[-•]\s*/, "")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-3.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sage">
                  {product.jumlah_terjual > 0
                    ? `${product.jumlah_terjual}x Terjual · `
                    : ""}
                  Jadi 10 Menit · Revisi Cepat
                </p>
              </div>

              {/* Sticky Bottom Action Bar with Matched Pill Buttons */}
              <div className="sticky bottom-0 z-10 flex items-center gap-3 border-t border-hairline bg-paper-alt/70 px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-8 sm:py-4">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (couponResult?.eligible && appliedCoupon) {
                      markCouponUsedInBrowser(appliedCoupon.code);
                    }
                    trackAmertaEvent("cta_whatsapp", {
                      source: "product_modal",
                      product_id: product.id,
                      product_name: product.nama,
                    });
                  }}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-deep active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{settings.cta_modal_text || "Pesan"}</span>
                </a>

                <a
                  href={product.link_demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackAmertaEvent("view_demo", {
                      product_id: product.id,
                      product_name: product.nama,
                    })
                  }
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-deep/30 bg-white px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-deep transition-all hover:border-deep hover:bg-deep hover:text-white active:scale-[0.98]"
                >
                  <span>Demo</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
