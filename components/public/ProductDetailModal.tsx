"use client";

import {
  Check,
  ExternalLink,
  MessageCircle,
  Play,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  getEffectivePrice,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import { parseVideoUrl } from "@/lib/media";
import type { Product, SiteSettings } from "@/lib/types";
import { formatRupiah, getProductWhatsAppUrl } from "@/lib/whatsapp";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface ProductDetailModalProps {
  product: Product | null;
  layoutId: string | null;
  settings: SiteSettings;
  referenceTime?: string;
  onClose: () => void;
}

export function ProductDetailModal({
  product,
  layoutId,
  settings,
  referenceTime,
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

  const activeMedia = product?.media[activeMediaIndex] ?? product?.media[0];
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
  const effectivePrice = product ? getEffectivePrice(product, referenceTime) : 0;
  const waUrl = product ? getProductWhatsAppUrl(settings, product, referenceTime) : "";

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/80 p-0 backdrop-blur-md sm:p-4 lg:p-8"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-paper shadow-2xl sm:h-[90dvh] sm:max-h-[760px] sm:max-w-5xl sm:rounded-[6px] sm:border sm:border-ice/30 lg:grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)]"
          >
          {/* Sharp 2px Close Button */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="absolute top-3.5 right-3.5 z-20 flex h-11 w-11 items-center justify-center rounded-[2px] border border-ice/35 bg-midnight/90 text-white backdrop-blur-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ice"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Left Column (Desktop) / Top (Mobile): Media Gallery / Video Embed */}
          <div className="flex shrink-0 flex-col bg-midnight lg:col-span-6 lg:min-h-0 lg:border-r lg:border-hairline">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-midnight sm:aspect-[16/11] lg:flex-1 lg:aspect-auto lg:min-h-[440px]">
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
              ) : (
                <Image
                  src={activeMedia?.url || "/images/catalog-ivory-clean.jpg"}
                  alt={activeMedia?.alt || product.nama}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              )}
            </div>

            {/* Thumbnail strip when multiple media items exist */}
            {product.media.length > 1 ? (
              <div className="flex gap-2.5 overflow-x-auto border-t border-ice/20 bg-midnight/95 px-4 py-3">
                {product.media.map((item, idx) => {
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
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[2px] border transition-all ${
                        selected
                          ? "border-ice ring-1 ring-ice"
                          : "border-ice/20 opacity-60 hover:opacity-100"
                      }`}
                    >
                      {item.type === "video" ? (
                        <div className="flex h-full w-full items-center justify-center bg-deep text-ice">
                          <Play className="h-5 w-5" aria-hidden="true" />
                        </div>
                      ) : (
                        <Image
                          src={item.url}
                          alt={item.alt || `${product.nama} ${idx + 1}`}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Right Column (Desktop) / Scrollable Body (Mobile) */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-paper lg:col-span-6">
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 sm:py-8"
            >
              <p className="micro-label text-accent pr-10">
                {`DETAIL KATALOG · ${product.slug}`}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {promoActive ? (
                  <span className="tag-pill bg-accent px-2.5 py-1 text-white">
                    {product.label_promo || "PROMO"}
                  </span>
                ) : null}
                {product.override_best_seller ? (
                  <span className="tag-pill bg-midnight px-2.5 py-1 text-ice">
                    BEST SELLER
                  </span>
                ) : null}
                {product.gaya.map((style) => (
                  <span
                    key={style}
                    className="tag-pill border border-hairline bg-paper-alt px-2.5 py-1 text-deep"
                  >
                    {getStyleLabel(style)}
                  </span>
                ))}
              </div>

              <h2
                id="product-modal-title"
                className="mt-4 font-serif text-3xl font-medium tracking-tight text-midnight sm:text-4xl"
              >
                {product.nama}
              </h2>

              {/* Price block with hairline separator */}
              <div className="mt-4 flex flex-wrap items-baseline gap-3 border-y border-hairline py-3.5 tabular-nums">
                <span className="text-2xl font-normal text-deep sm:text-3xl">
                  {formatRupiah(effectivePrice)}
                </span>
                {promoActive ? (
                  <>
                    <span className="text-sm text-ink-muted line-through">
                      {formatRupiah(product.harga)}
                    </span>
                    <span className="tag-pill border border-accent/35 bg-ice/40 px-2 py-0.5 text-deep">
                      HEMAT {formatRupiah(product.harga - effectivePrice)}
                    </span>
                  </>
                ) : null}
              </div>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-[0.95rem]">
                {product.deskripsi}
              </p>

              {/* Features List */}
              <div className="mt-6">
                <h3 className="micro-label text-deep">
                  FITUR YANG DIDAPAT
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {product.fitur.map((feat, i) => (
                    <li
                      key={`${feat}-${i}`}
                      className="flex items-start gap-2.5 text-sm text-midnight/85"
                    >
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] bg-ice/65 text-deep">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-hairline pt-4 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                AKTIF SESUAI PAKET · JADI 10 MENIT · REVISI CEPAT
              </div>
            </div>

            {/* Sticky Bottom Action Bar */}
            <div className="sticky bottom-0 z-10 flex items-center gap-3 border-t border-hairline bg-paper px-5 py-4 sm:px-8">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackAmertaEvent("cta_whatsapp", {
                    source: "product_modal",
                    product_id: product.id,
                    product_name: product.nama,
                  })
                }
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-deep active:scale-[0.98]"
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
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[2px] border border-midnight/25 bg-white px-6 py-3 font-mono text-xs font-medium uppercase tracking-[0.1em] text-midnight transition-colors hover:border-midnight hover:bg-midnight hover:text-white active:scale-[0.98]"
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
