"use server";

import {
  getPromoCouponsStrict,
  validatePromoCouponByCode,
} from "@/lib/db/repository";
import { getRunningPromoCoupon, toPublicPromoTeaser } from "@/lib/promo-coupon";
import type { PromoCoupon, PublicPromoTeaser } from "@/lib/types";

export async function claimPromoCouponAction(
  code: string
): Promise<
  | { valid: true; coupon: PromoCoupon }
  | { valid: false; message: string }
> {
  return validatePromoCouponByCode(code);
}

export async function getActivePromoTeaserAction(): Promise<PublicPromoTeaser | null> {
  try {
    const coupons = await getPromoCouponsStrict();
    const running = getRunningPromoCoupon(coupons);
    return toPublicPromoTeaser(running);
  } catch {
    return null;
  }
}
