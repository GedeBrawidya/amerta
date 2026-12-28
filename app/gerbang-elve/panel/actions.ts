"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authenticateAdmin,
  requireAdminSession,
  sendAdminPasswordReset,
  signOutAdmin,
} from "@/lib/auth/session";
import { isAllowedAdminEmail } from "@/lib/auth/token";
import { slugifyDesignName } from "@/lib/catalog-logic";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import {
  DEFAULT_SITE_SETTINGS,
} from "@/lib/db/seed-data";
import {
  ActivePromoConflictError,
  PUBLIC_CACHE_TAG,
  createClientSubmissionLink,
  deleteCatalogStyleRecord,
  deleteClientSubmissionRecord,
  deleteDemoMusicTrackRecord,
  deleteFaqRecord,
  deletePortfolioItemRecord,
  deleteProductRecord,
  deletePromoCouponRecord,
  deleteReviewRecord,
  getClientSubmissions,
  getPortfolioItems,
  getPromoCouponsStrict,
  getRawDataBundle,
  recordAdminLog,
  recordPromoCouponUsageRecord,
  removePromoCouponUsageRecord,
  resetAllProductPricesRecord,
  saveCatalogStyleRecord,
  saveDemoMusicTrackRecord,
  saveFaqRecord,
  savePortfolioItemRecord,
  saveProductRecord,
  saveReviewRecord,
  setClientPublishedUrlRecord,
  toggleClientUnlockRecord,
  toggleClientUrlPausedRecord,
  togglePromoCouponActiveRecord,
  updateClientGuestSystemRecord,
  updatePromoCouponImageRecord,
  updateSiteSettings,
  upsertPromoCouponRecord,
} from "@/lib/db/repository";
import {
  collectCloudinaryUrls,
  deleteCloudinaryUrls,
  deleteRemovedCloudinaryUrls,
} from "@/lib/storage/cloudinary";
import type { ClientSubmission, GuestSystemTier } from "@/lib/types";
import {
  ctaSettingsSchema,
  demoMusicTrackSchema,
  faqFormSchema,
  footerSettingsSchema,
  heroSettingsSchema,
  keunggulanSchema,
  loginSchema,
  productFormSchema,
  productStyleItemSchema,
  promoCouponSchema,
  reviewFormSchema,
} from "@/lib/validations/schemas";

export interface ActionResult {
  ok: boolean;
  message: string;
}

function invalidatePublicSite(): void {
  updateTag(PUBLIC_CACHE_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/catalog");
  revalidatePath("/product");
}

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_EMAIL_GLOBAL_MAX = 15;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

export async function loginAdminAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Input login tidak valid.",
    };
  }

  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  const normalizedEmail = parsed.data.email.trim().toLowerCase();

  const ipLimit = checkRateLimit({
    namespace: "admin-login-ip",
    identifier: `${ip}:${normalizedEmail}`,
    limit: LOGIN_MAX_ATTEMPTS,
    windowMs: LOGIN_WINDOW_MS,
  });
  const emailLimit = checkRateLimit({
    namespace: "admin-login-email",
    identifier: normalizedEmail,
    limit: LOGIN_EMAIL_GLOBAL_MAX,
    windowMs: LOGIN_WINDOW_MS,
  });

  if (!ipLimit.allowed || !emailLimit.allowed) {
    const retrySec = Math.max(ipLimit.retryAfterSec, emailLimit.retryAfterSec);
    const mins = Math.max(1, Math.ceil(retrySec / 60));
    return {
      ok: false,
      message: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${mins} menit.`,
    };
  }

  const res = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!res.ok) {
    return { ok: false, message: res.error };
  }

  redirect("/gerbang-elve/panel");
}

export async function requestPasswordResetAction(
  email: string
): Promise<ActionResult> {
  const trimmed = email.trim();
  const emailCheck = loginSchema.shape.email.safeParse(trimmed);
  if (!emailCheck.success) {
    return { ok: false, message: "Masukkan alamat email yang valid." };
  }

  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  const rl = checkRateLimit({
    namespace: "admin-pw-reset",
    identifier: ip,
    limit: 3,
    windowMs: 15 * 60_000,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Terlalu banyak permintaan reset password. Coba lagi beberapa menit lagi.",
    };
  }

  // Return a generic message without triggering external email quota if not an allowed admin
  if (!isAllowedAdminEmail(emailCheck.data)) {
    return {
      ok: true,
      message:
        "Jika email terdaftar sebagai admin, tautan pemulihan password telah dikirim.",
    };
  }

  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const fallbackOrigin =
    process.env.NODE_ENV === "production"
      ? "https://byelve.id"
      : `http://${hdrs.get("host") || "localhost:3000"}`;
  const result = await sendAdminPasswordReset(
    emailCheck.data,
    configuredOrigin || fallbackOrigin
  );
  return { ok: result.ok, message: result.message };
}

export async function logoutAdminAction(): Promise<void> {
  await signOutAdmin();
  redirect("/gerbang-elve");
}

export async function updateHeroSettingsAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = heroSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data hero tidak valid.",
    };
  }

  const previousBundle = await getRawDataBundle();
  const previousHeroUrls = collectCloudinaryUrls([
    previousBundle.settings.hero_media_url,
    previousBundle.settings.hero_poster_url,
  ]);
  const nextHeroUrls = collectCloudinaryUrls([
    parsed.data.hero_media_url,
    parsed.data.hero_poster_url,
  ]);

  await updateSiteSettings(parsed.data, session.email);
  void deleteRemovedCloudinaryUrls(previousHeroUrls, nextHeroUrls);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");

  return { ok: true, message: "Konten Hero berhasil diperbarui & tayang." };
}

export async function updateCtaSettingsAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = ctaSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data CTA tidak valid.",
    };
  }

  await updateSiteSettings(parsed.data, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");

  return {
    ok: true,
    message: "Nomor WhatsApp, CTA, & template pesan berhasil diperbarui.",
  };
}

export async function updateKeunggulanAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = keunggulanSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data keunggulan tidak valid.",
    };
  }

  await updateSiteSettings(
    { keunggulan_items: parsed.data.keunggulan_items },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");

  return { ok: true, message: "4 poin keunggulan berhasil diperbarui." };
}

export async function updateFooterSettingsAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = footerSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data footer tidak valid.",
    };
  }

  await updateSiteSettings(parsed.data, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");

  return { ok: true, message: "Footer & kontak berhasil diperbarui." };
}

export async function resetSettingsSectionAction(
  section: "hero" | "cta" | "keunggulan" | "footer"
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const d = DEFAULT_SITE_SETTINGS;

  if (section === "hero") {
    await updateSiteSettings(
      {
        hero_type: d.hero_type,
        hero_media_url: d.hero_media_url,
        hero_poster_url: d.hero_poster_url,
        hero_headline: d.hero_headline,
        hero_subheadline: d.hero_subheadline,
        hero_scroll_label: d.hero_scroll_label,
      },
      session.email
    );
  } else if (section === "cta") {
    await updateSiteSettings(
      {
        whatsapp_number: d.whatsapp_number,
        cta_navbar_text: d.cta_navbar_text,
        cta_footer_text: d.cta_footer_text,
        cta_modal_text: d.cta_modal_text,
        wa_template_general: d.wa_template_general,
        wa_template_product: d.wa_template_product,
      },
      session.email
    );
  } else if (section === "keunggulan") {
    await updateSiteSettings(
      { keunggulan_items: d.keunggulan_items },
      session.email
    );
  } else {
    await updateSiteSettings(
      {
        tagline: d.tagline,
        footer_cta_title: d.footer_cta_title,
        instagram_url: d.instagram_url,
        email: d.email,
        service_hours: d.service_hours,
        copyright_text: d.copyright_text,
      },
      session.email
    );
  }

  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    message: `Pengaturan ${section} dikembalikan ke nilai bawaan.`,
  };
}

export async function saveProductAction(input: unknown): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data katalog tidak valid.",
    };
  }

  const data = parsed.data;
  const existingProducts = (await getRawDataBundle()).products;
  const duplicateSlug = existingProducts.find(
    (p) => p.slug === data.slug && p.id !== data.id
  );
  if (duplicateSlug) {
    return {
      ok: false,
      message: `Slug "${data.slug}" sudah dipakai oleh desain "${duplicateSlug.nama}". Gunakan slug lain.`,
    };
  }

  const previousProduct = data.id
    ? (await getRawDataBundle()).products.find((p) => p.id === data.id)
    : undefined;
  const previousProductUrls = previousProduct
    ? collectCloudinaryUrls(previousProduct.media)
    : [];

  await saveProductRecord(
    {
      id: data.id,
      nama: data.nama,
      slug: data.slug,
      gaya: data.gaya,
      harga: data.harga,
      harga_promo: data.promo_aktif ? (data.harga_promo ?? null) : null,
      promo_aktif: data.promo_aktif,
      promo_mulai: data.promo_aktif && data.promo_mulai ? data.promo_mulai : null,
      promo_selesai:
        data.promo_aktif && data.promo_selesai ? data.promo_selesai : null,
      label_promo:
        data.promo_aktif && data.label_promo ? data.label_promo : null,
      featured_promo: data.promo_aktif ? data.featured_promo : false,
      jumlah_terjual: data.jumlah_terjual,
      override_best_seller: data.override_best_seller,
      media: data.media,
      deskripsi: data.deskripsi,
      fitur: data.fitur,
      link_demo: data.link_demo,
      status: data.status,
      urutan: data.urutan,
    },
    session.email
  );
  if (previousProduct) {
    void deleteRemovedCloudinaryUrls(
      previousProductUrls,
      collectCloudinaryUrls(data.media)
    );
  }

  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: `Desain "${data.nama}" berhasil disimpan.` };
}

export async function toggleProductStatusAction(
  id: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const { products } = await getRawDataBundle();
  const target = products.find((p) => p.id === id);
  if (!target) return { ok: false, message: "Desain tidak ditemukan." };

  const nextStatus = target.status === "published" ? "draft" : "published";
  await saveProductRecord({ ...target, status: nextStatus }, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");

  return {
    ok: true,
    message: `"${target.nama}" diubah menjadi ${nextStatus}.`,
  };
}

export async function duplicateProductAction(
  id: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const { products } = await getRawDataBundle();
  const target = products.find((p) => p.id === id);
  if (!target) return { ok: false, message: "Desain tidak ditemukan." };

  const suffix = Math.floor(100 + Math.random() * 900);
  const newName = `${target.nama} (Salinan)`;
  const newSlug = `${slugifyDesignName(target.slug)}-${suffix}`;

  await saveProductRecord(
    {
      ...target,
      id: undefined,
      nama: newName,
      slug: newSlug,
      status: "draft",
      jumlah_terjual: 0,
      override_best_seller: false,
      urutan: products.length + 1,
    },
    session.email
  );

  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: `Berhasil menduplikasi "${target.nama}" sebagai draft.` };
}

export async function saveCatalogStyleAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = productStyleItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data gaya tidak valid.",
    };
  }

  const next = await saveCatalogStyleRecord(
    {
      value: parsed.data.value,
      label: parsed.data.label,
      group: parsed.data.group || undefined,
    },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    message: `Gaya "${parsed.data.label}" berhasil disimpan (${next.length} gaya tersedia).`,
  };
}

export async function deleteCatalogStyleAction(
  value: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const target = value.trim().toLowerCase();
  if (!target) {
    return { ok: false, message: "Kode gaya tidak valid." };
  }

  const { products, catalogStyles } = await getRawDataBundle();
  if (catalogStyles.length <= 1) {
    return { ok: false, message: "Minimal harus ada 1 gaya katalog." };
  }

  const usedBy = products.filter((p) => p.gaya.includes(target));
  if (usedBy.length > 0) {
    const names = usedBy.slice(0, 3).map((p) => p.nama).join(", ");
    return {
      ok: false,
      message: `Gaya "${target}" masih dipakai oleh ${usedBy.length} desain (${names}). Lepas dulu dari desain terkait sebelum menghapus.`,
    };
  }

  await deleteCatalogStyleRecord(target, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    message: `Gaya "${target}" berhasil dihapus.`,
  };
}

export async function saveDemoMusicTrackAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = demoMusicTrackSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data lagu demo tidak valid.",
    };
  }

  try {
    const { saved, previousAudioUrl } = await saveDemoMusicTrackRecord(
      {
        id: parsed.data.id || undefined,
        title: parsed.data.title,
        audio_url: parsed.data.audio_url,
        style_keys: parsed.data.style_keys,
      },
      session.email
    );
    if (previousAudioUrl && previousAudioUrl !== saved.audio_url) {
      await deleteCloudinaryUrls([previousAudioUrl], "elve/demo/audio/").catch(
        () => {}
      );
    }
    invalidatePublicSite();
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: `Lagu demo "${saved.title}" berhasil disimpan.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menyimpan lagu demo.",
    };
  }
}

export async function deleteDemoMusicTrackAction(
  id: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const target = id.trim();
  if (!target) {
    return { ok: false, message: "ID lagu demo tidak valid." };
  }

  try {
    const { deletedAudioUrl, deletedTitle } = await deleteDemoMusicTrackRecord(
      target,
      session.email
    );
    if (deletedAudioUrl) {
      await deleteCloudinaryUrls([deletedAudioUrl], "elve/demo/audio/").catch(
        () => {}
      );
    }
    invalidatePublicSite();
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: deletedTitle
        ? `Lagu demo "${deletedTitle}" berhasil dihapus. Style terkait kini bisa dipilih lagi.`
        : "Lagu demo berhasil dihapus.",
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menghapus lagu demo.",
    };
  }
}

export async function resetAllProductPricesAction(): Promise<ActionResult> {
  const session = await requireAdminSession();
  const { updatedCount } = await resetAllProductPricesRecord(session.email);
  if (updatedCount === 0) {
    return {
      ok: true,
      message: "Semua harga sudah sesuai paket dan tidak ada promo aktif.",
    };
  }
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    message: `Berhasil reset harga & menghapus promo pada ${updatedCount} desain.`,
  };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  const { products } = await getRawDataBundle();
  const target = products.find((p) => p.id === id);
  await deleteProductRecord(id, session.email);
  if (target) {
    void deleteCloudinaryUrls(collectCloudinaryUrls(target.media));
  }
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Desain katalog telah dihapus." };
}

export async function saveFaqAction(input: unknown): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = faqFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data FAQ tidak valid.",
    };
  }

  await saveFaqRecord(parsed.data, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "FAQ berhasil disimpan." };
}

export async function deleteFaqAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  await deleteFaqRecord(id, session.email);
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "FAQ berhasil dihapus." };
}

export async function saveReviewAction(input: unknown): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = reviewFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data review tidak valid.",
    };
  }

  const previousReview = parsed.data.id
    ? (await getRawDataBundle()).reviews.find((r) => r.id === parsed.data.id)
    : undefined;

  await saveReviewRecord(
    {
      ...parsed.data,
      foto_url: parsed.data.foto_url || null,
    },
    session.email
  );
  if (previousReview?.foto_url) {
    void deleteRemovedCloudinaryUrls(
      [previousReview.foto_url],
      parsed.data.foto_url ? [parsed.data.foto_url] : []
    );
  }
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Review klien berhasil disimpan." };
}

export async function deleteReviewAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  const { reviews } = await getRawDataBundle();
  const target = reviews.find((r) => r.id === id);
  await deleteReviewRecord(id, session.email);
  if (target?.foto_url) {
    void deleteCloudinaryUrls([target.foto_url]);
  }
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Review berhasil dihapus." };
}

export async function publishAllChangesAction(): Promise<ActionResult> {
  const session = await requireAdminSession();
  invalidatePublicSite();
  await recordAdminLog({
    actor_email: session.email,
    action: "PUBLISH",
    entity_type: "site",
    entity_label: "Mempublikasikan pembaruan cache website publik",
  });
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    message: "Seluruh halaman publik berhasil di-revalidate dan ditayangkan.",
  };
}

export async function createClientLinkAction(input: {
  client_label: string;
  product_id: string;
  product_name: string;
  package_id?: string;
  package_name?: string;
  guest_system_tier?: GuestSystemTier;
  whatsapp_number?: string;
  promo_code?: string;
}): Promise<ActionResult & { token?: string; submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const label = input.client_label.trim();
  if (label.length < 2) {
    return { ok: false, message: "Nama pasangan / label klien minimal 2 karakter." };
  }
  if (!input.product_id) {
    return { ok: false, message: "Pilih template undangan terlebih dahulu." };
  }

  const bundle = await getRawDataBundle();
  const product = bundle.products.find((p) => p.id === input.product_id);
  if (!product) {
    return {
      ok: false,
      message: "Template yang dipilih tidak ditemukan di katalog. Silakan muat ulang halaman.",
    };
  }

  let max_photos = 9;
  let revisions_allowed = 1;
  let active_months = 4;

  switch (input.package_id) {
    case "classic-text":
      max_photos = 0;
      revisions_allowed = 1;
      active_months = 4;
      break;
    case "classic-photo":
      max_photos = 9;
      revisions_allowed = 1;
      active_months = 4;
      break;
    case "premium":
      max_photos = 20;
      revisions_allowed = 2;
      active_months = 6;
      break;
    case "custom":
      max_photos = 30;
      revisions_allowed = 5;
      active_months = 12;
      break;
    default: {
      const hasAdatOrCustom = Boolean(
        product?.gaya.some((g) => g === "jawa" || g === "bali" || g === "custom")
      );
      const hasLuxury = Boolean(product?.gaya.includes("luxury"));
      max_photos = hasAdatOrCustom || hasLuxury ? 20 : 9;
      revisions_allowed = hasAdatOrCustom || hasLuxury ? 2 : 1;
      active_months = hasAdatOrCustom ? 12 : hasLuxury ? 6 : 4;
    }
  }

  const promoCodeTrimmed = input.promo_code?.trim().toUpperCase().replace(/\s+/g, "") ?? "";
  if (promoCodeTrimmed) {
    try {
      await recordPromoCouponUsageRecord(
        {
          code: promoCodeTrimmed,
          phone: input.whatsapp_number ?? "",
          clientLabel: label,
        },
        session.email
      );
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Gagal memverifikasi penggunaan kupon promo.",
      };
    }
  }

  const guestSystemTier: GuestSystemTier = input.guest_system_tier ?? "default";
  const created = await createClientSubmissionLink(
    {
      client_label: label,
      product_id: input.product_id,
      product_name: product?.nama ?? input.product_name,
      package_id: input.package_id ?? "classic-photo",
      package_name: input.package_name ?? "Paket Standar",
      guest_system_tier: guestSystemTier,
      max_photos,
      revisions_allowed,
      active_months,
      whatsapp_number: input.whatsapp_number?.trim() || "",
    },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  const guestTierSuffix =
    guestSystemTier === "dashboard-pro"
      ? " + Dashboard Tamu Pro"
      : guestSystemTier === "qr-checkin"
      ? " + QR Check-In"
      : "";
  return {
    ok: true,
    token: created.token,
    submission: created,
    message: `Link pengisian untuk ${created.client_label} (${created.package_name}${guestTierSuffix}) berhasil dibuat (aktif ${active_months} bulan, maks. ${max_photos} foto, ${revisions_allowed}x revisi).`,
  };
}

export async function createGuestDashboardClientAction(input: {
  client_label: string;
  guest_system_tier: "qr-checkin" | "dashboard-pro";
  active_months?: number;
  whatsapp_number?: string;
}): Promise<ActionResult & { token?: string; submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const label = input.client_label.trim();
  if (label.length < 2) {
    return {
      ok: false,
      message: "Nama acara / klien minimal 2 karakter.",
    };
  }

  const tier =
    input.guest_system_tier === "dashboard-pro"
      ? "dashboard-pro"
      : "qr-checkin";
  const activeMonths =
    input.active_months && [3, 6, 12].includes(input.active_months)
      ? input.active_months
      : 6;
  const packageName =
    tier === "dashboard-pro"
      ? "Khusus Dashboard Tamu Pro"
      : "Khusus QR Check-In";

  const created = await createClientSubmissionLink(
    {
      client_label: label,
      product_id: "standalone-guest-system",
      product_name:
        tier === "dashboard-pro" ? "Dashboard Tamu Pro" : "QR Check-In",
      package_id: "guest-system-only",
      package_name: packageName,
      guest_system_tier: tier,
      max_photos: 0,
      revisions_allowed: 0,
      active_months: activeMonths,
      whatsapp_number: input.whatsapp_number?.trim() || "",
    },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return {
    ok: true,
    token: created.token,
    submission: created,
    message: `Link dashboard khusus untuk ${created.client_label} (${packageName}) berhasil dibuat (aktif ${activeMonths} bulan).`,
  };
}

export async function updateClientGuestSystemAction(
  id: string,
  tier: GuestSystemTier
): Promise<ActionResult & { submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const updated = await updateClientGuestSystemRecord(id, tier, session.email);
  if (!updated) {
    return { ok: false, message: "Data klien tidak ditemukan." };
  }
  revalidatePath("/gerbang-elve/panel");
  revalidatePath(`/client/${updated.token}`);
  revalidatePath(`/client/${updated.token}/tamu`);
  revalidatePath(`/checkin/${updated.token}`);
  revalidatePath(`/checkin/${updated.token}/layar`);
  if (updated.client_slug) {
    revalidatePath(`/${updated.client_slug}`);
  }
  const tierName =
    tier === "dashboard-pro"
      ? "Dashboard Tamu Pro"
      : tier === "qr-checkin"
      ? "QR Check-In"
      : "Daftar Tamu Standar";
  return {
    ok: true,
    submission: updated,
    message: `Sistem daftar tamu untuk ${updated.client_label} diubah ke ${tierName}.`,
  };
}

export async function toggleClientUnlockAction(
  id: string,
  isUnlocked: boolean
): Promise<ActionResult & { submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const updated = await toggleClientUnlockRecord(id, isUnlocked, session.email);
  if (!updated) {
    return { ok: false, message: "Data klien tidak ditemukan." };
  }
  revalidatePath("/gerbang-elve/panel");
  revalidatePath(`/client/${updated.token}`);
  return {
    ok: true,
    submission: updated,
    message: isUnlocked
      ? `Fitur ubah data untuk ${updated.client_label} berhasil di-unlock.`
      : `Fitur ubah data untuk ${updated.client_label} dikunci kembali.`,
  };
}

export async function toggleClientUrlPausedAction(
  id: string,
  isPaused: boolean
): Promise<ActionResult & { submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const updated = await toggleClientUrlPausedRecord(id, isPaused, session.email);
  if (!updated) {
    return { ok: false, message: "Data klien tidak ditemukan." };
  }
  revalidatePath("/gerbang-elve/panel");
  revalidatePath(`/client/${updated.token}`);
  if (updated.client_slug) {
    revalidatePath(`/${updated.client_slug}`);
  }
  return {
    ok: true,
    submission: updated,
    message: isPaused
      ? `URL undangan ${updated.client_label} dijeda sementara.`
      : `URL undangan ${updated.client_label} diaktifkan kembali.`,
  };
}

const RESERVED_CLIENT_SLUGS = new Set([
  "api",
  "catalog",
  "checkin",
  "client",
  "demo",
  "gerbang-elve",
  "product",
  "tiket",
  "robots.txt",
  "sitemap.xml",
  "favicon.ico",
  "_next",
  "_not-found",
]);

export async function saveClientPublishedUrlAction(input: {
  id: string;
  client_slug: string;
}): Promise<ActionResult & { submission?: ClientSubmission }> {
  const session = await requireAdminSession();
  const raw = input.client_slug.trim();
  if (!raw) {
    return { ok: false, message: "Masukkan slug / URL undangan jadi terlebih dahulu." };
  }

  const isExternal = raw.startsWith("https://") || raw.startsWith("http://");
  const normalizedSlug = isExternal
    ? slugifyDesignName(raw.split("/").filter(Boolean).pop() || "undangan")
    : slugifyDesignName(raw.replace(/^\/+/, ""));

  if (!normalizedSlug || normalizedSlug.length < 2) {
    return { ok: false, message: "Slug URL minimal 2 karakter huruf/angka." };
  }

  if (!isExternal && RESERVED_CLIENT_SLUGS.has(normalizedSlug)) {
    return {
      ok: false,
      message: `Slug "/${normalizedSlug}" merupakan halaman sistem Elve. Silakan gunakan nama pasangan lain (mis. "${normalizedSlug}-wedding").`,
    };
  }

  const publishedUrl = isExternal ? raw : `/${normalizedSlug}`;
  const allSubmissions = await getClientSubmissions();
  const current = allSubmissions.find((c) => c.id === input.id);
  if (!current) {
    return { ok: false, message: "Data klien tidak ditemukan." };
  }
  const slugTaken = allSubmissions.find(
    (c) =>
      c.id !== input.id &&
      c.client_slug &&
      c.client_slug === normalizedSlug
  );
  if (slugTaken) {
    return {
      ok: false,
      message: `Slug "/${normalizedSlug}" sudah digunakan oleh klien "${slugTaken.client_label}". Gunakan slug lain.`,
    };
  }

  const previousSlug = current.client_slug;
  const updated = await setClientPublishedUrlRecord(
    input.id,
    { client_slug: normalizedSlug, published_url: publishedUrl },
    session.email
  );

  if (!updated) {
    return { ok: false, message: "Data klien tidak ditemukan." };
  }

  revalidatePath("/gerbang-elve/panel");
  revalidatePath(`/client/${updated.token}`);
  revalidatePath(`/${normalizedSlug}`);
  if (previousSlug && previousSlug !== normalizedSlug) {
    revalidatePath(`/${previousSlug}`);
  }
  return {
    ok: true,
    submission: updated,
    message: `URL undangan jadi (${publishedUrl}) berhasil disimpan dan siap dikirim ke klien.`,
  };
}

export async function savePortfolioAction(input: {
  id?: string;
  category: "guestbook-dashboard" | "website";
  title: string;
  cover_url: string;
  link_url: string;
  description: string;
  urutan: number;
}): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!input.title.trim()) {
    return { ok: false, message: "Judul portofolio wajib diisi." };
  }
  const trimmedLink = input.link_url.trim();
  if (
    trimmedLink &&
    !trimmedLink.startsWith("/") &&
    !/^https?:\/\//i.test(trimmedLink)
  ) {
    return {
      ok: false,
      message: "Link URL proyek harus diawali https://, http://, atau /.",
    };
  }
  const trimmedCover = input.cover_url.trim();
  if (
    trimmedCover &&
    !trimmedCover.startsWith("/") &&
    !/^https?:\/\//i.test(trimmedCover)
  ) {
    return {
      ok: false,
      message: "Cover portofolio harus berupa path / atau URL https://.",
    };
  }
  const existingList = await getPortfolioItems();
  const previousPorto = input.id
    ? existingList.find((p) => p.id === input.id)
    : undefined;
  if (!input.id) {
    const count = existingList.filter((p) => p.category === input.category).length;
    if (count >= 6) {
      return {
        ok: false,
        message: "Maksimal 6 portofolio untuk kategori ini.",
      };
    }
  }
  await savePortfolioItemRecord(
    { ...input, link_url: trimmedLink, cover_url: trimmedCover },
    session.email
  );
  if (previousPorto?.cover_url) {
    void deleteRemovedCloudinaryUrls(
      [previousPorto.cover_url],
      trimmedCover ? [trimmedCover] : []
    );
  }
  revalidatePath("/product");
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Portofolio berhasil disimpan." };
}

export async function deletePortfolioAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  const existing = await getPortfolioItems();
  const target = existing.find((p) => p.id === id);
  await deletePortfolioItemRecord(id, session.email);
  if (target?.cover_url) {
    void deleteCloudinaryUrls([target.cover_url]);
  }
  revalidatePath("/product");
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Portofolio berhasil dihapus." };
}

export async function deleteClientLinkAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  const all = await getClientSubmissions();
  const target = all.find((c) => c.id === id);
  await deleteClientSubmissionRecord(id, session.email);
  if (target) {
    void deleteCloudinaryUrls(
      collectCloudinaryUrls([target.photos, target.invitation_data])
    );
  }
  invalidatePublicSite();
  revalidatePath("/gerbang-elve/panel");
  return { ok: true, message: "Link klien berhasil dihapus." };
}

export async function getPromoCouponsAction(): Promise<
  import("@/lib/types").PromoCoupon[]
> {
  await requireAdminSession();
  return getPromoCouponsStrict();
}

export async function savePromoCouponAction(
  input: unknown,
  options?: { replaceActive?: boolean }
): Promise<
  ActionResult & {
    coupons?: import("@/lib/types").PromoCoupon[];
    requiresReplace?: boolean;
    activeCode?: string;
  }
> {
  const session = await requireAdminSession();
  const parsed = promoCouponSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Data kupon promo tidak valid.",
    };
  }

  try {
    const { coupons, saved, replacedCodes } = await upsertPromoCouponRecord(
      {
        id: parsed.data.id || undefined,
        code: parsed.data.code,
        title: parsed.data.title,
        discount_type: parsed.data.discount_type,
        discount_value: parsed.data.discount_value,
        target_type: parsed.data.target_type,
        target_values: parsed.data.target_values,
        starts_at: parsed.data.starts_at || null,
        expires_at: parsed.data.expires_at,
        is_active: parsed.data.is_active,
        popup_image_url: parsed.data.popup_image_url || null,
        replace_active: Boolean(options?.replaceActive),
      },
      session.email
    );
    invalidatePublicSite();
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/product");
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message:
        replacedCodes.length > 0
          ? `Promo lama (${replacedCodes.join(", ")}) dinonaktifkan otomatis. Promo baru "${saved.code}" sekarang aktif!`
          : `Kupon promo "${saved.code}" berhasil disimpan & aktif.`,
      coupons,
    };
  } catch (err) {
    if (err instanceof ActivePromoConflictError) {
      return {
        ok: false,
        requiresReplace: true,
        activeCode: err.activeCode,
        message: err.message,
        coupons: err.coupons,
      };
    }
    const latestCoupons = await getPromoCouponsStrict().catch(() => undefined);
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menyimpan kupon promo.",
      coupons: latestCoupons,
    };
  }
}

export async function updatePromoCouponImageAction(
  id: string,
  popupImageUrl: string | null
): Promise<ActionResult & { coupons?: import("@/lib/types").PromoCoupon[] }> {
  const session = await requireAdminSession();
  try {
    const coupons = await updatePromoCouponImageRecord(
      id,
      popupImageUrl,
      session.email
    );
    invalidatePublicSite();
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/product");
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: "Gambar popup promo berhasil diperbarui.",
      coupons,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Gagal memperbarui gambar popup promo.",
    };
  }
}

export async function togglePromoCouponActiveAction(
  id: string,
  isActive: boolean
): Promise<ActionResult & { coupons?: import("@/lib/types").PromoCoupon[] }> {
  const session = await requireAdminSession();
  try {
    const coupons = await togglePromoCouponActiveRecord(
      id,
      isActive,
      session.email
    );
    invalidatePublicSite();
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/product");
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: isActive
        ? "Kupon promo berhasil diaktifkan."
        : "Kupon promo berhasil dinonaktifkan.",
      coupons,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status kupon promo.",
    };
  }
}

export async function deletePromoCouponAction(
  id: string
): Promise<ActionResult & { coupons?: import("@/lib/types").PromoCoupon[] }> {
  const session = await requireAdminSession();
  try {
    const coupons = await deletePromoCouponRecord(id, session.email);
    invalidatePublicSite();
    revalidatePath("/");
    revalidatePath("/catalog");
    revalidatePath("/product");
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: "Kupon promo berhasil dihapus.",
      coupons,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menghapus kupon promo.",
    };
  }
}

export async function removePromoCouponUsageAction(
  couponId: string,
  phone: string
): Promise<ActionResult & { coupons?: import("@/lib/types").PromoCoupon[] }> {
  const session = await requireAdminSession();
  try {
    const coupons = await removePromoCouponUsageRecord(
      couponId,
      phone,
      session.email
    );
    revalidatePath("/gerbang-elve/panel");
    return {
      ok: true,
      message: "Catatan pemakaian kupon berhasil dihapus.",
      coupons,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Gagal menghapus catatan pemakaian kupon.",
    };
  }
}
