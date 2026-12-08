"use client";

import {
  ArrowUpRight,
  Check,
  ChevronDown,
  MessageCircle,
  Minus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import type { SiteSettings } from "@/lib/types";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface PackageAddonsSectionProps {
  settings: SiteSettings;
  isStandalonePage?: boolean;
}

type ActiveTab = "packages" | "addons";
type AddonCategory = "populer" | "desain" | "tamu" | "galeri";
type ClassicVariant = "text-only" | "with-photo";

interface PackageTier {
  id: string;
  name: string;
  ctaLabel: string;
  tagline: string;
  badge?: string;
  priceShort: string;
  priceNote?: string;
  chips: string[];
  plusHeading?: string;
  highlights: string[];
  excluded?: string[];
  catalogHref: string;
  highlighted?: boolean;
}

interface AddonItem {
  name: string;
  price: string;
  note?: string;
  category: AddonCategory;
}

const BASE_FEATURES: string[] = [
  "Isi data sendiri lewat link",
  "Nama tamu personalisasi",
  "Cover & monogram",
  "Data mempelai & orang tua",
  "Jadwal acara + Google Maps",
  "Countdown real-time",
  "Love story",
  "RSVP & ucapan tamu",
  "Musik latar",
];

const CLASSIC_VARIANTS: Record<
  ClassicVariant,
  Pick<
    PackageTier,
    "priceShort" | "chips" | "plusHeading" | "highlights" | "excluded"
  >
> = {
  "text-only": {
    priceShort: "Rp69rb",
    chips: ["Teks Saja", "Aktif 4 Bulan", "1x Revisi"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Tema clean & minimalis",
      "1x perbaikan data mandiri",
      "Masa aktif link 4 bulan",
    ],
    excluded: [
      "Galeri foto",
      "Foto cover",
      "Foto profil mempelai",
      "Video highlight",
    ],
  },
  "with-photo": {
    priceShort: "Rp129rb",
    chips: ["9 Foto", "Aktif 4 Bulan", "1x Revisi"],
    plusHeading: "Semua fitur Teks Saja, plus:",
    highlights: [
      "9 galeri foto (otomatis ringan & cepat)",
      "Foto cover",
      "Foto profil mempelai",
      "Video highlight (YouTube / MP4)",
    ],
    excluded: ["Live streaming", "Amplop digital & dress code"],
  },
};

const PACKAGE_TIERS: PackageTier[] = [
  {
    id: "amerta-classic",
    name: "AMERTA CLASSIC",
    ctaLabel: "Pilih Classic",
    tagline: "Undangan simpel & bersih untuk acara inti.",
    priceShort: CLASSIC_VARIANTS["with-photo"].priceShort,
    priceNote: "Beda harga ada di fitur foto & gambar.",
    chips: CLASSIC_VARIANTS["with-photo"].chips,
    plusHeading: CLASSIC_VARIANTS["with-photo"].plusHeading,
    highlights: CLASSIC_VARIANTS["with-photo"].highlights,
    excluded: CLASSIC_VARIANTS["with-photo"].excluded,
    catalogHref: "/catalog?style=clean",
  },
  {
    id: "amerta-premium",
    name: "AMERTA PREMIUM",
    ctaLabel: "Pilih Premium",
    tagline: "Paling lengkap dengan video, kado, & adat.",
    badge: "Paling Diminati",
    priceShort: "Rp159rb",
    chips: ["20 Foto", "Aktif 6 Bulan", "2x Revisi"],
    plusHeading: "Semua fitur Classic, plus:",
    highlights: [
      "20 foto galeri (otomatis ringan & cepat)",
      "Kolom live streaming",
      "Amplop digital & konfirmasi WA",
      "Dress code / palet busana",
      "2x perbaikan data mandiri",
      "Masa aktif link 6 bulan",
    ],
    excluded: ["Desain sesuai request warna & ornamen"],
    catalogHref: "/catalog?style=luxury,jawa,bali",
    highlighted: true,
  },
  {
    id: "amerta-custom",
    name: "AMERTA CUSTOM",
    ctaLabel: "Pilih Custom",
    tagline: "Desain eksklusif sesuai keinginanmu.",
    priceShort: "Rp350rb",
    priceNote: "Desain eksklusif sesuai request kamu.",
    chips: ["Desain Eksklusif", "Aktif 1 Tahun", "2x Revisi"],
    plusHeading: "Semua fitur Premium, plus:",
    highlights: [
      "Desain sesuai request warna & ornamen",
      "Tata letak & monogram eksklusif",
      "Masa aktif link 1 tahun penuh",
    ],
    catalogHref: "/catalog?style=custom",
  },
];

const COMPARISON_ROWS: {
  feature: string;
  classic: string | boolean;
  premium: string | boolean;
  custom: string | boolean;
}[] = [
  {
    feature: "Isi data sendiri lewat link",
    classic: true,
    premium: true,
    custom: true,
  },
  {
    feature: "Jumlah foto galeri (otomatis ringan & cepat)",
    classic: "Teks / 9 Foto",
    premium: "20 Foto",
    custom: "20 Foto",
  },
  {
    feature: "Video highlight (YouTube / MP4)",
    classic: "Dengan Foto",
    premium: true,
    custom: true,
  },
  {
    feature: "Kolom live streaming",
    classic: false,
    premium: true,
    custom: true,
  },
  {
    feature: "Amplop digital & konfirmasi WA",
    classic: false,
    premium: true,
    custom: true,
  },
  {
    feature: "Dress code / palet busana",
    classic: false,
    premium: true,
    custom: true,
  },
  {
    feature: "Desain sesuai request warna & ornamen",
    classic: false,
    premium: false,
    custom: true,
  },
  {
    feature: "Perbaikan data mandiri",
    classic: "1x",
    premium: "2x",
    custom: "2x",
  },
  {
    feature: "Masa aktif link undangan",
    classic: "4 Bulan",
    premium: "6 Bulan",
    custom: "1 Tahun",
  },
];

const ADDON_CATEGORIES: { id: AddonCategory; label: string }[] = [
  { id: "populer", label: "Layanan & Domain" },
  { id: "desain", label: "Desain & Bahasa" },
  { id: "tamu", label: "Tamu & RSVP" },
  { id: "galeri", label: "Galeri & Revisi" },
];

const ADDONS_LIST: AddonItem[] = [
  {
    name: "Express - One Day Service*",
    price: "Rp 50.000",
    category: "populer",
  },
  {
    name: "Express - 12 Hour Service*",
    price: "Rp 100.000",
    note: "Dihitung setelah seluruh data mempelai, foto, musik, dan daftar tamu lengkap.",
    category: "populer",
  },
  {
    name: "Lifetime",
    price: "Rp 200.000",
    note: "Aktif selama Amerta beroperasi.",
    category: "populer",
  },
  {
    name: "Custom Link Invitation (Full Domain)",
    price: "Mulai Rp 350.000",
    note: "Domain .com standar tahun ke-1 (contoh: https://namakamu.com).",
    category: "populer",
  },
  {
    name: "Custom Link Invitation (Sub Domain)",
    price: "Rp 50.000",
    note: "Contoh: https://namakamu.amerta.id",
    category: "populer",
  },
  {
    name: "Split Invitation",
    price: "Rp 50.000",
    note: "Membuat 2 undangan dari 1 tema (mis. pemisahan Akad & Resepsi).",
    category: "populer",
  },
  {
    name: "Undangan Ngunduh Mantu *SK",
    price: "Rp 50.000",
    note: "Berlaku jika sudah melakukan pembelian undangan website terlebih dahulu.",
    category: "populer",
  },
  { name: "Custom Warna Background", price: "Rp 50.000", category: "desain" },
  { name: "Custom Font", price: "Rp 25.000", category: "desain" },
  {
    name: "Semi-Custom Undangan Website**",
    price: "Rp 100.000",
    category: "desain",
  },
  {
    name: "Ganti Tema Undangan *SK",
    price: "Rp 50.000",
    note: "Berlaku bila perubahan tema diajukan setelah lebih dari 1x24 jam atau selesai dikerjakan.",
    category: "desain",
  },
  {
    name: "Ganti Bahasa Indonesia / Inggris",
    price: "Rp 25.000",
    note: "Berlaku ketika undangan website telah selesai dikerjakan.",
    category: "desain",
  },
  {
    name: "Ganti Bahasa Lainnya",
    price: "Rp 25.000",
    note: "Berlaku untuk bahasa selain Indonesia dan Inggris.",
    category: "desain",
  },
  {
    name: "Pembagi Sesi Tamu",
    price: "Rp 50.000",
    note: "Membagi jam kehadiran tamu per sesi.",
    category: "tamu",
  },
  {
    name: "Limit Tamu",
    price: "Rp 50.000",
    note: "Membedakan jumlah maksimal kehadiran tamu.",
    category: "tamu",
  },
  { name: "Custom RSVP", price: "Rp 50.000", category: "tamu" },
  { name: "Split RSVP", price: "Rp 30.000", category: "tamu" },
  { name: "Personalized RSVP", price: "Rp 25.000", category: "tamu" },
  {
    name: "Informasi 2 Pasangan Mempelai",
    price: "Rp 50.000",
    note: "Dalam 1 undangan terdapat 2 informasi pasangan pengantin.",
    category: "tamu",
  },
  { name: "Wedding Hashtag (Standard)", price: "Rp 50.000", category: "tamu" },
  {
    name: "Tambah Foto Galeri - Mini",
    price: "Rp 15.000",
    note: "Tambah 1–5 foto.",
    category: "galeri",
  },
  {
    name: "Tambah Foto Galeri - Mega",
    price: "Rp 30.000",
    note: "Tambah 1–10 foto.",
    category: "galeri",
  },
  {
    name: "Color Grading Foto",
    price: "Rp 30.000",
    note: "Untuk 1–20 foto.",
    category: "galeri",
  },
  {
    name: "Revisi Minor (1x)",
    price: "Rp 15.000",
    note: "Revisi teks, gelar nama pengantin, tanggal acara, link streaming, atau penyesuaian info.",
    category: "galeri",
  },
  {
    name: "Revisi Mayor (1x)",
    price: "Rp 35.000",
    note: "Perubahan foto, video, musik, maps, atau warna background.",
    category: "galeri",
  },
];

export function PackageAddonsSection({
  settings,
  isStandalonePage = false,
}: PackageAddonsSectionProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("packages");
  const [addonCategory, setAddonCategory] = useState<AddonCategory>("populer");
  const [classicVariant, setClassicVariant] =
    useState<ClassicVariant>("with-photo");
  const [classicTransitioning, setClassicTransitioning] = useState(false);
  const [openBaseIds, setOpenBaseIds] = useState<Record<string, boolean>>({});
  const [compareOpen, setCompareOpen] = useState(false);

  const waUrl = getGeneralWhatsAppUrl(settings);
  const visibleAddons = ADDONS_LIST.filter(
    (item) => item.category === addonCategory
  );

  const toggleBaseFeatures = (id: string) => {
    setOpenBaseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleClassicVariantChange = (next: ClassicVariant) => {
    if (next === classicVariant) return;
    setClassicTransitioning(true);
    window.setTimeout(() => {
      setClassicVariant(next);
      setClassicTransitioning(false);
    }, 130);
  };

  return (
    <section
      id="paket-produk"
      data-header-theme="light"
      className={`scroll-mt-28 bg-white text-midnight ${
        isStandalonePage
          ? "pt-36 pb-28 sm:pt-40 sm:pb-32"
          : "border-b border-hairline py-24 sm:py-28"
      }`}
    >
      <div className="amerta-container">
        {/* Compact Header + View Toggle Buttons */}
        <div className="flex flex-col justify-between gap-6 border-b border-hairline pb-7 md:flex-row md:items-end">
          <div>
            <span className="micro-label text-ink-muted">
              PILIH PAKET &amp; LAYANAN
            </span>
            <h2 className="mt-2.5 text-editorial-title text-midnight">
              Pilih <em className="italic text-midnight/75">paket</em> sesuai acaramu.
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm text-ink-muted">
              Bingung pilih? Classic untuk undangan simpel, Premium paling lengkap, Custom untuk desain eksklusif.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih tampilan informasi produk"
            className="inline-flex w-fit shrink-0 items-center rounded-full border border-midnight/15 bg-paper/40 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "packages"}
              onClick={() => setActiveTab("packages")}
              className={`min-h-[40px] rounded-full px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] transition-all ${
                activeTab === "packages"
                  ? "bg-midnight text-white shadow-sm"
                  : "text-ink-muted hover:text-midnight"
              }`}
            >
              Paket Undangan
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "addons"}
              onClick={() => setActiveTab("addons")}
              className={`min-h-[40px] rounded-full px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] transition-all ${
                activeTab === "addons"
                  ? "bg-midnight text-white shadow-sm"
                  : "text-ink-muted hover:text-midnight"
              }`}
            >
              Info Add-Ons
            </button>
          </div>
        </div>

        {/* Switchable Content */}
        <div className="mt-8">
          <AnimatePresence mode="wait">
            {activeTab === "packages" ? (
              <motion.div
                key="tab-packages"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* 3 Cards (Premium appears first on mobile) */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {PACKAGE_TIERS.map((baseTier) => {
                    const isClassic = baseTier.id === "amerta-classic";
                    const tier = isClassic
                      ? { ...baseTier, ...CLASSIC_VARIANTS[classicVariant] }
                      : baseTier;
                    const baseExpanded = Boolean(openBaseIds[tier.id]);
                    const transitionClass = isClassic
                      ? `transition-[opacity,transform] duration-250 ease-out ${
                          classicTransitioning
                            ? "translate-y-1 opacity-0"
                            : "translate-y-0 opacity-100"
                        }`
                      : "";

                    return (
                      <article
                        key={tier.id}
                        className={`relative flex flex-col justify-between rounded-[6px] border p-7 sm:p-8 ${
                          tier.highlighted
                            ? "order-first border-midnight/45 bg-white shadow-[0_18px_36px_-14px_rgba(27,38,44,0.14)] md:order-none"
                            : "border-hairline bg-white"
                        }`}
                      >
                        <div>
                          {/* 1. Name (serif) + Tagline + Badge */}
                          <div className="flex items-start justify-between gap-2 md:min-h-[84px]">
                            <div>
                              <h3 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-[1.75rem]">
                                {tier.name}
                              </h3>
                              <p className="mt-1 text-sm text-ink-muted">
                                {tier.tagline}
                              </p>
                            </div>
                            {tier.badge ? (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-midnight px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-white">
                                {tier.badge}
                              </span>
                            ) : null}
                          </div>

                          {/* Classic Segmented Toggle (with desktop height spacer on Premium & Custom) */}
                          {isClassic ? (
                            <div
                              role="group"
                              aria-label="Pilih versi Amerta Classic"
                              className="mt-4 grid min-h-[52px] w-full grid-cols-2 items-center rounded-full border border-midnight/15 bg-paper/50 p-1"
                            >
                              <button
                                type="button"
                                aria-pressed={classicVariant === "text-only"}
                                onClick={() =>
                                  handleClassicVariantChange("text-only")
                                }
                                className={`min-h-[44px] w-full rounded-full px-3 py-2 font-sans text-xs font-semibold transition-all duration-200 ${
                                  classicVariant === "text-only"
                                    ? "bg-midnight text-white shadow-sm"
                                    : "text-ink-muted hover:text-midnight"
                                }`}
                              >
                                Teks Saja
                              </button>
                              <button
                                type="button"
                                aria-pressed={classicVariant === "with-photo"}
                                onClick={() =>
                                  handleClassicVariantChange("with-photo")
                                }
                                className={`min-h-[44px] w-full rounded-full px-3 py-2 font-sans text-xs font-semibold transition-all duration-200 ${
                                  classicVariant === "with-photo"
                                    ? "bg-midnight text-white shadow-sm"
                                    : "text-ink-muted hover:text-midnight"
                                }`}
                              >
                                Dengan Foto
                              </button>
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="hidden md:mt-4 md:block md:min-h-[52px]"
                            />
                          )}

                          {/* 2. Prominent Big Price (Sans-serif bold, 36-40px, no "Mulai") */}
                          <div className="mt-5 border-y border-hairline py-5">
                            <div
                              className={`flex items-baseline gap-1.5 ${transitionClass}`}
                            >
                              <span className="font-sans text-[36px] font-bold leading-none tracking-tight text-midnight sm:text-[40px]">
                                {tier.priceShort}
                              </span>
                              <span className="font-sans text-xs text-ink-muted">
                                /undangan
                              </span>
                            </div>
                            {tier.priceNote ? (
                              <p className="mt-2 min-h-[20px] font-sans text-xs text-ink-muted">
                                {tier.priceNote}
                              </p>
                            ) : (
                              <p
                                aria-hidden="true"
                                className="hidden md:mt-2 md:block md:min-h-[20px]"
                              />
                            )}
                          </div>

                          {/* 3. Three Key Differentiator Chips */}
                          <div
                            className={`mt-5 flex flex-wrap gap-2 ${transitionClass}`}
                          >
                            {tier.chips.map((chip) => (
                              <span
                                key={chip}
                                className="inline-flex items-center rounded-full border border-midnight/15 bg-paper/60 px-3 py-1 font-sans text-xs font-semibold text-midnight"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>

                          {/* 4. Differentiating Features ("Yang kamu dapat") */}
                          <div className={`mt-6 ${transitionClass}`}>
                            <p className="font-sans text-xs font-semibold uppercase tracking-wider text-midnight/70">
                              {tier.plusHeading || "Yang kamu dapat:"}
                            </p>
                            <ul className="mt-3 space-y-2.5 text-[14px] leading-snug text-midnight">
                              {tier.highlights.map((feat) => (
                                <li
                                  key={feat}
                                  className="flex items-start gap-2.5"
                                >
                                  <Check
                                    className="mt-0.5 h-4 w-4 shrink-0 text-midnight"
                                    aria-hidden="true"
                                  />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* Collapsible Shared Base Features */}
                          <div className="mt-5 border-t border-hairline pt-4">
                            <button
                              type="button"
                              onClick={() => toggleBaseFeatures(tier.id)}
                              aria-expanded={baseExpanded}
                              className="flex w-full items-center justify-between text-left font-sans text-xs font-semibold text-midnight/80 hover:text-midnight"
                            >
                              <span>Fitur dasar semua paket</span>
                              <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                                <span>Lihat semua fitur</span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform duration-250 ${
                                    baseExpanded ? "rotate-180" : ""
                                  }`}
                                  aria-hidden="true"
                                />
                              </span>
                            </button>

                            <div
                              className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                                baseExpanded
                                  ? "grid-rows-[1fr] opacity-100"
                                  : "grid-rows-[0fr] opacity-0"
                              }`}
                            >
                              <div className="overflow-hidden">
                                <ul className="mt-3 space-y-2.5 text-[14px] text-ink-muted">
                                  {BASE_FEATURES.map((baseItem) => (
                                    <li
                                      key={baseItem}
                                      className="flex items-start gap-2.5"
                                    >
                                      <Check
                                        className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                                        aria-hidden="true"
                                      />
                                      <span>{baseItem}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* 5. Excluded Features (Muted gray + Minus icon) */}
                          {tier.excluded && tier.excluded.length > 0 ? (
                            <ul
                              className={`mt-4 space-y-2.5 border-t border-hairline pt-4 text-[14px] text-ink-muted/75 ${transitionClass}`}
                            >
                              {tier.excluded.map((exc) => (
                                <li
                                  key={exc}
                                  className="flex items-start gap-2.5"
                                >
                                  <Minus
                                    className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted/60"
                                    aria-hidden="true"
                                  />
                                  <span>{exc}</span>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>

                        {/* 6. CTA Button */}
                        <Link
                          href={tier.catalogHref}
                          className={`mt-7 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] ${
                            tier.highlighted
                              ? "bg-midnight text-white hover:bg-midnight/90"
                              : "border border-midnight/25 bg-white text-midnight hover:bg-midnight hover:text-white"
                          }`}
                        >
                          <span>{tier.ctaLabel}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </article>
                    );
                  })}
                </div>

                {/* Collapsible Comparison Table + Chat Admin Link */}
                <div className="mt-10 flex flex-col items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setCompareOpen((o) => !o)}
                    aria-expanded={compareOpen}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-midnight/20 bg-white px-6 py-2 font-sans text-xs font-semibold text-midnight transition-colors hover:bg-paper"
                  >
                    <span>Bandingkan semua fitur</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-250 ${
                        compareOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    className={`grid w-full transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      compareOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="mt-2 overflow-x-auto rounded-[6px] border border-hairline bg-white">
                        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                          <thead>
                            <tr className="border-b border-hairline bg-paper/50">
                              <th className="px-5 py-3.5 font-sans text-xs font-semibold uppercase tracking-wider text-midnight">
                                Fitur Undangan
                              </th>
                              <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                                Classic
                              </th>
                              <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                                Premium
                              </th>
                              <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                                Custom
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {COMPARISON_ROWS.map((row) => {
                              const renderCell = (val: string | boolean) => {
                                if (typeof val === "string") {
                                  return (
                                    <span className="font-sans text-xs font-semibold text-midnight">
                                      {val}
                                    </span>
                                  );
                                }
                                return val ? (
                                  <Check
                                    className="mx-auto h-4 w-4 text-midnight"
                                    aria-label="Termasuk"
                                  />
                                ) : (
                                  <Minus
                                    className="mx-auto h-4 w-4 text-ink-muted/50"
                                    aria-label="Tidak termasuk"
                                  />
                                );
                              };
                              return (
                                <tr
                                  key={row.feature}
                                  className="border-b border-hairline/70 last:border-0"
                                >
                                  <td className="px-5 py-3 text-[14px] text-midnight">
                                    {row.feature}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {renderCell(row.classic)}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {renderCell(row.premium)}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    {renderCell(row.custom)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  <p className="pt-1 text-center text-sm text-ink-muted">
                    Ada pertanyaan?{" "}
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackAmertaEvent("cta_whatsapp", {
                          source: "pricing_help_chat",
                        })
                      }
                      className="font-semibold text-midnight underline underline-offset-4 hover:text-deep"
                    >
                      Chat admin
                    </a>
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="tab-addons"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-[6px] border border-hairline bg-white p-6 sm:p-9"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-center">
                  <div>
                    <h3 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-3xl">
                      ADD-ONS
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      Pilih kategori di bawah untuk melihat rincian fitur tambahan.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ADDON_CATEGORIES.map((cat) => {
                      const active = addonCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setAddonCategory(cat.id)}
                          className={`rounded-full border px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider transition-all ${
                            active
                              ? "border-midnight bg-midnight text-white"
                              : "border-hairline bg-white text-midnight hover:border-midnight/40"
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-5 lg:grid-cols-2">
                  {visibleAddons.map((addon) => (
                    <div
                      key={addon.name}
                      className="rounded-[4px] border border-hairline/70 bg-white px-4 py-3.5"
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-sm font-semibold text-midnight">
                          {addon.name}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex-1 border-b border-dashed border-midnight/20"
                        />
                        <span className="shrink-0 font-mono text-xs font-semibold text-midnight tabular-nums">
                          {addon.price}
                        </span>
                      </div>
                      {addon.note ? (
                        <p className="mt-1.5 text-xs italic leading-relaxed text-ink-muted">
                          Note: {addon.note}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
                  <p className="text-xs text-ink-muted">
                    Butuh kombinasi add-ons khusus? Konsultasikan langsung dengan tim{" "}
                    {settings.brand_name?.trim() || "Amerta"}.
                  </p>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackAmertaEvent("cta_whatsapp", {
                        source: "addons_consult",
                      })
                    }
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-midnight px-6 py-2 text-xs font-semibold text-white transition-colors hover:bg-midnight/90"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Konsultasi Add-Ons</span>
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
