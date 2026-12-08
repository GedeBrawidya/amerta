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
import { slugifyDesignName } from "@/lib/catalog-logic";
import {
  DEFAULT_SITE_SETTINGS,
} from "@/lib/db/seed-data";
import {
  PUBLIC_CACHE_TAG,
  deleteFaqRecord,
  deleteProductRecord,
  deleteReviewRecord,
  getRawDataBundle,
  recordAdminLog,
  saveFaqRecord,
  saveProductRecord,
  saveReviewRecord,
  updateSiteSettings,
} from "@/lib/db/repository";
import {
  brandSettingsSchema,
  ctaSettingsSchema,
  faqFormSchema,
  footerSettingsSchema,
  heroSettingsSchema,
  keunggulanSchema,
  loginSchema,
  productFormSchema,
  reviewFormSchema,
} from "@/lib/validations/schemas";

export interface ActionResult {
  ok: boolean;
  message: string;
}

function invalidatePublicSite(): void {
  updateTag(PUBLIC_CACHE_TAG);
  revalidatePath("/", "layout");
  revalidatePath("/product");
}

export async function loginAdminAction(
  _prevState: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Input login tidak valid.",
    };
  }

  const res = await authenticateAdmin(parsed.data.email, parsed.data.password);
  if (!res.ok) {
    return { ok: false, message: res.error };
  }

  redirect("/admin");
}

export async function requestPasswordResetAction(
  email: string
): Promise<ActionResult> {
  if (!email || !email.includes("@")) {
    return { ok: false, message: "Masukkan alamat email yang valid." };
  }
  const hdrs = await headers();
  const host = hdrs.get("host") || "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const result = await sendAdminPasswordReset(email, `${proto}://${host}`);
  return { ok: result.ok, message: result.message };
}

export async function logoutAdminAction(): Promise<void> {
  await signOutAdmin();
  redirect("/admin/login");
}

export async function updateBrandSettingsAction(
  input: unknown
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const parsed = brandSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data brand tidak valid.",
    };
  }

  await updateSiteSettings(
    {
      brand_name: parsed.data.brand_name,
      logo_url: parsed.data.logo_url || null,
      footer_logo_url: parsed.data.footer_logo_url || null,
      favicon_url: parsed.data.favicon_url || null,
      accent_color: parsed.data.accent_color,
    },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/admin");

  return { ok: true, message: "Pengaturan Brand disimpan & langsung tayang." };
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

  await updateSiteSettings(parsed.data, session.email);
  invalidatePublicSite();
  revalidatePath("/admin");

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
  revalidatePath("/admin");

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
  revalidatePath("/admin");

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
  revalidatePath("/admin");

  return { ok: true, message: "Footer & kontak berhasil diperbarui." };
}

export async function resetSettingsSectionAction(
  section: "brand" | "hero" | "cta" | "keunggulan" | "footer"
): Promise<ActionResult> {
  const session = await requireAdminSession();
  const d = DEFAULT_SITE_SETTINGS;

  if (section === "brand") {
    await updateSiteSettings(
      {
        brand_name: d.brand_name,
        logo_url: d.logo_url,
        footer_logo_url: d.footer_logo_url,
        favicon_url: d.favicon_url,
        accent_color: d.accent_color,
      },
      session.email
    );
  } else if (section === "hero") {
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
  revalidatePath("/admin");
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

  invalidatePublicSite();
  revalidatePath("/admin");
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
  revalidatePath("/admin");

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
  revalidatePath("/admin");
  return { ok: true, message: `Berhasil menduplikasi "${target.nama}" sebagai draft.` };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  await deleteProductRecord(id, session.email);
  invalidatePublicSite();
  revalidatePath("/admin");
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
  revalidatePath("/admin");
  return { ok: true, message: "FAQ berhasil disimpan." };
}

export async function deleteFaqAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  await deleteFaqRecord(id, session.email);
  invalidatePublicSite();
  revalidatePath("/admin");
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

  await saveReviewRecord(
    {
      ...parsed.data,
      foto_url: parsed.data.foto_url || null,
    },
    session.email
  );
  invalidatePublicSite();
  revalidatePath("/admin");
  return { ok: true, message: "Review klien berhasil disimpan." };
}

export async function deleteReviewAction(id: string): Promise<ActionResult> {
  const session = await requireAdminSession();
  await deleteReviewRecord(id, session.email);
  invalidatePublicSite();
  revalidatePath("/admin");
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
  revalidatePath("/admin");
  return {
    ok: true,
    message: "Seluruh halaman publik berhasil di-revalidate dan ditayangkan.",
  };
}
