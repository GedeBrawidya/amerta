"use client";

import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  computeAutoCatalogBadges,
  getEffectivePrice,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import {
  getTemplatePreviewImage,
  hasTemplatePreview,
  isMissingProductImage,
} from "@/lib/template-previews";
import { ElveLogoPlaceholder } from "./ElveLogoPlaceholder";
import type { Product, ProductStyle } from "@/lib/types";
import { formatRupiah } from "@/lib/whatsapp";

interface CatalogArcShowcaseProps {
  products: Product[];
  totalCatalogCount: number;
  referenceTime?: string;
  onSelectProduct: (
    product: Product,
    layoutId: string,
    triggerEl: HTMLElement | null
  ) => void;
  onOpenClassicView: (style?: ProductStyle) => void;
}

const CAROUSEL_SPRING = {
  type: "spring" as const,
  stiffness: 150,
  damping: 28,
  mass: 0.85,
  restDelta: 0.001,
};

const VIRTUAL_OFFSETS = [-3, -2, -1, 0, 1, 2, 3] as const;

function getCardPose(offset: number, xStep: number) {
  const abs = Math.abs(offset);
  return {
    x: offset * xStep,
    y: abs * abs * 14,
    rotate: offset * 5.5,
    scale: abs === 0 ? 1 : abs === 1 ? 0.92 : abs === 2 ? 0.84 : 0.76,
    opacity: abs === 0 ? 1 : abs === 1 ? 0.92 : abs === 2 ? 0.68 : 0,
  };
}

function wrapIndex(index: number, total: number): number {
  return ((index % total) + total) % total;
}

export function CatalogArcShowcase({
  products,
  totalCatalogCount,
  referenceTime,
  onSelectProduct,
  onOpenClassicView,
}: CatalogArcShowcaseProps) {
  const [virtualIndex, setVirtualIndex] = useState(0);
  const [viewportMode, setViewportMode] = useState<
    "mobile" | "tablet" | "desktop"
  >("desktop");
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragLockedAxisRef = useRef<"x" | "y" | null>(null);
  const didDragRef = useRef(false);
  const wheelCooldownRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  const total = products.length;
  const normalizedIndex = total > 0 ? wrapIndex(virtualIndex, total) : 0;
  const autoBadges = useMemo(
    () => computeAutoCatalogBadges(products, referenceTime),
    [products, referenceTime]
  );

  useEffect(() => {
    const sync = () => {
      const w = window.innerWidth;
      if (w < 640) setViewportMode("mobile");
      else if (w < 1024) setViewportMode("tablet");
      else setViewportMode("desktop");
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const xStep =
    viewportMode === "mobile" ? 210 : viewportMode === "tablet" ? 245 : 300;

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setVirtualIndex((prev) => prev - 1);
  }, [total]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setVirtualIndex((prev) => prev + 1);
  }, [total]);

  const goToProductIndex = useCallback(
    (targetIdx: number) => {
      if (total <= 1) return;
      setVirtualIndex((prev) => {
        const curr = wrapIndex(prev, total);
        let diff = targetIdx - curr;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;
        return prev + diff;
      });
    },
    [total]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragLockedAxisRef.current = null;
    didDragRef.current = false;
    setIsDragging(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    if (!dragLockedAxisRef.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      dragLockedAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (dragLockedAxisRef.current === "x") {
      if (Math.abs(dx) > 14) {
        didDragRef.current = true;
        setIsDragging(true);
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore capture errors on synthetic clicks
          }
        }
      }
      const clamped = Math.max(-200, Math.min(200, dx * 0.72));
      setDragOffsetX(clamped);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const finalDx = e.clientX - dragStartXRef.current;
    const axis = dragLockedAxisRef.current;

    dragStartXRef.current = null;
    dragStartYRef.current = null;
    dragLockedAxisRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (axis === "x" && Math.abs(finalDx) > 45) {
      if (finalDx < 0) goNext();
      else goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
      const now = Date.now();
      if (now < wheelCooldownRef.current) return;
      wheelCooldownRef.current = now + 420;
      if (e.deltaX > 0) goNext();
      else goPrev();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  if (total === 0) return null;

  return (
    <div
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label="Showcase Top 10 tema undangan populer"
      className="relative focus:outline-none"
    >
      {/* Top Bar */}
      <div className="relative z-30 flex flex-col items-center gap-4 sm:block sm:min-h-[88px]">
        <button
          type="button"
          onClick={() => onOpenClassicView()}
          className="hidden min-h-[40px] items-center justify-center rounded-full bg-deep px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-wider text-white shadow-sm transition hover:bg-accent sm:absolute sm:top-2 sm:left-0 sm:inline-flex"
        >
          Lihat Semua Katalog ({totalCatalogCount})
        </button>

        <div className="mx-auto max-w-xl text-center">
          <span className="micro-label text-accent">
            TOP {Math.min(10, total)} MOST SEARCHED
          </span>
          <h2 className="mt-1.5 font-serif text-3xl font-medium leading-[1.08] tracking-tight text-midnight sm:text-[2.75rem]">
            Tema Paling{" "}
            <span className="italic text-deep">Sering Dicari.</span>
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted sm:text-sm">
            Geser atau klik kartu di samping untuk menjelajahi koleksi terpopuler kami.
          </p>
        </div>
      </div>

      {/* Virtual Infinite Curved Fan Carousel with Soft Edge Mask */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        onWheel={handleWheel}
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        }}
        className={`relative left-1/2 mt-7 flex h-[545px] w-screen -translate-x-1/2 touch-pan-y select-none items-start justify-center overflow-x-clip pt-2 pb-12 sm:mt-10 sm:h-[615px] lg:h-[650px] ${
          total > 1 ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <AnimatePresence initial={false}>
          {VIRTUAL_OFFSETS.map((offset) => {
            const slotIndex = virtualIndex + offset;
            const product = products[wrapIndex(slotIndex, total)];
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const isBuffer = absOffset >= 3;
            const pose = getCardPose(offset, xStep);
            const edgeOffset = offset >= 0 ? 3 : -3;
            const edgePose = getCardPose(edgeOffset, xStep);
            const zIndex = 30 - absOffset * 5;

            const layoutId = `catalog-card-arc-${product.id}-${slotIndex}`;
            const promoActive = isProductPromoActive(product, referenceTime);
            const effectivePrice = getEffectivePrice(product, referenceTime);
            const rawFallbackImage =
              product.media.find((m) => m.type === "image")?.url ?? "";
            const hasAutoPreview = hasTemplatePreview(product.slug);
            const primaryImage = getTemplatePreviewImage(
              product.slug,
              "mobile",
              rawFallbackImage
            );
            const showPlaceholder =
              !hasAutoPreview && isMissingProductImage(primaryImage);
            const autoBadge = autoBadges.get(product.id);
            const badgeLabel =
              autoBadge?.label ??
              (product.override_best_seller ? "Best Seller" : null);

            return (
              <motion.article
                key={slotIndex}
                initial={{
                  x: edgePose.x,
                  y: edgePose.y,
                  rotate: edgePose.rotate,
                  scale: 0.76,
                  opacity: 0,
                }}
                animate={{
                  x: pose.x + dragOffsetX,
                  y: pose.y,
                  rotate: pose.rotate,
                  scale: pose.scale,
                  opacity: pose.opacity,
                }}
                exit={{
                  x: edgePose.x,
                  y: edgePose.y,
                  rotate: edgePose.rotate,
                  scale: 0.76,
                  opacity: 0,
                }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : isDragging
                    ? { duration: 0.06, ease: "linear" }
                    : CAROUSEL_SPRING
                }
                style={{ zIndex }}
                aria-hidden={isBuffer}
                onClick={(e) => {
                  if (isBuffer || didDragRef.current) return;
                  e.stopPropagation();
                  if (!isCenter) {
                    setVirtualIndex((prev) => prev + offset);
                  } else {
                    onSelectProduct(product, layoutId, e.currentTarget);
                  }
                }}
                className={`absolute top-4 flex w-[275px] transform-gpu will-change-transform flex-col overflow-hidden rounded-[24px] bg-white p-3 sm:w-[330px] sm:p-3.5 lg:w-[355px] shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_3px_0_#ebe3d6,0_4px_0_#dfd4c3,0_14px_26px_-10px_rgba(9,33,25,0.16)] ${
                  isBuffer ? "pointer-events-none" : "cursor-pointer"
                }`}
              >
                {/* GPU-composited center elevation ring/glow (zero box-shadow repaint mid-spring) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-[24px] transition-opacity duration-300 ease-out ${
                    isCenter ? "opacity-100" : "opacity-0"
                  }`}
                  style={{
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,0.98), 0 4px 0 #e6ddd0, 0 5px 0 #d8ccb9, 0 22px 40px -14px rgba(28,77,60,0.22)",
                  }}
                />
                {/* Photo Frame 4:5 (framed full-preview when auto-captured -> zero crop) */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[18px] bg-paper-alt">
                  {showPlaceholder ? (
                    <ElveLogoPlaceholder
                      variant="light"
                      label="Preview segera hadir"
                    />
                  ) : hasAutoPreview ? (
                    <>
                      <Image
                        src={primaryImage}
                        alt=""
                        aria-hidden="true"
                        fill
                        draggable={false}
                        sizes="(max-width: 640px) 275px, 355px"
                        className="pointer-events-none scale-110 object-cover opacity-35 blur-lg"
                      />
                      <div className="relative h-full w-full p-3">
                        <div className="relative h-full w-full overflow-hidden rounded-[12px] shadow-[0_12px_28px_-10px_rgba(9,33,25,0.4)]">
                          <Image
                            src={primaryImage}
                            alt={product.nama}
                            fill
                            draggable={false}
                            sizes="(max-width: 640px) 275px, 355px"
                            className="pointer-events-none object-contain"
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <Image
                      src={primaryImage}
                      alt={product.media[0]?.alt || product.nama}
                      fill
                      draggable={false}
                      sizes="(max-width: 640px) 275px, 355px"
                      className="pointer-events-none object-cover"
                    />
                  )}

                  {badgeLabel ? (
                    <span
                      className={`absolute top-3 left-3 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider shadow-sm ${
                        promoActive
                          ? "bg-accent text-white"
                          : autoBadges.get(product.id)?.kind === "new"
                            ? "border border-[#A27A41]/60 bg-[#1C4D3C] text-[#F7E7C4]"
                            : "bg-deep text-ice"
                      }`}
                    >
                      {badgeLabel}
                    </span>
                  ) : null}
                </div>

                {/* Card Body */}
                <div className="px-1.5 pt-3.5 pb-1">
                  <div className="flex flex-wrap gap-1">
                    {product.gaya.slice(0, 2).map((style) => (
                      <span
                        key={style}
                        className="rounded-full border border-hairline bg-paper-alt px-2.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-deep"
                      >
                        {getStyleLabel(style)}
                      </span>
                    ))}
                  </div>

                  <h3 className="mt-2 truncate font-serif text-xl font-medium text-midnight sm:text-[1.35rem]">
                    {product.nama}
                  </h3>

                  <div className="mt-2 flex items-center justify-between gap-2 border-t border-hairline/70 pt-2.5">
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-sm font-semibold text-accent sm:text-base">
                        {formatRupiah(effectivePrice)}
                      </span>
                      {promoActive ? (
                        <span className="text-[11px] text-ink-muted line-through">
                          {formatRupiah(product.harga)}
                        </span>
                      ) : null}
                    </div>

                    {/* Fixed-slot crossfade prevents layout pop when landing at center */}
                    <div className="relative h-[34px] w-[86px] shrink-0">
                      <button
                        type="button"
                        tabIndex={isCenter ? 0 : -1}
                        aria-hidden={!isCenter}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCenter) {
                            onSelectProduct(product, layoutId, e.currentTarget);
                          }
                        }}
                        className={`absolute inset-0 inline-flex items-center justify-center gap-1 rounded-full bg-deep font-mono text-[10px] font-medium uppercase tracking-wider text-white transition-all duration-300 ease-out hover:bg-accent ${
                          isCenter
                            ? "pointer-events-auto scale-100 opacity-100"
                            : "pointer-events-none scale-95 opacity-0"
                        }`}
                      >
                        <span>Detail</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        tabIndex={!isCenter && !isBuffer ? 0 : -1}
                        aria-hidden={isCenter || isBuffer}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isCenter && !isBuffer) {
                            setVirtualIndex((prev) => prev + offset);
                          }
                        }}
                        className={`absolute inset-0 inline-flex items-center justify-end pr-1 font-mono text-[10px] uppercase tracking-wider text-sage transition-all duration-300 ease-out hover:text-deep ${
                          isCenter
                            ? "pointer-events-none opacity-0"
                            : "pointer-events-auto opacity-100"
                        }`}
                      >
                        Lihat
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-30 -mt-3 flex flex-col items-center gap-3 sm:-mt-4">
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={total <= 1}
            aria-label="Tema sebelumnya"
            className="hidden h-11 w-11 items-center justify-center rounded-full border border-hairline bg-white text-deep shadow-xs transition hover:border-deep hover:bg-deep hover:text-white disabled:opacity-40 sm:flex"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex flex-col items-center gap-2">
            <span className="font-mono text-xs font-semibold tracking-[0.16em] text-midnight tabular-nums">
              {String(normalizedIndex + 1).padStart(2, "0")}{" "}
              <span className="text-sage">/</span>{" "}
              {String(total).padStart(2, "0")}
            </span>

            <div className="flex items-center gap-1.5">
              {products.map((p, i) => {
                const active = i === normalizedIndex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Pilih tema ${p.nama}`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => goToProductIndex(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? "w-6 bg-accent"
                        : "w-1.5 bg-sage/40 hover:bg-deep/60"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={total <= 1}
            aria-label="Tema berikutnya"
            className="hidden h-11 w-11 items-center justify-center rounded-full border border-hairline bg-white text-deep shadow-xs transition hover:border-deep hover:bg-deep hover:text-white disabled:opacity-40 sm:flex"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mobile hint + CTA replacing prev/next arrows */}
        <p className="text-[11px] text-ink-muted sm:hidden">
          Geser kiri/kanan untuk melihat lainnya
        </p>
        <button
          type="button"
          onClick={() => onOpenClassicView()}
          className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-deep px-6 py-2 font-mono text-[11px] font-medium uppercase tracking-wider text-white shadow-sm transition hover:bg-accent sm:hidden"
        >
          Lihat Semua Katalog ({totalCatalogCount})
        </button>
      </div>
    </div>
  );
}
