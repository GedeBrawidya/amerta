import type { ClientSubmission } from "@/lib/types";

export type ClientLifecycleStatus =
  | "ready"
  | "pending"
  | "paused"
  | "live"
  | "expired";

export const PRIORITY_ORDER: Record<ClientLifecycleStatus, number> = {
  ready: 0,
  pending: 1,
  paused: 2,
  live: 3,
  expired: 4,
};

export const STATUS_LABELS: Record<ClientLifecycleStatus, string> = {
  ready: "Perlu diproses",
  pending: "Belum mengisi",
  paused: "Dijeda",
  live: "Live",
  expired: "Expired",
};

export function getClientLifecycleStatus(
  item: ClientSubmission,
  referenceTime?: string
): ClientLifecycleStatus {
  const nowMs = referenceTime ? new Date(referenceTime).getTime() : NaN;
  if (item.expires_at && !Number.isNaN(nowMs)) {
    const expMs = new Date(item.expires_at).getTime();
    if (!Number.isNaN(expMs) && expMs <= nowMs) {
      return "expired";
    }
  }
  const hasPublished = Boolean(item.published_url || item.client_slug);
  if (hasPublished) {
    return item.is_paused ? "paused" : "live";
  }
  return item.status === "submitted" ? "ready" : "pending";
}

export function getDaysRemaining(
  expiresAt: string | null,
  referenceTime?: string
): number | null {
  if (!expiresAt) return null;
  const nowMs = referenceTime ? new Date(referenceTime).getTime() : NaN;
  if (Number.isNaN(nowMs)) return null;
  const diff = new Date(expiresAt).getTime() - nowMs;
  if (Number.isNaN(diff)) return null;
  return diff / (1000 * 60 * 60 * 24);
}

export function formatRemainingDuration(
  expiresAt: string | null,
  referenceTime?: string
): string {
  if (!expiresAt) return "Belum aktif";
  const nowMs = referenceTime ? new Date(referenceTime).getTime() : NaN;
  if (Number.isNaN(nowMs)) return "Belum aktif";
  const diff = new Date(expiresAt).getTime() - nowMs;
  if (Number.isNaN(diff)) return "Belum aktif";
  if (diff <= 0) return "Kadaluarsa";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days === 0) return `${hours} jam`;
  return `${days} hari ${hours} jam`;
}

export function isRevisionOverQuota(item: ClientSubmission): boolean {
  const used = item.revisions_used ?? 0;
  const allowed = item.revisions_allowed ?? 1;
  return used > allowed;
}

export function isExpiringSoon(
  item: ClientSubmission,
  referenceTime?: string,
  withinDays = 14
): boolean {
  const status = getClientLifecycleStatus(item, referenceTime);
  if (status !== "live" && status !== "paused") return false;
  const days = getDaysRemaining(item.expires_at, referenceTime);
  return days !== null && days > 0 && days <= withinDays;
}
