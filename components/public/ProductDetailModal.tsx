"use client";

import {
  Check,
  ExternalLink,
  MessageCircle,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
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
  isMissingProductImage,
} from "@/lib/template-previews";
import { ElveLogoPlaceholder } from "./ElveLogoPlaceholder";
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
  const dragStartRef = useRef<{ y: number; time: number } | null>(null);
  const sheetDragY = useMotionValue(0);
  const backdropFade = useTransform(sheetDragY, [0, 360], [1, 0.15]);
  const { setLocked } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (product) {
      sheetDragY.set(0);
    }
  }, [product, sheetDragY]);

  const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, time: performance.now() };
  };

  const handleDragPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = Math.max(0, e.clientY - dragStartRef.current.y);
    sheetDragY.set(dy);
  };

  const handleDragPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dy = Math.max(0, e.clientY - dragStartRef.current.y);
    const dt = Math.max(1, performance.now() - dragStartRef.current.time);
    const velocity = dy / dt; // px per ms
    dragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (dy > 90 || (dy > 35 && velocity > 0.42)) {
      animate(sheetDragY, window.innerHeight, {
        duration: 0.3,
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => {
          onClose();
        },
      });
    } else {
      animate(sheetDragY, 0, {
        type: "spring",
        stiffness: 340,
        damping: 30,
      });
    }
  };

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
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          style={{ opacity: backdropFade }}
          className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-[#092119]/75 p-0 backdrop-blur-md sm:items-center sm:p-5 lg:p-8"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            onClick={(e) => e.stopPropagation()}
            style={{ y: sheetDragY }}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 28 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.98,
                    y: 44,
                    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="relative flex max-h-[95dvh] w-full flex-col gap-5 will-change-transform sm:max-w-[1140px] lg:max-h-[88dvh] lg:grid lg:grid-cols-12 lg:items-center lg:gap-8"
          >
            {/* Left Side: Floating Laptop + Overlapping Phone Mockup (NO background box) */}
            <div className="relative flex shrink-0 items-center justify-center px-4 pt-6 sm:px-8 lg:col-span-7 lg:p-0">
              {activeMedia?.type === "video" && parsedVideo ? (
                <div className="w-full max-w-[620px]">
                  <div className="rounded-t-[14px] border border-ice/25 bg-[#101815] p-2.5 shadow-[0_32px_70px_-14px_rgba(0,0,0,0.78)]">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-black">
                      {parsedVideo.kind === "mp4" || parsedVideo.kind === "gdrive" ? (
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
                      )}
                    </div>
                  </div>
                  <div className="mx-auto h-3.5 w-[106%] -translate-x-[3%] rounded-b-[12px] border-t border-white/25 bg-gradient-to-b from-[#d8d3ca] via-[#a7a197] to-[#6f6a62] shadow-[0_18px_36px_-10px_rgba(0,0,0,0.7)]" />
                </div>
              ) : (
                <div className="relative w-full max-w-[640px] pr-[18%] pb-5 sm:pr-[16%] sm:pb-6">
                  {/* MacBook-style Laptop Frame */}
                  <div className="relative z-10 w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
                    <div className="rounded-t-[14px] border border-white/20 bg-[#101815] p-2 shadow-[0_34px_75px_-16px_rgba(0,0,0,0.8)] sm:rounded-t-[16px] sm:p-2.5">
                      <div className="mx-auto mb-1.5 h-1.5 w-1.5 rounded-full bg-white/20" />
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-[#092119]">
                        {(() => {
                          const desktopUrl = hasTemplatePreview(product.slug)
                            ? getTemplatePreviewImage(product.slug, "desktop", "")
                            : activeMedia?.url || "";
                          return isMissingProductImage(desktopUrl) ? (
                            <ElveLogoPlaceholder variant="dark" label="Preview segera hadir" />
                          ) : (
                            <Image
                              src={desktopUrl}
                              alt={`${product.nama} tampilan desktop`}
                              fill
                              sizes="(max-width: 1024px) 80vw, 560px"
                              className="object-cover object-top"
                            />
                          );
                        })()}
                      </div>
                    </div>
                    {/* Metallic Laptop Base */}
                    <div className="relative mx-auto h-3 w-[108%] -translate-x-[4%] rounded-b-[12px] border-t border-white/35 bg-gradient-to-b from-[#e4dfd7] via-[#b8b2a8] to-[#7c766d] shadow-[0_22px_40px_-10px_rgba(0,0,0,0.75)] sm:h-3.5">
                      <div className="mx-auto h-1 w-16 rounded-b-full bg-[#4a4640]/50" />
                    </div>
                  </div>

                  {/* Overlapping iPhone-style Phone Frame (exact 390x844 ratio -> zero crop) */}
                  <div className="absolute right-0 bottom-0 z-20 w-[28%] min-w-[92px] max-w-[168px] -rotate-1 rounded-[20px] border-[3px] border-[#d6d1c8]/80 bg-[#0d1412] p-1 shadow-[0_30px_60px_-12px_rgba(0,0,0,0.88)] sm:rounded-[26px] sm:p-1.5">
                    <div className="mx-auto mb-1 h-1.5 w-8 rounded-full bg-black/80 sm:mb-1.5 sm:w-10" />
                    <div className="relative aspect-[390/844] w-full overflow-hidden rounded-[15px] bg-[#092119] sm:rounded-[19px]">
                      {(() => {
                        const mobileUrl = hasTemplatePreview(product.slug)
                          ? getTemplatePreviewImage(product.slug, "mobile", "")
                          : activeMedia?.url || "";
                        return isMissingProductImage(mobileUrl) ? (
                          <ElveLogoPlaceholder variant="dark" compact />
                        ) : (
                          <Image
                            src={mobileUrl}
                            alt={`${product.nama} tampilan mobile`}
                            fill
                            sizes="180px"
                            className="object-cover object-top"
                          />
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Side: Single Clean Cream Detail Card */}
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-[0_36px_90px_-20px_rgba(0,0,0,0.65)] sm:rounded-[28px] lg:col-span-5 lg:max-h-[82dvh]">
              {/* Mobile drag-to-close handle bar */}
              <div
                role="button"
                tabIndex={-1}
                aria-label="Tarik ke bawah untuk menutup"
                onPointerDown={handleDragPointerDown}
                onPointerMove={handleDragPointerMove}
                onPointerUp={handleDragPointerEnd}
                onPointerCancel={handleDragPointerEnd}
                className="flex shrink-0 cursor-grab touch-none items-center justify-center pt-3 pb-2 active:cursor-grabbing sm:hidden"
              >
                <div className="h-1.5 w-12 rounded-full bg-sage/45 transition-colors active:bg-deep/60" />
              </div>

              {/* Circular Close Button inside card */}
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

              <div
                data-lenis-prevent
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6"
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
