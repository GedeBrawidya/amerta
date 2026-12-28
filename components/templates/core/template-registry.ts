export type TemplatePackageTier = "classic" | "premium" | "custom";

export type TemplateKey =
  | "dayak-modern"
  | "sekar-kedaton"
  | "puri-udayana"
  | "villa-oliva"
  | "nila-pendopo"
  | "yunshan-noir"
  | "yunshan-pavilion"
  | "casa-bellini"
  | "taman-botanical";

export interface TemplateCapabilities {
  defaultMaxPhotos: number;
  supportsCoverVideo: boolean;
  supportsDressCode: boolean;
  supportsStoryPhotos: boolean;
}

export interface RegisteredTemplate extends TemplateCapabilities {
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
    key: "dayak-modern",
    label: "Dayak Modern",
    packageTier: "premium",
    slugs: ["dayak-modern", "aruna-atelier", "svara-editorial", "svara"],
    productIds: ["prod-dayak-modern", "prod-svara-editorial"],
    defaultMaxPhotos: 20,
    supportsCoverVideo: true,
    supportsDressCode: true,
    supportsStoryPhotos: true,
  },
  {
    key: "sekar-kedaton",
    label: "Sekar Kedaton",
    packageTier: "premium",
    slugs: ["sekar-kedaton", "kraton-storybook", "royal-javanese"],
    productIds: ["prod-kraton-storybook"],
    defaultMaxPhotos: 20,
    supportsCoverVideo: true,
    supportsDressCode: true,
    supportsStoryPhotos: true,
  },
  {
    key: "puri-udayana",
    label: "Puri Udayana",
    packageTier: "premium",
    slugs: ["puri-udayana", "balinese-heritage", "royal-balinese-heritage"],
    productIds: ["prod-royal-balinese-heritage"],
    defaultMaxPhotos: 20,
    supportsCoverVideo: false,
    supportsDressCode: true,
    supportsStoryPhotos: true,
  },
  {
    key: "villa-oliva",
    label: "Villa Oliva",
    packageTier: "premium",
    slugs: ["villa-oliva", "maison-verre"],
    productIds: ["prod-villa-oliva"],
    defaultMaxPhotos: 20,
    supportsCoverVideo: false,
    supportsDressCode: true,
    supportsStoryPhotos: false,
  },
  {
    key: "nila-pendopo",
    label: "Nila Pendopo",
    packageTier: "premium",
    slugs: ["nila-pendopo", "kraton-nila"],
    productIds: ["prod-nila-pendopo"],
    defaultMaxPhotos: 20,
    supportsCoverVideo: false,
    supportsDressCode: true,
    supportsStoryPhotos: false,
  },
  {
    key: "yunshan-noir",
    label: "Yunshan Noir",
    packageTier: "classic",
    slugs: ["yunshan-noir", "cs", "chinese-classic"],
    productIds: ["prod-cs", "prod-chinese-classic"],
    defaultMaxPhotos: 0,
    supportsCoverVideo: false,
    supportsDressCode: false,
    supportsStoryPhotos: false,
  },
  {
    key: "yunshan-pavilion",
    label: "Yunshan Pavilion",
    packageTier: "classic",
    slugs: ["yunshan-pavilion", "csp", "chinese-classic-photo"],
    productIds: ["prod-csp", "prod-chinese-classic-photo"],
    defaultMaxPhotos: 9,
    supportsCoverVideo: false,
    supportsDressCode: false,
    supportsStoryPhotos: false,
  },
  {
    key: "casa-bellini",
    label: "Casa Bellini",
    packageTier: "classic",
    slugs: ["casa-bellini"],
    productIds: ["prod-casa-bellini"],
    defaultMaxPhotos: 0,
    supportsCoverVideo: false,
    supportsDressCode: true,
    supportsStoryPhotos: false,
  },
  {
    key: "taman-botanical",
    label: "Taman Botanical",
    packageTier: "classic",
    slugs: ["taman-botanical", "chateau-solis"],
    productIds: ["prod-taman-botanical", "prod-chateau-solis"],
    defaultMaxPhotos: 9,
    supportsCoverVideo: false,
    supportsDressCode: true,
    supportsStoryPhotos: false,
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

export function getTemplateCapabilities(
  key: TemplateKey | null
): TemplateCapabilities {
  if (!key) {
    return {
      defaultMaxPhotos: 20,
      supportsCoverVideo: false,
      supportsDressCode: true,
      supportsStoryPhotos: false,
    };
  }
  const found = ACTIVE_TEMPLATES.find((tpl) => tpl.key === key);
  if (!found) {
    return {
      defaultMaxPhotos: 20,
      supportsCoverVideo: false,
      supportsDressCode: true,
      supportsStoryPhotos: false,
    };
  }
  return {
    defaultMaxPhotos: found.defaultMaxPhotos,
    supportsCoverVideo: found.supportsCoverVideo,
    supportsDressCode: found.supportsDressCode,
    supportsStoryPhotos: found.supportsStoryPhotos,
  };
}

export function hasTemplateInCode(
  templateSlug?: string | null,
  productId?: string | null
): boolean {
  return resolveTemplateKey(templateSlug, productId) !== null;
}
