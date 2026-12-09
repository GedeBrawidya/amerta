"use client";

import { RotateCcw, Save } from "lucide-react";
import { useState, useTransition } from "react";
import {
  resetSettingsSectionAction,
  updateBrandSettingsAction,
  updateCtaSettingsAction,
  updateFooterSettingsAction,
  updateHeroSettingsAction,
  updateKeunggulanAction,
  type ActionResult,
} from "@/app/gerbang-amerta-9x4k/panel/actions";
import type { SiteSettings } from "@/lib/types";
import { ImageUploadField } from "./ImageUploadField";

interface SettingsPanelProps {
  settings: SiteSettings;
  section: "brand" | "hero" | "cta" | "keunggulan" | "footer";
  onNotify: (res: ActionResult) => void;
}

export function SettingsPanels({
  settings,
  section,
  onNotify,
}: SettingsPanelProps) {
  const [pending, startTransition] = useTransition();

  // Brand state
  const [brandName, setBrandName] = useState(settings.brand_name);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url ?? "");
  const [footerLogoUrl, setFooterLogoUrl] = useState(
    settings.footer_logo_url ?? ""
  );
  const [faviconUrl, setFaviconUrl] = useState(settings.favicon_url ?? "");
  const [accentColor, setAccentColor] = useState(settings.accent_color);

  // Hero state
  const [heroType, setHeroType] = useState<"image" | "video">(
    settings.hero_type
  );
  const [heroMediaUrl, setHeroMediaUrl] = useState(settings.hero_media_url);
  const [heroPosterUrl, setHeroPosterUrl] = useState(settings.hero_poster_url);
  const [heroHeadline, setHeroHeadline] = useState(settings.hero_headline);
  const [heroSubheadline, setHeroSubheadline] = useState(
    settings.hero_subheadline
  );
  const [heroScrollLabel, setHeroScrollLabel] = useState(
    settings.hero_scroll_label
  );

  // CTA state
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings.whatsapp_number
  );
  const [ctaNavbarText, setCtaNavbarText] = useState(settings.cta_navbar_text);
  const [ctaFooterText, setCtaFooterText] = useState(settings.cta_footer_text);
  const [ctaModalText, setCtaModalText] = useState(settings.cta_modal_text);
  const [waGeneral, setWaGeneral] = useState(settings.wa_template_general);
  const [waProduct, setWaProduct] = useState(settings.wa_template_product);

  // Keunggulan state
  const [keunggulan, setKeunggulan] = useState(settings.keunggulan_items);

  // Footer state
  const [tagline, setTagline] = useState(settings.tagline);
  const [footerCtaTitle, setFooterCtaTitle] = useState(
    settings.footer_cta_title
  );
  const [instagramUrl, setInstagramUrl] = useState(settings.instagram_url);
  const [email, setEmail] = useState(settings.email);
  const [serviceHours, setServiceHours] = useState(settings.service_hours);
  const [copyrightText, setCopyrightText] = useState(settings.copyright_text);

  const handleReset = () => {
    startTransition(async () => {
      const res = await resetSettingsSectionAction(section);
      onNotify(res);
    });
  };

  if (section === "brand") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateBrandSettingsAction({
              brand_name: brandName,
              logo_url: logoUrl || null,
              footer_logo_url: footerLogoUrl || null,
              favicon_url: faviconUrl || null,
              accent_color: accentColor,
            });
            onNotify(res);
          });
        }}
        className="space-y-6 rounded-2xl border border-ice bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-midnight">
              Modul Brand &amp; Warna Aksen
            </h2>
            <p className="text-sm text-midnight/70">
              Ubah nama brand, logo navbar &amp; footer, favicon, serta warna aksen utama.
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ice px-4 py-2 text-xs font-semibold text-deep hover:bg-surface-soft"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Nama Brand
            </label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Warna Aksen Utama (Token --amerta-accent)
            </label>
            <div className="mt-1.5 flex items-center gap-3">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-xl border border-ice p-1"
              />
              <input
                type="text"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                pattern="^#[0-9A-Fa-f]{6}$"
                className="min-h-[44px] flex-1 rounded-xl border border-ice px-3.5 font-mono text-sm"
              />
            </div>
          </div>
        </div>

        <ImageUploadField
          label="Logo Navbar"
          value={logoUrl}
          onChange={setLogoUrl}
          folder="brand"
        />
        <ImageUploadField
          label="Logo Footer"
          value={footerLogoUrl}
          onChange={setFooterLogoUrl}
          folder="brand"
        />
        <ImageUploadField
          label="Favicon"
          value={faviconUrl}
          onChange={setFaviconUrl}
          folder="brand"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{pending ? "Menyimpan..." : "Simpan & Publish"}</span>
          </button>
        </div>
      </form>
    );
  }

  if (section === "hero") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateHeroSettingsAction({
              hero_type: heroType,
              hero_media_url: heroMediaUrl,
              hero_poster_url: heroPosterUrl,
              hero_headline: heroHeadline,
              hero_subheadline: heroSubheadline,
              hero_scroll_label: heroScrollLabel,
            });
            onNotify(res);
          });
        }}
        className="space-y-5 rounded-2xl border border-ice bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-midnight">
              Modul Hero (Full Screen)
            </h2>
            <p className="text-sm text-midnight/70">
              Pilih latar belakang gambar atau link video embed beserta teks pemancing scroll.
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ice px-4 py-2 text-xs font-semibold text-deep"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Tipe Media Hero
          </label>
          <div className="mt-2 flex gap-3">
            {(["image", "video"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setHeroType(t)}
                className={`min-h-[42px] rounded-xl border px-5 text-xs font-semibold uppercase ${
                  heroType === t
                    ? "border-accent bg-accent text-white"
                    : "border-ice bg-surface-soft text-deep"
                }`}
              >
                {t === "image" ? "Gambar" : "Video Embed Link"}
              </button>
            ))}
          </div>
        </div>

        {heroType === "image" ? (
          <ImageUploadField
            label="Media Gambar Hero"
            value={heroMediaUrl}
            onChange={(url) => {
              setHeroMediaUrl(url);
              setHeroPosterUrl(url);
            }}
            folder="hero"
          />
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Link Video Embed (YouTube / Vimeo / MP4)
              </label>
              <input
                type="text"
                required
                value={heroMediaUrl}
                onChange={(e) => setHeroMediaUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=... atau https://.../video.mp4"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
              />
            </div>
            <ImageUploadField
              label="Gambar Poster Fallback (jika video gagal dimuat)"
              value={heroPosterUrl}
              onChange={setHeroPosterUrl}
              folder="hero"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Headline Pemancing Scroll
          </label>
          <input
            type="text"
            required
            value={heroHeadline}
            onChange={(e) => setHeroHeadline(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Sub-Headline
          </label>
          <textarea
            rows={2}
            required
            value={heroSubheadline}
            onChange={(e) => setHeroSubheadline(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-ice p-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Teks Indikator Scroll
          </label>
          <input
            type="text"
            required
            value={heroScrollLabel}
            onChange={(e) => setHeroScrollLabel(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{pending ? "Menyimpan..." : "Simpan & Publish"}</span>
          </button>
        </div>
      </form>
    );
  }

  if (section === "cta") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateCtaSettingsAction({
              whatsapp_number: whatsappNumber,
              cta_navbar_text: ctaNavbarText,
              cta_footer_text: ctaFooterText,
              cta_modal_text: ctaModalText,
              wa_template_general: waGeneral,
              wa_template_product: waProduct,
            });
            onNotify(res);
          });
        }}
        className="space-y-5 rounded-2xl border border-ice bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-midnight">
              Modul CTA &amp; WhatsApp
            </h2>
            <p className="text-sm text-midnight/70">
              Semua tombol WhatsApp di website akan mengikuti nomor dan template di sini.
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ice px-4 py-2 text-xs font-semibold text-deep"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Nomor WhatsApp (cth: 6281234567890)
            </label>
            <input
              type="text"
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Teks CTA Navbar
            </label>
            <input
              type="text"
              required
              value={ctaNavbarText}
              onChange={(e) => setCtaNavbarText(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Teks CTA Footer
            </label>
            <input
              type="text"
              required
              value={ctaFooterText}
              onChange={(e) => setCtaFooterText(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Teks Tombol Pesan di Modal
            </label>
            <input
              type="text"
              required
              value={ctaModalText}
              onChange={(e) => setCtaModalText(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Template Pesan Umum (Navbar / Footer / FAQ)
          </label>
          <textarea
            rows={2}
            required
            value={waGeneral}
            onChange={(e) => setWaGeneral(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-ice p-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Template Pesan Produk (Gunakan [nama desain] dan [harga])
          </label>
          <textarea
            rows={2}
            required
            value={waProduct}
            onChange={(e) => setWaProduct(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-ice p-3 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{pending ? "Menyimpan..." : "Simpan & Publish"}</span>
          </button>
        </div>
      </form>
    );
  }

  if (section === "keunggulan") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateKeunggulanAction({
              keunggulan_items: keunggulan,
            });
            onNotify(res);
          });
        }}
        className="space-y-5 rounded-2xl border border-ice bg-white p-6 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-midnight">
              Modul 4 Poin Keunggulan
            </h2>
            <p className="text-sm text-midnight/70">
              Sesuaikan teks harga mulai, kecepatan pengerjaan, masa aktif, dan kebebasan edit.
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ice px-4 py-2 text-xs font-semibold text-deep"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {keunggulan.map((item, idx) => (
            <div
              key={item.key}
              className="space-y-3 rounded-2xl border border-ice bg-surface-soft p-4"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-accent">
                Kartu #{idx + 1}
              </span>
              <input
                type="text"
                required
                value={item.label}
                onChange={(e) =>
                  setKeunggulan((prev) =>
                    prev.map((p, i) =>
                      i === idx ? { ...p, label: e.target.value } : p
                    )
                  )
                }
                placeholder="Label (cth: Harga)"
                className="min-h-[40px] w-full rounded-xl border border-ice bg-white px-3 text-xs font-semibold"
              />
              <input
                type="text"
                required
                value={item.value}
                onChange={(e) =>
                  setKeunggulan((prev) =>
                    prev.map((p, i) =>
                      i === idx ? { ...p, value: e.target.value } : p
                    )
                  )
                }
                placeholder="Judul Utama (cth: Mulai dari Rp69k)"
                className="min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-sm font-semibold"
              />
              <textarea
                rows={2}
                required
                value={item.description}
                onChange={(e) =>
                  setKeunggulan((prev) =>
                    prev.map((p, i) =>
                      i === idx ? { ...p, description: e.target.value } : p
                    )
                  )
                }
                className="w-full rounded-xl border border-ice bg-white p-2.5 text-xs"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{pending ? "Menyimpan..." : "Simpan & Publish"}</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await updateFooterSettingsAction({
            tagline,
            footer_cta_title: footerCtaTitle,
            instagram_url: instagramUrl,
            email,
            service_hours: serviceHours,
            copyright_text: copyrightText,
          });
          onNotify(res);
        });
      }}
      className="space-y-5 rounded-2xl border border-ice bg-white p-6 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-midnight">
            Modul Footer &amp; Kontak
          </h2>
          <p className="text-sm text-midnight/70">
            Atur tagline, teks ajakan akhir, sosial media, jam layanan, dan hak cipta.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={handleReset}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-ice px-4 py-2 text-xs font-semibold text-deep"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Bawaan</span>
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
          Judul Ajakan Akhir Footer
        </label>
        <input
          type="text"
          required
          value={footerCtaTitle}
          onChange={(e) => setFooterCtaTitle(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
          Tagline Brand
        </label>
        <textarea
          rows={2}
          required
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-ice p-3 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Link Instagram
          </label>
          <input
            type="text"
            required
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Email Kontak
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Jam Layanan
          </label>
          <input
            type="text"
            required
            value={serviceHours}
            onChange={(e) => setServiceHours(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Teks Hak Cipta
          </label>
          <input
            type="text"
            required
            value={copyrightText}
            onChange={(e) => setCopyrightText(e.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{pending ? "Menyimpan..." : "Simpan & Publish"}</span>
        </button>
      </div>
    </form>
  );
}
