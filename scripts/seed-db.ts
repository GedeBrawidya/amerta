import { getDb } from "../lib/db/client";
import { writeLocalStore } from "../lib/db/local-store";
import { faqs, products, reviews, siteSettings, adminLogs } from "../lib/db/schema";
import {
  DEFAULT_FAQS,
  DEFAULT_LOGS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_SETTINGS,
} from "../lib/db/seed-data";

async function main() {
  const db = getDb();
  if (!db) {
    await writeLocalStore({
      settings: structuredClone(DEFAULT_SITE_SETTINGS),
      products: structuredClone(DEFAULT_PRODUCTS),
      reviews: structuredClone(DEFAULT_REVIEWS),
      faqs: structuredClone(DEFAULT_FAQS),
      logs: structuredClone(DEFAULT_LOGS),
      analytics: [],
      client_submissions: [],
    });
    console.log("Local store data/amerta-store.json seeded successfully.");
    return;
  }

  const s = DEFAULT_SITE_SETTINGS;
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
    .onConflictDoNothing();

  for (const p of DEFAULT_PRODUCTS) {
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
      .onConflictDoNothing();
  }

  for (const r of DEFAULT_REVIEWS) {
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
      .onConflictDoNothing();
  }

  for (const f of DEFAULT_FAQS) {
    await db
      .insert(faqs)
      .values({
        id: f.id,
        urutan: f.urutan,
        pertanyaan: f.pertanyaan,
        jawaban: f.jawaban,
        isPublished: f.is_published,
      })
      .onConflictDoNothing();
  }

  for (const l of DEFAULT_LOGS) {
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

  console.log("Postgres database seeded successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
