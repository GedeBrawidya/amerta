"use client";

import { ArrowUpRight, ExternalLink, MessageCircle } from "lucide-react";
import Image from "next/image";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  getEffectivePrice,
  getStyleLabel,
  isProductNewCatalog,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import { computeCouponDiscountedPrice, markCouponUsedInBrowser } from "@/lib/promo-coupon";
import {
  getTemplatePreviewImage,
  hasTemplatePreview,
} from "@/lib/template-previews";
import type {
  Product,
  ProductStyleItem,
  PromoCoupon,
  SiteSettings,
} from "@/lib/types";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatRupiahNumber,
  getProductWhatsAppUrl,
} from "@/lib/whatsapp";

interface CatalogCardProps {
  product: Product;
  settings?: SiteSettings;
  catalogStyles?: ProductStyleItem[];
  index?: number;
  layoutScope: string;
  surface?: "light" | "dark";
  referenceTime?: string;
  badgeOverride?: "promo" | "best-seller" | "new" | null;
  badgeLabelOverride?: string;
  appliedCoupon?: PromoCoupon | null;
  compactMobile?: boolean;
  onSelect: (
    product: Product,
    layoutId: string,
    triggerEl: HTMLElement | null
  ) => void;
}

export function CatalogCard({
  product,
  settings,
  catalogStyles,
  layoutScope,
  surface = "light",
  referenceTime,
  badgeOverride = null,
  badgeLabelOverride,
  appliedCoupon = null,
  compactMobile = false,
  onSelect,
}: CatalogCardProps) {
  const layoutId = `catalog-card-${layoutScope}-${product.id}`;
  const promoActive = isProductPromoActive(product, referenceTime);
  const isNewCatalog = isProductNewCatalog(product, referenceTime);
  const baseEffectivePrice = getEffectivePrice(product, referenceTime);
  const couponResult = computeCouponDiscountedPrice(
    baseEffectivePrice,
    product,
    appliedCoupon
  );
  const effectivePrice = couponResult.eligible
    ? couponResult.finalPrice
    : baseEffectivePrice;
  const hasAnyDiscount = promoActive || couponResult.eligible;
  const crossedOutPrice = couponResult.eligible
    ? baseEffectivePrice
    : product.harga;
  const fallbackImage =
    product.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-ivory-clean.jpg";
  const hasAutoPreview = hasTemplatePreview(product.slug);
  const primaryImage = getTemplatePreviewImage(
    product.slug,
    "mobile",
    fallbackImage
  );

  const badgeType: "promo" | "best-seller" | "new" | null =
    badgeOverride ??
    (promoActive
      ? "promo"
      : product.override_best_seller
        ? "best-seller"
        : isNewCatalog
          ? "new"
          : null);

  const badgeLabel =
    badgeType === "promo"
      ? badgeLabelOverride || product.label_promo || "Promo"
      : badgeType === "best-seller"
        ? badgeLabelOverride || "Best Seller"
        : badgeType === "new"
          ? badgeLabelOverride || "Katalog Baru"
          : null;

  const demoHref =
    !product.link_demo || product.link_demo === "/demo/"
      ? `/demo/${product.slug}`
      : product.link_demo;

  const waHref =
    couponResult.eligible && appliedCoupon
      ? buildWhatsAppUrl(
          settings?.whatsapp_number || "6285190044083",
          `Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *${product.nama}* dengan kode promo *${appliedCoupon.code}* (harga setelah promo: *Rp${formatRupiahNumber(effectivePrice)}*, normal Rp${formatRupiahNumber(baseEffectivePrice)}). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
        )
      : settings
        ? getProductWhatsAppUrl(settings, product, referenceTime)
        : buildWhatsAppUrl(
            "6285190044083",
            `Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *${product.nama}* (*Rp${formatRupiahNumber(effectivePrice)}*). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
          );

  const isDark = surface === "dark";

  return (
    <article className="group relative flex flex-col justify-between pt-3 transition-transform duration-300">
      <div>
        {/* Tactile Physical Pin (Promo, Best Seller, or 7-day Automatic Katalog Baru) */}
        <div className="pinned-paper-frame relative">
          {badgeType && badgeLabel ? (
            <div className="pointer-events-none absolute -top-3.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center">
              {/* Enamel Pinhead with specular reflection & pin shadow */}
              <span
                className={`relative z-20 flex h-4 w-4 items-center justify-center rounded-full border shadow-[0_3px_6px_rgba(0,0,0,0.45)] ${
                  badgeType === "promo"
                    ? "border-white/70 bg-gradient-to-br from-ice via-accent to-deep"
                    : badgeType === "new"
                      ? "border-[#F7E7C4]/80 bg-gradient-to-br from-[#F7E7C4] via-[#1C4D3C] to-[#092119]"
                      : "border-ice/75 bg-gradient-to-br from-white via-ice to-accent"
                }`}
              >
                <span className="h-1.5 w-1.5 -translate-x-0.5 -translate-y-0.5 rounded-full bg-white/85" />
              </span>
              {/* Pinned paper slip */}
              <span
                className={`-mt-1.5 inline-block whitespace-nowrap rounded-[2px] border px-2.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.09em] shadow-md sm:text-[10px] ${
                  badgeType === "promo"
                    ? "border-ice/40 bg-accent text-white"
                    : badgeType === "new"
                      ? "border-[#A27A41]/65 bg-[#1C4D3C] text-[#F7E7C4]"
                      : "border-ice/45 bg-midnight text-ice"
                }`}
              >
                {badgeLabel}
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
                : "border border-hairline bg-paper-alt shadow-[0_14px_26px_-10px_rgba(9,33,25,0.22)]"
            } ${compactMobile ? "aspect-[4/4] sm:aspect-[4/5]" : "aspect-[4/5]"}`}
          >
            {hasAutoPreview ? (
              <>
                <Image
                  src={primaryImage}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="pointer-events-none scale-110 object-cover opacity-35 blur-lg"
                />
                <div className="relative h-full w-full p-2.5 sm:p-3">
                  <div className="relative h-full w-full overflow-hidden rounded-[8px] shadow-[0_10px_24px_-8px_rgba(9,33,25,0.38)]">
                    <Image
                      src={primaryImage}
                      alt={product.nama}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-contain transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
              </>
            ) : (
              <Image
                src={primaryImage}
                alt={product.media[0]?.alt || product.nama}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.03]"
              />
            )}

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
                  ? "linear-gradient(135deg, rgba(231,220,204,0.32) 0%, rgba(28,77,60,0.88) 52%, #1C4D3C 54%)"
                  : "linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(221,210,193,0.95) 52%, #F7F3EC 54%)",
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
                {getStyleLabel(style, catalogStyles)}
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
            <button
              type="button"
              onClick={(e) => onSelect(product, layoutId, e.currentTarget)}
              className="text-left transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
            >
              {product.nama}
            </button>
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
            {hasAnyDiscount ? (
              <span
                className={`line-through ${
                  compactMobile ? "text-[10px] sm:text-xs" : "text-xs"
                } ${isDark ? "text-white/45" : "text-ink-muted"}`}
              >
                {formatRupiah(crossedOutPrice)}
              </span>
            ) : null}
            {couponResult.eligible && appliedCoupon ? (
              <span className="rounded-[2px] border border-accent/40 bg-accent/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-accent">
                {appliedCoupon.code}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Conversion Actions: Pesan + Demo (Direct) -> Lihat Detail (Modal) */}
      <div className={compactMobile ? "mt-3 space-y-2 sm:mt-4 sm:space-y-2.5" : "mt-4 space-y-2.5"}>
        <div
          className={`grid grid-cols-2 ${
            compactMobile ? "gap-1.5 sm:gap-2" : "gap-2"
          }`}
        >
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (couponResult.eligible && appliedCoupon) {
                markCouponUsedInBrowser(appliedCoupon.code);
              }
              trackAmertaEvent("cta_whatsapp", {
                source: `catalog_card_${layoutScope}`,
                product_id: product.id,
                product_name: product.nama,
              });
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full font-sans font-semibold transition-all active:scale-[0.97] ${
              compactMobile
                ? "min-h-[36px] px-2.5 text-[11px] sm:min-h-[40px] sm:px-4 sm:text-xs"
                : "min-h-[40px] px-4 text-xs"
            } ${
              isDark
                ? "bg-accent text-white hover:bg-ice hover:text-midnight"
                : "bg-deep text-white hover:bg-accent"
            }`}
          >
            <MessageCircle
              className={compactMobile ? "h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" : "h-3.5 w-3.5 shrink-0"}
              aria-hidden="true"
            />
            <span>Pesan</span>
          </a>

          <a
            href={demoHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackAmertaEvent("view_demo", {
                product_id: product.id,
                product_name: product.nama,
              })
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-full border font-mono font-medium uppercase tracking-[0.06em] transition-all active:scale-[0.97] ${
              compactMobile
                ? "min-h-[36px] px-2.5 text-[10px] sm:min-h-[40px] sm:px-4 sm:text-[11px]"
                : "min-h-[40px] px-4 text-[11px]"
            } ${
              isDark
                ? "border-ice/35 bg-white/[0.06] text-ice hover:bg-white hover:text-midnight"
                : "border-deep/25 bg-white text-deep hover:border-deep hover:bg-paper-alt"
            }`}
          >
            <span>Demo</span>
            <ExternalLink
              className={compactMobile ? "h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" : "h-3.5 w-3.5 shrink-0"}
              aria-hidden="true"
            />
          </a>
        </div>

        <button
          type="button"
          onClick={(e) => onSelect(product, layoutId, e.currentTarget)}
          className={`flex w-full items-center justify-between border-t font-mono font-medium uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            compactMobile
              ? "min-h-[32px] pt-2 text-[9.5px] sm:min-h-[38px] sm:pt-2.5 sm:text-[11px]"
              : "min-h-[38px] pt-2.5 text-[11px]"
          } ${
            isDark
              ? "border-ice/20 text-white/85 hover:border-ice hover:text-ice"
              : "border-hairline text-ink-muted hover:border-accent hover:text-midnight"
          }`}
        >
          <span>Lihat Detail</span>
          <ArrowUpRight
            className={`transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:-translate-y-0.5 ${
              compactMobile ? "h-3 w-3 sm:h-3.5 sm:w-3.5" : "h-3.5 w-3.5"
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}
