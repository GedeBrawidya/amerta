import previewManifest from "./template-previews.json";

type PreviewVariant = "desktop" | "mobile";

interface PreviewManifestShape {
  generatedAt?: string;
  slugs?: string[];
  urls?: Record<string, Partial<Record<PreviewVariant, string>>>;
}

const manifest = previewManifest as PreviewManifestShape;

const CAPTURED_SLUGS = new Set<string>(
  Array.isArray(manifest?.slugs) ? manifest.slugs : []
);

const CLOUDINARY_URLS: Record<string, Partial<Record<PreviewVariant, string>>> =
  manifest?.urls && typeof manifest.urls === "object" ? manifest.urls : {};

export function hasTemplatePreview(slug: string | undefined | null): boolean {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return false;
  const cloud = CLOUDINARY_URLS[normalized];
  return Boolean(
    cloud?.mobile || cloud?.desktop || CAPTURED_SLUGS.has(normalized)
  );
}

/**
 * Returns the auto-captured opened-hero preview URL:
 * 1. Cloudinary URL from lib/template-previews.json when available
 * 2. Local /images/previews/{slug}-{variant}.webp when slug is captured locally
 * 3. The provided fallback string otherwise
 */
export function getTemplatePreviewImage(
  slug: string | undefined | null,
  variant: PreviewVariant,
  fallback: string
): string {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return fallback;

  const cloudUrl = CLOUDINARY_URLS[normalized]?.[variant]?.trim();
  if (cloudUrl) return cloudUrl;

  if (CAPTURED_SLUGS.has(normalized)) {
    return `/images/previews/${normalized}-${variant}.webp`;
  }

  return fallback;
}

/**
 * Returns true if the URL is missing or points to the legacy generic fallback image.
 */
export function isMissingProductImage(url: string | undefined | null): boolean {
  const trimmed = url?.trim();
  if (!trimmed) return true;
  return trimmed === "/images/catalog-ivory-clean.jpg";
}
