"use server";

import { validatePromoCouponByCode } from "@/lib/db/repository";
import type { PromoCoupon } from "@/lib/types";

export async function claimPromoCouponAction(
  code: string
): Promise<
  | { valid: true; coupon: PromoCoupon }
  | { valid: false; message: string }
> {
  return validatePromoCouponByCode(code);
}
