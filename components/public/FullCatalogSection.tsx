"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  MessageCircle,
  RotateCcw,
  SlidersHorizontal,
  TicketPercent,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { claimPromoCouponAction } from "@/app/(public)/catalog/promo-actions";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  computeAutoCatalogBadges,
  filterAndSortProducts,
  getPackageTierLabel,
  getStyleLabel,
} from "@/lib/catalog-logic";
import {
  formatCouponBenefit,
  formatCouponScope,
  isCouponUsedInBrowser,
} from "@/lib/promo-coupon";
import {
  PRODUCT_STYLES,
  type PriceSortOption,
  type Product,
  type ProductStyle,
  type ProductStyleItem,
  type PromoCoupon,
  type SiteSettings,
} from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { CatalogArcShowcase } from "./CatalogArcShowcase";
import { CatalogCard } from "./CatalogCard";
import { GuestSystemCatalogDemos } from "./GuestSystemCatalogDemos";
import { ProductDetailModal } from "./ProductDetailModal";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface FullCatalogSectionProps {
  products: Product[];
  catalogStyles?: ProductStyleItem[];
  settings: SiteSettings;
  referenceTime: string;
  isStandalonePage?: boolean;
  initialStyles?: ProductStyle[];
  initialCategory?: "invitations" | "guestbook";
}

const PACKAGE_TIERS = ["Elve Classic", "Elve Premium", "Elve Custom"] as const;

const PRICE_OPTIONS: { value: PriceSortOption; label: string }[] = [
  { value: "popular", label: "Unggulan & Terbaru" },
  { value: "newest", label: "Waktu Terbit Terbaru" },
  { value: "asc", label: "Harga: Termurah → Termahal" },
  { value: "desc", label: "Harga: Termahal → Termurah" },
];

/**
 * 12 cards per page = LCM(2, 3):
 * - 6 balanced rows on 2-column mobile/tablet
 * - 4 balanced rows on 3-column desktop (zero orphan row)
 */
const ITEMS_PER_PAGE = 12;

export function FullCatalogSection({
  products,
  catalogStyles,
  settings,
  referenceTime,
  isStandalonePage = false,
  initialStyles = [],
  initialCategory = "invitations",
}: FullCatalogSectionProps) {
  const availableStyles = useMemo(
    () =>
      catalogStyles && catalogStyles.length > 0
        ? catalogStyles
        : PRODUCT_STYLES,
    [catalogStyles]
  );
  const [catalogCategory, setCatalogCategory] = useState<
    "invitations" | "guestbook"
  >(initialCategory);
  const [viewMode, setViewMode] = useState<"showcase" | "classic">(() =>
    initialStyles.length > 0 ? "classic" : "showcase"
  );
  const [selectedStyles, setSelectedStyles] =
    useState<ProductStyle[]>(initialStyles);
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [priceSort, setPriceSort] = useState<PriceSortOption>("popular");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllItems, setShowAllItems] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedModal, setSelectedModal] = useState<{
    product: Product;
    layoutId: string;
  } | null>(null);
  const [promoInput, setPromoInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<PromoCoupon | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [claimingPromo, setClaimingPromo] = useState(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const { setLocked, scrollToId } = useSmoothScroll();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    try {
      const savedCode = window.sessionStorage.getItem("elve_claimed_promo_code");
      if (!savedCode) return;
      void claimPromoCouponAction(savedCode).then((res) => {
        if (res.valid) {
          setAppliedCoupon(res.coupon);
          setPromoInput(res.coupon.code);
        } else {
          window.sessionStorage.removeItem("elve_claimed_promo_code");
        }
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleClaimPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setPromoError("Masukkan kode promo terlebih dahulu.");
      return;
    }
    if (isCouponUsedInBrowser(cleaned)) {
      setAppliedCoupon(null);
      setPromoError(
        `Kupon "${cleaned}" sudah pernah digunakan di perangkat ini. 1 klien hanya dapat memakai 1 kupon.`
      );
      return;
    }
    setClaimingPromo(true);
    setPromoError(null);
    try {
      const res = await claimPromoCouponAction(cleaned);
      if (res.valid) {
        setAppliedCoupon(res.coupon);
        setPromoInput(res.coupon.code);
        try {
          window.sessionStorage.setItem(
            "elve_claimed_promo_code",
            res.coupon.code
          );
        } catch {
          // ignore storage errors
        }
      } else {
        setAppliedCoupon(null);
        setPromoError(res.message);
      }
    } catch {
      setPromoError("Gagal memeriksa kode promo. Coba lagi sebentar.");
    } finally {
      setClaimingPromo(false);
    }
  };

  const handleClearPromo = () => {
    setAppliedCoupon(null);
    setPromoInput("");
    setPromoError(null);
    try {
      window.sessionStorage.removeItem("elve_claimed_promo_code");
    } catch {
      // ignore storage errors
    }
  };

  const top10PopularProducts = useMemo(() => {
    return filterAndSortProducts(
      products,
      { styles: [], priceSort: "popular" },
      referenceTime
    ).slice(0, 10);
  }, [products, referenceTime]);

  const activeFilterCount =
    selectedStyles.length +
    selectedPackages.length +
    (priceSort !== "popular" ? 1 : 0);

  const filteredProducts = useMemo(() => {
    const base = filterAndSortProducts(
      products,
      {
        styles: selectedStyles,
        priceSort,
      },
      referenceTime
    );
    if (selectedPackages.length === 0) return base;
    return base.filter((p) =>
      selectedPackages.includes(getPackageTierLabel(p.gaya))
    );
  }, [products, selectedStyles, selectedPackages, priceSort, referenceTime]);

  const autoBadges = useMemo(
    () => computeAutoCatalogBadges(products, referenceTime),
    [products, referenceTime]
  );

  const totalPages = showAllItems
    ? 1
    : Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    if (showAllItems) return filteredProducts;
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, safePage, showAllItems]);

  const handlePageChange = (page: number) => {
    const next = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(next);
    scrollToId("full-catalog");
  };

  const togglePackage = (pkg: string) => {
    setCurrentPage(1);
    setSelectedPackages((prev) =>
      prev.includes(pkg) ? prev.filter((p) => p !== pkg) : [...prev, pkg]
    );
  };

  const toggleStyle = (style: ProductStyle) => {
    setCurrentPage(1);
    setSelectedStyles((prev) => {
      const next = prev.includes(style)
        ? prev.filter((s) => s !== style)
        : [...prev, style];
      trackAmertaEvent("catalog_filter", {
        styles: next.join(","),
        price_sort: priceSort,
      });
      return next;
    });
  };

  const handlePriceSortChange = (nextSort: PriceSortOption) => {
    setCurrentPage(1);
    setPriceSort(nextSort);
    trackAmertaEvent("catalog_filter", {
      styles: selectedStyles.join(","),
      price_sort: nextSort,
    });
  };

  const resetFilters = () => {
    setCurrentPage(1);
    setSelectedStyles([]);
    setSelectedPackages([]);
    setPriceSort("popular");
  };

  const hasActiveFilters =
    selectedStyles.length > 0 ||
    selectedPackages.length > 0 ||
    priceSort !== "popular";
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Tim Elve, saya ingin berkonsultasi mengenai pembuatan desain undangan eksklusif paket *Elve Custom* (mulai *Rp350rb*). Mohon informasi lebih lanjut. Terima kasih."
  );

  const openModal = (
    product: Product,
    layoutId: string,
    triggerEl: HTMLElement | null
  ) => {
    lastTriggerRef.current = triggerEl;
    trackAmertaEvent("see_detail", {
      source: isStandalonePage ? "product_page" : "full_catalog",
      product_id: product.id,
      product_name: product.nama,
    });
    setSelectedModal({ product, layoutId });
  };

  const closeModal = () => {
    setSelectedModal(null);
    window.setTimeout(
      () => lastTriggerRef.current?.focus({ preventScroll: true }),
      50
    );
  };

  const filterDragStartRef = useRef<{ y: number; time: number } | null>(null);
  const filterSheetY = useMotionValue(0);

  const openMobileSheet = () => {
    setSheetOpen(true);
  };

  const closeMobileSheet = () => {
    setSheetOpen(false);
  };

  useEffect(() => {
    if (sheetOpen) {
      filterSheetY.set(0);
      setLocked(true);
      return () => {
        setLocked(false);
      };
    }
    setLocked(false);
  }, [sheetOpen, setLocked, filterSheetY]);

  const handleFilterDragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    filterDragStartRef.current = { y: e.clientY, time: performance.now() };
  };

  const handleFilterDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!filterDragStartRef.current) return;
    const dy = Math.max(0, e.clientY - filterDragStartRef.current.y);
    filterSheetY.set(dy);
  };

  const handleFilterDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!filterDragStartRef.current) return;
    const dy = Math.max(0, e.clientY - filterDragStartRef.current.y);
    const dt = Math.max(1, performance.now() - filterDragStartRef.current.time);
    const velocity = dy / dt;
    filterDragStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (dy > 90 || (dy > 35 && velocity > 0.42)) {
      animate(filterSheetY, window.innerHeight, {
        duration: 0.28,
        ease: [0.22, 1, 0.36, 1],
        onComplete: () => {
          closeMobileSheet();
        },
      });
    } else {
      animate(filterSheetY, 0, {
        type: "spring",
        stiffness: 340,
        damping: 30,
      });
    }
  };

  const handleOpenClassicView = (style?: ProductStyle) => {
    if (style) {
      setSelectedStyles([style]);
      setCurrentPage(1);
    }
    setViewMode("classic");
    scrollToId("full-catalog");
  };

  const handleOpenShowcaseView = () => {
    setViewMode("showcase");
    scrollToId("full-catalog");
  };

  return (
    <section
      id="full-catalog"
      data-header-theme="light"
      className={`overflow-x-clip bg-paper text-midnight ${
        isStandalonePage
          ? catalogCategory === "invitations" && viewMode === "showcase"
            ? "pt-24 pb-16 sm:pt-28 sm:pb-20"
            : "pt-28 pb-20 sm:pt-32 sm:pb-24"
          : "py-[var(--section-pad-y)]"
      }`}
    >
      <div className="amerta-container">
        {/* Top Catalog Category Switcher: only shown in full catalog view or guestbook tab */}
        {(catalogCategory === "guestbook" || viewMode === "classic") && (
          <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex rounded-full border border-hairline bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setCatalogCategory("invitations")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  catalogCategory === "invitations"
                    ? "bg-deep text-white"
                    : "text-ink-muted hover:text-midnight"
                }`}
              >
                Desain Undangan
              </button>
              <button
                type="button"
                onClick={() => setCatalogCategory("guestbook")}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  catalogCategory === "guestbook"
                    ? "bg-deep text-white"
                    : "text-ink-muted hover:text-midnight"
                }`}
              >
                QR Tamu &amp; Dashboard Pro
              </button>
            </div>
          </div>
        )}

        {catalogCategory === "guestbook" ? (
          <GuestSystemCatalogDemos settings={settings} />
        ) : (
        <>
        <AnimatePresence mode="wait">
          {viewMode === "showcase" ? (
            <motion.div
              key="view-showcase"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <CatalogArcShowcase
                products={top10PopularProducts}
                totalCatalogCount={products.length}
                referenceTime={referenceTime}
                onSelectProduct={openModal}
                onOpenClassicView={handleOpenClassicView}
              />
            </motion.div>
          ) : (
            <motion.div
              key="view-classic"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Top Hairline Header */}
              <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-7 md:flex-row md:items-end">
                <div>
                  <span className="micro-label text-accent">
                    KOLEKSI LENGKAP
                  </span>
                  <h1 className="mt-3 text-editorial-display text-midnight">
                    Temukan{" "}
                    <span className="font-serif italic text-deep">gaya</span>{" "}
                    pernikahanmu.
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleOpenShowcaseView}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-deep/30 bg-white px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-deep transition hover:border-deep hover:bg-deep hover:text-white"
                  >
                    <Flame className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Top 10 Populer</span>
                  </button>

                  <div className="flex items-baseline gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted tabular-nums">
                    <span>MENAMPILKAN</span>
                    <strong className="text-lg font-normal text-midnight">
                      {String(filteredProducts.length).padStart(2, "0")}
                    </strong>
                    <span>/ {String(products.length).padStart(2, "0")} DESAIN</span>
                  </div>
                </div>
              </div>

              {/* Mobile Filter Trigger + Active Filter Chips */}
              <div className="mt-6 space-y-3 md:hidden">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openMobileSheet}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-deep/30 bg-white px-4 py-2 font-mono text-xs font-medium uppercase tracking-wider text-deep active:scale-95"
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5 text-accent"
                      aria-hidden="true"
                    />
                    <span>Filter</span>
                    {activeFilterCount > 0 ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] text-white">
                        {activeFilterCount}
                      </span>
                    ) : null}
                  </button>

                  {selectedPackages.length > 0 || selectedStyles.length > 0 ? (
                    <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto py-1">
                      {selectedPackages.map((pkg) => (
                        <button
                          key={pkg}
                          type="button"
                          onClick={() => togglePackage(pkg)}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-deep bg-deep px-3.5 py-1.5 text-xs font-medium text-white"
                        >
                          <span>{pkg}</span>
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ))}
                      {selectedStyles.map((style) => (
                        <button
                          key={style}
                          type="button"
                          onClick={() => toggleStyle(style)}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-accent bg-accent px-3.5 py-1.5 text-xs font-medium text-white"
                        >
                          <span>{getStyleLabel(style, availableStyles)}</span>
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>

          {hasActiveFilters ? (
            <div className="flex items-center justify-between border-b border-hairline pb-3 text-xs">
              <span className="font-mono text-ink-muted uppercase">
                {PRICE_OPTIONS.find((o) => o.value === priceSort)?.label}
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-mono text-xs uppercase text-accent"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Asymmetric Body: 260px Sticky Filter Sidebar (Desktop) | Catalog Grid */}
        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr] lg:gap-12">
          {/* Desktop Sticky Sidebar Filter */}
          <aside className="hidden md:block">
            <div className="sticky top-28 space-y-7">
              {/* Price Sort */}
              <div>
                <p className="micro-label text-ink-muted mb-3">
                  Urutan Harga
                </p>
                <div className="space-y-1.5 border-t border-hairline pt-3">
                  {PRICE_OPTIONS.map((opt) => {
                    const active = priceSort === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handlePriceSortChange(opt.value)}
                        className={`flex min-h-[38px] w-full items-center justify-between border-b border-hairline/60 py-2 text-left text-sm transition-colors ${
                          active
                            ? "font-semibold text-deep"
                            : "text-ink-muted hover:text-midnight"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`h-2 w-2 rounded-[2px] ${
                            active ? "bg-accent" : "bg-transparent"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-select Paket */}
              <div>
                <p className="micro-label text-ink-muted mb-3">
                  Paket Undangan
                </p>
                <div className="flex flex-wrap gap-2 border-t border-hairline pt-3">
                  {PACKAGE_TIERS.map((pkg) => {
                    const active = selectedPackages.includes(pkg);
                    return (
                      <button
                        key={pkg}
                        type="button"
                        onClick={() => togglePackage(pkg)}
                        aria-pressed={active}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                          active
                            ? "border-accent bg-accent text-white"
                            : "border-hairline bg-white text-midnight hover:border-deep/40"
                        }`}
                      >
                        {active ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        {pkg}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-select Style */}
              <div>
                <p className="micro-label text-ink-muted mb-3">
                  Gaya Desain (Multi-Select)
                </p>
                <div className="flex flex-wrap gap-2 border-t border-hairline pt-3">
                  {availableStyles.map((style) => {
                    const active = selectedStyles.includes(style.value);
                    return (
                      <button
                        key={style.value}
                        type="button"
                        onClick={() => toggleStyle(style.value)}
                        aria-pressed={active}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                          active
                            ? "border-accent bg-accent text-white"
                            : "border-hairline bg-white text-midnight hover:border-deep/40"
                        }`}
                      >
                        {active ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : null}
                        <span>
                          {style.group
                            ? `${style.group}: ${style.label}`
                            : style.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Filter Chips & Reset */}
              {hasActiveFilters ? (
                <div className="border-t border-hairline pt-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {selectedPackages.map((pkg) => (
                      <button
                        key={pkg}
                        type="button"
                        onClick={() => togglePackage(pkg)}
                        className="tag-pill inline-flex items-center gap-1 rounded-full bg-deep/10 px-2.5 py-1 text-deep hover:bg-deep hover:text-white transition-colors"
                      >
                        <span>{pkg}</span>
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                    {selectedStyles.map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => toggleStyle(style)}
                        className="tag-pill inline-flex items-center gap-1 rounded-full bg-ice/70 px-2.5 py-1 text-deep hover:bg-ice"
                      >
                        <span>{getStyleLabel(style, availableStyles)}</span>
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex min-h-[38px] items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-accent hover:text-deep"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Semua Filter</span>
                  </button>
                </div>
              ) : null}
            </div>
          </aside>

          {/* Main Grid / Empty State */}
          <div>
            {/* Claim Promo Bar */}
            <div className="mb-7 rounded-[14px] border border-hairline bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-accent">
                    <TicketPercent className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                      Klaim Kupon Promo
                    </p>
                    <p className="text-xs text-ink-muted">
                      Punya kode dari Instagram kami? Masukkan di sini untuk
                      potongan otomatis.
                    </p>
                  </div>
                </div>

                {appliedCoupon ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-midnight px-3.5 py-1.5 font-mono text-xs font-semibold tracking-wider text-ice">
                      <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>{appliedCoupon.code}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearPromo}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-hairline px-3 text-xs font-medium text-ink-muted transition-colors hover:border-deep hover:text-midnight"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleClaimPromo}
                    className="flex w-full gap-2 sm:w-auto"
                  >
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => {
                        setPromoInput(
                          e.target.value.toUpperCase().replace(/\s+/g, "")
                        );
                        if (promoError) setPromoError(null);
                      }}
                      placeholder="Masukkan kode promo"
                      aria-label="Kode promo"
                      className="min-h-[40px] w-full rounded-full border border-hairline bg-paper px-4 font-mono text-xs uppercase tracking-wider text-midnight outline-none transition-colors placeholder:normal-case placeholder:tracking-normal focus:border-accent sm:w-48"
                    />
                    <button
                      type="submit"
                      disabled={claimingPromo}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-deep px-5 font-sans text-xs font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
                    >
                      {claimingPromo ? "Cek..." : "Klaim"}
                    </button>
                  </form>
                )}
              </div>

              {appliedCoupon ? (
                <p className="mt-3 border-t border-hairline pt-2.5 text-xs text-deep">
                  <strong>{formatCouponBenefit(appliedCoupon)}</strong> aktif —{" "}
                  {formatCouponScope(appliedCoupon, availableStyles)}.{" "}
                  <span className="text-ink-muted">
                    Harga katalog yang sesuai otomatis dipotong 1x (tidak double).
                  </span>
                </p>
              ) : null}

              {promoError ? (
                <p className="mt-2.5 text-xs font-medium text-red-700">
                  {promoError}
                </p>
              ) : null}
            </div>

            {filteredProducts.length > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
                  {paginatedProducts.map((product, idx) => {
                    const autoBadge = autoBadges.get(product.id);
                    return (
                      <CatalogCard
                        key={product.id}
                        index={idx}
                        product={product}
                        settings={settings}
                        catalogStyles={availableStyles}
                        appliedCoupon={appliedCoupon}
                        surface="light"
                        referenceTime={referenceTime}
                        badgeOverride={autoBadge?.kind ?? null}
                        badgeLabelOverride={autoBadge?.label}
                        layoutScope={isStandalonePage ? "product-page" : "full"}
                        compactMobile
                        onSelect={openModal}
                      />
                    );
                  })}
                </div>

                {filteredProducts.length > ITEMS_PER_PAGE ? (
                  <nav
                    aria-label="Navigasi halaman katalog"
                    className="mt-10 flex flex-col gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between"
                  >
                    {!showAllItems && totalPages > 1 ? (
                      <div className="flex flex-1 items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage - 1)}
                          disabled={safePage <= 1}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-white px-4 py-2 font-mono text-xs uppercase tracking-wider text-midnight transition-colors hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-40"
                        >
                          <ChevronLeft
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span className="hidden sm:inline">Prev</span>
                        </button>

                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {Array.from(
                            { length: totalPages },
                            (_, i) => i + 1
                          ).map((page) => {
                            const active = page === safePage;
                            return (
                              <button
                                key={page}
                                type="button"
                                onClick={() => handlePageChange(page)}
                                aria-current={active ? "page" : undefined}
                                className={`flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs transition-colors ${
                                  active
                                    ? "bg-deep font-semibold text-white"
                                    : "border border-hairline bg-white text-midnight hover:border-accent hover:text-accent"
                                }`}
                              >
                                {page}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage + 1)}
                          disabled={safePage >= totalPages}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-hairline bg-white px-4 py-2 font-mono text-xs uppercase tracking-wider text-midnight transition-colors hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-40"
                        >
                          <span className="hidden sm:inline">Next</span>
                          <ChevronRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    ) : (
                      <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                        Menampilkan seluruh {filteredProducts.length} desain
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowAllItems((prev) => !prev);
                        setCurrentPage(1);
                        scrollToId("full-catalog");
                      }}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full border border-deep/30 bg-white px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-wider text-deep transition-colors hover:border-deep hover:bg-deep hover:text-white"
                    >
                      {showAllItems
                        ? `Bagi Per Halaman (${ITEMS_PER_PAGE})`
                        : `Tampilkan Semua (${filteredProducts.length})`}
                    </button>
                  </nav>
                ) : null}
              </>
            ) : (
              <div className="border-y border-hairline py-16 text-center">
                <p className="micro-label text-accent">0 HASIL</p>
                <p className="mt-3 text-editorial-title text-midnight">
                  Belum ada desain yang cocok
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
                  Reset kombinasi filter atau konsultasikan desain custom eksklusif bersama tim By Elve.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-deep/30 bg-white px-6 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-deep transition-colors hover:border-deep hover:bg-deep hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Filter</span>
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackAmertaEvent("cta_whatsapp", {
                        source: "catalog_empty_custom",
                      })
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Pesan Desain Custom</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
            </motion.div>
          )}
        </AnimatePresence>
        </>
        )}
      </div>

      {/* Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {sheetOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={closeMobileSheet}
            className="fixed inset-0 z-50 flex items-end overflow-hidden overscroll-none bg-midnight/75 md:hidden"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter katalog mobile"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full"
            >
              <motion.div
                data-lenis-prevent
                style={{ y: filterSheetY }}
                className="max-h-[85dvh] w-full overflow-y-auto overscroll-contain rounded-t-[24px] border-t border-hairline bg-paper px-5 pt-1 pb-7 shadow-2xl will-change-transform"
              >
                {/* Drag-to-close handle bar */}
                <div
                  role="button"
                  tabIndex={-1}
                  aria-label="Tarik ke bawah untuk menutup filter"
                  onPointerDown={handleFilterDragDown}
                  onPointerMove={handleFilterDragMove}
                  onPointerUp={handleFilterDragEnd}
                  onPointerCancel={handleFilterDragEnd}
                  className="flex cursor-grab touch-none items-center justify-center pt-3 pb-4 active:cursor-grabbing"
                >
                  <div className="h-1.5 w-12 rounded-full bg-sage/45 transition-colors active:bg-deep/60" />
                </div>
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <h3 className="text-xl font-normal tracking-tight text-midnight">
                  Filter &amp; Urutan
                </h3>
                <button
                  type="button"
                  onClick={closeMobileSheet}
                  aria-label="Tutup filter"
                  className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-hairline bg-white text-midnight"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-5 space-y-5">
                <div>
                  <p className="micro-label text-accent">
                    Urutkan Harga
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2">
                    {PRICE_OPTIONS.map((opt) => {
                      const active = priceSort === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handlePriceSortChange(opt.value)}
                          className={`flex min-h-[44px] items-center justify-between rounded-[2px] border px-4 py-2.5 text-sm ${
                            active
                              ? "border-accent bg-ice/35 text-deep font-semibold"
                              : "border-hairline bg-white text-midnight"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active ? (
                            <Check
                              className="h-4 w-4 text-accent"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="micro-label text-accent">
                    Paket Undangan
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {PACKAGE_TIERS.map((pkg) => {
                      const active = selectedPackages.includes(pkg);
                      return (
                        <button
                          key={pkg}
                          type="button"
                          onClick={() => togglePackage(pkg)}
                          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium ${
                            active
                              ? "border-deep bg-deep text-white"
                              : "border-hairline bg-white text-midnight"
                          }`}
                        >
                          {active ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : null}
                          <span>{pkg}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="micro-label text-accent">
                    Gaya Desain (Pilih Banyak)
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {availableStyles.map((style) => {
                      const active = selectedStyles.includes(style.value);
                      return (
                        <button
                          key={style.value}
                          type="button"
                          onClick={() => toggleStyle(style.value)}
                          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium ${
                            active
                              ? "border-accent bg-accent text-white"
                              : "border-hairline bg-white text-midnight"
                          }`}
                        >
                          {active ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : null}
                          <span>
                            {style.group
                              ? `${style.group}: ${style.label}`
                              : style.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-7 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    closeMobileSheet();
                  }}
                  className="min-h-[48px] flex-1 rounded-[2px] border border-midnight/25 bg-white font-mono text-xs uppercase tracking-wider text-midnight"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={closeMobileSheet}
                  className="min-h-[48px] flex-1 rounded-full bg-accent text-sm font-semibold text-white"
                >
                  Terapkan ({filteredProducts.length})
                </button>
              </div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <ProductDetailModal
        product={selectedModal?.product ?? null}
        layoutId={selectedModal?.layoutId ?? null}
        settings={settings}
        referenceTime={referenceTime}
        appliedCoupon={appliedCoupon}
        onClose={closeModal}
      />
    </section>
  );
}
