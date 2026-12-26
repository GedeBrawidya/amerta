import type { NextRequest } from "next/server";

interface RateBucket {
  count: number;
  resetAt: number;
}

const g = globalThis as unknown as {
  __amertaRateBuckets?: Map<string, RateBucket>;
  __amertaRateLastSweep?: number;
};

const MAX_BUCKETS = 10_000;
const SWEEP_INTERVAL_MS = 60_000;

function getBuckets(): Map<string, RateBucket> {
  if (!g.__amertaRateBuckets) {
    g.__amertaRateBuckets = new Map<string, RateBucket>();
  }
  return g.__amertaRateBuckets;
}

function sweepExpired(now: number): void {
  const last = g.__amertaRateLastSweep ?? 0;
  const buckets = getBuckets();
  if (now - last < SWEEP_INTERVAL_MS && buckets.size < MAX_BUCKETS) {
    return;
  }
  g.__amertaRateLastSweep = now;
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) {
      buckets.delete(key);
    }
  }
  // Hard cap protection against memory exhaustion from spoofed keys:
  // Evict low-hit chaff (count <= 1) first so active rate-limited buckets cannot be flushed by an attacker.
  if (buckets.size >= MAX_BUCKETS) {
    let removed = 0;
    for (const [key, entry] of buckets) {
      if (entry.count <= 1) {
        buckets.delete(key);
        removed++;
        if (removed >= 2000) break;
      }
    }
    if (buckets.size >= MAX_BUCKETS) {
      for (const key of buckets.keys()) {
        buckets.delete(key);
        removed++;
        if (removed >= 2000) break;
      }
    }
  }
}

export function getClientIpFromHeaders(hdrs: Headers): string {
  // Only trust platform-specific headers when actually running on that platform
  if (process.env.VERCEL) {
    const vercelIp = hdrs.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
    if (vercelIp) return vercelIp;
  }
  if (process.env.TRUST_CF === "1") {
    const cfIp = hdrs.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
  }
  const realIp = hdrs.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const xff = hdrs.get("x-forwarded-for");
  if (xff) {
    const hops = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    // Prefer rightmost hop appended by local reverse proxy (cannot be prepended by client)
    if (hops.length > 0) return hops[hops.length - 1];
  }
  return "local";
}

export function getClientIp(req: NextRequest | Request): string {
  return getClientIpFromHeaders(req.headers);
}

export function checkRateLimit(opts: {
  namespace: string;
  identifier: string;
  limit: number;
  windowMs: number;
}): {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
} {
  const now = Date.now();
  sweepExpired(now);

  const buckets = getBuckets();
  const key = `${opts.namespace}:${opts.identifier}`;
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + opts.windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - 1),
      retryAfterSec: 0,
    };
  }

  if (existing.count >= opts.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - existing.count),
    retryAfterSec: 0,
  };
}
