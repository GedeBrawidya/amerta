"use client";

import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getEffectivePrice,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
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

const ARC_SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 30,
  mass: 0.9,
};

function getCircularOffset(
  index: number,
  activeIndex: number,
  total: number
): number {
  if (total <= 1) return 0;
  let diff = index - activeIndex;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function CatalogArcShowcase({
  products,
  totalCatalogCount,
  referenceTime,
  onSelectProduct,
  onOpenClassicView,
}: CatalogArcShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragLockedAxisRef = useRef<"x" | "y" | null>(null);
  const didDragRef = useRef(false);
  const wheelCooldownRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();

  const total = products.length;
  const safeIndex = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const safePrevIndex = total > 0 ? ((prevIndex % total) + total) % total : 0;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const selectIndex = useCallback(
    (next: number) => {
      if (total <= 1) return;
      const wrapped = ((next % total) + total) % total;
      setPrevIndex(safeIndex);
      setActiveIndex(wrapped);
    },
    [safeIndex, total]
  );

  const goPrev = useCallback(() => {
    selectIndex(safeIndex - 1);
  }, [safeIndex, selectIndex]);

  const goNext = useCallback(() => {
    selectIndex(safeIndex + 1);
  }, [safeIndex, selectIndex]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    // Ignore button clicks inside the active card
    if ((e.target as HTMLElement).closest("button, a")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragLockedAxisRef.current = null;
    didDragRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null || dragStartYRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    if (!dragLockedAxisRef.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      dragLockedAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (dragLockedAxisRef.current === "x") {
      if (Math.abs(dx) > 10) didDragRef.current = true;
      // Soft resistance so dragging feels natural and tactile
      const clamped = Math.max(-220, Math.min(220, dx * 0.72));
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

    if (axis === "x" && Math.abs(finalDx) > 48) {
      if (finalDx < 0) goNext();
      else goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    // Support trackpad horizontal two-finger swipe smoothly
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
      {/* Combined Top Bar: Left button inline with Center Editorial Heading (saves vertical space without shrinking cards) */}
      <div className="relative z-30 flex flex-col items-start gap-4 sm:block sm:min-h-[88px]">
        <button
          type="button"
          onClick={() => onOpenClassicView()}
          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-deep px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-wider text-white shadow-sm transition hover:bg-accent sm:absolute sm:top-2 sm:left-0"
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

      {/* Wide Curved Fan / Arc Carousel Stage (live pointer drag + touch swipe + trackpad) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        onWheel={handleWheel}
        className={`relative left-1/2 mt-7 flex h-[505px] w-screen -translate-x-1/2 touch-pan-y select-none items-start justify-center overflow-x-clip pt-2 sm:mt-10 sm:h-[575px] lg:h-[600px] ${
          total > 1 ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        {products.map((product, idx) => {
          const offset = getCircularOffset(idx, safeIndex, total);
          const absOffset = Math.abs(offset);
          const maxVisible = isMobile ? 1 : 2;
          const isVisible = absOffset <= maxVisible;
          const isCenter = offset === 0;

          // Detect wrap-around jump (e.g. -2 -> +2) so the card snaps cleanly offscreen instead of crossing behind center
          const prevOffset = getCircularOffset(idx, safePrevIndex, total);
          const isWrappingJump = Math.abs(offset - prevOffset) > 1;

          // Generous card spacing so cards breathe and outer cards peek in/out from screen edges
          const xStep = isMobile ? 305 : 410;
          const translateX = offset * xStep + dragOffsetX;
          const translateY =
            absOffset === 0
              ? 0
              : absOffset === 1
              ? isMobile
                ? 28
                : 34
              : absOffset === 2
              ? 96
              : 150;
          const rotateDeg = offset * (isMobile ? 6 : 7);
          const scale =
            absOffset === 0
              ? 1
              : absOffset === 1
              ? 0.94
              : absOffset === 2
              ? 0.88
              : 0.82;
          const opacity = !isVisible
            ? 0
            : absOffset === 0
            ? 1
            : absOffset === 1
            ? 0.95
            : 0.82;
          const zIndex = 30 - absOffset * 10;

          const layoutId = `catalog-card-arc-${product.id}`;
          const promoActive = isProductPromoActive(product, referenceTime);
          const effectivePrice = getEffectivePrice(product, referenceTime);
          const primaryImage =
            product.media.find((m) => m.type === "image")?.url ??
            "/images/catalog-ivory-clean.jpg";
          const badgeLabel = promoActive
            ? product.label_promo || "Promo"
            : product.override_best_seller
            ? "Best Seller"
            : null;

          return (
            <motion.article
              key={product.id}
              initial={false}
              animate={{
                x: translateX,
                y: translateY,
                rotate: rotateDeg,
                scale,
                opacity,
              }}
              transition={
                prefersReducedMotion || isWrappingJump
                  ? { duration: 0 }
                  : isDragging
                  ? { duration: 0.06, ease: "linear" }
                  : ARC_SPRING
              }
              style={{ zIndex }}
              aria-hidden={!isVisible}
              onClick={(e) => {
                if (!isVisible || didDragRef.current) return;
                if (!isCenter) {
                  selectIndex(idx);
                } else {
                  onSelectProduct(product, layoutId, e.currentTarget);
                }
              }}
              className={`absolute top-4 flex w-[275px] flex-col overflow-hidden rounded-[24px] bg-white p-3 transition-shadow duration-300 sm:w-[330px] sm:p-3.5 lg:w-[355px] ${
                isVisible ? "cursor-pointer" : "pointer-events-none"
              } ${
                isCenter
                  ? "shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_0_#e6ddd0,0_5px_0_#d8ccb9,0_20px_38px_-10px_rgba(9,33,25,0.22),0_38px_70px_-22px_rgba(28,77,60,0.26)]"
                  : "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_3px_0_#ebe3d6,0_4px_0_#dfd4c3,0_14px_28px_-10px_rgba(9,33,25,0.16),0_24px_48px_-20px_rgba(9,33,25,0.18)]"
              }`}
            >
              {/* Photo Frame 4:5 */}
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[18px] bg-paper-alt">
                <Image
                  src={primaryImage}
                  alt={product.media[0]?.alt || product.nama}
                  fill
                  draggable={false}
                  sizes="(max-width: 640px) 275px, 355px"
                  className="pointer-events-none object-cover"
                />

                {badgeLabel ? (
                  <span
                    className={`absolute top-3 left-3 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider shadow-sm ${
                      promoActive
                        ? "bg-accent text-white"
                        : "bg-deep text-ice"
                    }`}
                  >
                    {badgeLabel}
                  </span>
                ) : null}

                <span className="absolute right-3 bottom-3 rounded-full border border-white/30 bg-[#092119]/65 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-sm tabular-nums">
                  {product.jumlah_terjual}x terjual
                </span>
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

                  {isCenter ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(product, layoutId, e.currentTarget);
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-deep px-3.5 font-mono text-[10px] font-medium uppercase tracking-wider text-white transition hover:bg-accent"
                    >
                      <span>Detail</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-sage">
                      Lihat
                    </span>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Bottom Controls: Prev / Counter + Dots / Next (clean gap below center card) */}
      <div className="relative z-30 mt-3 flex items-center justify-center gap-4 sm:mt-2.5">
        <button
          type="button"
          onClick={goPrev}
          disabled={total <= 1}
          aria-label="Tema sebelumnya"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-white text-deep shadow-xs transition hover:border-deep hover:bg-deep hover:text-white disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs font-semibold tracking-[0.16em] text-midnight tabular-nums">
            {String(safeIndex + 1).padStart(2, "0")}{" "}
            <span className="text-sage">/</span>{" "}
            {String(total).padStart(2, "0")}
          </span>

          <div className="flex items-center gap-1.5">
            {products.map((p, i) => {
              const active = i === safeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Pilih tema ${p.nama}`}
                  aria-current={active ? "true" : undefined}
                  onClick={() => selectIndex(i)}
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
          className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-white text-deep shadow-xs transition hover:border-deep hover:bg-deep hover:text-white disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
