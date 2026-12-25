import type { ClientSubmission } from "./types";

export const PREMIUM_DAILY_BULK_LIMIT = 50;
export const CUSTOM_DAILY_BULK_LIMIT = 500;

export function isPremiumOrAbovePackage(packageId?: string | null): boolean {
  const id = (packageId ?? "").trim().toLowerCase();
  return id === "premium" || id === "custom" || id === "guest-system-only";
}

export function canUseBulkWa(
  submission: Pick<ClientSubmission, "package_id" | "package_name">
): boolean {
  if (isPremiumOrAbovePackage(submission.package_id)) return true;
  const name = (submission.package_name ?? "").toLowerCase();
  return name.includes("premium") || name.includes("custom");
}

export function getDailyBulkWaLimit(
  submission: Pick<ClientSubmission, "package_id" | "package_name">
): number {
  const id = (submission.package_id ?? "").trim().toLowerCase();
  const name = (submission.package_name ?? "").toLowerCase();
  if (id === "custom" || name.includes("custom")) {
    return CUSTOM_DAILY_BULK_LIMIT;
  }
  if (
    id === "premium" ||
    id === "guest-system-only" ||
    name.includes("premium")
  ) {
    return PREMIUM_DAILY_BULK_LIMIT;
  }
  return 0;
}

export function getPackageDisplayLabel(
  submission: Pick<ClientSubmission, "package_id" | "package_name">
): string {
  if (submission.package_name?.trim()) return submission.package_name.trim();
  switch ((submission.package_id ?? "").toLowerCase()) {
    case "classic-text":
      return "Elve Classic (Teks)";
    case "classic-photo":
      return "Elve Classic (Foto)";
    case "premium":
      return "Elve Premium";
    case "custom":
      return "Elve Custom";
    case "guest-system-only":
      return "Dashboard Tamu";
    default:
      return "Classic";
  }
}
