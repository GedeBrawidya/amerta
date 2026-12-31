"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Check,
  ExternalLink,
  MessageCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { claimPromoCouponAction } from "@/app/(public)/catalog/promo-actions";
import { BRAND_NAME } from "@/lib/brand";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  getEffectivePrice,
  getStyleLabel,
  isProductPromoActive,
} from "@/lib/catalog-logic";
import { computeCouponDiscountedPrice } from "@/lib/promo-coupon";
import {
  getTemplatePreviewImage,
  isMissingProductImage,
} from "@/lib/template-previews";
import { ElveLogoPlaceholder } from "./ElveLogoPlaceholder";
import type {
  FeaturedProductEntry,
  Product,
  PromoCoupon,
  SiteSettings,
} from "@/lib/types";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatRupiahNumber,
  getProductWhatsAppUrl,
} from "@/lib/whatsapp";
import { CatalogCard } from "./CatalogCard";
import { ProductDetailModal } from "./ProductDetailModal";
import { useSmoothScroll } from "./SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

interface CatalogShowcaseSectionProps {
  items: FeaturedProductEntry[];
  hasActivePromo: boolean;
  settings: SiteSettings;
  referenceTime: string;
}

export function CatalogShowcaseSection({
  items,
  hasActivePromo,
  settings,
  referenceTime,
}: CatalogShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const mobileScrollerRef = useRef<HTMLDivElement | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileActiveIndex, setMobileActiveIndex] = useState(0);
  const [selected, setSelected] = useState<{
    product: Product;
    layoutId: string;
  } | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<PromoCoupon | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const { scrollToY } = useSmoothScroll();

  useEffect(() => {
    try {
      const savedCode = window.sessionStorage.getItem("elve_claimed_promo_code");
      if (!savedCode) return;
      void claimPromoCouponAction(savedCode).then((res) => {
        if (res.valid) {
          setAppliedCoupon(res.coupon);
        } else {
          window.sessionStorage.removeItem("elve_claimed_promo_code");
        }
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  useGSAP(
    () => {
      if (items.length <= 1) return;
      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          const section = sectionRef.current;
          const viewport = viewportRef.current;
          const track = trackRef.current;
          if (!section || !viewport || !track) return;

          const totalSlides = items.length;
          const holdDur = 0.55;
          const slideDur = 0.45;
          const segmentDur = holdDur + slideDur;
          const totalDur = totalSlides * holdDur + (totalSlides - 1) * slideDur;

          // Build stepped Hold + Slide timeline with crisp ~480px scroll per slide
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${totalSlides * 480}`,
              pin: true,
              scrub: 0.45,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const time = self.progress * totalDur;
                const idx = Math.min(
                  totalSlides - 1,
                  Math.max(0, Math.floor((time + slideDur * 0.5) / segmentDur))
                );
                setActiveIndex((curr) => (curr === idx ? curr : idx));
              },
            },
          });

          for (let i = 0; i < totalSlides; i++) {
            tl.to(track, {
              x: () => -i * viewport.getBoundingClientRect().width,
              duration: holdDur,
              ease: "none",
            });
            if (i < totalSlides - 1) {
              tl.to(track, {
                x: () => -(i + 1) * viewport.getBoundingClientRect().width,
                duration: slideDur,
                ease: "power3.inOut",
              });
            }
          }

          stRef.current = tl.scrollTrigger ?? null;
        }
      );

      return () => {
        stRef.current = null;
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [items.length] }
  );

  const handleJumpToSlide = (idx: number) => {
    const st = stRef.current;
    if (st && items.length > 1) {
      const holdDur = 0.55;
      const slideDur = 0.45;
      const segmentDur = holdDur + slideDur;
      const totalDur = items.length * holdDur + (items.length - 1) * slideDur;
      const targetTime = idx * segmentDur + holdDur * 0.45;
      const progress = Math.min(1, Math.max(0, targetTime / totalDur));
      const targetY = st.start + (st.end - st.start) * progress;
      scrollToY(targetY);
    } else {
      setActiveIndex(idx);
    }
  };

  const handleSelect = (
    product: Product,
    layoutId: string,
    triggerEl: HTMLElement | null
  ) => {
    lastTriggerRef.current = triggerEl;
    trackAmertaEvent("see_detail", {
      source: "featured_catalog",
      product_id: product.id,
      product_name: product.nama,
    });
    setSelected({ product, layoutId });
  };

  const handleClose = () => {
    setSelected(null);
    window.setTimeout(() => {
      lastTriggerRef.current?.focus({ preventScroll: true });
    }, 50);
  };

  const handleMobileScroll = () => {
    const el = mobileScrollerRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < el.children.length; i++) {
      const child = el.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    setMobileActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
  };

  const scrollMobileToSlide = (idx: number) => {
    const el = mobileScrollerRef.current;
    const child = el?.children[idx] as HTMLElement | undefined;
    if (!el || !child) return;
    const targetLeft =
      child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    setMobileActiveIndex(idx);
  };

  if (items.length === 0) return null;

  return (
    <section
      id="katalog-pilihan"
      ref={sectionRef}
      data-header-theme="dark"
      className="relative flex min-h-[100dvh] flex-col justify-center bg-deep py-16 text-white sm:py-20"
    >
      <div className="amerta-container">
        {/* Clean Editorial Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ice/20 pb-6">
          <div>
            <span className="micro-label text-ice/80">
              {hasActivePromo ? "PILIHAN TERBAIK & PROMO" : "KATALOG TERLARIS"}
            </span>
            <h2 className="mt-2.5 text-editorial-display text-white">
              Katalog{" "}
              <span className="font-serif italic text-ice">Pilihan</span>{" "}
              {BRAND_NAME}
            </h2>
          </div>

          {/* Desktop Slide Index Indicator (synced with scroll position) */}
          <div className="hidden md:flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-ice tabular-nums">
            {items.map((entry, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={entry.product.id}
                  type="button"
                  onClick={() => handleJumpToSlide(idx)}
                  aria-label={`Tampilkan desain ${idx + 1}: ${entry.product.nama}`}
                  className={`flex h-9 min-w-[38px] items-center justify-center rounded-[2px] border px-2 transition-colors ${
                    active
                      ? "border-ice bg-ice text-midnight font-semibold"
                      : "border-ice/25 bg-midnight/30 text-ice/75 hover:border-ice/60"
                  }`}
                >
                  {String(idx + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>
        </div>

        {/* DESKTOP (>= 768px): Horizontal Sliding Track (Mockup + Text move left together on scroll) */}
        <div ref={viewportRef} className="mt-6 hidden overflow-hidden md:block">
          <div ref={trackRef} className="flex will-change-transform">
            {items.map((entry, idx) => {
              const product = entry.product;
              const promoActive = isProductPromoActive(product, referenceTime);
              const baseEffectivePrice = getEffectivePrice(
                product,
                referenceTime
              );
              const couponResult = computeCouponDiscountedPrice(
                baseEffectivePrice,
                product,
                appliedCoupon
              );
              const effectivePrice = couponResult.eligible
                ? couponResult.finalPrice
                : baseEffectivePrice;
              const fallbackPrimary =
                product.media.find((m) => m.type === "image")?.url ?? "";
              const fallbackSecondary =
                product.media.filter((m) => m.type === "image")[1]?.url ??
                fallbackPrimary;
              const primaryImage = getTemplatePreviewImage(
                product.slug,
                "mobile",
                fallbackPrimary
              );
              const secondaryImage = getTemplatePreviewImage(
                product.slug,
                "desktop",
                fallbackSecondary
              );
              const primaryMissing = isMissingProductImage(primaryImage);
              const secondaryMissing = isMissingProductImage(secondaryImage);
              const waUrl =
                couponResult.eligible && appliedCoupon
                  ? buildWhatsAppUrl(
                      settings.whatsapp_number,
                      `Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *${product.nama}* dengan kode promo *${appliedCoupon.code}* (harga setelah promo: *Rp${formatRupiahNumber(effectivePrice)}*, normal Rp${formatRupiahNumber(baseEffectivePrice)}). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
                    )
                  : getProductWhatsAppUrl(settings, product, referenceTime);

              return (
                <div
                  key={product.id}
                  className="grid w-full shrink-0 grid-cols-12 items-center gap-10 overflow-hidden px-2 pt-6 pb-2 lg:gap-14"
                >
                  {/* Left: Laptop + Overlapping Phone Mockup Frame */}
                  <div className="relative col-span-7 pb-6 pr-6 lg:pr-12">
                    {/* Pinned Badge at Top of Mockup */}
                    <div className="pointer-events-none absolute -top-4 left-6 z-30 flex flex-col items-center -rotate-2">
                      <span
                        className={`relative z-20 flex h-4 w-4 items-center justify-center rounded-full border shadow-[0_3px_6px_rgba(0,0,0,0.45)] ${
                          entry.badgeType === "promo"
                            ? "border-white/70 bg-gradient-to-br from-ice via-accent to-deep"
                            : "border-ice/75 bg-gradient-to-br from-white via-ice to-accent"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 -translate-x-0.5 -translate-y-0.5 rounded-full bg-white/85" />
                      </span>
                      <span
                        className={`-mt-1.5 inline-block rounded-[2px] border px-3 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] shadow-md ${
                          entry.badgeType === "promo"
                            ? "border-ice/40 bg-accent text-white"
                            : "border-ice/45 bg-midnight text-ice"
                        }`}
                      >
                        {entry.badgeType === "promo"
                          ? product.label_promo || "Promo"
                          : "Best Seller"}
                      </span>
                    </div>

                    {/* Laptop Frame */}
                    <div className="relative z-10 w-[90%] max-w-[600px]">
                      <div className="rounded-t-[10px] border border-ice/25 bg-midnight p-2.5 shadow-[0_24px_50px_-14px_rgba(6,12,17,0.75)]">
                        <div className="mb-2 flex items-center gap-1.5 px-1">
                          <span className="h-2 w-2 rounded-full bg-ice/35" />
                          <span className="h-2 w-2 rounded-full bg-ice/25" />
                          <span className="h-2 w-2 rounded-full bg-ice/20" />
                        </div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-midnight">
                          {secondaryMissing ? (
                            <ElveLogoPlaceholder variant="dark" label="Preview segera hadir" />
                          ) : (
                            <Image
                              src={secondaryImage}
                              alt={`${product.nama} tampilan desktop`}
                              fill
                              sizes="(max-width: 1280px) 55vw, 600px"
                              className="object-cover"
                            />
                          )}
                        </div>
                      </div>
                      {/* Laptop Base */}
                      <div className="mx-auto h-3 w-[104%] -translate-x-[2%] rounded-b-[10px] border-t border-ice/25 bg-gradient-to-b from-ice/35 to-midnight/90 shadow-lg">
                        <div className="mx-auto h-1 w-16 rounded-b-full bg-midnight/60" />
                      </div>
                    </div>

                    {/* Overlapping Mobile Phone Frame (exact 390x844 ratio -> zero crop) */}
                    <div className="absolute right-0 bottom-0 z-20 w-[30%] max-w-[178px] rounded-[24px] border-[3px] border-ice/40 bg-midnight p-1.5 shadow-[0_26px_54px_rgba(6,12,17,0.82)]">
                      <div className="mx-auto mb-1.5 h-1.5 w-10 rounded-full bg-black/75" />
                      <div className="relative aspect-[390/844] w-full overflow-hidden rounded-[17px] bg-midnight">
                        {primaryMissing ? (
                          <ElveLogoPlaceholder variant="dark" compact />
                        ) : (
                          <Image
                            src={primaryImage}
                            alt={`${product.nama} tampilan mobile`}
                            fill
                            sizes="190px"
                            className="object-cover object-top"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Design Explanation, Features, Price, & Actions */}
                  <div className="col-span-5 space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ice/75">
                        {String(idx + 1).padStart(2, "0")} /{" "}
                        {String(items.length).padStart(2, "0")}
                      </span>
                      {product.gaya.map((style) => (
                        <span
                          key={style}
                          className="tag-pill border border-ice/30 bg-white/[0.06] px-2.5 py-0.5 text-ice"
                        >
                          {getStyleLabel(style)}
                        </span>
                      ))}
                    </div>

                    <h3 className="font-serif text-4xl font-medium tracking-tight text-white lg:text-5xl">
                      {product.nama}
                    </h3>

                    <div className="flex flex-wrap items-baseline gap-3 border-y border-ice/20 py-3 tabular-nums">
                      <span className="text-2xl font-semibold text-ice">
                        {formatRupiah(effectivePrice)}
                      </span>
                      {couponResult.eligible && appliedCoupon ? (
                        <>
                          <span className="text-sm text-white/45 line-through">
                            {formatRupiah(baseEffectivePrice)}
                          </span>
                          <span className="rounded-[2px] border border-ice/40 bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                            Kupon {appliedCoupon.code}
                          </span>
                        </>
                      ) : promoActive ? (
                        <span className="text-sm text-white/45 line-through">
                          {formatRupiah(product.harga)}
                        </span>
                      ) : null}
                    </div>

                    <p className="font-sans text-sm leading-relaxed text-ice/85 lg:text-[0.96rem]">
                      {product.deskripsi}
                    </p>

                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {product.fitur.slice(0, 4).map((feat, i) => (
                        <li
                          key={`${feat}-${i}`}
                          className="flex items-start gap-2 text-xs text-white/85"
                        >
                          <Check
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ice"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackAmertaEvent("cta_whatsapp", {
                            source: "featured_showcase",
                            product_id: product.id,
                            product_name: product.nama,
                          })
                        }
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ice hover:text-midnight"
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
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-[2px] border border-ice/35 bg-midnight/40 px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-ice transition-colors hover:bg-white hover:text-midnight"
                      >
                        <span>Demo</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* MOBILE (< 768px): Centered 1-Card Snap Carousel */}
        <div className="mt-8 md:hidden">
          <div
            ref={mobileScrollerRef}
            onScroll={handleMobileScroll}
            className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pt-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{
              paddingInline: "calc((100% - min(82vw, 320px)) / 2)",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {items.map((entry, idx) => (
              <div
                key={entry.product.id}
                className="w-[82vw] max-w-[320px] shrink-0 snap-center snap-always"
              >
                <CatalogCard
                  index={idx}
                  product={entry.product}
                  settings={settings}
                  surface="dark"
                  referenceTime={referenceTime}
                  appliedCoupon={appliedCoupon}
                  badgeOverride={entry.badgeType}
                  layoutScope="featured"
                  onSelect={handleSelect}
                />
              </div>
            ))}
          </div>

          {items.length > 1 ? (
            <div className="mt-2 flex items-center justify-center gap-2">
              {items.map((entry, idx) => {
                const isActive = idx === mobileActiveIndex;
                return (
                  <button
                    key={entry.product.id}
                    type="button"
                    aria-label={`Lihat desain ${idx + 1}: ${entry.product.nama}`}
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => scrollMobileToSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive ? "w-6 bg-ice" : "w-1.5 bg-ice/35"
                    }`}
                  />
                );
              })}
            </div>
          ) : null}

          <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ice/60">
            Geser ke samping · {mobileActiveIndex + 1} / {items.length} desain pilihan
          </p>
        </div>

        {/* Bottom Editorial Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-4 border-t border-ice/20 pt-6">
          <Link
            href="/catalog"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-7 py-3 text-sm font-semibold text-white transition-all hover:bg-ice hover:text-midnight active:scale-[0.98]"
          >
            <span>Lihat Semua Katalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ProductDetailModal
        product={selected?.product ?? null}
        layoutId={selected?.layoutId ?? null}
        settings={settings}
        referenceTime={referenceTime}
        appliedCoupon={appliedCoupon}
        onClose={handleClose}
      />
    </section>
  );
}
