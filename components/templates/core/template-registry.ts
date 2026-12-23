export type TemplatePackageTier = "classic" | "premium" | "custom";

export type TemplateKey =
  | "svara-editorial"
  | "kraton-storybook"
  | "balinese-heritage"
  | "cs"
  | "csp";

export interface RegisteredTemplate {
  key: TemplateKey;
  label: string;
  packageTier: TemplatePackageTier;
  slugs: readonly string[];
  productIds: readonly string[];
}

/**
 * Single source of truth for invitation templates implemented in code.
 * Grouped by package folder under `components/templates/packages/<tier>/<slug>/`.
 */
export const ACTIVE_TEMPLATES: readonly RegisteredTemplate[] = [
  {
    key: "svara-editorial",
    label: "Svara Editorial",
    packageTier: "premium",
    slugs: ["svara-editorial", "svara"],
    productIds: ["prod-svara-editorial"],
  },
  {
    key: "kraton-storybook",
    label: "Kraton Storybook",
    packageTier: "premium",
    slugs: ["kraton-storybook", "royal-javanese"],
    productIds: ["prod-kraton-storybook"],
  },
  {
    key: "balinese-heritage",
    label: "Royal Balinese Heritage",
    packageTier: "premium",
    slugs: ["balinese-heritage", "royal-balinese-heritage"],
    productIds: ["prod-royal-balinese-heritage"],
  },
  {
    key: "cs",
    label: "Chinese Classic (CS)",
    packageTier: "classic",
    slugs: ["cs", "chinese-classic"],
    productIds: ["prod-cs", "prod-chinese-classic"],
  },
  {
    key: "csp",
    label: "Chinese Classic Photo (CSP)",
    packageTier: "classic",
    slugs: ["csp", "chinese-classic-photo"],
    productIds: ["prod-csp", "prod-chinese-classic-photo"],
  },
] as const;

export function resolveTemplateKey(
  templateSlug?: string | null,
  productId?: string | null
): TemplateKey | null {
  const slug = templateSlug?.trim().toLowerCase() ?? "";
  const id = productId?.trim() ?? "";

  if (!slug && !id) return null;

  for (const tpl of ACTIVE_TEMPLATES) {
    if (
      (slug && tpl.slugs.includes(slug)) ||
      (id && tpl.productIds.includes(id))
    ) {
      return tpl.key;
    }
  }

  return null;
}

export function hasTemplateInCode(
  templateSlug?: string | null,
  productId?: string | null
): boolean {
  return resolveTemplateKey(templateSlug, productId) !== null;
}
