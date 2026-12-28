import { getPackageTierLabel, getStyleLabel } from "./catalog-logic";
import type {
  Product,
  ProductStyleItem,
  PromoCoupon,
  PublicPromoTeaser,
} from "./types";
import { formatRupiahNumber } from "./whatsapp";

export const PROMO_PACKAGE_TIERS = [
  "Elve Classic",
  "Elve Premium",
  "Elve Custom",
] as const;

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizePromoPhone(raw: string): string {
  const digits = raw.replace(/\D+/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function isCouponExpired(
  coupon: Pick<PromoCoupon, "expires_at">,
  referenceTime?: string | Date
): boolean {
  const now = referenceTime ? new Date(referenceTime).getTime() : Date.now();
  const expires = new Date(coupon.expires_at).getTime();
  if (!Number.isFinite(expires)) return true;
  return now > expires;
}

export function isCouponCurrentlyRunning(
  coupon: Pick<PromoCoupon, "is_active" | "starts_at" | "expires_at">,
  referenceTime?: string | Date
): boolean {
  if (!coupon.is_active) return false;
  const now = referenceTime ? new Date(referenceTime).getTime() : Date.now();
  if (coupon.starts_at) {
    const start = new Date(coupon.starts_at).getTime();
    if (Number.isFinite(start) && now < start) return false;
  }
  const end = new Date(coupon.expires_at).getTime();
  if (!Number.isFinite(end) || now > end) return false;
  return true;
}

export function isCouponBlockingNewPromo(
  coupon: Pick<PromoCoupon, "is_active" | "expires_at">,
  referenceTime?: string | Date
): boolean {
  return coupon.is_active && !isCouponExpired(coupon, referenceTime);
}

export function getRunningPromoCoupon(
  coupons?: PromoCoupon[],
  referenceTime?: string | Date
): PromoCoupon | null {
  if (!coupons || coupons.length === 0) return null;
  return coupons.find((c) => isCouponCurrentlyRunning(c, referenceTime)) ?? null;
}

export function toPublicPromoTeaser(
  coupon: PromoCoupon | null
): PublicPromoTeaser | null {
  if (!coupon) return null;
  return {
    id: coupon.id,
    title: coupon.title,
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_value,
    target_type: coupon.target_type,
    target_values: [...coupon.target_values],
    expires_at: coupon.expires_at,
    popup_image_url: coupon.popup_image_url ?? null,
  };
}

/**
 * Single boolean eligibility check so a product matching 2+ selected styles
 * (e.g., `classic` + `luxury`) only ever receives ONE coupon discount (no doubling).
 */
export function isProductEligibleForCoupon(
  product: Pick<Product, "gaya">,
  coupon: Pick<PromoCoupon, "target_type" | "target_values">
): boolean {
  if (coupon.target_type === "all") return true;

  const targets = new Set(
    coupon.target_values.map((v) => v.trim().toLowerCase()).filter(Boolean)
  );
  if (targets.size === 0) return false;

  if (coupon.target_type === "style") {
    return (product.gaya ?? []).some((style) =>
      targets.has(style.trim().toLowerCase())
    );
  }

  if (coupon.target_type === "package") {
    const tier = getPackageTierLabel(product.gaya ?? []).trim().toLowerCase();
    return targets.has(tier);
  }

  return false;
}

export interface AppliedCouponResult {
  eligible: boolean;
  originalPrice: number;
  finalPrice: number;
  discountAmount: number;
}

export function computeCouponDiscountedPrice(
  basePrice: number,
  product: Pick<Product, "gaya">,
  coupon?: PromoCoupon | null
): AppliedCouponResult {
  const safeBase = Math.max(0, Math.round(basePrice));
  if (!coupon || !isProductEligibleForCoupon(product, coupon)) {
    return {
      eligible: false,
      originalPrice: safeBase,
      finalPrice: safeBase,
      discountAmount: 0,
    };
  }

  let discountAmount = 0;
  if (coupon.discount_type === "percent") {
    const pct = Math.min(99, Math.max(1, coupon.discount_value));
    discountAmount = Math.round((safeBase * pct) / 100);
  } else {
    discountAmount = Math.min(
      safeBase,
      Math.max(0, Math.round(coupon.discount_value))
    );
  }

  return {
    eligible: true,
    originalPrice: safeBase,
    finalPrice: Math.max(0, safeBase - discountAmount),
    discountAmount,
  };
}

export function formatCouponBenefit(
  coupon: Pick<PromoCoupon, "discount_type" | "discount_value">
): string {
  if (coupon.discount_type === "percent") {
    return `Diskon ${coupon.discount_value}%`;
  }
  return `Potongan Rp${formatRupiahNumber(coupon.discount_value)}`;
}

export function formatCouponScope(
  coupon: Pick<PromoCoupon, "target_type" | "target_values">,
  catalogStyles?: ProductStyleItem[]
): string {
  if (coupon.target_type === "all") return "Semua Desain & Paket";
  if (coupon.target_type === "style") {
    const labels = coupon.target_values.map((s) =>
      getStyleLabel(s, catalogStyles)
    );
    return `Style: ${labels.join(", ")}`;
  }
  return `Paket: ${coupon.target_values.join(", ")}`;
}

export function formatCouponExpiry(expiresAt: string): string {
  const d = new Date(expiresAt);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

const USED_COUPONS_STORAGE_KEY = "elve_used_promo_codes";

export function isCouponUsedInBrowser(rawCode: string): boolean {
  if (typeof window === "undefined") return false;
  const code = normalizePromoCode(rawCode);
  if (!code) return false;
  try {
    const raw = window.localStorage.getItem(USED_COUPONS_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) && list.includes(code);
  } catch {
    return false;
  }
}

export function markCouponUsedInBrowser(rawCode: string): void {
  if (typeof window === "undefined") return;
  const code = normalizePromoCode(rawCode);
  if (!code) return;
  try {
    const raw = window.localStorage.getItem(USED_COUPONS_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    const current = Array.isArray(list)
      ? list.filter((item): item is string => typeof item === "string")
      : [];
    if (!current.includes(code)) {
      current.push(code);
      window.localStorage.setItem(
        USED_COUPONS_STORAGE_KEY,
        JSON.stringify(current)
      );
    }
    window.sessionStorage.removeItem("elve_claimed_promo_code");
  } catch {
    // ignore storage errors
  }
}
