import type {
  CatalogFilterState,
  FeaturedProductEntry,
  Product,
  ProductStyle,
} from "./types";

const STYLE_LABELS: Record<ProductStyle, string> = {
  luxury: "Luxury",
  clean: "Clean",
  jawa: "Style Jawa",
  bali: "Style Bali",
  custom: "Custom",
};

export function getStyleLabel(style: ProductStyle): string {
  return STYLE_LABELS[style] ?? style;
}

export function getPackageTierLabel(gaya: ProductStyle[]): string {
  if (gaya.includes("custom")) return "Amerta Custom";
  if (gaya.some((g) => g === "luxury" || g === "jawa" || g === "bali")) {
    return "Amerta Premium";
  }
  return "Amerta Classic";
}

/**
 * Checks whether a product's promo is currently active based on toggle, promo price, and optional schedule window.
 * Kept in Next.js server/shared code rather than SQL triggers for clean VPS portability.
 */
export function isProductPromoActive(
  product: Product,
  now?: Date | string | number
): boolean {
  if (!product.promo_aktif) return false;
  if (product.harga_promo === null || product.harga_promo <= 0) return false;
  if (product.harga_promo >= product.harga) return false;

  if (now !== undefined) {
    const refDate = now instanceof Date ? now : new Date(now);
    if (product.promo_mulai) {
      const start = new Date(product.promo_mulai);
      if (!Number.isNaN(start.getTime()) && refDate < start) {
        return false;
      }
    }

    if (product.promo_selesai) {
      const end = new Date(product.promo_selesai);
      if (!Number.isNaN(end.getTime()) && refDate > end) {
        return false;
      }
    }
  }

  return true;
}

export function getEffectivePrice(
  product: Product,
  now?: Date | string | number
): number {
  return isProductPromoActive(product, now) && product.harga_promo !== null
    ? product.harga_promo
    : product.harga;
}

function compareBestSellerPriority(a: Product, b: Product): number {
  if (a.override_best_seller !== b.override_best_seller) {
    return a.override_best_seller ? -1 : 1;
  }
  if (b.jumlah_terjual !== a.jumlah_terjual) {
    return b.jumlah_terjual - a.jumlah_terjual;
  }
  return a.urutan - b.urutan;
}

/**
 * PRD Section 6.3 & 16.4:
 * - If active promos exist: 2 Best Seller + 2 Promo (no duplicate products).
 * - If no active promo: 4 Best Sellers (highest jumlah_terjual / manual override).
 */
export function selectFeaturedCatalog(
  products: Product[],
  now?: Date | string | number
): { items: FeaturedProductEntry[]; hasActivePromo: boolean } {
  const published = products.filter((p) => p.status === "published");
  if (published.length === 0) {
    return { items: [], hasActivePromo: false };
  }

  const activePromos = published
    .filter((p) => isProductPromoActive(p, now))
    .sort((a, b) => {
      if (a.featured_promo !== b.featured_promo) {
        return a.featured_promo ? -1 : 1;
      }
      return compareBestSellerPriority(a, b);
    });

  const bestSellerPool = [...published].sort(compareBestSellerPriority);

  if (activePromos.length === 0) {
    return {
      hasActivePromo: false,
      items: bestSellerPool.slice(0, 4).map((product) => ({
        product,
        badgeType: "best-seller",
      })),
    };
  }

  const pickedPromos = activePromos.slice(0, 2);
  const pickedIds = new Set(pickedPromos.map((p) => p.id));

  const neededBestSellers = Math.max(0, 4 - pickedPromos.length);
  const pickedBestSellers = bestSellerPool
    .filter((p) => !pickedIds.has(p.id))
    .slice(0, neededBestSellers);

  // Present alternating or grouped cleanly: 2 Best Seller + 2 Promo
  const items: FeaturedProductEntry[] = [
    ...pickedBestSellers.map((product) => ({
      product,
      badgeType: "best-seller" as const,
    })),
    ...pickedPromos.map((product) => ({
      product,
      badgeType: "promo" as const,
    })),
  ];

  return {
    hasActivePromo: true,
    items,
  };
}

export function filterAndSortProducts(
  products: Product[],
  filters: CatalogFilterState,
  now?: Date | string | number
): Product[] {
  const published = products.filter((p) => p.status === "published");

  const byStyle =
    filters.styles.length === 0
      ? published
      : published.filter((p) =>
          p.gaya.some((style) => filters.styles.includes(style))
        );

  const sorted = [...byStyle].sort((a, b) => {
    if (filters.priceSort === "asc") {
      return getEffectivePrice(a, now) - getEffectivePrice(b, now);
    }
    if (filters.priceSort === "desc") {
      return getEffectivePrice(b, now) - getEffectivePrice(a, now);
    }
    return compareBestSellerPriority(a, b);
  });

  return sorted;
}

export function slugifyDesignName(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
