import crypto from "node:crypto";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import {
  getPackageDefaultPrice,
  productNeedsPriceReset,
  selectFeaturedCatalog,
} from "../catalog-logic";
import {
  deriveOperatorAccessKey,
  derivePublicEventCode,
  ensureGuestTicketFields,
  makeTicketCodeFromSeed,
} from "../guest-ticket";
import { ensureGuestAccessTokens } from "../private-link";
import {
  getAssignedDemoMusicStyleMap,
  normalizeDemoMusicStyleKey,
} from "../demo-music";
import {
  getRunningPromoCoupon,
  isCouponBlockingNewPromo,
  normalizePromoCode,
  normalizePromoPhone,
  toPublicPromoTeaser,
} from "../promo-coupon";
import {
  PRODUCT_STYLES,
  type AdminLogItem,
  type AnalyticsCounts,
  type ClientGuestItem,
  type ClientPhotoItem,
  type ClientSubmission,
  type DemoMusicTrack,
  type FaqItem,
  type GuestCategory,
  type GuestSystemTier,
  type InvitationWishItem,
  type PortfolioItem,
  type Product,
  type ProductStyleItem,
  type PromoCoupon,
  type PublicSiteBundle,
  type ReviewItem,
  type SiteSettings,
} from "../types";
import { ACTIVE_TEMPLATES } from "@/components/templates/core/template-registry";
import { getDb, getPgClient } from "./client";
import { mutateLocalStore, readLocalStore } from "./local-store";
import {
  adminLogs,
  analyticsEvents,
  faqs,
  invitationWishes,
  products,
  reviews,
  siteSettings,
} from "./schema";
import {
  DEFAULT_FAQS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_SETTINGS,
} from "./seed-data";

export const PUBLIC_CACHE_TAG = "amerta-public";

function mapDbSettings(
  row: typeof siteSettings.$inferSelect | undefined
): SiteSettings {
  if (!row) return structuredClone(DEFAULT_SITE_SETTINGS);
  return {
    id: row.id,
    tagline: row.tagline,
    hero_type: row.heroType === "video" ? "video" : "image",
    hero_media_url: row.heroMediaUrl,
    hero_poster_url: row.heroPosterUrl,
    hero_headline: row.heroHeadline,
    hero_subheadline: row.heroSubheadline,
    hero_scroll_label: row.heroScrollLabel,
    whatsapp_number: row.whatsappNumber,
    cta_navbar_text: row.ctaNavbarText,
    cta_footer_text: row.ctaFooterText,
    cta_modal_text: row.ctaModalText,
    wa_template_general: row.waTemplateGeneral,
    wa_template_product: row.waTemplateProduct,
    keunggulan_items: row.keunggulanItems,
    footer_cta_title: row.footerCtaTitle,
    instagram_url: row.instagramUrl,
    email: row.email,
    service_hours: row.serviceHours,
    copyright_text: row.copyrightText,
    updated_at: row.updatedAt.toISOString(),
    updated_by: row.updatedBy,
  };
}

function mapDbProduct(row: typeof products.$inferSelect): Product {
  return {
    id: row.id,
    nama: row.nama,
    slug: row.slug,
    gaya: row.gaya,
    harga: row.harga,
    harga_promo: row.hargaPromo,
    promo_aktif: row.promoAktif,
    promo_mulai: row.promoMulai ? row.promoMulai.toISOString() : null,
    promo_selesai: row.promoSelesai ? row.promoSelesai.toISOString() : null,
    label_promo: row.labelPromo,
    featured_promo: row.featuredPromo,
    jumlah_terjual: row.jumlahTerjual,
    override_best_seller: row.overrideBestSeller,
    media: row.media,
    deskripsi: row.deskripsi,
    fitur: row.fitur,
    link_demo: row.linkDemo,
    status: row.status === "draft" ? "draft" : "published",
    urutan: row.urutan,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function mapDbReview(row: typeof reviews.$inferSelect): ReviewItem {
  return {
    id: row.id,
    nama_pasangan: row.namaPasangan,
    kota: row.kota,
    tanggal_acara: row.tanggalAcara,
    rating: row.rating,
    teks: row.teks,
    foto_url: row.fotoUrl,
    urutan: row.urutan,
    is_published: row.isPublished,
    created_at: row.createdAt.toISOString(),
  };
}

function mapDbFaq(row: typeof faqs.$inferSelect): FaqItem {
  return {
    id: row.id,
    urutan: row.urutan,
    pertanyaan: row.pertanyaan,
    jawaban: row.jawaban,
    is_published: row.isPublished,
    created_at: row.createdAt.toISOString(),
  };
}

function mapDbLog(row: typeof adminLogs.$inferSelect): AdminLogItem {
  return {
    id: row.id,
    actor_email: row.actorEmail,
    action: row.action,
    entity_type: row.entityType,
    entity_label: row.entityLabel,
    created_at: row.createdAt.toISOString(),
  };
}

const PUBLIC_READ_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer);
    }),
    new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`${label} timed out after ${ms}ms`)),
        ms
      );
    }),
  ]);
}

function normalizeCatalogStyles(
  raw?: ProductStyleItem[] | null
): ProductStyleItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return PRODUCT_STYLES.map((s) => ({ ...s }));
  }
  const seen = new Set<string>();
  const cleaned: ProductStyleItem[] = [];
  for (const item of raw) {
    if (!item || typeof item.value !== "string" || typeof item.label !== "string") {
      continue;
    }
    const value = item.value.trim().toLowerCase();
    const label = item.label.trim();
    if (!value || !label || seen.has(value)) continue;
    seen.add(value);
    const group = item.group?.trim();
    cleaned.push(group ? { value, label, group } : { value, label });
  }
  return cleaned.length > 0 ? cleaned : PRODUCT_STYLES.map((s) => ({ ...s }));
}

function normalizeDemoMusicTracks(
  raw?: DemoMusicTrack[] | null
): DemoMusicTrack[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: DemoMusicTrack[] = [];
  const seenIds = new Set<string>();
  const usedKeys = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const id = String(item.id ?? "").trim();
    const title = String(item.title ?? "").trim();
    const audioUrl = String(item.audio_url ?? "").trim();
    if (!id || !title || !audioUrl || seenIds.has(id)) continue;

    const styleKeys: string[] = [];
    for (const rawKey of Array.isArray(item.style_keys) ? item.style_keys : []) {
      const normalized = normalizeDemoMusicStyleKey(String(rawKey ?? ""));
      if (!normalized || styleKeys.includes(normalized) || usedKeys.has(normalized)) {
        continue;
      }
      styleKeys.push(normalized);
      usedKeys.add(normalized);
    }

    if (styleKeys.length === 0) continue;
    seenIds.add(id);
    cleaned.push({
      id,
      title,
      audio_url: audioUrl,
      style_keys: styleKeys,
      created_at: item.created_at || new Date().toISOString(),
      updated_at: item.updated_at || new Date().toISOString(),
    });
  }

  return cleaned;
}

function normalizePromoCoupons(raw: unknown): PromoCoupon[] {
  let source = raw;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(source)) return [];
  const cleaned: PromoCoupon[] = [];
  const seenIds = new Set<string>();
  for (const item of source) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<PromoCoupon>;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    const code =
      typeof obj.code === "string" ? normalizePromoCode(obj.code) : "";
    const expires_at =
      typeof obj.expires_at === "string" ? obj.expires_at.trim() : "";
    if (!id || !code || !expires_at || seenIds.has(id)) continue;
    seenIds.add(id);

    const discount_type =
      obj.discount_type === "percent" ? "percent" : "fixed";
    const discount_value = Number(obj.discount_value);
    if (!Number.isFinite(discount_value) || discount_value <= 0) continue;

    const target_type =
      obj.target_type === "style" || obj.target_type === "package"
        ? obj.target_type
        : "all";
    const target_values = Array.isArray(obj.target_values)
      ? Array.from(
          new Set(
            obj.target_values
              .map((v) => (typeof v === "string" ? v.trim() : ""))
              .filter(Boolean)
          )
        )
      : [];

    cleaned.push({
      id,
      code,
      title:
        typeof obj.title === "string" && obj.title.trim()
          ? obj.title.trim()
          : "Promo Spesial",
      discount_type,
      discount_value,
      target_type,
      target_values: target_type === "all" ? [] : target_values,
      starts_at:
        typeof obj.starts_at === "string" && obj.starts_at.trim()
          ? obj.starts_at.trim()
          : null,
      expires_at,
      is_active: Boolean(obj.is_active),
      popup_image_url:
        typeof obj.popup_image_url === "string" && obj.popup_image_url.trim()
          ? obj.popup_image_url.trim()
          : null,
      used_records: Array.isArray(obj.used_records)
        ? obj.used_records
            .filter(
              (r): r is { phone: string; client_label: string; used_at: string } =>
                Boolean(r && typeof r === "object" && typeof r.phone === "string")
            )
            .map((r) => ({
              phone: normalizePromoPhone(r.phone),
              client_label:
                typeof r.client_label === "string" && r.client_label.trim()
                  ? r.client_label.trim()
                  : "-",
              used_at:
                typeof r.used_at === "string" && r.used_at
                  ? r.used_at
                  : new Date().toISOString(),
            }))
            .filter((r) => r.phone.length >= 8)
        : [],
      created_at:
        typeof obj.created_at === "string"
          ? obj.created_at
          : new Date().toISOString(),
      updated_at:
        typeof obj.updated_at === "string"
          ? obj.updated_at
          : new Date().toISOString(),
    });
  }
  return cleaned.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

function buildSeedDataBundle() {
  return {
    settings: structuredClone(DEFAULT_SITE_SETTINGS),
    products: structuredClone(DEFAULT_PRODUCTS),
    catalogStyles: PRODUCT_STYLES.map((s) => ({ ...s })),
    demoMusicTracks: [] as DemoMusicTrack[],
    promoCoupons: [] as PromoCoupon[],
    reviews: structuredClone(DEFAULT_REVIEWS),
    faqs: structuredClone(DEFAULT_FAQS),
  };
}

function countClientsByProductId(
  submissions: ClientSubmission[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const sub of submissions) {
    const key = sub.product_id?.trim();
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export async function getRawDataBundle() {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return buildSeedDataBundle();
  }

  const pg = getPgClient();
  if (!pg) {
    const store = await readLocalStore();
    const clientCounts = countClientsByProductId(store.client_submissions);
    return {
      settings: store.settings,
      products: [...store.products]
        .sort((a, b) => a.urutan - b.urutan)
        .map((p) => ({
          ...p,
          jumlah_terjual: clientCounts.get(p.id) ?? 0,
        })),
      catalogStyles: normalizeCatalogStyles(store.product_styles),
      demoMusicTracks: normalizeDemoMusicTracks(store.demo_music_tracks),
      promoCoupons: normalizePromoCoupons(store.promo_coupons),
      reviews: [...store.reviews].sort((a, b) => a.urutan - b.urutan),
      faqs: [...store.faqs].sort((a, b) => a.urutan - b.urutan),
    };
  }

  const [
    clientCountRows,
    kvStylesRows,
    settingsRows,
    productRows,
    reviewRows,
    faqRows,
  ] =
    await Promise.all([
      pg<{ product_id: string; count: number }[]>`
        SELECT elem->>'product_id' AS product_id, COUNT(*)::int AS count
        FROM amerta_kv,
             jsonb_array_elements(COALESCE(value->'client_submissions', '[]'::jsonb)) AS elem
        WHERE key = 'amerta_store'
          AND elem->>'product_id' IS NOT NULL
          AND elem->>'product_id' <> ''
        GROUP BY elem->>'product_id'
      `.catch(() => [] as { product_id: string; count: number }[]),
      pg<{ value: unknown }[]>`
        SELECT value
        FROM amerta_kv
        WHERE key = 'amerta_store'
        LIMIT 1
      `.catch((err) => {
        console.error("[amerta/db] kvStylesRows query failed:", err);
        return [] as { value: unknown }[];
      }),
      pg<SiteSettings[]>`
        SELECT id,
               tagline, hero_type, hero_media_url, hero_poster_url, hero_headline,
               hero_subheadline, hero_scroll_label, whatsapp_number, cta_navbar_text,
               cta_footer_text, cta_modal_text, wa_template_general, wa_template_product,
               keunggulan_items, footer_cta_title, instagram_url, email, service_hours,
               copyright_text, updated_at, updated_by
        FROM site_settings
        WHERE id = 'default'
        LIMIT 1
      `,
      pg<Product[]>`
        SELECT id, nama, slug, gaya, harga, harga_promo, promo_aktif, promo_mulai,
               promo_selesai, label_promo, featured_promo, jumlah_terjual,
               override_best_seller, media, deskripsi, fitur, link_demo, status,
               urutan, created_at, updated_at
        FROM products
        ORDER BY urutan ASC
      `,
      pg<ReviewItem[]>`
        SELECT id, nama_pasangan, kota, tanggal_acara, rating, teks, foto_url,
               urutan, is_published, created_at
        FROM reviews
        ORDER BY urutan ASC
      `,
      pg<FaqItem[]>`
        SELECT id, urutan, pertanyaan, jawaban, is_published, created_at
        FROM faqs
        ORDER BY urutan ASC
      `,
    ]);
  const clientCounts = new Map<string, number>();
  for (const row of clientCountRows) {
    if (row.product_id) clientCounts.set(row.product_id, row.count);
  }

  const rawSettings = settingsRows[0];
  const settings: SiteSettings = rawSettings
    ? {
        ...rawSettings,
        hero_type: rawSettings.hero_type === "video" ? "video" : "image",
        updated_at: new Date(rawSettings.updated_at).toISOString(),
      }
    : structuredClone(DEFAULT_SITE_SETTINGS);

  const mappedProducts: Product[] =
    productRows.length > 0
      ? productRows.map((row) => ({
          ...row,
          jumlah_terjual: clientCounts.get(row.id) ?? 0,
          promo_mulai: row.promo_mulai
            ? new Date(row.promo_mulai).toISOString()
            : null,
          promo_selesai: row.promo_selesai
            ? new Date(row.promo_selesai).toISOString()
            : null,
          status: row.status === "draft" ? "draft" : "published",
          created_at: new Date(row.created_at).toISOString(),
          updated_at: new Date(row.updated_at).toISOString(),
        }))
      : structuredClone(DEFAULT_PRODUCTS).map((p) => ({
          ...p,
          jumlah_terjual: clientCounts.get(p.id) ?? 0,
        }));

  const mappedReviews: ReviewItem[] =
    reviewRows.length > 0
      ? reviewRows.map((row) => ({
          ...row,
          created_at: new Date(row.created_at).toISOString(),
        }))
      : structuredClone(DEFAULT_REVIEWS);

  const mappedFaqs: FaqItem[] =
    faqRows.length > 0
      ? faqRows.map((row) => ({
          ...row,
          created_at: new Date(row.created_at).toISOString(),
        }))
      : structuredClone(DEFAULT_FAQS);

  const rawKvValue = kvStylesRows[0]?.value;
  let kvStoreObj: Record<string, unknown> = {};
  if (typeof rawKvValue === "string") {
    try {
      const parsed = JSON.parse(rawKvValue);
      if (parsed && typeof parsed === "object") {
        kvStoreObj = parsed as Record<string, unknown>;
      }
    } catch {
      kvStoreObj = {};
    }
  } else if (rawKvValue && typeof rawKvValue === "object") {
    kvStoreObj = rawKvValue as Record<string, unknown>;
  }

  return {
    settings,
    products: mappedProducts,
    catalogStyles: normalizeCatalogStyles(
      kvStoreObj.product_styles as ProductStyleItem[] | null | undefined
    ),
    demoMusicTracks: normalizeDemoMusicTracks(
      kvStoreObj.demo_music_tracks as DemoMusicTrack[] | null | undefined
    ),
    promoCoupons: normalizePromoCoupons(kvStoreObj.promo_coupons),
    reviews: mappedReviews,
    faqs: mappedFaqs,
  };
}

/**
 * Cached public site payload using Next.js 16 `'use cache'` + `cacheTag('amerta-public')`.
 * Revalidates automatically every few minutes (for scheduled promo start/end) AND immediately when admin publishes.
 */
export async function getPublicSiteBundle(): Promise<PublicSiteBundle> {
  "use cache";
  cacheTag(PUBLIC_CACHE_TAG);
  cacheLife("minutes");

  let raw: Awaited<ReturnType<typeof getRawDataBundle>>;
  if (process.env.NEXT_PHASE === "phase-production-build") {
    raw = buildSeedDataBundle();
  } else {
    try {
      raw = await withTimeout(
        getRawDataBundle(),
        PUBLIC_READ_TIMEOUT_MS,
        "getPublicSiteBundle"
      );
    } catch (err) {
      console.warn(
        "[amerta/db] getPublicSiteBundle falling back to seed data:",
        err instanceof Error ? err.message : String(err)
      );
      raw = buildSeedDataBundle();
    }
  }
  const now = new Date();
  const publishedProducts = raw.products.filter((p) => p.status === "published");
  const featured = selectFeaturedCatalog(publishedProducts, now);
  const runningCoupon = getRunningPromoCoupon(raw.promoCoupons, now);

  return {
    settings: raw.settings,
    products: publishedProducts,
    catalogStyles: raw.catalogStyles,
    demoMusicTracks: raw.demoMusicTracks,
    activePromoTeaser: toPublicPromoTeaser(runningCoupon),
    featured,
    reviews: raw.reviews.filter((r) => r.is_published),
    faqs: raw.faqs.filter((f) => f.is_published),
    referenceTime: now.toISOString(),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheTag(PUBLIC_CACHE_TAG);
  cacheLife("minutes");

  if (process.env.NEXT_PHASE === "phase-production-build") {
    return DEFAULT_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }

  try {
    const raw = await withTimeout(
      getRawDataBundle(),
      PUBLIC_READ_TIMEOUT_MS,
      "getProductBySlug"
    );
    return raw.products.find((p) => p.slug === slug) ?? null;
  } catch (err) {
    console.warn(
      "[amerta/db] getProductBySlug falling back to seed data:",
      err instanceof Error ? err.message : String(err)
    );
    return DEFAULT_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
}

export async function getAdminLogs(limit = 20): Promise<AdminLogItem[]> {
  const pg = getPgClient();
  if (!pg) {
    const store = await readLocalStore();
    return [...store.logs]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      .slice(0, limit);
  }
  const rows = await pg<AdminLogItem[]>`
    SELECT id, actor_email, action, entity_type, entity_label, created_at
    FROM admin_logs
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => ({
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  }));
}

export async function recordAdminLog(entry: {
  actor_email: string;
  action: string;
  entity_type: string;
  entity_label: string;
}): Promise<void> {
  const id = `log-${crypto.randomUUID()}`;
  const db = getDb();
  if (!db) {
    await mutateLocalStore((store) => {
      store.logs.unshift({
        id,
        ...entry,
        created_at: new Date().toISOString(),
      });
      store.logs = store.logs.slice(0, 60);
    });
    return;
  }

  await db.insert(adminLogs).values({
    id,
    actorEmail: entry.actor_email,
    action: entry.action,
    entityType: entry.entity_type,
    entityLabel: entry.entity_label,
  });
}

export async function updateSiteSettings(
  partial: Partial<SiteSettings>,
  actorEmail: string
): Promise<SiteSettings> {
  const db = getDb();
  const now = new Date();

  if (!db) {
    const updated = await mutateLocalStore((store) => {
      store.settings = {
        ...store.settings,
        ...partial,
        id: "default",
        updated_at: now.toISOString(),
        updated_by: actorEmail,
      };
      return store.settings;
    });
    await recordAdminLog({
      actor_email: actorEmail,
      action: "UPDATE",
      entity_type: "settings",
      entity_label: `Pengaturan situs (${Object.keys(partial).slice(0, 3).join(", ")})`,
    });
    return updated;
  }

  const current = (await getRawDataBundle()).settings;
  const merged: SiteSettings = {
    ...current,
    ...partial,
    id: "default",
    updated_at: now.toISOString(),
    updated_by: actorEmail,
  };

  await db
    .insert(siteSettings)
    .values({
      id: "default",
      tagline: merged.tagline,
      heroType: merged.hero_type,
      heroMediaUrl: merged.hero_media_url,
      heroPosterUrl: merged.hero_poster_url,
      heroHeadline: merged.hero_headline,
      heroSubheadline: merged.hero_subheadline,
      heroScrollLabel: merged.hero_scroll_label,
      whatsappNumber: merged.whatsapp_number,
      ctaNavbarText: merged.cta_navbar_text,
      ctaFooterText: merged.cta_footer_text,
      ctaModalText: merged.cta_modal_text,
      waTemplateGeneral: merged.wa_template_general,
      waTemplateProduct: merged.wa_template_product,
      keunggulanItems: merged.keunggulan_items,
      footerCtaTitle: merged.footer_cta_title,
      instagramUrl: merged.instagram_url,
      email: merged.email,
      serviceHours: merged.service_hours,
      copyrightText: merged.copyright_text,
      updatedAt: now,
      updatedBy: actorEmail,
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        tagline: merged.tagline,
        heroType: merged.hero_type,
        heroMediaUrl: merged.hero_media_url,
        heroPosterUrl: merged.hero_poster_url,
        heroHeadline: merged.hero_headline,
        heroSubheadline: merged.hero_subheadline,
        heroScrollLabel: merged.hero_scroll_label,
        whatsappNumber: merged.whatsapp_number,
        ctaNavbarText: merged.cta_navbar_text,
        ctaFooterText: merged.cta_footer_text,
        ctaModalText: merged.cta_modal_text,
        waTemplateGeneral: merged.wa_template_general,
        waTemplateProduct: merged.wa_template_product,
        keunggulanItems: merged.keunggulan_items,
        footerCtaTitle: merged.footer_cta_title,
        instagramUrl: merged.instagram_url,
        email: merged.email,
        serviceHours: merged.service_hours,
        copyrightText: merged.copyright_text,
        updatedAt: now,
        updatedBy: actorEmail,
      },
    });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "UPDATE",
    entity_type: "settings",
    entity_label: `Pengaturan situs (${Object.keys(partial).slice(0, 3).join(", ")})`,
  });

  return merged;
}

export async function saveProductRecord(
  input: Omit<Product, "id" | "created_at" | "updated_at"> & { id?: string },
  actorEmail: string
): Promise<Product> {
  const db = getDb();
  const now = new Date();
  const id = input.id || `prod-${crypto.randomUUID()}`;

  if (!db) {
    const saved = await mutateLocalStore((store) => {
      const idx = store.products.findIndex((p) => p.id === id);
      const record: Product = {
        ...input,
        id,
        created_at: idx >= 0 ? store.products[idx].created_at : now.toISOString(),
        updated_at: now.toISOString(),
      };
      if (idx >= 0) {
        store.products[idx] = record;
      } else {
        store.products.push(record);
      }
      return record;
    });
    await recordAdminLog({
      actor_email: actorEmail,
      action: input.id ? "UPDATE" : "CREATE",
      entity_type: "product",
      entity_label: saved.nama,
    });
    return saved;
  }

  await db
    .insert(products)
    .values({
      id,
      nama: input.nama,
      slug: input.slug,
      gaya: input.gaya,
      harga: input.harga,
      hargaPromo: input.harga_promo,
      promoAktif: input.promo_aktif,
      promoMulai: input.promo_mulai ? new Date(input.promo_mulai) : null,
      promoSelesai: input.promo_selesai ? new Date(input.promo_selesai) : null,
      labelPromo: input.label_promo,
      featuredPromo: input.featured_promo,
      jumlahTerjual: input.jumlah_terjual,
      overrideBestSeller: input.override_best_seller,
      media: input.media,
      deskripsi: input.deskripsi,
      fitur: input.fitur,
      linkDemo: input.link_demo,
      status: input.status,
      urutan: input.urutan,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: products.id,
      set: {
        nama: input.nama,
        slug: input.slug,
        gaya: input.gaya,
        harga: input.harga,
        hargaPromo: input.harga_promo,
        promoAktif: input.promo_aktif,
        promoMulai: input.promo_mulai ? new Date(input.promo_mulai) : null,
        promoSelesai: input.promo_selesai ? new Date(input.promo_selesai) : null,
        labelPromo: input.label_promo,
        featuredPromo: input.featured_promo,
        jumlahTerjual: input.jumlah_terjual,
        overrideBestSeller: input.override_best_seller,
        media: input.media,
        deskripsi: input.deskripsi,
        fitur: input.fitur,
        linkDemo: input.link_demo,
        status: input.status,
        urutan: input.urutan,
        updatedAt: now,
      },
    });

  await recordAdminLog({
    actor_email: actorEmail,
    action: input.id ? "UPDATE" : "CREATE",
    entity_type: "product",
    entity_label: input.nama,
  });

  return {
    ...input,
    id,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
  };
}

export async function resetAllProductPricesRecord(
  actorEmail: string
): Promise<{ updatedCount: number; totalCount: number }> {
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();

  if (!db) {
    const result = await mutateLocalStore((store) => {
      let updatedCount = 0;
      for (let i = 0; i < store.products.length; i++) {
        const p = store.products[i];
        if (!productNeedsPriceReset(p)) continue;
        store.products[i] = {
          ...p,
          harga: getPackageDefaultPrice(p),
          promo_aktif: false,
          harga_promo: null,
          promo_mulai: null,
          promo_selesai: null,
          label_promo: null,
          featured_promo: false,
          updated_at: nowIso,
        };
        updatedCount += 1;
      }
      return { updatedCount, totalCount: store.products.length };
    });

    if (result.updatedCount > 0) {
      await recordAdminLog({
        actor_email: actorEmail,
        action: "RESET_PRICES",
        entity_type: "product",
        entity_label: `Reset harga & hapus promo (${result.updatedCount} desain)`,
      });
    }
    return result;
  }

  const rows = await db.select().from(products);
  const toUpdate = rows
    .map((row) => {
      const candidate = {
        gaya: (row.gaya ?? []) as Product["gaya"],
        fitur: (row.fitur ?? []) as string[],
        harga: row.harga,
        promo_aktif: row.promoAktif,
        harga_promo: row.hargaPromo,
        promo_mulai: row.promoMulai ? row.promoMulai.toISOString() : null,
        promo_selesai: row.promoSelesai ? row.promoSelesai.toISOString() : null,
        label_promo: row.labelPromo,
        featured_promo: row.featuredPromo,
      };
      if (!productNeedsPriceReset(candidate)) return null;
      return { id: row.id, harga: getPackageDefaultPrice(candidate) };
    })
    .filter((item): item is { id: string; harga: number } => item !== null);

  if (toUpdate.length > 0) {
    await db.transaction(async (tx) => {
      for (const item of toUpdate) {
        await tx
          .update(products)
          .set({
            harga: item.harga,
            hargaPromo: null,
            promoAktif: false,
            promoMulai: null,
            promoSelesai: null,
            labelPromo: null,
            featuredPromo: false,
            updatedAt: now,
          })
          .where(eq(products.id, item.id));
      }
    });

    await recordAdminLog({
      actor_email: actorEmail,
      action: "RESET_PRICES",
      entity_type: "product",
      entity_label: `Reset harga & hapus promo (${toUpdate.length} desain)`,
    });
  }

  return { updatedCount: toUpdate.length, totalCount: rows.length };
}

export async function saveCatalogStyleRecord(
  input: ProductStyleItem,
  actorEmail: string
): Promise<ProductStyleItem[]> {
  const value = input.value.trim().toLowerCase();
  const label = input.label.trim();
  const group = input.group?.trim();
  const entry: ProductStyleItem = group
    ? { value, label, group }
    : { value, label };

  const updated = await mutateLocalStore((store) => {
    const current = normalizeCatalogStyles(store.product_styles);
    const idx = current.findIndex((item) => item.value === value);
    if (idx >= 0) {
      current[idx] = entry;
    } else {
      current.push(entry);
    }
    store.product_styles = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "UPSERT_STYLE",
    entity_type: "catalog_style",
    entity_label: `${entry.label} (${entry.value})`,
  });

  return updated;
}

export async function deleteCatalogStyleRecord(
  value: string,
  actorEmail: string
): Promise<ProductStyleItem[]> {
  const target = value.trim().toLowerCase();
  const updated = await mutateLocalStore((store) => {
    const current = normalizeCatalogStyles(store.product_styles);
    const next = current.filter((item) => item.value !== target);
    store.product_styles = next.length > 0 ? next : PRODUCT_STYLES.map((s) => ({ ...s }));
    return store.product_styles;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "DELETE_STYLE",
    entity_type: "catalog_style",
    entity_label: target,
  });

  return updated;
}

export async function saveDemoMusicTrackRecord(
  input: {
    id?: string;
    title: string;
    audio_url: string;
    style_keys: string[];
  },
  actorEmail: string
): Promise<{
  tracks: DemoMusicTrack[];
  saved: DemoMusicTrack;
  previousAudioUrl?: string;
}> {
  const nowIso = new Date().toISOString();
  const id = input.id?.trim() || `dmusic-${crypto.randomUUID()}`;
  const title = input.title.trim();
  const audioUrl = input.audio_url.trim();
  const normalizedKeys = Array.from(
    new Set(
      input.style_keys
        .map((k) => normalizeDemoMusicStyleKey(k))
        .filter(Boolean)
    )
  );

  if (normalizedKeys.length === 0) {
    throw new Error("Pilih minimal satu style untuk lagu ini.");
  }

  let savedTrack!: DemoMusicTrack;
  let previousAudioUrl: string | undefined;

  const tracks = await mutateLocalStore((store) => {
    const current = normalizeDemoMusicTracks(store.demo_music_tracks);
    const assignedMap = getAssignedDemoMusicStyleMap(current, id);

    for (const key of normalizedKeys) {
      const conflict = assignedMap.get(key);
      if (conflict) {
        throw new Error(
          `Style "${key}" sudah dipakai oleh lagu "${conflict.title}". Lepas atau hapus lagu tersebut terlebih dahulu.`
        );
      }
    }

    const idx = current.findIndex((item) => item.id === id);
    if (idx >= 0) {
      if (current[idx].audio_url !== audioUrl) {
        previousAudioUrl = current[idx].audio_url;
      }
      savedTrack = {
        ...current[idx],
        title,
        audio_url: audioUrl,
        style_keys: normalizedKeys,
        updated_at: nowIso,
      };
      current[idx] = savedTrack;
    } else {
      savedTrack = {
        id,
        title,
        audio_url: audioUrl,
        style_keys: normalizedKeys,
        created_at: nowIso,
        updated_at: nowIso,
      };
      current.push(savedTrack);
    }

    store.demo_music_tracks = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "UPSERT_DEMO_MUSIC",
    entity_type: "demo_music",
    entity_label: `${savedTrack.title} [${savedTrack.style_keys.join(", ")}]`,
  });

  return { tracks, saved: savedTrack, previousAudioUrl };
}

export async function deleteDemoMusicTrackRecord(
  id: string,
  actorEmail: string
): Promise<{ tracks: DemoMusicTrack[]; deletedAudioUrl?: string; deletedTitle?: string }> {
  const targetId = id.trim();
  let deletedAudioUrl: string | undefined;
  let deletedTitle: string | undefined;

  const tracks = await mutateLocalStore((store) => {
    const current = normalizeDemoMusicTracks(store.demo_music_tracks);
    const target = current.find((item) => item.id === targetId);
    if (target) {
      deletedAudioUrl = target.audio_url;
      deletedTitle = target.title;
    }
    const next = current.filter((item) => item.id !== targetId);
    store.demo_music_tracks = next;
    return next;
  });

  if (deletedTitle) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "DELETE_DEMO_MUSIC",
      entity_type: "demo_music",
      entity_label: deletedTitle,
    });
  }

  return { tracks, deletedAudioUrl, deletedTitle };
}

export async function getPromoCouponsStrict(): Promise<PromoCoupon[]> {
  const pg = getPgClient();
  if (pg) {
    const rows = await pg<{ value: unknown }[]>`
      SELECT value
      FROM amerta_kv
      WHERE key = 'amerta_store'
      LIMIT 1
    `;
    const rawVal = rows[0]?.value;
    let obj: Record<string, unknown> = {};
    if (typeof rawVal === "string") {
      try {
        const parsed = JSON.parse(rawVal);
        if (parsed && typeof parsed === "object") {
          obj = parsed as Record<string, unknown>;
        }
      } catch {
        obj = {};
      }
    } else if (rawVal && typeof rawVal === "object") {
      obj = rawVal as Record<string, unknown>;
    }
    return normalizePromoCoupons(obj.promo_coupons);
  }
  const store = await readLocalStore({ strict: true });
  return normalizePromoCoupons(store.promo_coupons);
}

export class ActivePromoConflictError extends Error {
  public readonly activeCode: string;
  public readonly coupons: PromoCoupon[];
  constructor(activeCode: string, coupons: PromoCoupon[]) {
    super(
      `Masih ada promo aktif yang berjalan (${activeCode}). Nonaktifkan otomatis dan ganti dengan promo baru?`
    );
    this.name = "ActivePromoConflictError";
    this.activeCode = activeCode;
    this.coupons = coupons;
  }
}

export async function upsertPromoCouponRecord(
  input: {
    id?: string;
    code: string;
    title: string;
    discount_type: "percent" | "fixed";
    discount_value: number;
    target_type: "all" | "style" | "package";
    target_values: string[];
    starts_at?: string | null;
    expires_at: string;
    is_active: boolean;
    popup_image_url?: string | null;
    replace_active?: boolean;
  },
  actorEmail: string
): Promise<{ coupons: PromoCoupon[]; saved: PromoCoupon; replacedCodes: string[] }> {
  const nowIso = new Date().toISOString();
  const id = input.id?.trim() || `promo-${crypto.randomUUID().slice(0, 8)}`;
  const code = normalizePromoCode(input.code);
  const title = input.title.trim();
  const targetValues =
    input.target_type === "all"
      ? []
      : Array.from(new Set(input.target_values.map((v) => v.trim()).filter(Boolean)));
  const startsAt = input.starts_at?.trim()
    ? new Date(input.starts_at.trim()).toISOString()
    : null;
  const expiresAt = new Date(input.expires_at.trim()).toISOString();
  const popupImageUrl = input.popup_image_url?.trim() || null;

  let savedCoupon!: PromoCoupon;
  const replacedCodes: string[] = [];

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const blockingOthers = current.filter(
      (c) => c.id !== id && isCouponBlockingNewPromo(c, nowIso)
    );

    const willBeBlocking =
      input.is_active &&
      new Date(expiresAt).getTime() > new Date(nowIso).getTime();

    if (willBeBlocking && blockingOthers.length > 0) {
      if (!input.replace_active) {
        throw new ActivePromoConflictError(blockingOthers[0].code, current);
      }
      for (const prev of blockingOthers) {
        prev.is_active = false;
        prev.updated_at = nowIso;
        replacedCodes.push(prev.code);
      }
    }

    const idx = current.findIndex((c) => c.id === id);
    if (idx >= 0) {
      savedCoupon = {
        ...current[idx],
        code,
        title,
        discount_type: input.discount_type,
        discount_value: input.discount_value,
        target_type: input.target_type,
        target_values: targetValues,
        starts_at: startsAt,
        expires_at: expiresAt,
        is_active: input.is_active,
        popup_image_url: popupImageUrl,
        updated_at: nowIso,
      };
      current[idx] = savedCoupon;
    } else {
      savedCoupon = {
        id,
        code,
        title,
        discount_type: input.discount_type,
        discount_value: input.discount_value,
        target_type: input.target_type,
        target_values: targetValues,
        starts_at: startsAt,
        expires_at: expiresAt,
        is_active: input.is_active,
        popup_image_url: popupImageUrl,
        created_at: nowIso,
        updated_at: nowIso,
      };
      current.unshift(savedCoupon);
    }

    store.promo_coupons = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action:
      replacedCodes.length > 0
        ? "REPLACE_PROMO_COUPON"
        : "UPSERT_PROMO_COUPON",
    entity_type: "promo_coupon",
    entity_label:
      replacedCodes.length > 0
        ? `${savedCoupon.code} (gantikan: ${replacedCodes.join(", ")})`
        : `${savedCoupon.code} (${savedCoupon.title})`,
  });

  return { coupons, saved: savedCoupon, replacedCodes };
}

export async function togglePromoCouponActiveRecord(
  id: string,
  isActive: boolean,
  actorEmail: string
): Promise<PromoCoupon[]> {
  const nowIso = new Date().toISOString();
  let label = id;

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const target = current.find((c) => c.id === id);
    if (!target) {
      throw new Error("Kupon promo tidak ditemukan.");
    }
    label = target.code;

    if (isActive) {
      if (new Date(target.expires_at).getTime() <= new Date(nowIso).getTime()) {
        throw new Error(
          `Promo ${target.code} sudah melewati masa berlaku. Ubah tanggal berakhirnya terlebih dahulu.`
        );
      }
      const blockingOther = current.find(
        (c) => c.id !== id && isCouponBlockingNewPromo(c, nowIso)
      );
      if (blockingOther) {
        throw new Error(
          `Masih ada promo aktif yang berjalan (${blockingOther.code}). Nonaktifkan terlebih dahulu.`
        );
      }
    }

    target.is_active = isActive;
    target.updated_at = nowIso;
    store.promo_coupons = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: isActive ? "ACTIVATE_PROMO_COUPON" : "DEACTIVATE_PROMO_COUPON",
    entity_type: "promo_coupon",
    entity_label: label,
  });

  return coupons;
}

export async function deletePromoCouponRecord(
  id: string,
  actorEmail: string
): Promise<PromoCoupon[]> {
  let deletedCode: string | undefined;

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const target = current.find((c) => c.id === id);
    deletedCode = target?.code;
    const next = current.filter((c) => c.id !== id);
    store.promo_coupons = next;
    return next;
  });

  if (deletedCode) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "DELETE_PROMO_COUPON",
      entity_type: "promo_coupon",
      entity_label: deletedCode,
    });
  }

  return coupons;
}

export async function updatePromoCouponImageRecord(
  id: string,
  popupImageUrl: string | null,
  actorEmail: string
): Promise<PromoCoupon[]> {
  const nowIso = new Date().toISOString();
  let label = id;
  const normalizedUrl = popupImageUrl?.trim() || null;

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const target = current.find((c) => c.id === id);
    if (!target) {
      throw new Error("Kupon promo tidak ditemukan.");
    }
    label = target.code;
    target.popup_image_url = normalizedUrl;
    target.updated_at = nowIso;
    store.promo_coupons = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "UPDATE_PROMO_IMAGE",
    entity_type: "promo_coupon",
    entity_label: label,
  });

  return coupons;
}

export async function validatePromoCouponByCode(
  rawCode: string,
  referenceTime?: string
): Promise<
  | { valid: true; coupon: PromoCoupon }
  | { valid: false; message: string }
> {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    return { valid: false, message: "Masukkan kode promo terlebih dahulu." };
  }

  const raw = await getRawDataBundle();
  const now = referenceTime ? new Date(referenceTime).getTime() : Date.now();
  const matched = raw.promoCoupons.find((c) => normalizePromoCode(c.code) === code);

  if (!matched) {
    return { valid: false, message: `Kode promo "${code}" tidak ditemukan.` };
  }
  if (!matched.is_active) {
    return { valid: false, message: `Promo "${code}" sedang tidak aktif.` };
  }
  if (matched.starts_at && now < new Date(matched.starts_at).getTime()) {
    return { valid: false, message: `Promo "${code}" belum mulai berlaku.` };
  }
  if (now > new Date(matched.expires_at).getTime()) {
    return {
      valid: false,
      message: `Masa berlaku promo "${code}" sudah berakhir.`,
    };
  }

  return { valid: true, coupon: matched };
}

export async function recordPromoCouponUsageRecord(
  input: {
    code: string;
    phone: string;
    clientLabel: string;
  },
  actorEmail: string
): Promise<PromoCoupon[]> {
  const code = normalizePromoCode(input.code);
  const phone = normalizePromoPhone(input.phone);
  const clientLabel = input.clientLabel.trim() || "Klien";
  const nowIso = new Date().toISOString();

  if (!code) {
    throw new Error("Kode kupon tidak valid.");
  }
  if (phone.length < 8) {
    throw new Error(
      "Nomor WhatsApp klien wajib diisi (minimal 8 digit) saat mencatat penggunaan kupon promo."
    );
  }

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const target = current.find((c) => normalizePromoCode(c.code) === code);
    if (!target) {
      throw new Error(`Kupon promo "${code}" tidak ditemukan.`);
    }

    const existingRecords = Array.isArray(target.used_records)
      ? target.used_records
      : [];
    const duplicate = existingRecords.find(
      (r) => normalizePromoPhone(r.phone) === phone
    );
    if (duplicate) {
      throw new Error(
        `Nomor WhatsApp (${phone}) sudah pernah menggunakan kupon "${target.code}" atas nama "${duplicate.client_label}". 1 klien hanya boleh memakai 1 kupon.`
      );
    }

    target.used_records = [
      { phone, client_label: clientLabel, used_at: nowIso },
      ...existingRecords,
    ];
    target.updated_at = nowIso;
    store.promo_coupons = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "USE_PROMO_COUPON",
    entity_type: "promo_coupon",
    entity_label: `${code} → ${clientLabel} (${phone})`,
  });

  return coupons;
}

export async function removePromoCouponUsageRecord(
  couponId: string,
  phone: string,
  actorEmail: string
): Promise<PromoCoupon[]> {
  const normalizedPhone = normalizePromoPhone(phone);
  const nowIso = new Date().toISOString();
  let label = couponId;

  const coupons = await mutateLocalStore((store) => {
    const current = normalizePromoCoupons(store.promo_coupons);
    const target = current.find((c) => c.id === couponId);
    if (!target) {
      throw new Error("Kupon promo tidak ditemukan.");
    }
    label = target.code;
    target.used_records = (target.used_records ?? []).filter(
      (r) => normalizePromoPhone(r.phone) !== normalizedPhone
    );
    target.updated_at = nowIso;
    store.promo_coupons = current;
    return current;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "REMOVE_PROMO_USAGE",
    entity_type: "promo_coupon",
    entity_label: `${label} (hapus ${normalizedPhone})`,
  });

  return coupons;
}

export async function deleteProductRecord(
  id: string,
  actorEmail: string
): Promise<void> {
  const db = getDb();
  let label = id;

  if (!db) {
    await mutateLocalStore((store) => {
      const target = store.products.find((p) => p.id === id);
      if (target) label = target.nama;
      store.products = store.products.filter((p) => p.id !== id);
    });
  } else {
    const found = await db
      .select({ nama: products.nama })
      .from(products)
      .where(eq(products.id, id))
      .limit(1);
    if (found[0]) label = found[0].nama;
    await db.delete(products).where(eq(products.id, id));
  }

  await recordAdminLog({
    actor_email: actorEmail,
    action: "DELETE",
    entity_type: "product",
    entity_label: label,
  });
}

export async function saveFaqRecord(
  input: Omit<FaqItem, "id" | "created_at"> & { id?: string },
  actorEmail: string
): Promise<FaqItem> {
  const db = getDb();
  const now = new Date();
  const id = input.id || `faq-${crypto.randomUUID()}`;

  if (!db) {
    const saved = await mutateLocalStore((store) => {
      const idx = store.faqs.findIndex((f) => f.id === id);
      const record: FaqItem = {
        ...input,
        id,
        created_at: idx >= 0 ? store.faqs[idx].created_at : now.toISOString(),
      };
      if (idx >= 0) store.faqs[idx] = record;
      else store.faqs.push(record);
      return record;
    });
    await recordAdminLog({
      actor_email: actorEmail,
      action: input.id ? "UPDATE" : "CREATE",
      entity_type: "faq",
      entity_label: saved.pertanyaan.slice(0, 60),
    });
    return saved;
  }

  await db
    .insert(faqs)
    .values({
      id,
      urutan: input.urutan,
      pertanyaan: input.pertanyaan,
      jawaban: input.jawaban,
      isPublished: input.is_published,
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: faqs.id,
      set: {
        urutan: input.urutan,
        pertanyaan: input.pertanyaan,
        jawaban: input.jawaban,
        isPublished: input.is_published,
      },
    });

  await recordAdminLog({
    actor_email: actorEmail,
    action: input.id ? "UPDATE" : "CREATE",
    entity_type: "faq",
    entity_label: input.pertanyaan.slice(0, 60),
  });

  return {
    ...input,
    id,
    created_at: now.toISOString(),
  };
}

export async function deleteFaqRecord(
  id: string,
  actorEmail: string
): Promise<void> {
  const db = getDb();
  if (!db) {
    await mutateLocalStore((store) => {
      store.faqs = store.faqs.filter((f) => f.id !== id);
    });
  } else {
    await db.delete(faqs).where(eq(faqs.id, id));
  }
  await recordAdminLog({
    actor_email: actorEmail,
    action: "DELETE",
    entity_type: "faq",
    entity_label: id,
  });
}

export async function saveReviewRecord(
  input: Omit<ReviewItem, "id" | "created_at"> & { id?: string },
  actorEmail: string
): Promise<ReviewItem> {
  const db = getDb();
  const now = new Date();
  const id = input.id || `rev-${crypto.randomUUID()}`;

  if (!db) {
    const saved = await mutateLocalStore((store) => {
      const idx = store.reviews.findIndex((r) => r.id === id);
      const record: ReviewItem = {
        ...input,
        id,
        created_at: idx >= 0 ? store.reviews[idx].created_at : now.toISOString(),
      };
      if (idx >= 0) store.reviews[idx] = record;
      else store.reviews.push(record);
      return record;
    });
    await recordAdminLog({
      actor_email: actorEmail,
      action: input.id ? "UPDATE" : "CREATE",
      entity_type: "review",
      entity_label: saved.nama_pasangan,
    });
    return saved;
  }

  await db
    .insert(reviews)
    .values({
      id,
      namaPasangan: input.nama_pasangan,
      kota: input.kota,
      tanggalAcara: input.tanggal_acara,
      rating: input.rating,
      teks: input.teks,
      fotoUrl: input.foto_url,
      urutan: input.urutan,
      isPublished: input.is_published,
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: reviews.id,
      set: {
        namaPasangan: input.nama_pasangan,
        kota: input.kota,
        tanggalAcara: input.tanggal_acara,
        rating: input.rating,
        teks: input.teks,
        fotoUrl: input.foto_url,
        urutan: input.urutan,
        isPublished: input.is_published,
      },
    });

  await recordAdminLog({
    actor_email: actorEmail,
    action: input.id ? "UPDATE" : "CREATE",
    entity_type: "review",
    entity_label: input.nama_pasangan,
  });

  return {
    ...input,
    id,
    created_at: now.toISOString(),
  };
}

export async function deleteReviewRecord(
  id: string,
  actorEmail: string
): Promise<void> {
  const db = getDb();
  if (!db) {
    await mutateLocalStore((store) => {
      store.reviews = store.reviews.filter((r) => r.id !== id);
    });
  } else {
    await db.delete(reviews).where(eq(reviews.id, id));
  }
  await recordAdminLog({
    actor_email: actorEmail,
    action: "DELETE",
    entity_type: "review",
    entity_label: id,
  });
}

export async function recordAnalyticsEvent(input: {
  event_name: string;
  product_id?: string | null;
  product_name?: string | null;
  metadata?: Record<string, string | number | boolean>;
}): Promise<void> {
  const id = `evt-${crypto.randomUUID()}`;
  const db = getDb();
  if (!db) {
    await mutateLocalStore((store) => {
      store.analytics.push({
        id,
        event_name: input.event_name,
        product_id: input.product_id ?? null,
        product_name: input.product_name ?? null,
        created_at: new Date().toISOString(),
      });
      if (store.analytics.length > 2000) {
        store.analytics = store.analytics.slice(-1500);
      }
    });
    return;
  }

  await db.insert(analyticsEvents).values({
    id,
    eventName: input.event_name,
    productId: input.product_id ?? null,
    productName: input.product_name ?? null,
    metadata: input.metadata ?? {},
  });
}

const JAKARTA_TZ = "Asia/Jakarta";

function formatDateKeyJakarta(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: JAKARTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDayLabelJakarta(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  }).format(dt);
}

function buildLast7DaysKeys(): string[] {
  const todayKey = formatDateKeyJakarta(new Date());
  const [y, m, d] = todayKey.split("-").map(Number);
  const base = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(base.getTime() - i * 86_400_000);
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(dt.getUTCDate()).padStart(2, "0");
    keys.push(`${yy}-${mm}-${dd}`);
  }
  return keys;
}

function resolveCanonicalAnalyticsProduct(
  productId: string,
  fallbackName: string | null,
  productNameById: Map<string, string>
): { product_id: string; product_name: string } | null {
  const matchedTemplate = ACTIVE_TEMPLATES.find((tpl) =>
    tpl.productIds.includes(productId)
  );

  let canonicalId = productId;
  if (!productNameById.has(productId) && matchedTemplate) {
    const existingAliasId = matchedTemplate.productIds.find((id) =>
      productNameById.has(id)
    );
    canonicalId = existingAliasId ?? matchedTemplate.productIds[0] ?? productId;
  }

  const latestName =
    productNameById.get(canonicalId) ??
    matchedTemplate?.label ??
    fallbackName?.trim() ??
    "";

  if (!latestName) return null;
  return { product_id: canonicalId, product_name: latestName };
}

function mergeTopProducts(
  rows: { product_id: string | null; product_name: string | null; count: number }[],
  productNameById: Map<string, string>
): { product_id: string; product_name: string; count: number }[] {
  const merged = new Map<string, { product_id: string; product_name: string; count: number }>();

  for (const row of rows) {
    if (!row.product_id) continue;
    const resolved = resolveCanonicalAnalyticsProduct(
      row.product_id,
      row.product_name,
      productNameById
    );
    if (!resolved) continue;

    const existing = merged.get(resolved.product_id);
    if (existing) {
      existing.count += row.count;
      existing.product_name = resolved.product_name;
    } else {
      merged.set(resolved.product_id, {
        product_id: resolved.product_id,
        product_name: resolved.product_name,
        count: row.count,
      });
    }
  }

  return [...merged.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
}

export async function getAnalyticsSummary(): Promise<AnalyticsCounts> {
  const pg = getPgClient();
  const last7Keys = buildLast7DaysKeys();
  const currentMonthPrefix = last7Keys[last7Keys.length - 1].slice(0, 7);

  if (pg) {
    const [eventCounts, topRows, dailyRows, monthlyTopRows, productRows] = await Promise.all([
      pg<{ event_name: string; count: number }[]>`
        SELECT event_name, COUNT(*)::int AS count
        FROM analytics_events
        GROUP BY event_name
      `,
      pg<{ product_id: string | null; product_name: string | null; count: number }[]>`
        SELECT product_id,
               (ARRAY_AGG(product_name ORDER BY created_at DESC) FILTER (WHERE product_name IS NOT NULL))[1] AS product_name,
               COUNT(*)::int AS count
        FROM analytics_events
        WHERE product_id IS NOT NULL
        GROUP BY product_id
        ORDER BY COUNT(*) DESC
      `,
      pg<{ day: string; count: number }[]>`
        SELECT to_char((created_at AT TIME ZONE 'Asia/Jakarta')::date, 'YYYY-MM-DD') AS day,
               COUNT(*)::int AS count
        FROM analytics_events
        WHERE event_name = 'page_view'
          AND (created_at AT TIME ZONE 'Asia/Jakarta')::date >= ((NOW() AT TIME ZONE 'Asia/Jakarta')::date - INTERVAL '6 days')
        GROUP BY day
        ORDER BY day ASC
      `,
      pg<{ product_id: string | null; product_name: string | null; count: number }[]>`
        SELECT product_id,
               (ARRAY_AGG(product_name ORDER BY created_at DESC) FILTER (WHERE product_name IS NOT NULL))[1] AS product_name,
               COUNT(*)::int AS count
        FROM analytics_events
        WHERE product_id IS NOT NULL
          AND date_trunc('month', created_at AT TIME ZONE 'Asia/Jakarta') = date_trunc('month', NOW() AT TIME ZONE 'Asia/Jakarta')
        GROUP BY product_id
        ORDER BY COUNT(*) DESC
      `,
      pg<{ id: string; nama: string }[]>`
        SELECT id, nama FROM products
      `,
    ]);

    const productNameById = new Map<string, string>();
    for (const p of productRows) {
      if (p.id && p.nama) {
        productNameById.set(p.id, p.nama);
      }
    }

    let website_visits = 0;
    let wa_clicks = 0;
    let detail_clicks = 0;
    let demo_clicks = 0;
    let filter_uses = 0;

    for (const row of eventCounts) {
      if (row.event_name === "page_view") website_visits = row.count;
      if (row.event_name === "cta_whatsapp") wa_clicks = row.count;
      if (row.event_name === "see_detail") detail_clicks = row.count;
      if (row.event_name === "view_demo") demo_clicks = row.count;
      if (row.event_name === "catalog_filter") filter_uses = row.count;
    }

    const top_products = mergeTopProducts(topRows, productNameById);

    const dailyMap = new Map<string, number>();
    for (const row of dailyRows) {
      dailyMap.set(row.day, row.count);
    }
    const daily_visits = last7Keys.map((date) => ({
      date,
      label: formatDayLabelJakarta(date),
      count: dailyMap.get(date) ?? 0,
    }));

    const monthly_top_products = mergeTopProducts(monthlyTopRows, productNameById);

    return {
      website_visits,
      wa_clicks,
      detail_clicks,
      demo_clicks,
      filter_uses,
      top_products,
      daily_visits,
      monthly_top_products,
    };
  }

  const store = await readLocalStore();
  const rows = store.analytics;
  const productNameById = new Map<string, string>();
  for (const p of store.products ?? []) {
    if (p.id && p.nama) {
      productNameById.set(p.id, p.nama);
    }
  }

  let website_visits = 0;
  let wa_clicks = 0;
  let detail_clicks = 0;
  let demo_clicks = 0;
  let filter_uses = 0;
  const productMap = new Map<string, { product_id: string; product_name: string; count: number }>();
  const monthlyProductMap = new Map<string, { product_id: string; product_name: string; count: number }>();
  const dailyMap = new Map<string, number>();

  for (const row of rows) {
    const rowDate = row.created_at ? new Date(row.created_at) : null;
    const rowDayKey =
      rowDate && !Number.isNaN(rowDate.getTime())
        ? formatDateKeyJakarta(rowDate)
        : null;

    if (row.event_name === "page_view") {
      website_visits++;
      if (rowDayKey && last7Keys.includes(rowDayKey)) {
        dailyMap.set(rowDayKey, (dailyMap.get(rowDayKey) ?? 0) + 1);
      }
    }
    if (row.event_name === "cta_whatsapp") wa_clicks++;
    if (row.event_name === "see_detail") detail_clicks++;
    if (row.event_name === "view_demo") demo_clicks++;
    if (row.event_name === "catalog_filter") filter_uses++;

    if (row.product_id) {
      const resolved = resolveCanonicalAnalyticsProduct(
        row.product_id,
        row.product_name,
        productNameById
      );
      if (resolved) {
        const existing = productMap.get(resolved.product_id);
        if (existing) {
          existing.count += 1;
          existing.product_name = resolved.product_name;
        } else {
          productMap.set(resolved.product_id, {
            product_id: resolved.product_id,
            product_name: resolved.product_name,
            count: 1,
          });
        }

        if (rowDayKey && rowDayKey.startsWith(currentMonthPrefix)) {
          const existingMonth = monthlyProductMap.get(resolved.product_id);
          if (existingMonth) {
            existingMonth.count += 1;
            existingMonth.product_name = resolved.product_name;
          } else {
            monthlyProductMap.set(resolved.product_id, {
              product_id: resolved.product_id,
              product_name: resolved.product_name,
              count: 1,
            });
          }
        }
      }
    }
  }

  const top_products = [...productMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const monthly_top_products = [...monthlyProductMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const daily_visits = last7Keys.map((date) => ({
    date,
    label: formatDayLabelJakarta(date),
    count: dailyMap.get(date) ?? 0,
  }));

  return {
    website_visits,
    wa_clicks,
    detail_clicks,
    demo_clicks,
    filter_uses,
    top_products,
    daily_visits,
    monthly_top_products,
  };
}

export async function getPortfolioItems(): Promise<PortfolioItem[]> {
  const store = await readLocalStore();
  return [...(store.portfolios ?? [])].sort((a, b) => a.urutan - b.urutan);
}

export async function savePortfolioItemRecord(
  input: Omit<PortfolioItem, "id"> & { id?: string },
  actorEmail: string
): Promise<PortfolioItem> {
  const id = input.id || `porto-${crypto.randomUUID()}`;
  const record: PortfolioItem = {
    id,
    category: input.category,
    title: input.title.trim(),
    cover_url: input.cover_url.trim(),
    link_url: input.link_url.trim(),
    description: input.description.trim(),
    urutan: Number.isFinite(input.urutan) ? input.urutan : 0,
  };

  await mutateLocalStore((store) => {
    const list = store.portfolios ?? [];
    const idx = list.findIndex((p) => p.id === id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.push(record);
    }
    store.portfolios = list;
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: input.id ? "UPDATE" : "CREATE",
    entity_type: "portfolio",
    entity_label: `${record.title} (${record.category})`,
  });

  return record;
}

export async function deletePortfolioItemRecord(
  id: string,
  actorEmail: string
): Promise<void> {
  const removed = await mutateLocalStore((store) => {
    const list = store.portfolios ?? [];
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0) return null;
    const [target] = list.splice(idx, 1);
    store.portfolios = list;
    return target;
  });

  if (removed) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "DELETE",
      entity_type: "portfolio",
      entity_label: removed.title,
    });
  }
}

export async function getAdminStoreSnapshot(): Promise<{
  clientSubmissions: ClientSubmission[];
  portfolios: PortfolioItem[];
}> {
  const store = await readLocalStore({ strict: true });
  return {
    clientSubmissions: [...store.client_submissions].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    ),
    portfolios: [...(store.portfolios ?? [])].sort((a, b) => a.urutan - b.urutan),
  };
}

export async function getClientSubmissions(): Promise<ClientSubmission[]> {
  const store = await readLocalStore();
  return [...store.client_submissions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

function matchesOperatorOrClientToken(
  c: ClientSubmission,
  keyOrToken: string
): boolean {
  if (!keyOrToken) return false;
  if (c.token === keyOrToken) return true;
  return deriveOperatorAccessKey(c.id, c.token) === keyOrToken;
}

function generateSecureOperatorPin(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export async function getClientSubmissionByToken(
  token: string
): Promise<ClientSubmission | null> {
  const store = await readLocalStore();
  return store.client_submissions.find((c) => c.token === token) ?? null;
}

export async function getClientSubmissionByOperatorKey(
  keyOrToken: string
): Promise<ClientSubmission | null> {
  const store = await readLocalStore();
  return (
    store.client_submissions.find((c) =>
      matchesOperatorOrClientToken(c, keyOrToken)
    ) ?? null
  );
}

export async function getClientSubmissionByTicketEventCode(
  eventCodeOrSlugOrToken: string
): Promise<ClientSubmission | null> {
  if (!eventCodeOrSlugOrToken) return null;
  const store = await readLocalStore();
  return (
    store.client_submissions.find(
      (c) =>
        derivePublicEventCode(c.id) === eventCodeOrSlugOrToken ||
        (c.client_slug && c.client_slug === eventCodeOrSlugOrToken) ||
        c.token === eventCodeOrSlugOrToken
    ) ?? null
  );
}

export async function getClientSubmissionBySlug(
  slug: string
): Promise<ClientSubmission | null> {
  const store = await readLocalStore();
  return (
    store.client_submissions.find(
      (c) => c.client_slug && c.client_slug === slug
    ) ?? null
  );
}

export async function createClientSubmissionLink(
  input: {
    client_label: string;
    product_id: string;
    product_name: string;
    package_id?: string;
    package_name?: string;
    guest_system_tier?: GuestSystemTier;
    max_photos: number;
    revisions_allowed: number;
    active_months: number;
    whatsapp_number?: string;
  },
  actorEmail: string
): Promise<ClientSubmission> {
  const now = new Date().toISOString();
  const token = crypto.randomBytes(16).toString("hex");
  const guestTier: GuestSystemTier = input.guest_system_tier ?? "default";
  const operatorPin = generateSecureOperatorPin();
  const record: ClientSubmission = {
    id: `cli-${crypto.randomUUID()}`,
    token,
    client_label: input.client_label.trim(),
    product_id: input.product_id,
    product_name: input.product_name,
    package_id: input.package_id ?? "",
    package_name: input.package_name ?? "",
    guest_system_tier: guestTier,
    operator_pin: operatorPin,
    last_checkin_guest_id: null,
    last_checkin_at: null,
    max_photos: input.max_photos,
    revisions_allowed: input.revisions_allowed,
    revisions_used: 0,
    is_unlocked: false,
    is_paused: false,
    active_months: input.active_months,
    published_at: null,
    expires_at: null,
    client_slug: "",
    published_url: "",
    status: "pending",
    groom_name: "",
    bride_name: "",
    groom_parents: "",
    bride_parents: "",
    akad_info: "",
    resepsi_info: "",
    maps_url: "",
    opening_quote: "",
    love_story: "",
    music_note: "",
    extra_notes: "",
    whatsapp_number: input.whatsapp_number?.trim() || "",
    photos: [],
    created_at: now,
    submitted_at: null,
  };

  await mutateLocalStore((store) => {
    store.client_submissions.unshift(record);
  });

  await recordAdminLog({
    actor_email: actorEmail,
    action: "CREATE",
    entity_type: "client_link",
    entity_label: `${record.client_label} (${record.product_name})`,
  });

  return record;
}

export async function submitClientDataByToken(
  token: string,
  payload: {
    groom_name: string;
    bride_name: string;
    groom_parents: string;
    bride_parents: string;
    akad_info: string;
    resepsi_info: string;
    maps_url: string;
    opening_quote: string;
    love_story: string;
    music_note: string;
    extra_notes: string;
    whatsapp_number?: string;
    photos: ClientPhotoItem[];
    invitation_data?: Record<string, unknown>;
  }
): Promise<{ submission: ClientSubmission | null; limitReached?: boolean }> {
  const now = new Date().toISOString();
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.token === token);
    if (idx < 0) return { submission: null };
    const existing = store.client_submissions[idx];
    const revisionsUsed = existing.revisions_used ?? 0;
    const isResubmission = existing.status === "submitted";
    const isUnlocked = Boolean(existing.is_unlocked);
    const hasPublishedUrl = Boolean(
      existing.published_url || existing.client_slug
    );

    // Bebas revisi selama URL undangan final belum dibuat; setelah URL final ada, otomatis terkunci kecuali di-unlock admin
    if (hasPublishedUrl && !isUnlocked) {
      return { submission: existing, limitReached: true };
    }

    const updated: ClientSubmission = {
      ...existing,
      ...payload,
      photos: payload.photos.slice(0, existing.max_photos ?? 20),
      status: "submitted",
      revisions_used: isResubmission ? revisionsUsed + 1 : 0,
      is_unlocked: false,
      submitted_at: now,
    };
    store.client_submissions[idx] = updated;
    return { submission: updated };
  });
}

export async function saveClientGuestsByToken(
  token: string,
  guests: ClientGuestItem[]
): Promise<ClientSubmission | null> {
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.token === token);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const existingMap = new Map(
      (existing.guests ?? []).map((g) => [g.id, g])
    );
    // Preserve server-owned tracking & binding fields if omitted by client
    const merged = guests.map((g) => {
      const prev = existingMap.get(g.id);
      if (!prev) return g;
      return {
        ...g,
        access_token: g.access_token || prev.access_token,
        sent_at: g.sent_at ?? prev.sent_at ?? (g.sent && !prev.sent ? new Date().toISOString() : null),
        opened_at: g.opened_at ?? prev.opened_at ?? null,
        bound_devices: g.bound_devices ?? prev.bound_devices,
      };
    });
    const withTokens = ensureGuestAccessTokens(merged).guests;
    const normalizedGuests =
      existing.guest_system_tier && existing.guest_system_tier !== "default"
        ? ensureGuestTicketFields(withTokens)
        : withTokens;
    const updated: ClientSubmission = {
      ...existing,
      guests: normalizedGuests,
    };
    store.client_submissions[idx] = updated;
    return updated;
  });
}

export async function updateClientPrivacySettingsByToken(
  token: string,
  input: {
    is_private_link?: boolean;
    allow_access_requests?: boolean;
    wa_invite_template?: string;
    whatsapp_number?: string;
  }
): Promise<ClientSubmission | null> {
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.token === token);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const nextIsPrivate =
      typeof input.is_private_link === "boolean"
        ? input.is_private_link
        : Boolean(existing.is_private_link);
    const nextGuests = ensureGuestAccessTokens(existing.guests ?? []).guests;
    const updated: ClientSubmission = {
      ...existing,
      is_private_link: nextIsPrivate,
      allow_access_requests:
        typeof input.allow_access_requests === "boolean"
          ? input.allow_access_requests
          : existing.allow_access_requests ?? true,
      wa_invite_template:
        typeof input.wa_invite_template === "string"
          ? input.wa_invite_template
          : existing.wa_invite_template,
      whatsapp_number:
        typeof input.whatsapp_number === "string"
          ? input.whatsapp_number.trim()
          : existing.whatsapp_number,
      guests: nextGuests,
    };
    store.client_submissions[idx] = updated;
    return updated;
  });
}

export async function bindGuestDeviceAndMarkOpened(input: {
  slug: string;
  accessToken: string;
  deviceId: string;
  userAgent?: string;
  approvedVia?: "first-open" | "owner-approval";
}): Promise<ClientGuestItem | null> {
  const now = new Date().toISOString();
  return mutateLocalStore((store) => {
    const sIdx = store.client_submissions.findIndex(
      (c) => c.client_slug && c.client_slug === input.slug
    );
    if (sIdx < 0) return null;
    const sub = store.client_submissions[sIdx];
    const guests = [...(sub.guests ?? [])];
    const gIdx = guests.findIndex((g) => g.access_token === input.accessToken);
    if (gIdx < 0) return null;
    const guest = guests[gIdx];
    const devices = [...(guest.bound_devices ?? [])];
    if (!devices.some((d) => d.device_id === input.deviceId)) {
      devices.push({
        device_id: input.deviceId,
        user_agent: input.userAgent?.slice(0, 180),
        bound_at: now,
        approved_via: input.approvedVia ?? "first-open",
      });
    }
    const updatedGuest: ClientGuestItem = {
      ...guest,
      opened_at: guest.opened_at || now,
      bound_devices: devices,
    };
    guests[gIdx] = updatedGuest;
    store.client_submissions[sIdx] = { ...sub, guests };
    return updatedGuest;
  });
}

export async function addApprovedDeviceToGuest(input: {
  submissionId: string;
  guestId: string;
  deviceId: string;
  deviceLabel?: string;
}): Promise<ClientGuestItem | null> {
  const now = new Date().toISOString();
  return mutateLocalStore((store) => {
    const sIdx = store.client_submissions.findIndex(
      (c) => c.id === input.submissionId
    );
    if (sIdx < 0) return null;
    const sub = store.client_submissions[sIdx];
    const guests = [...(sub.guests ?? [])];
    const gIdx = guests.findIndex((g) => g.id === input.guestId);
    if (gIdx < 0) return null;
    const guest = guests[gIdx];
    const devices = [...(guest.bound_devices ?? [])];
    if (!devices.some((d) => d.device_id === input.deviceId)) {
      devices.push({
        device_id: input.deviceId,
        user_agent: input.deviceLabel?.slice(0, 180),
        bound_at: now,
        approved_via: "owner-approval",
      });
    }
    const updatedGuest: ClientGuestItem = {
      ...guest,
      bound_devices: devices,
    };
    guests[gIdx] = updatedGuest;
    store.client_submissions[sIdx] = { ...sub, guests };
    return updatedGuest;
  });
}

export async function markGuestOpenedById(
  slug: string,
  guestId: string
): Promise<void> {
  const now = new Date().toISOString();
  await mutateLocalStore((store) => {
    const sIdx = store.client_submissions.findIndex(
      (c) => c.client_slug && c.client_slug === slug
    );
    if (sIdx < 0) return;
    const sub = store.client_submissions[sIdx];
    const guests = [...(sub.guests ?? [])];
    const gIdx = guests.findIndex((g) => g.id === guestId);
    if (gIdx < 0 || guests[gIdx].opened_at) return;
    guests[gIdx] = { ...guests[gIdx], opened_at: now };
    store.client_submissions[sIdx] = { ...sub, guests };
  });
}

export async function ensureSubmissionGuestTokens(
  token: string
): Promise<ClientGuestItem[] | null> {
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.token === token);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const { guests, changed } = ensureGuestAccessTokens(existing.guests ?? []);
    if (changed) {
      store.client_submissions[idx] = { ...existing, guests };
    }
    return guests;
  });
}

export async function updateClientGuestSystemRecord(
  id: string,
  tier: GuestSystemTier,
  actorEmail: string
): Promise<ClientSubmission | null> {
  const updated = await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const nextGuests =
      tier !== "default"
        ? ensureGuestTicketFields(existing.guests ?? [])
        : existing.guests;
    const next: ClientSubmission = {
      ...existing,
      guest_system_tier: tier,
      operator_pin: existing.operator_pin || generateSecureOperatorPin(),
      guests: nextGuests,
    };
    store.client_submissions[idx] = next;
    return next;
  });

  if (updated) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "UPDATE",
      entity_type: "client_link",
      entity_label: `Set sistem tamu (${tier}) untuk ${updated.client_label}`,
    });
  }

  return updated;
}

export async function checkInClientGuestByToken(
  token: string,
  input: {
    query: string;
    paxCheckedIn?: number;
    operatorName?: string;
    claimSouvenir?: boolean;
  }
): Promise<{
  status: "ok" | "already_checked_in" | "not_found";
  guest: ClientGuestItem | null;
  submission: ClientSubmission | null;
}> {
  const rawQuery = input.query.trim();
  if (!rawQuery) {
    return { status: "not_found", guest: null, submission: null };
  }
  const now = new Date().toISOString();

  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) =>
      matchesOperatorOrClientToken(c, token)
    );
    if (idx < 0) {
      return { status: "not_found", guest: null, submission: null };
    }
    const existing = store.client_submissions[idx];
    const guests = ensureGuestTicketFields(existing.guests ?? []);

    // Extract ticket code if a full URL was scanned (e.g. .../tiket/TOKEN/gst-123 or ?code=ELV-XXXXXX)
    let normalizedCode = rawQuery.toUpperCase();
    const elvMatch = rawQuery.match(/ELV-[A-Z0-9]{4,10}/i);
    if (elvMatch) {
      normalizedCode = elvMatch[0].toUpperCase();
    }
    const tiketPathMatch = rawQuery.match(/\/tiket\/[^/]+\/([^/?#]+)/i);
    const extractedGuestId = tiketPathMatch ? decodeURIComponent(tiketPathMatch[1]) : "";

    const gIdx = guests.findIndex(
      (g) =>
        g.id === rawQuery ||
        (extractedGuestId && g.id === extractedGuestId) ||
        (g.qrCode && g.qrCode.toUpperCase() === normalizedCode)
    );

    if (gIdx < 0) {
      return { status: "not_found", guest: null, submission: existing };
    }

    const target = guests[gIdx];
    const wasAlready = Boolean(target.checkedIn);
    const resolvedPax =
      input.paxCheckedIn && input.paxCheckedIn > 0
        ? input.paxCheckedIn
        : target.paxCheckedIn || target.maxPax || 1;

    const updatedGuest: ClientGuestItem = {
      ...target,
      checkedIn: true,
      checkedInAt: target.checkedInAt || now,
      paxCheckedIn: resolvedPax,
      checkedInBy: input.operatorName?.trim() || target.checkedInBy || "Meja Registrasi",
      souvenirClaimed: input.claimSouvenir
        ? true
        : Boolean(target.souvenirClaimed),
    };

    const nextGuests = [...guests];
    nextGuests[gIdx] = updatedGuest;

    const updatedSubmission: ClientSubmission = {
      ...existing,
      guests: nextGuests,
      last_checkin_guest_id: updatedGuest.id,
      last_checkin_at: now,
    };
    store.client_submissions[idx] = updatedSubmission;

    return {
      status: wasAlready ? "already_checked_in" : "ok",
      guest: updatedGuest,
      submission: updatedSubmission,
    };
  });
}

export async function toggleClientGuestSouvenirByToken(
  token: string,
  guestId: string,
  claimed: boolean
): Promise<ClientSubmission | null> {
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) =>
      matchesOperatorOrClientToken(c, token)
    );
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const guests = ensureGuestTicketFields(existing.guests ?? []).map((g) =>
      g.id === guestId ? { ...g, souvenirClaimed: claimed } : g
    );
    const updated: ClientSubmission = { ...existing, guests };
    store.client_submissions[idx] = updated;
    return updated;
  });
}

export async function resetClientGuestCheckInByToken(
  token: string,
  guestId: string
): Promise<ClientSubmission | null> {
  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) =>
      matchesOperatorOrClientToken(c, token)
    );
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const guests = ensureGuestTicketFields(existing.guests ?? []).map((g) =>
      g.id === guestId
        ? {
            ...g,
            checkedIn: false,
            checkedInAt: null,
            paxCheckedIn: undefined,
            checkedInBy: undefined,
          }
        : g
    );
    const updated: ClientSubmission = {
      ...existing,
      guests,
      last_checkin_guest_id:
        existing.last_checkin_guest_id === guestId
          ? null
          : existing.last_checkin_guest_id,
    };
    store.client_submissions[idx] = updated;
    return updated;
  });
}

export async function addWalkInClientGuestByToken(
  token: string,
  input: {
    name: string;
    phone?: string;
    category?: GuestCategory;
    tableNumber?: string;
    pax?: number;
    operatorName?: string;
  }
): Promise<{ guest: ClientGuestItem | null; submission: ClientSubmission | null }> {
  const cleanName = input.name.trim();
  if (!cleanName) return { guest: null, submission: null };
  const now = new Date().toISOString();

  return mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) =>
      matchesOperatorOrClientToken(c, token)
    );
    if (idx < 0) return { guest: null, submission: null };
    const existing = store.client_submissions[idx];
    const currentGuests = ensureGuestTicketFields(existing.guests ?? []);
    const id = `gst-${crypto.randomUUID()}`;
    const pax = input.pax && input.pax > 0 ? input.pax : 1;

    const newGuest: ClientGuestItem = {
      id,
      name: cleanName,
      phone: input.phone?.trim() || "",
      qrCode: makeTicketCodeFromSeed(`${id}-${cleanName}`),
      category: input.category ?? "Reguler",
      tableNumber: input.tableNumber?.trim() || "",
      maxPax: pax,
      checkedIn: true,
      checkedInAt: now,
      paxCheckedIn: pax,
      checkedInBy: input.operatorName?.trim() || "Walk-In Desk",
      notes: "Tamu Walk-In",
    };

    const nextGuests = ensureGuestTicketFields([newGuest, ...currentGuests]);
    const updated: ClientSubmission = {
      ...existing,
      guests: nextGuests,
      last_checkin_guest_id: newGuest.id,
      last_checkin_at: now,
    };
    store.client_submissions[idx] = updated;
    return { guest: nextGuests[0], submission: updated };
  });
}

export async function toggleClientUnlockRecord(
  id: string,
  isUnlocked: boolean,
  actorEmail: string
): Promise<ClientSubmission | null> {
  const updated = await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const next: ClientSubmission = {
      ...existing,
      is_unlocked: isUnlocked,
    };
    store.client_submissions[idx] = next;
    return next;
  });

  if (updated) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "UPDATE",
      entity_type: "client_link",
      entity_label: `${isUnlocked ? "Unlock" : "Lock"} edit untuk ${updated.client_label}`,
    });
  }

  return updated;
}

export async function incrementClientSlugOpenCount(
  slug: string
): Promise<void> {
  await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex(
      (c) => c.client_slug && c.client_slug === slug
    );
    if (idx < 0) return;
    const existing = store.client_submissions[idx];
    store.client_submissions[idx] = {
      ...existing,
      open_count: (existing.open_count ?? 0) + 1,
    };
  });
}

export async function toggleClientUrlPausedRecord(
  id: string,
  isPaused: boolean,
  actorEmail: string
): Promise<ClientSubmission | null> {
  const updated = await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const next: ClientSubmission = {
      ...existing,
      is_paused: isPaused,
    };
    store.client_submissions[idx] = next;
    return next;
  });

  if (updated) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "UPDATE",
      entity_type: "client_link",
      entity_label: `${isPaused ? "Jeda" : "Aktifkan"} URL untuk ${updated.client_label}`,
    });
  }

  return updated;
}

export async function setClientPublishedUrlRecord(
  id: string,
  input: { client_slug: string; published_url: string },
  actorEmail: string
): Promise<ClientSubmission | null> {
  const updated = await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const existing = store.client_submissions[idx];
    const months = existing.active_months || 4;
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + months);

    const next: ClientSubmission = {
      ...existing,
      client_slug: input.client_slug,
      published_url: input.published_url,
      published_at: existing.published_at ?? new Date().toISOString(),
      expires_at: existing.expires_at ?? expiry.toISOString(),
    };
    store.client_submissions[idx] = next;
    return next;
  });

  if (updated) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "UPDATE",
      entity_type: "client_link",
      entity_label: `Aktifkan URL ${updated.published_url || updated.client_slug} untuk ${updated.client_label}`,
    });
  }

  return updated;
}

export async function deleteClientSubmissionRecord(
  id: string,
  actorEmail: string
): Promise<void> {
  const removed = await mutateLocalStore((store) => {
    const idx = store.client_submissions.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    const [target] = store.client_submissions.splice(idx, 1);
    return target;
  });

  if (removed) {
    await recordAdminLog({
      actor_email: actorEmail,
      action: "DELETE",
      entity_type: "client_link",
      entity_label: removed.client_label,
    });
  }
}

const gWishes = globalThis as unknown as {
  __amertaWishesTableEnsured?: Promise<void> | null;
};

async function ensurePgWishesTable(): Promise<void> {
  const pg = getPgClient();
  if (!pg) return;
  if (!gWishes.__amertaWishesTableEnsured) {
    gWishes.__amertaWishesTableEnsured = pg`
      CREATE TABLE IF NOT EXISTS invitation_wishes (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL,
        submission_id TEXT,
        name TEXT NOT NULL,
        attendance TEXT NOT NULL DEFAULT 'Hadir',
        guests INTEGER NOT NULL DEFAULT 1,
        event_choice TEXT,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `
      .then(() => undefined)
      .catch((err) => {
        gWishes.__amertaWishesTableEnsured = null;
        throw err;
      });
  }
  await gWishes.__amertaWishesTableEnsured;
}

function mapDbWish(
  row: typeof invitationWishes.$inferSelect
): InvitationWishItem {
  return {
    id: row.id,
    slug: row.slug,
    submission_id: row.submissionId,
    name: row.name,
    attendance: row.attendance,
    guests: row.guests,
    event_choice: row.eventChoice,
    message: row.message,
    created_at: row.createdAt.toISOString(),
  };
}

export async function listInvitationWishesBySlug(
  slug: string,
  limit = 200
): Promise<InvitationWishItem[]> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) return [];

  const db = getDb();
  if (db) {
    try {
      await ensurePgWishesTable();
      const rows = await db
        .select()
        .from(invitationWishes)
        .where(eq(invitationWishes.slug, cleanSlug))
        .orderBy(desc(invitationWishes.createdAt))
        .limit(limit);
      return rows.map(mapDbWish);
    } catch (err) {
      console.warn(
        "[amerta/wishes] PG read fallback to local store:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const store = await readLocalStore();
  return (store.invitation_wishes ?? [])
    .filter((w) => w.slug === cleanSlug)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, limit);
}

export async function listInvitationWishesBySubmission(
  submission: Pick<ClientSubmission, "id" | "client_slug">,
  limit = 300
): Promise<InvitationWishItem[]> {
  const db = getDb();
  if (db) {
    try {
      await ensurePgWishesTable();
      if (submission.client_slug) {
        const rows = await db
          .select()
          .from(invitationWishes)
          .where(eq(invitationWishes.slug, submission.client_slug))
          .orderBy(desc(invitationWishes.createdAt))
          .limit(limit);
        return rows.map(mapDbWish);
      }
      const rows = await db
        .select()
        .from(invitationWishes)
        .where(eq(invitationWishes.submissionId, submission.id))
        .orderBy(desc(invitationWishes.createdAt))
        .limit(limit);
      return rows.map(mapDbWish);
    } catch {
      // Fallback below
    }
  }

  const store = await readLocalStore();
  return (store.invitation_wishes ?? [])
    .filter(
      (w) =>
        (submission.client_slug && w.slug === submission.client_slug) ||
        w.submission_id === submission.id
    )
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
    .slice(0, limit);
}

export async function createInvitationWish(input: {
  slug: string;
  submissionId?: string | null;
  name: string;
  attendance: string;
  guests: number;
  eventChoice?: string | null;
  message: string;
}): Promise<InvitationWishItem> {
  const now = new Date();
  const item: InvitationWishItem = {
    id: `wsh-${crypto.randomUUID()}`,
    slug: input.slug.trim(),
    submission_id: input.submissionId ?? null,
    name: input.name.trim().slice(0, 100),
    attendance: input.attendance.trim().slice(0, 40) || "Hadir",
    guests: Math.max(0, Math.min(20, Math.round(input.guests || 0))),
    event_choice: input.eventChoice?.trim().slice(0, 80) || null,
    message: input.message.trim().slice(0, 600),
    created_at: now.toISOString(),
  };

  const db = getDb();
  if (db) {
    try {
      await ensurePgWishesTable();
      await db.insert(invitationWishes).values({
        id: item.id,
        slug: item.slug,
        submissionId: item.submission_id ?? null,
        name: item.name,
        attendance: item.attendance,
        guests: item.guests,
        eventChoice: item.event_choice ?? null,
        message: item.message,
        createdAt: now,
      });
      return item;
    } catch (err) {
      console.warn(
        "[amerta/wishes] PG insert fallback to local store:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  await mutateLocalStore((store) => {
    const existing = store.invitation_wishes ?? [];
    store.invitation_wishes = [item, ...existing].slice(0, 5000);
  });
  return item;
}
