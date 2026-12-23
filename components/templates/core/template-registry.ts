export type TemplatePackageTier = "classic" | "premium" | "custom";

export type TemplateKey =
  | "aruna-atelier"
  | "sekar-kedaton"
  | "puri-udayana"
  | "villa-oliva"
  | "yunshan-noir"
  | "yunshan-pavilion";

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
 * Primary slug is listed first; legacy slugs & productIds are kept as aliases
 * so existing database entries and client links continue working seamlessly.
 */
export const ACTIVE_TEMPLATES: readonly RegisteredTemplate[] = [
  {
    key: "aruna-atelier",
    label: "Aruna Atelier",
    packageTier: "premium",
    slugs: ["aruna-atelier", "svara-editorial", "svara"],
    productIds: ["prod-svara-editorial"],
  },
  {
    key: "sekar-kedaton",
    label: "Sekar Kedaton",
    packageTier: "premium",
    slugs: ["sekar-kedaton", "kraton-storybook", "royal-javanese"],
    productIds: ["prod-kraton-storybook"],
  },
  {
    key: "puri-udayana",
    label: "Puri Udayana",
    packageTier: "premium",
    slugs: ["puri-udayana", "balinese-heritage", "royal-balinese-heritage"],
    productIds: ["prod-royal-balinese-heritage"],
  },
  {
    key: "villa-oliva",
    label: "Villa Oliva",
    packageTier: "premium",
    slugs: ["villa-oliva", "maison-verre"],
    productIds: ["prod-villa-oliva"],
  },
  {
    key: "yunshan-noir",
    label: "Yunshan Noir",
    packageTier: "classic",
    slugs: ["yunshan-noir", "cs", "chinese-classic"],
    productIds: ["prod-cs", "prod-chinese-classic"],
  },
  {
    key: "yunshan-pavilion",
    label: "Yunshan Pavilion",
    packageTier: "classic",
    slugs: ["yunshan-pavilion", "csp", "chinese-classic-photo"],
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
