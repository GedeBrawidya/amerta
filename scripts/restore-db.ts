import fs from "node:fs/promises";
import { getDb } from "../lib/db/client";
import { readLocalStore, writeLocalStore } from "../lib/db/local-store";
import {
  adminLogs,
  faqs,
  invitationWishes,
  products,
  reviews,
  siteSettings,
} from "../lib/db/schema";
import type {
  AdminLogItem,
  ClientSubmission,
  FaqItem,
  InvitationWishItem,
  PortfolioItem,
  Product,
  ReviewItem,
  SiteSettings,
} from "../lib/types";

interface BackupFilePayload {
  settings: SiteSettings;
  products: Product[];
  reviews: ReviewItem[];
  faqs: FaqItem[];
  logs?: AdminLogItem[];
  client_submissions?: ClientSubmission[];
  portfolios?: PortfolioItem[];
  invitation_wishes?: InvitationWishItem[];
}

async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: tsx scripts/restore-db.ts <path-to-backup.json>");
    process.exit(1);
  }

  const raw = await fs.readFile(filePath, "utf8");
  const payload = JSON.parse(raw) as BackupFilePayload;

  const db = getDb();
  if (!db) {
    await writeLocalStore({
      settings: payload.settings,
      products: payload.products,
      reviews: payload.reviews,
      faqs: payload.faqs,
      logs: payload.logs ?? [],
      analytics: [],
      client_submissions: payload.client_submissions ?? [],
      portfolios: payload.portfolios ?? [],
      invitation_wishes: payload.invitation_wishes ?? [],
    });
    console.log(`Restored backup into local store from ${filePath}`);
    return;
  }

  const s = payload.settings;
  await db
    .insert(siteSettings)
    .values({
      id: "default",
      brandName: s.brand_name,
      logoUrl: s.logo_url,
      footerLogoUrl: s.footer_logo_url,
      faviconUrl: s.favicon_url,
      accentColor: s.accent_color,
      tagline: s.tagline,
      heroType: s.hero_type,
      heroMediaUrl: s.hero_media_url,
      heroPosterUrl: s.hero_poster_url,
      heroHeadline: s.hero_headline,
      heroSubheadline: s.hero_subheadline,
      heroScrollLabel: s.hero_scroll_label,
      whatsappNumber: s.whatsapp_number,
      ctaNavbarText: s.cta_navbar_text,
      ctaFooterText: s.cta_footer_text,
      ctaModalText: s.cta_modal_text,
      waTemplateGeneral: s.wa_template_general,
      waTemplateProduct: s.wa_template_product,
      keunggulanItems: s.keunggulan_items,
      footerCtaTitle: s.footer_cta_title,
      instagramUrl: s.instagram_url,
      email: s.email,
      serviceHours: s.service_hours,
      copyrightText: s.copyright_text,
      updatedBy: s.updated_by,
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        brandName: s.brand_name,
        logoUrl: s.logo_url,
        footerLogoUrl: s.footer_logo_url,
        faviconUrl: s.favicon_url,
        accentColor: s.accent_color,
        tagline: s.tagline,
        heroType: s.hero_type,
        heroMediaUrl: s.hero_media_url,
        heroPosterUrl: s.hero_poster_url,
        heroHeadline: s.hero_headline,
        heroSubheadline: s.hero_subheadline,
        heroScrollLabel: s.hero_scroll_label,
        whatsappNumber: s.whatsapp_number,
        ctaNavbarText: s.cta_navbar_text,
        ctaFooterText: s.cta_footer_text,
        ctaModalText: s.cta_modal_text,
        waTemplateGeneral: s.wa_template_general,
        waTemplateProduct: s.wa_template_product,
        keunggulanItems: s.keunggulan_items,
        footerCtaTitle: s.footer_cta_title,
        instagramUrl: s.instagram_url,
        email: s.email,
        serviceHours: s.service_hours,
        copyrightText: s.copyright_text,
        updatedBy: s.updated_by,
      },
    });

  for (const p of payload.products) {
    await db
      .insert(products)
      .values({
        id: p.id,
        nama: p.nama,
        slug: p.slug,
        gaya: p.gaya,
        harga: p.harga,
        hargaPromo: p.harga_promo,
        promoAktif: p.promo_aktif,
        promoMulai: p.promo_mulai ? new Date(p.promo_mulai) : null,
        promoSelesai: p.promo_selesai ? new Date(p.promo_selesai) : null,
        labelPromo: p.label_promo,
        featuredPromo: p.featured_promo,
        jumlahTerjual: p.jumlah_terjual,
        overrideBestSeller: p.override_best_seller,
        media: p.media,
        deskripsi: p.deskripsi,
        fitur: p.fitur,
        linkDemo: p.link_demo,
        status: p.status,
        urutan: p.urutan,
      })
      .onConflictDoUpdate({
        target: products.id,
        set: {
          nama: p.nama,
          slug: p.slug,
          gaya: p.gaya,
          harga: p.harga,
          hargaPromo: p.harga_promo,
          promoAktif: p.promo_aktif,
          promoMulai: p.promo_mulai ? new Date(p.promo_mulai) : null,
          promoSelesai: p.promo_selesai ? new Date(p.promo_selesai) : null,
          labelPromo: p.label_promo,
          featuredPromo: p.featured_promo,
          jumlahTerjual: p.jumlah_terjual,
          overrideBestSeller: p.override_best_seller,
          media: p.media,
          deskripsi: p.deskripsi,
          fitur: p.fitur,
          linkDemo: p.link_demo,
          status: p.status,
          urutan: p.urutan,
        },
      });
  }

  for (const r of payload.reviews) {
    await db
      .insert(reviews)
      .values({
        id: r.id,
        namaPasangan: r.nama_pasangan,
        kota: r.kota,
        tanggalAcara: r.tanggal_acara,
        rating: r.rating,
        teks: r.teks,
        fotoUrl: r.foto_url,
        urutan: r.urutan,
        isPublished: r.is_published,
      })
      .onConflictDoUpdate({
        target: reviews.id,
        set: {
          namaPasangan: r.nama_pasangan,
          kota: r.kota,
          tanggalAcara: r.tanggal_acara,
          rating: r.rating,
          teks: r.teks,
          fotoUrl: r.foto_url,
          urutan: r.urutan,
          isPublished: r.is_published,
        },
      });
  }

  for (const f of payload.faqs) {
    await db
      .insert(faqs)
      .values({
        id: f.id,
        urutan: f.urutan,
        pertanyaan: f.pertanyaan,
        jawaban: f.jawaban,
        isPublished: f.is_published,
      })
      .onConflictDoUpdate({
        target: faqs.id,
        set: {
          urutan: f.urutan,
          pertanyaan: f.pertanyaan,
          jawaban: f.jawaban,
          isPublished: f.is_published,
        },
      });
  }

  if (payload.logs) {
    for (const l of payload.logs) {
      await db
        .insert(adminLogs)
        .values({
          id: l.id,
          actorEmail: l.actor_email,
          action: l.action,
          entityType: l.entity_type,
          entityLabel: l.entity_label,
        })
        .onConflictDoNothing();
    }
  }

  if (payload.client_submissions || payload.portfolios) {
    const existingStore = await readLocalStore();
    await writeLocalStore({
      ...existingStore,
      client_submissions:
        payload.client_submissions ?? existingStore.client_submissions,
      portfolios: payload.portfolios ?? existingStore.portfolios,
    });
  }

  if (payload.invitation_wishes?.length) {
    for (const w of payload.invitation_wishes) {
      await db
        .insert(invitationWishes)
        .values({
          id: w.id,
          slug: w.slug,
          submissionId: w.submission_id ?? null,
          name: w.name,
          attendance: w.attendance,
          guests: w.guests,
          eventChoice: w.event_choice ?? null,
          message: w.message,
          createdAt: w.created_at ? new Date(w.created_at) : new Date(),
        })
        .onConflictDoNothing();
    }
  }

  console.log(`Restored backup into Postgres from ${filePath}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Restore failed:", err);
  process.exit(1);
});
