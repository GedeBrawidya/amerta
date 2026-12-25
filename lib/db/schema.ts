import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { KeunggulanItem, ProductMedia, ProductStyle } from "../types";

export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("default"),
  brandName: text("brand_name").notNull(),
  logoUrl: text("logo_url"),
  footerLogoUrl: text("footer_logo_url"),
  faviconUrl: text("favicon_url"),
  accentColor: text("accent_color").notNull().default("#3282B8"),
  tagline: text("tagline").notNull(),
  heroType: text("hero_type").notNull().default("image"),
  heroMediaUrl: text("hero_media_url").notNull(),
  heroPosterUrl: text("hero_poster_url").notNull(),
  heroHeadline: text("hero_headline").notNull(),
  heroSubheadline: text("hero_subheadline").notNull(),
  heroScrollLabel: text("hero_scroll_label").notNull(),
  whatsappNumber: text("whatsapp_number").notNull(),
  ctaNavbarText: text("cta_navbar_text").notNull(),
  ctaFooterText: text("cta_footer_text").notNull(),
  ctaModalText: text("cta_modal_text").notNull(),
  waTemplateGeneral: text("wa_template_general").notNull(),
  waTemplateProduct: text("wa_template_product").notNull(),
  keunggulanItems: jsonb("keunggulan_items").$type<KeunggulanItem[]>().notNull(),
  footerCtaTitle: text("footer_cta_title").notNull(),
  instagramUrl: text("instagram_url").notNull(),
  email: text("email").notNull(),
  serviceHours: text("service_hours").notNull(),
  copyrightText: text("copyright_text").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  updatedBy: text("updated_by").notNull().default("system"),
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  nama: text("nama").notNull(),
  slug: text("slug").notNull().unique(),
  gaya: jsonb("gaya").$type<ProductStyle[]>().notNull(),
  harga: integer("harga").notNull(),
  hargaPromo: integer("harga_promo"),
  promoAktif: boolean("promo_aktif").notNull().default(false),
  promoMulai: timestamp("promo_mulai", { withTimezone: true }),
  promoSelesai: timestamp("promo_selesai", { withTimezone: true }),
  labelPromo: text("label_promo"),
  featuredPromo: boolean("featured_promo").notNull().default(false),
  jumlahTerjual: integer("jumlah_terjual").notNull().default(0),
  overrideBestSeller: boolean("override_best_seller").notNull().default(false),
  media: jsonb("media").$type<ProductMedia[]>().notNull(),
  deskripsi: text("deskripsi").notNull(),
  fitur: jsonb("fitur").$type<string[]>().notNull(),
  linkDemo: text("link_demo").notNull(),
  status: text("status").notNull().default("published"),
  urutan: integer("urutan").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  namaPasangan: text("nama_pasangan").notNull(),
  kota: text("kota").notNull(),
  tanggalAcara: text("tanggal_acara").notNull(),
  rating: integer("rating").notNull().default(5),
  teks: text("teks").notNull(),
  fotoUrl: text("foto_url"),
  urutan: integer("urutan").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const faqs = pgTable("faqs", {
  id: text("id").primaryKey(),
  urutan: integer("urutan").notNull().default(1),
  pertanyaan: text("pertanyaan").notNull(),
  jawaban: text("jawaban").notNull(),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const adminLogs = pgTable("admin_logs", {
  id: text("id").primaryKey(),
  actorEmail: text("actor_email").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityLabel: text("entity_label").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const analyticsEvents = pgTable("analytics_events", {
  id: text("id").primaryKey(),
  eventName: text("event_name").notNull(),
  productId: text("product_id"),
  productName: text("product_name"),
  metadata: jsonb("metadata").$type<Record<string, string | number | boolean>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const guestAccessRequests = pgTable("guest_access_requests", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull(),
  guestId: text("guest_id").notNull(),
  guestName: text("guest_name").notNull(),
  requestCode: text("request_code").notNull().unique(),
  deviceId: text("device_id").notNull(),
  deviceLabel: text("device_label").notNull().default("Perangkat Tidak Dikenal"),
  status: text("status").notNull().default("pending"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const waSendJobs = pgTable("wa_send_jobs", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull(),
  guestId: text("guest_id").notNull(),
  guestName: text("guest_name").notNull(),
  phone: text("phone").notNull(),
  message: text("message").notNull(),
  provider: text("provider").notNull().default("mock"),
  status: text("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).defaultNow().notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const amertaKv = pgTable("amerta_kv", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const invitationWishes = pgTable("invitation_wishes", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  submissionId: text("submission_id"),
  name: text("name").notNull(),
  attendance: text("attendance").notNull().default("Hadir"),
  guests: integer("guests").notNull().default(1),
  eventChoice: text("event_choice"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
