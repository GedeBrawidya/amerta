"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import {
  getEffectivePrice,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import type { Product } from "@/lib/types";
import { formatRupiah } from "@/lib/whatsapp";

interface CatalogCardProps {
  product: Product;
  index?: number;
  layoutScope: string;
  surface?: "light" | "dark";
  referenceTime?: string;
  badgeOverride?: "promo" | "best-seller" | null;
  compactMobile?: boolean;
  onSelect: (
    product: Product,
    layoutId: string,
    triggerEl: HTMLElement | null
  ) => void;
}

export function CatalogCard({
  product,
  layoutScope,
  surface = "light",
  referenceTime,
  badgeOverride = null,
  compactMobile = false,
  onSelect,
}: CatalogCardProps) {
  const layoutId = `catalog-card-${layoutScope}-${product.id}`;
  const promoActive = isProductPromoActive(product, referenceTime);
  const effectivePrice = getEffectivePrice(product, referenceTime);
  const primaryImage =
    product.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-ivory-clean.jpg";

  const badgeType =
    badgeOverride ??
    (promoActive
      ? "promo"
      : product.override_best_seller
        ? "best-seller"
        : null);

  const isDark = surface === "dark";

  return (
    <article className="group relative flex flex-col justify-between pt-3 transition-transform duration-300 active:scale-[0.985]">
      <div>
        {/* Tactile Physical Pin (Promo & Best Seller only) */}
        <div className="pinned-paper-frame relative">
          {badgeType ? (
            <div className="pointer-events-none absolute -top-3.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
              {/* Enamel Pinhead with specular reflection & pin shadow */}
              <span
                className={`relative z-20 flex h-4 w-4 items-center justify-center rounded-full border shadow-[0_3px_6px_rgba(0,0,0,0.45)] ${
                  badgeType === "promo"
                    ? "border-white/70 bg-gradient-to-br from-ice via-accent to-deep"
                    : "border-ice/75 bg-gradient-to-br from-white via-ice to-accent"
                }`}
              >
                <span className="h-1.5 w-1.5 -translate-x-0.5 -translate-y-0.5 rounded-full bg-white/85" />
              </span>
              {/* Pinned paper slip */}
              <span
                className={`-mt-1.5 inline-block rounded-[2px] border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] shadow-md ${
                  badgeType === "promo"
                    ? "border-ice/40 bg-accent text-white"
                    : "border-ice/45 bg-midnight text-ice"
                }`}
              >
                {badgeType === "promo"
                  ? product.label_promo || "Promo"
                  : "Best Seller"}
              </span>
            </div>
          ) : null}

          {/* Sharp 6px Media Frame with Subtle Paper Indent & Curled Bottom Corner */}
          <button
            type="button"
            onClick={(e) => onSelect(product, layoutId, e.currentTarget)}
            aria-label={`Lihat detail ${product.nama}`}
            className={`relative block w-full overflow-hidden rounded-[6px] text-left transition-transform duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
              isDark
                ? "border border-ice/25 bg-midnight shadow-[0_14px_28px_-10px_rgba(8,14,19,0.65)]"
                : "border border-hairline bg-paper-alt shadow-[0_14px_26px_-10px_rgba(27,38,44,0.22)]"
            } ${compactMobile ? "aspect-[4/4] sm:aspect-[4/5]" : "aspect-[4/5]"}`}
          >
            <Image
              src={primaryImage}
              alt={product.media[0]?.alt || product.nama}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.03]"
            />

            {/* Top subtle pin-crease dimple shadow */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-[radial-gradient(ellipse_at_50%_0%,rgba(11,19,25,0.35)_0%,transparent_70%)]"
              aria-hidden="true"
            />

            {/* Subtle folded/curled paper corner at bottom-right */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-7 w-7"
              style={{
                background: isDark
                  ? "linear-gradient(135deg, rgba(187,225,250,0.32) 0%, rgba(15,76,117,0.85) 52%, #0F4C75 54%)"
                  : "linear-gradient(135deg, rgba(255,255,255,0.8) 0%, rgba(217,228,238,0.95) 52%, #F4F7FA 54%)",
                boxShadow: "-2px -2px 5px rgba(15, 25, 32, 0.22)",
              }}
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/25 via-transparent to-transparent opacity-65 transition-opacity duration-300 group-hover:opacity-25" />
          </button>
        </div>

        {/* Open Architectural Details below pinned paper */}
        <div className={compactMobile ? "mt-2.5 sm:mt-4" : "mt-4"}>
          <div className="flex flex-wrap gap-1 sm:gap-1.5">
            {product.gaya.slice(0, compactMobile ? 2 : 3).map((style) => (
              <span
                key={style}
                className={`tag-pill border px-1.5 py-0.5 sm:px-2 ${
                  compactMobile ? "text-[9px] sm:text-[10px]" : ""
                } ${
                  isDark
                    ? "border-ice/25 bg-white/[0.06] text-ice"
                    : "border-hairline bg-paper-alt text-deep"
                }`}
              >
                {getStyleLabel(style)}
              </span>
            ))}
          </div>

          <h3
            className={`font-serif font-medium leading-snug tracking-tight ${
              compactMobile
                ? "mt-1.5 text-base sm:mt-2.5 sm:text-2xl"
                : "mt-2.5 text-xl sm:text-2xl"
            } ${isDark ? "text-white" : "text-midnight"}`}
          >
            {product.nama}
          </h3>

          <div className="mt-1 flex flex-wrap items-baseline gap-1.5 sm:gap-2.5 tabular-nums">
            <span
              className={`font-semibold ${
                compactMobile
                  ? "text-xs sm:text-base"
                  : "text-sm sm:text-base"
              } ${isDark ? "text-ice" : "text-deep"}`}
            >
              {formatRupiah(effectivePrice)}
            </span>
            {promoActive ? (
              <span
                className={`line-through ${
                  compactMobile ? "text-[10px] sm:text-xs" : "text-xs"
                } ${isDark ? "text-white/45" : "text-ink-muted"}`}
              >
                {formatRupiah(product.harga)}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Hairline Trigger Action */}
      <button
        type="button"
        onClick={(e) => onSelect(product, layoutId, e.currentTarget)}
        className={`flex w-full items-center justify-between border-t font-mono font-medium uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          compactMobile
            ? "mt-2.5 min-h-[38px] pt-2 text-[10px] sm:mt-4 sm:min-h-[44px] sm:pt-3 sm:text-xs"
            : "mt-4 min-h-[44px] pt-3 text-xs"
        } ${
          isDark
            ? "border-ice/20 text-white/90 hover:border-ice hover:text-ice"
            : "border-hairline text-midnight hover:border-accent hover:text-accent"
        }`}
      >
        <span>See Detail</span>
        <ArrowUpRight
          className={`transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:-translate-y-0.5 ${
            compactMobile ? "h-3.5 w-3.5 sm:h-4 sm:w-4" : "h-4 w-4"
          }`}
          aria-hidden="true"
        />
      </button>
    </article>
  );
}
