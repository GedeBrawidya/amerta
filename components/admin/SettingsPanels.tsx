"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import {
  resetSettingsSectionAction,
  updateBrandSettingsAction,
  updateCtaSettingsAction,
  updateFooterSettingsAction,
  updateHeroSettingsAction,
  updateKeunggulanAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import { isSupportedVideoUrl } from "@/lib/media";
import type { SiteSettings } from "@/lib/types";
import { ImageUploadField } from "./ImageUploadField";
import {
  Button,
  ConfirmDialog,
  Field,
  Input,
  StickySaveBar,
  Tabs,
  Textarea,
} from "./ui";

interface SettingsPanelProps {
  settings: SiteSettings;
  section: "brand" | "hero" | "cta" | "keunggulan" | "footer";
  onNotify: (res: ActionResult) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

const AMERTA_ACCENT_PRESETS = [
  { hex: "#A27A41", label: "Champagne Gold" },
  { hex: "#1C4D3C", label: "Emerald" },
  { hex: "#768772", label: "Sage" },
  { hex: "#092119", label: "Obsidian Green" },
];

export function SettingsPanels({
  settings,
  section,
  onNotify,
  onDirtyChange,
}: SettingsPanelProps) {
  const [pending, startTransition] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);
  const [mobilePane, setMobilePane] = useState<"form" | "preview">("form");

  // Brand
  const [brandName, setBrandName] = useState(settings.brand_name);
  const [logoUrl, setLogoUrl] = useState(settings.logo_url ?? "");
  const [footerLogoUrl, setFooterLogoUrl] = useState(
    settings.footer_logo_url ?? ""
  );
  const [faviconUrl, setFaviconUrl] = useState(settings.favicon_url ?? "");
  const [accentColor, setAccentColor] = useState(settings.accent_color);

  // Hero
  const [heroType, setHeroType] = useState<"image" | "video">(
    isSupportedVideoUrl(settings.hero_media_url) ? "video" : "image"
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

  // CTA
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings.whatsapp_number
  );
  const [ctaNavbarText, setCtaNavbarText] = useState(settings.cta_navbar_text);
  const [ctaFooterText, setCtaFooterText] = useState(settings.cta_footer_text);
  const [ctaModalText, setCtaModalText] = useState(settings.cta_modal_text);
  const [waGeneral, setWaGeneral] = useState(settings.wa_template_general);
  const [waProduct, setWaProduct] = useState(settings.wa_template_product);

  // Keunggulan
  const [keunggulan, setKeunggulan] = useState(settings.keunggulan_items);

  // Footer
  const [tagline, setTagline] = useState(settings.tagline);
  const [footerCtaTitle, setFooterCtaTitle] = useState(
    settings.footer_cta_title
  );
  const [instagramUrl, setInstagramUrl] = useState(settings.instagram_url);
  const [email, setEmail] = useState(settings.email);
  const [serviceHours, setServiceHours] = useState(settings.service_hours);
  const [copyrightText, setCopyrightText] = useState(settings.copyright_text);

  const isBrandDirty =
    brandName !== settings.brand_name ||
    logoUrl !== (settings.logo_url ?? "") ||
    footerLogoUrl !== (settings.footer_logo_url ?? "") ||
    faviconUrl !== (settings.favicon_url ?? "") ||
    accentColor !== settings.accent_color;
  const isHeroDirty =
    heroType !== settings.hero_type ||
    heroMediaUrl !== settings.hero_media_url ||
    heroPosterUrl !== settings.hero_poster_url ||
    heroHeadline !== settings.hero_headline ||
    heroSubheadline !== settings.hero_subheadline ||
    heroScrollLabel !== settings.hero_scroll_label;
  const isCtaDirty =
    whatsappNumber !== settings.whatsapp_number ||
    ctaNavbarText !== settings.cta_navbar_text ||
    ctaFooterText !== settings.cta_footer_text ||
    ctaModalText !== settings.cta_modal_text ||
    waGeneral !== settings.wa_template_general ||
    waProduct !== settings.wa_template_product;
  const isKeunggulanDirty =
    JSON.stringify(keunggulan) !== JSON.stringify(settings.keunggulan_items);
  const isFooterDirty =
    tagline !== settings.tagline ||
    footerCtaTitle !== settings.footer_cta_title ||
    instagramUrl !== settings.instagram_url ||
    email !== settings.email ||
    serviceHours !== settings.service_hours ||
    copyrightText !== settings.copyright_text;

  const isDirty =
    section === "brand"
      ? isBrandDirty
      : section === "hero"
        ? isHeroDirty
        : section === "cta"
          ? isCtaDirty
          : section === "keunggulan"
            ? isKeunggulanDirty
            : isFooterDirty;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const resetLocalToSaved = () => {
    if (section === "brand") {
      setBrandName(settings.brand_name);
      setLogoUrl(settings.logo_url ?? "");
      setFooterLogoUrl(settings.footer_logo_url ?? "");
      setFaviconUrl(settings.favicon_url ?? "");
      setAccentColor(settings.accent_color);
    } else if (section === "hero") {
      setHeroType(
        isSupportedVideoUrl(settings.hero_media_url) ? "video" : "image"
      );
      setHeroMediaUrl(settings.hero_media_url);
      setHeroPosterUrl(settings.hero_poster_url);
      setHeroHeadline(settings.hero_headline);
      setHeroSubheadline(settings.hero_subheadline);
      setHeroScrollLabel(settings.hero_scroll_label);
    } else if (section === "cta") {
      setWhatsappNumber(settings.whatsapp_number);
      setCtaNavbarText(settings.cta_navbar_text);
      setCtaFooterText(settings.cta_footer_text);
      setCtaModalText(settings.cta_modal_text);
      setWaGeneral(settings.wa_template_general);
      setWaProduct(settings.wa_template_product);
    } else if (section === "keunggulan") {
      setKeunggulan(settings.keunggulan_items);
    } else {
      setTagline(settings.tagline);
      setFooterCtaTitle(settings.footer_cta_title);
      setInstagramUrl(settings.instagram_url);
      setEmail(settings.email);
      setServiceHours(settings.service_hours);
      setCopyrightText(settings.copyright_text);
    }
  };

  const handleResetDefault = () => {
    startTransition(async () => {
      const res = await resetSettingsSectionAction(section);
      setConfirmReset(false);
      onNotify(res);
    });
  };

  const handleMoveKeunggulan = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= keunggulan.length) return;
    setKeunggulan((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const heroCanSave =
    (heroType === "video" ? isSupportedVideoUrl(heroMediaUrl) : Boolean(heroMediaUrl.trim()));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      let res: ActionResult;
      if (section === "brand") {
        res = await updateBrandSettingsAction({
          brand_name: brandName,
          logo_url: logoUrl || null,
          footer_logo_url: footerLogoUrl || null,
          favicon_url: faviconUrl || null,
          accent_color: accentColor,
        });
      } else if (section === "hero") {
        res = await updateHeroSettingsAction({
          hero_type: heroType,
          hero_media_url: heroMediaUrl,
          hero_poster_url: heroPosterUrl,
          hero_headline: heroHeadline,
          hero_subheadline: heroSubheadline,
          hero_scroll_label: heroScrollLabel,
        });
      } else if (section === "cta") {
        res = await updateCtaSettingsAction({
          whatsapp_number: whatsappNumber,
          cta_navbar_text: ctaNavbarText,
          cta_footer_text: ctaFooterText,
          cta_modal_text: ctaModalText,
          wa_template_general: waGeneral,
          wa_template_product: waProduct,
        });
      } else if (section === "keunggulan") {
        res = await updateKeunggulanAction({ keunggulan_items: keunggulan });
      } else {
        res = await updateFooterSettingsAction({
          tagline,
          footer_cta_title: footerCtaTitle,
          instagram_url: instagramUrl,
          email,
          service_hours: serviceHours,
          copyright_text: copyrightText,
        });
      }
      onNotify(res);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="lg:hidden">
          <Tabs
            items={[
              { id: "form", label: "Form" },
              { id: "preview", label: "Preview" },
            ]}
            value={mobilePane}
            onChange={setMobilePane}
            ariaLabel="Tampilan pengaturan"
          />
        </div>
        <div className="ml-auto">
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => setConfirmReset(true)}
          >
            Reset bawaan
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Form */}
          <div
            className={`space-y-5 lg:col-span-7 ${
              mobilePane === "preview" ? "hidden lg:block" : ""
            }`}
          >
            {section === "brand" ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Nama brand" required>
                    <Input
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                    />
                  </Field>
                  <Field
                    label="Warna aksen utama"
                    helper="Format hex 6 digit, misalnya #A27A41."
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          /^#[0-9A-Fa-f]{6}$/.test(accentColor)
                            ? accentColor
                            : "#A27A41"
                        }
                        onChange={(e) =>
                          setAccentColor(e.target.value.toUpperCase())
                        }
                        aria-label="Pilih warna aksen"
                        className="h-10 w-11 cursor-pointer rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] p-1"
                      />
                      <Input
                        type="text"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        placeholder="#A27A41"
                      />
                    </div>
                  </Field>
                </div>

                <div className="flex flex-wrap gap-2">
                  {AMERTA_ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setAccentColor(preset.hex)}
                      className={`inline-flex h-8 items-center gap-2 rounded-[6px] border px-2.5 text-[12px] font-medium transition-colors ${
                        accentColor.toUpperCase() === preset.hex
                          ? "border-[var(--adm-primary)] bg-[var(--adm-surface)] text-[var(--adm-text)]"
                          : "border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-text-muted)] hover:border-[var(--adm-border-strong)]"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-[3px] border border-black/10"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>

                <ImageUploadField
                  label="Logo navbar"
                  value={logoUrl}
                  onChange={setLogoUrl}
                  folder="brand"
                />
                <ImageUploadField
                  label="Logo footer"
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
              </>
            ) : null}

            {section === "hero" ? (
              <>
                <Field
                  label="Tipe media hero"
                  helper={
                    heroType !== settings.hero_type
                      ? `Tipe sebelumnya disesuaikan otomatis ke ${heroType === "image" ? "Gambar" : "Video"}. Simpan untuk memperbarui.`
                      : undefined
                  }
                >
                  <div className="flex gap-2">
                    {(["image", "video"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={heroType === t}
                        onClick={() => {
                          if (t === heroType) return;
                          if (t === "image") {
                            setHeroType("image");
                            setHeroMediaUrl(
                              isSupportedVideoUrl(heroMediaUrl)
                                ? heroPosterUrl
                                : heroMediaUrl
                            );
                          } else {
                            setHeroType("video");
                            if (!isSupportedVideoUrl(heroMediaUrl)) {
                              setHeroMediaUrl("");
                            }
                          }
                        }}
                        className={`h-9 rounded-[6px] border px-4 text-[13px] font-medium transition-colors ${
                          heroType === t
                            ? "border-[var(--adm-primary)] bg-[var(--adm-primary)] text-white"
                            : "border-[var(--adm-border-strong)] bg-[var(--adm-surface)] text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                        }`}
                      >
                        {t === "image" ? "Gambar" : "Video embed"}
                      </button>
                    ))}
                  </div>
                </Field>

                {heroType === "image" ? (
                  <ImageUploadField
                    label="Media gambar hero"
                    value={heroMediaUrl}
                    onChange={(url) => {
                      setHeroMediaUrl(url);
                      setHeroPosterUrl(url);
                    }}
                    folder="hero"
                  />
                ) : (
                  <>
                    <Field
                      label="Link video embed"
                      helper="Gunakan tautan YouTube, Vimeo, Google Drive, atau file MP4/WebM/OGG."
                      error={
                        heroMediaUrl && !isSupportedVideoUrl(heroMediaUrl)
                          ? "URL ini belum dikenali sebagai sumber video yang didukung."
                          : undefined
                      }
                      required
                    >
                      <Input
                        type="text"
                        required
                        value={heroMediaUrl}
                        onChange={(e) => setHeroMediaUrl(e.target.value)}
                        placeholder="https://youtube.com/watch?v=..."
                      />
                    </Field>
                    <ImageUploadField
                      label="Gambar poster cadangan"
                      helper="Tampil jika video gagal dimuat."
                      value={heroPosterUrl}
                      onChange={setHeroPosterUrl}
                      folder="hero"
                    />
                  </>
                )}

                <Field label="Headline utama" required>
                  <Input
                    type="text"
                    required
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                  />
                </Field>
                <Field label="Sub-headline" required>
                  <Textarea
                    rows={2}
                    required
                    value={heroSubheadline}
                    onChange={(e) => setHeroSubheadline(e.target.value)}
                  />
                </Field>
                <Field label="Teks indikator scroll" required>
                  <Input
                    type="text"
                    required
                    value={heroScrollLabel}
                    onChange={(e) => setHeroScrollLabel(e.target.value)}
                  />
                </Field>
              </>
            ) : null}

            {section === "cta" ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field
                    label="Nomor WhatsApp"
                    helper="Gunakan format internasional, contoh 6281234567890."
                    required
                  >
                    <Input
                      type="text"
                      required
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                    />
                  </Field>
                  <Field label="Teks tombol navbar" required>
                    <Input
                      type="text"
                      required
                      value={ctaNavbarText}
                      onChange={(e) => setCtaNavbarText(e.target.value)}
                    />
                  </Field>
                  <Field label="Teks tombol footer" required>
                    <Input
                      type="text"
                      required
                      value={ctaFooterText}
                      onChange={(e) => setCtaFooterText(e.target.value)}
                    />
                  </Field>
                  <Field label="Teks tombol di detail desain" required>
                    <Input
                      type="text"
                      required
                      value={ctaModalText}
                      onChange={(e) => setCtaModalText(e.target.value)}
                    />
                  </Field>
                </div>

                <Field
                  label="Template pesan umum"
                  helper="Dipakai oleh tombol di navbar, footer, dan FAQ."
                  required
                >
                  <Textarea
                    rows={2}
                    required
                    value={waGeneral}
                    onChange={(e) => setWaGeneral(e.target.value)}
                  />
                </Field>
                <Field
                  label="Template pesan produk"
                  helper="Gunakan [nama desain] dan [harga] sebagai variabel otomatis."
                  required
                >
                  <Textarea
                    rows={2}
                    required
                    value={waProduct}
                    onChange={(e) => setWaProduct(e.target.value)}
                  />
                </Field>
              </>
            ) : null}

            {section === "keunggulan" ? (
              <div className="space-y-4">
                {keunggulan.map((item, idx) => (
                  <div
                    key={item.key}
                    className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                        Poin {idx + 1}
                      </p>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveKeunggulan(idx, -1)}
                          aria-label="Geser ke atas"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === keunggulan.length - 1}
                          onClick={() => handleMoveKeunggulan(idx, 1)}
                          aria-label="Geser ke bawah"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Label singkat" required>
                        <Input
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
                        />
                      </Field>
                      <Field label="Judul utama" required>
                        <Input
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
                        />
                      </Field>
                    </div>
                    <Field label="Penjelasan" required>
                      <Textarea
                        rows={2}
                        required
                        value={item.description}
                        onChange={(e) =>
                          setKeunggulan((prev) =>
                            prev.map((p, i) =>
                              i === idx
                                ? { ...p, description: e.target.value }
                                : p
                            )
                          )
                        }
                      />
                    </Field>
                  </div>
                ))}
              </div>
            ) : null}

            {section === "footer" ? (
              <>
                <Field label="Judul ajakan akhir footer" required>
                  <Input
                    type="text"
                    required
                    value={footerCtaTitle}
                    onChange={(e) => setFooterCtaTitle(e.target.value)}
                  />
                </Field>
                <Field label="Tagline brand" required>
                  <Textarea
                    rows={2}
                    required
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                  />
                </Field>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Link Instagram" required>
                    <Input
                      type="text"
                      required
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                    />
                  </Field>
                  <Field label="Email kontak" required>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </Field>
                  <Field label="Jam layanan" required>
                    <Input
                      type="text"
                      required
                      value={serviceHours}
                      onChange={(e) => setServiceHours(e.target.value)}
                    />
                  </Field>
                  <Field label="Teks hak cipta" required>
                    <Input
                      type="text"
                      required
                      value={copyrightText}
                      onChange={(e) => setCopyrightText(e.target.value)}
                    />
                  </Field>
                </div>
              </>
            ) : null}
          </div>

          {/* Right: Live Preview */}
          <div
            className={`lg:col-span-5 ${
              mobilePane === "form" ? "hidden lg:block" : ""
            }`}
          >
            <div className="sticky top-20 space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)] p-5">
              <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                Preview
              </p>

              {section === "brand" ? (
                <div className="space-y-4 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5">
                  <div className="flex items-center gap-3">
                    {logoUrl ? (
                      <div className="relative h-10 w-24">
                        <Image
                          src={logoUrl}
                          alt={brandName}
                          fill
                          unoptimized
                          className="object-contain object-left"
                        />
                      </div>
                    ) : null}
                    <span className="font-serif text-[22px] font-semibold text-[var(--adm-text)]">
                      {brandName || "Nama brand"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 border-t border-[var(--adm-border)] pt-3">
                    <span
                      className="h-6 w-6 rounded-[4px] border border-black/10"
                      style={{
                        backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(accentColor)
                          ? accentColor
                          : "#A27A41",
                      }}
                    />
                    <span className="text-[13px] text-[var(--adm-text-muted)]">
                      Aksen aktif: {accentColor}
                    </span>
                  </div>
                </div>
              ) : null}

              {section === "hero" ? (
                <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] border border-[var(--adm-border)] bg-[#092119] text-white">
                  {heroType === "image" && heroMediaUrl ? (
                    <Image
                      src={heroMediaUrl}
                      alt={heroHeadline}
                      fill
                      unoptimized
                      className="object-cover opacity-55"
                    />
                  ) : heroPosterUrl ? (
                    <Image
                      src={heroPosterUrl}
                      alt={heroHeadline}
                      fill
                      unoptimized
                      className="object-cover opacity-55"
                    />
                  ) : null}
                  <div className="relative z-10 flex h-full flex-col justify-end p-5">
                    <p className="font-serif text-[18px] font-semibold leading-snug">
                      {heroHeadline || "Headline hero"}
                    </p>
                    <p className="mt-1 text-[12px] text-white/80">
                      {heroSubheadline || "Sub-headline hero"}
                    </p>
                    <p className="mt-3 text-[11px] font-medium text-[#e7dccc]">
                      {heroScrollLabel || "Gulir ke bawah"}
                    </p>
                  </div>
                </div>
              ) : null}

              {section === "cta" ? (
                <div className="space-y-4 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-[6px] bg-[var(--adm-primary)] px-3 py-1.5 text-[12px] font-medium text-white">
                      {ctaNavbarText || "Tombol navbar"}
                    </span>
                    <span className="rounded-[6px] border border-[var(--adm-border-strong)] px-3 py-1.5 text-[12px] font-medium text-[var(--adm-text)]">
                      {ctaFooterText || "Tombol footer"}
                    </span>
                    <span className="rounded-[6px] bg-[#faf5ec] px-3 py-1.5 text-[12px] font-medium text-[#7a5a2b]">
                      {ctaModalText || "Tombol detail"}
                    </span>
                  </div>
                  <div className="space-y-2 border-t border-[var(--adm-border)] pt-3 text-[12px]">
                    <p className="text-[var(--adm-text-muted)]">
                      Nomor: <strong className="text-[var(--adm-text)]">{whatsappNumber}</strong>
                    </p>
                    <p className="rounded-[6px] bg-[var(--adm-surface-subtle)] p-2.5 text-[var(--adm-text)]">
                      {waGeneral}
                    </p>
                    <p className="rounded-[6px] bg-[var(--adm-surface-subtle)] p-2.5 text-[var(--adm-text)]">
                      {waProduct}
                    </p>
                  </div>
                </div>
              ) : null}

              {section === "keunggulan" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                  {keunggulan.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3.5"
                    >
                      <p className="text-[12px] font-medium text-[var(--adm-accent-gold)]">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[14px] font-semibold text-[var(--adm-text)]">
                        {item.value}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--adm-text-muted)]">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {section === "footer" ? (
                <div className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[#0f2920] p-5 text-white">
                  <p className="font-serif text-[18px] font-semibold">
                    {footerCtaTitle || "Judul ajakan akhir"}
                  </p>
                  <p className="text-[12px] text-white/75">
                    {tagline || "Tagline brand"}
                  </p>
                  <div className="space-y-1 border-t border-white/15 pt-3 text-[12px] text-white/80">
                    <p>{email}</p>
                    <p>{serviceHours}</p>
                    <p className="pt-2 text-white/55">{copyrightText}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <StickySaveBar
          dirty={isDirty}
          saving={pending}
          canSave={section === "hero" ? heroCanSave : true}
          onReset={resetLocalToSaved}
          saveLabel="Simpan"
        />
      </form>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        loading={pending}
        title="Reset pengaturan ke bawaan?"
        description="Seluruh nilai pada bagian ini akan dikembalikan ke pengaturan awal Amerta."
        confirmLabel="Ya, reset"
        onConfirm={handleResetDefault}
      />
    </div>
  );
}
