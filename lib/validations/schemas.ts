import { z } from "zod";
import { isSupportedVideoUrl, isValidMediaPathOrUrl } from "../media";

export const productStyleSchema = z
  .string()
  .trim()
  .min(1, "Gaya desain tidak boleh kosong")
  .max(40, "Kode gaya maksimal 40 karakter")
  .regex(
    /^[a-z0-9-]+$/,
    "Kode gaya hanya boleh huruf kecil, angka, dan tanda hubung"
  );

export const productStyleItemSchema = z.object({
  value: z
    .string()
    .trim()
    .min(2, "Kode gaya minimal 2 karakter")
    .max(40, "Kode gaya maksimal 40 karakter")
    .regex(
      /^[a-z0-9-]+$/,
      "Kode gaya hanya boleh huruf kecil, angka, dan tanda hubung"
    ),
  label: z
    .string()
    .trim()
    .min(2, "Nama gaya minimal 2 karakter")
    .max(40, "Nama gaya maksimal 40 karakter"),
  group: z.string().trim().max(30).optional(),
});

export const mediaUrlSchema = z
  .string()
  .trim()
  .min(1, "URL media wajib diisi")
  .refine(isValidMediaPathOrUrl, "URL harus diawali / atau https://");

export const demoMusicTrackSchema = z.object({
  id: z.string().trim().max(120).optional(),
  title: z
    .string()
    .trim()
    .min(2, "Judul lagu minimal 2 karakter")
    .max(80, "Judul lagu maksimal 80 karakter"),
  audio_url: mediaUrlSchema,
  style_keys: z
    .array(productStyleSchema)
    .min(1, "Pilih minimal satu style untuk lagu ini"),
});

export const productMediaSchema = z.object({
  type: z.enum(["image", "video"]),
  url: mediaUrlSchema,
  alt: z.string().trim().optional(),
});

export const productFormSchema = z
  .object({
    id: z.string().optional(),
    nama: z.string().trim().min(2, "Nama desain minimal 2 karakter").max(120),
    slug: z
      .string()
      .trim()
      .min(2, "Slug minimal 2 karakter")
      .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
    gaya: z
      .array(productStyleSchema)
      .min(1, "Pilih minimal satu gaya desain"),
    harga: z.coerce.number().int().min(1000, "Harga minimal Rp1.000"),
    promo_aktif: z.boolean().default(false),
    harga_promo: z.coerce.number().int().nullable().optional(),
    promo_mulai: z.string().nullable().optional(),
    promo_selesai: z.string().nullable().optional(),
    label_promo: z.string().trim().max(40).nullable().optional(),
    featured_promo: z.boolean().default(false),
    jumlah_terjual: z.coerce.number().int().min(0).default(0),
    override_best_seller: z.boolean().default(false),
    media: z
      .array(productMediaSchema)
      .min(1, "Minimal 1 gambar atau video harus ditambahkan"),
    deskripsi: z.string().trim().min(10, "Deskripsi minimal 10 karakter"),
    fitur: z.array(z.string().trim().min(1)).min(1, "Tambahkan minimal 1 fitur"),
    link_demo: z
      .string()
      .trim()
      .refine(
        (val) => val.startsWith("/") || /^https?:\/\//i.test(val),
        "Link demo harus valid"
      ),
    status: z.enum(["draft", "published"]).default("published"),
    urutan: z.coerce.number().int().min(0).default(0),
  })
  .superRefine((data, ctx) => {
    if (data.promo_aktif) {
      if (!data.harga_promo || data.harga_promo <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["harga_promo"],
          message: "Harga promo wajib diisi saat promo aktif",
        });
      } else if (data.harga_promo >= data.harga) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["harga_promo"],
          message: "Harga promo harus lebih rendah dari harga normal",
        });
      }
    }
    if (data.promo_mulai && data.promo_selesai) {
      if (new Date(data.promo_selesai) <= new Date(data.promo_mulai)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["promo_selesai"],
          message: "Tanggal selesai promo harus setelah tanggal mulai",
        });
      }
    }
  });

export const heroSettingsSchema = z
  .object({
    hero_type: z.enum(["image", "video"]),
    hero_media_url: mediaUrlSchema,
    hero_poster_url: mediaUrlSchema,
    hero_headline: z.string().trim().min(5).max(180),
    hero_subheadline: z.string().trim().min(5).max(300),
    hero_scroll_label: z.string().trim().min(2).max(50),
  })
  .superRefine((settings, ctx) => {
    if (
      settings.hero_type === "video" &&
      !isSupportedVideoUrl(settings.hero_media_url)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["hero_media_url"],
        message: "Masukkan link YouTube, Vimeo, Google Drive, atau file video MP4/WebM/OGG.",
      });
    }
  });

export const ctaSettingsSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp tidak valid")
    .max(20),
  cta_navbar_text: z.string().trim().min(2).max(40),
  cta_footer_text: z.string().trim().min(2).max(50),
  cta_modal_text: z.string().trim().min(2).max(30),
  wa_template_general: z.string().trim().min(5).max(300),
  wa_template_product: z.string().trim().min(5).max(300),
});

export const keunggulanSchema = z.object({
  keunggulan_items: z
    .array(
      z.object({
        key: z.string().trim().min(1),
        label: z.string().trim().min(2).max(40),
        value: z.string().trim().min(2).max(80),
        description: z.string().trim().min(4).max(160),
      })
    )
    .length(4),
});

export const footerSettingsSchema = z.object({
  tagline: z.string().trim().min(5).max(200),
  footer_cta_title: z.string().trim().min(5).max(160),
  instagram_url: z.string().trim().min(5).max(200),
  email: z.string().trim().email("Format email tidak valid"),
  service_hours: z.string().trim().min(3).max(100),
  copyright_text: z.string().trim().min(2).max(100),
});

export const faqFormSchema = z.object({
  id: z.string().optional(),
  urutan: z.coerce.number().int().min(1),
  pertanyaan: z.string().trim().min(5, "Pertanyaan minimal 5 karakter").max(250),
  jawaban: z.string().trim().min(10, "Jawaban minimal 10 karakter").max(1500),
  is_published: z.boolean().default(true),
});

export const reviewFormSchema = z.object({
  id: z.string().optional(),
  nama_pasangan: z.string().trim().min(3, "Nama pasangan minimal 3 karakter").max(100),
  kota: z.string().trim().min(2, "Kota wajib diisi").max(60),
  tanggal_acara: z.string().trim().min(3, "Tanggal acara wajib diisi").max(60),
  rating: z.coerce.number().int().min(1).max(5),
  teks: z.string().trim().min(10, "Teks review minimal 10 karakter").max(600),
  foto_url: z.string().trim().nullable().optional(),
  urutan: z.coerce.number().int().min(0).default(0),
  is_published: z.boolean().default(true),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const promoCouponSchema = z
  .object({
    id: z.string().trim().optional(),
    code: z
      .string()
      .trim()
      .min(3, "Kode promo minimal 3 karakter")
      .max(32, "Kode promo maksimal 32 karakter")
      .transform((v) => v.toUpperCase().replace(/\s+/g, "")),
    title: z.string().trim().min(3, "Judul promo minimal 3 karakter").max(80),
    discount_type: z.enum(["percent", "fixed"]),
    discount_value: z.coerce
      .number()
      .finite()
      .positive("Nilai diskon/potongan harus lebih dari 0"),
    target_type: z.enum(["all", "style", "package"]),
    target_values: z.array(z.string().trim().min(1)).default([]),
    starts_at: z.string().trim().nullable().optional(),
    expires_at: z.string().trim().min(1, "Masa berlaku promo wajib diisi"),
    is_active: z.boolean().default(true),
    popup_image_url: z.string().trim().nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.discount_type === "percent" && val.discount_value > 99) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Diskon persen maksimal 99%",
        path: ["discount_value"],
      });
    }
    if (val.target_type !== "all" && val.target_values.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pilih minimal 1 style atau paket target promo",
        path: ["target_values"],
      });
    }
    const expMs = new Date(val.expires_at).getTime();
    if (!Number.isFinite(expMs)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Format tanggal berakhir tidak valid",
        path: ["expires_at"],
      });
    }
    if (val.starts_at) {
      const startMs = new Date(val.starts_at).getTime();
      if (!Number.isFinite(startMs)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Format tanggal mulai tidak valid",
          path: ["starts_at"],
        });
      } else if (Number.isFinite(expMs) && expMs <= startMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Tanggal berakhir harus setelah tanggal mulai",
          path: ["expires_at"],
        });
      }
    }
  });
