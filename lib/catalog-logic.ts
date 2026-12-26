import {
  getInvitationPackagePreset,
  type InvitationPackageId,
} from "./packages-data";
import type {
  CatalogFilterState,
  FeaturedProductEntry,
  Product,
  ProductStyle,
  ProductStyleItem,
} from "./types";

const STYLE_LABELS: Record<string, string> = {
  luxury: "Luxury",
  clean: "Clean",
  jawa: "Style Jawa",
  bali: "Style Bali",
  custom: "Custom",
};

function formatFallbackStyleLabel(style: string): string {
  return style
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getStyleLabel(
  style: ProductStyle,
  catalogStyles?: ProductStyleItem[]
): string {
  const matched = catalogStyles?.find((item) => item.value === style);
  if (matched) return matched.label;
  return STYLE_LABELS[style] ?? formatFallbackStyleLabel(style);
}

export function getPackageTierLabel(gaya: ProductStyle[]): string {
  if (gaya.includes("custom")) return "Elve Custom";
  if (gaya.some((g) => g === "luxury" || g === "jawa" || g === "bali")) {
    return "Elve Premium";
  }
  return "Elve Classic";
}

export function inferPackageId(
  product: Pick<Product, "gaya" | "fitur">
): InvitationPackageId {
  const tier = getPackageTierLabel(product.gaya);
  if (tier === "Elve Custom") return "custom";
  if (tier === "Elve Premium") return "premium";
  const fiturJoined = product.fitur.join(" ").toLowerCase();
  const isTextOnly =
    fiturJoined.includes("teks saja") ||
    fiturJoined.includes("tanpa foto") ||
    !/(foto|galeri)/i.test(fiturJoined);
  return isTextOnly ? "classic-text" : "classic-photo";
}

export function getPackageDefaultPrice(
  product: Pick<Product, "gaya" | "fitur">
): number {
  return getInvitationPackagePreset(inferPackageId(product)).price;
}

export function productNeedsPriceReset(
  product: Pick<
    Product,
    | "gaya"
    | "fitur"
    | "harga"
    | "promo_aktif"
    | "harga_promo"
    | "promo_mulai"
    | "promo_selesai"
    | "label_promo"
    | "featured_promo"
  >
): boolean {
  const targetPrice = getPackageDefaultPrice(product);
  return (
    product.harga !== targetPrice ||
    product.promo_aktif ||
    product.harga_promo !== null ||
    product.promo_mulai !== null ||
    product.promo_selesai !== null ||
    product.label_promo !== null ||
    product.featured_promo
  );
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

export const NEW_CATALOG_WINDOW_DAYS = 7;
export const NEW_CATALOG_WINDOW_MS =
  NEW_CATALOG_WINDOW_DAYS * 24 * 60 * 60 * 1000;

/**
 * Automatically returns true for 7 days after a catalog design is created/added by admin,
 * then automatically expires without manual intervention.
 */
export function isProductNewCatalog(
  product: Pick<Product, "created_at">,
  now?: Date | string | number
): boolean {
  if (!product.created_at) return false;
  const createdMs = new Date(product.created_at).getTime();
  if (Number.isNaN(createdMs)) return false;

  const refDate =
    now !== undefined ? (now instanceof Date ? now : new Date(now)) : new Date();
  const nowMs = refDate.getTime();
  if (Number.isNaN(nowMs)) return false;

  const ageMs = nowMs - createdMs;
  // Allow up to 24h clock skew in case server/client clocks differ slightly
  return ageMs >= -24 * 60 * 60 * 1000 && ageMs <= NEW_CATALOG_WINDOW_MS;
}

function getCreatedTimestamp(product: Pick<Product, "created_at">): number {
  if (!product.created_at) return 0;
  const ms = new Date(product.created_at).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function compareCreatedAtDesc(a: Product, b: Product): number {
  const diff = getCreatedTimestamp(b) - getCreatedTimestamp(a);
  if (diff !== 0) return diff;
  return a.urutan - b.urutan;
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

function compareDefaultCatalogPriority(
  a: Product,
  b: Product,
  now?: Date | string | number
): number {
  // 1. Active Promo always surfaces at the very top
  const aPromo = isProductPromoActive(a, now);
  const bPromo = isProductPromoActive(b, now);
  if (aPromo !== bPromo) return aPromo ? -1 : 1;
  if (aPromo && bPromo) {
    if (a.featured_promo !== b.featured_promo) {
      return a.featured_promo ? -1 : 1;
    }
    return compareCreatedAtDesc(a, b);
  }

  // 2. Proven Best Sellers (manual override or recorded sales > 0) come next
  const aBest = a.override_best_seller || a.jumlah_terjual > 0;
  const bBest = b.override_best_seller || b.jumlah_terjual > 0;
  if (aBest !== bBest) return aBest ? -1 : 1;
  if (aBest && bBest) {
    if (a.override_best_seller !== b.override_best_seller) {
      return a.override_best_seller ? -1 : 1;
    }
    if (b.jumlah_terjual !== a.jumlah_terjual) {
      return b.jumlah_terjual - a.jumlah_terjual;
    }
    return compareCreatedAtDesc(a, b);
  }

  // 3. Default fallback: newest published/created first
  return compareCreatedAtDesc(a, b);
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
    if (filters.priceSort === "newest") {
      return compareCreatedAtDesc(a, b);
    }
    return compareDefaultCatalogPriority(a, b, now);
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
  kind: "promo" | "best-seller" | "new";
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

  // 5. Automatic 7-day "Katalog Baru" pin for newly added designs
  for (const p of published) {
    if (!result.has(p.id) && isProductNewCatalog(p, now)) {
      result.set(p.id, { label: "Katalog Baru", kind: "new" });
    }
  }

  return result;
}
