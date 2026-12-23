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
  if (gaya.includes("custom")) return "Elve Custom";
  if (gaya.some((g) => g === "luxury" || g === "jawa" || g === "bali")) {
    return "Elve Premium";
  }
  return "Elve Classic";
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

export interface AutoCatalogBadge {
  label: string;
  kind: "promo" | "best-seller";
}

/**
 * Computes automatic tagline badges for catalog cards:
 * 1. Active promo ALWAYS wins (uses `label_promo || "Promo"`).
 * 2. Top #1 seller within each package tier (`Elve Classic`, `Elve Premium`, `Elve Custom`)
 *    gets `"Terlaris Classic"` / `"Terlaris Premium"` / `"Terlaris Custom"` (when `jumlah_terjual > 0`).
 * 3. Overall all-time #1 seller (`jumlah_terjual > 0`):
 *    - If it ALSO holds its package's #1 spot, the package badge wins (per product rule).
 *    - Otherwise gets `"Terlaris All Time"`.
 * 4. Top 2 sellers by monthly count (or overall runner-ups if no `monthlyCounts` provided)
 *    that don't yet have a badge get `"Terlaris Bulan Ini"`.
 */
export function computeAutoCatalogBadges(
  products: Product[],
  now?: Date | string | number,
  monthlyCounts?: Record<string, number>
): Map<string, AutoCatalogBadge> {
  const result = new Map<string, AutoCatalogBadge>();
  const published = products.filter((p) => p.status === "published");
  if (published.length === 0) return result;

  // 1. Active promo always takes priority
  for (const p of published) {
    if (isProductPromoActive(p, now)) {
      result.set(p.id, {
        label: p.label_promo?.trim() || "Promo",
        kind: "promo",
      });
    }
  }

  // 2. Per-package #1 seller (strictly jumlah_terjual > 0)
  const tiers = [
    { tier: "Elve Classic", label: "Terlaris Classic" },
    { tier: "Elve Premium", label: "Terlaris Premium" },
    { tier: "Elve Custom", label: "Terlaris Custom" },
  ] as const;

  const packageWinnerIds = new Set<string>();
  for (const { tier, label } of tiers) {
    const winner = published
      .filter((p) => getPackageTierLabel(p.gaya) === tier && p.jumlah_terjual > 0)
      .sort((a, b) => b.jumlah_terjual - a.jumlah_terjual || a.urutan - b.urutan)[0];
    if (winner) {
      packageWinnerIds.add(winner.id);
      if (!result.has(winner.id)) {
        result.set(winner.id, { label, kind: "best-seller" });
      }
    }
  }

  // 3. All-time #1 seller (package badge wins if same product)
  const allTimeWinner = published
    .filter((p) => p.jumlah_terjual > 0)
    .sort((a, b) => b.jumlah_terjual - a.jumlah_terjual || a.urutan - b.urutan)[0];
  if (
    allTimeWinner &&
    !packageWinnerIds.has(allTimeWinner.id) &&
    !result.has(allTimeWinner.id)
  ) {
    result.set(allTimeWinner.id, {
      label: "Terlaris All Time",
      kind: "best-seller",
    });
  }

  // 4. Monthly top 2 sellers (without overwriting promo or package/all-time badges)
  if (monthlyCounts) {
    const monthlyTop = published
      .filter((p) => (monthlyCounts[p.id] ?? 0) > 0)
      .sort(
        (a, b) =>
          (monthlyCounts[b.id] ?? 0) - (monthlyCounts[a.id] ?? 0) ||
          b.jumlah_terjual - a.jumlah_terjual
      )
      .slice(0, 2);
    for (const p of monthlyTop) {
      if (!result.has(p.id)) {
        result.set(p.id, { label: "Terlaris Bulan Ini", kind: "best-seller" });
      }
    }
  } else {
    const runnerUps = published
      .filter((p) => p.jumlah_terjual > 0 && !result.has(p.id))
      .sort((a, b) => b.jumlah_terjual - a.jumlah_terjual || a.urutan - b.urutan)
      .slice(0, 2);
    for (const p of runnerUps) {
      result.set(p.id, { label: "Terlaris Bulan Ini", kind: "best-seller" });
    }
  }

  return result;
}
