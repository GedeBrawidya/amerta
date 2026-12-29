import previewManifest from "./template-previews.json";

const CAPTURED_SLUGS = new Set<string>(
  Array.isArray(previewManifest?.slugs) ? previewManifest.slugs : []
);

export function hasTemplatePreview(slug: string | undefined | null): boolean {
  const normalized = slug?.trim().toLowerCase();
  return Boolean(normalized && CAPTURED_SLUGS.has(normalized));
}

/**
 * Returns the auto-captured opened-hero preview WebP when available,
 * falling back cleanly to the provided product media URL.
 */
export function getTemplatePreviewImage(
  slug: string | undefined | null,
  variant: "desktop" | "mobile",
  fallback: string
): string {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized || !CAPTURED_SLUGS.has(normalized)) {
    return fallback;
  }
  return `/images/previews/${normalized}-${variant}.webp`;
}
