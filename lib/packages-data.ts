export type PackageTabId =
  | "invitation"
  | "guest-system"
  | "company-profile"
  | "custom-web"
  | "addons";

export type AddonCategory = "populer" | "desain" | "tamu" | "galeri";
export type ClassicVariant = "text-only" | "with-photo";

export interface PackageTier {
  id: string;
  name: string;
  ctaLabel: string;
  tagline: string;
  badge?: string;
  priceShort: string;
  priceUnit: string;
  priceNote?: string;
  chips: string[];
  plusHeading?: string;
  highlights: string[];
  excluded?: string[];
  catalogHref?: string;
  demoHref?: string;
  waMessage?: string;
  highlighted?: boolean;
}

export interface ServiceTabMeta {
  id: PackageTabId;
  label: string;
  shortDesc: string;
}

export interface AddonItem {
  name: string;
  price: string;
  note?: string;
  category: AddonCategory;
}

export const SERVICE_TABS: ServiceTabMeta[] = [
  {
    id: "invitation",
    label: "Undangan Digital",
    shortDesc:
      "Classic untuk undangan simpel, Premium paling lengkap, Custom untuk desain eksklusif.",
  },
  {
    id: "guest-system",
    label: "QR Tamu & Dashboard",
    shortDesc:
      "Sistem check-in QR code tamu, buku tamu digital, dan dashboard kehadiran real-time.",
  },
  {
    id: "company-profile",
    label: "Company Profile",
    shortDesc:
      "Website profil bisnis, studio, dan portofolio brand dengan desain editorial yang cepat.",
  },
  {
    id: "addons",
    label: "Info Add-Ons",
    shortDesc:
      "Layanan tambahan seperti express service, custom domain, pembagi sesi tamu, hingga revisi.",
  },
];

export const BASE_FEATURES: string[] = [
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

export const CLASSIC_VARIANTS: Record<
  ClassicVariant,
  Pick<
    PackageTier,
    "priceShort" | "chips" | "plusHeading" | "highlights" | "excluded"
  >
> = {
  "text-only": {
    priceShort: "Rp69rb",
    chips: ["Teks Saja", "Aktif 4 Bulan", "Bebas Revisi"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Tema clean & minimalis",
      "Bebas revisi sebelum URL undangan final",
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
    chips: ["9 Foto", "Aktif 4 Bulan", "Bebas Revisi"],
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

export const INVITATION_TIERS: PackageTier[] = [
  {
    id: "amerta-classic",
    name: "ELVE CLASSIC",
    ctaLabel: "Pilih Classic",
    tagline: "Undangan simpel & bersih untuk acara inti.",
    priceShort: CLASSIC_VARIANTS["with-photo"].priceShort,
    priceUnit: "/undangan",
    priceNote: "Beda harga ada di fitur foto & gambar.",
    chips: CLASSIC_VARIANTS["with-photo"].chips,
    plusHeading: CLASSIC_VARIANTS["with-photo"].plusHeading,
    highlights: CLASSIC_VARIANTS["with-photo"].highlights,
    excluded: CLASSIC_VARIANTS["with-photo"].excluded,
    catalogHref: "/catalog?style=clean",
  },
  {
    id: "amerta-premium",
    name: "ELVE PREMIUM",
    ctaLabel: "Pilih Premium",
    tagline: "Paling lengkap dengan video, kado, & adat.",
    badge: "Paling Diminati",
    priceShort: "Rp159rb",
    priceUnit: "/undangan",
    chips: ["20 Foto", "Aktif 6 Bulan", "Bebas Revisi"],
    plusHeading: "Semua fitur Classic, plus:",
    highlights: [
      "20 foto galeri (otomatis ringan & cepat)",
      "Kolom live streaming",
      "Amplop digital & konfirmasi WA",
      "Dress code / palet busana",
      "Bebas revisi sebelum URL undangan final",
      "Masa aktif link 6 bulan",
    ],
    excluded: ["Desain sesuai request warna & ornamen"],
    catalogHref: "/catalog?style=luxury,jawa,bali",
    highlighted: true,
  },
  {
    id: "amerta-custom",
    name: "ELVE CUSTOM",
    ctaLabel: "Pilih Custom",
    tagline: "Desain eksklusif sesuai keinginanmu.",
    priceShort: "Rp350rb",
    priceUnit: "/undangan",
    priceNote: "Desain eksklusif sesuai request kamu.",
    chips: ["30 Foto", "Aktif 1 Tahun", "Bebas Revisi"],
    plusHeading: "Semua fitur Premium, plus:",
    highlights: [
      "Desain sesuai request warna & ornamen",
      "Tata letak & monogram eksklusif",
      "Hingga 30 foto galeri (otomatis ringan & cepat)",
      "Bebas revisi sebelum URL undangan final",
      "Masa aktif link 1 tahun penuh",
    ],
    catalogHref: "/catalog?style=custom",
  },
];

export const GUEST_SYSTEM_TIERS: PackageTier[] = [
  {
    id: "qr-starter",
    name: "QR CHECK-IN",
    ctaLabel: "Konsultasi QR Check-In",
    tagline: "Scan QR tamu cepat tanpa antre di meja registrasi.",
    priceShort: "Rp250rb",
    priceUnit: "/acara",
    priceNote: "Cocok untuk wedding, gathering, atau seminar.",
    chips: ["Hingga 300 Tamu", "Scan via HP", "Export Excel"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Generate QR unik otomatis per nama tamu",
      "Scanner berbasis web (cukup pakai kamera HP)",
      "Pencatatan jam hadir real-time",
      "Buku tamu digital & filter status hadir",
      "Export rekap kehadiran ke Excel / CSV",
    ],
    demoHref: "/demo/qr-checkin",
    waMessage:
      "Halo Tim Elve, saya tertarik memesan paket *QR Check-In* (*Rp250rb/acara* — hingga 300 tamu). Mohon informasi detail dan cara aktivasinya. Terima kasih.",
  },
  {
    id: "guest-dashboard-pro",
    name: "DASHBOARD TAMU PRO",
    ctaLabel: "Pilih Dashboard Pro",
    tagline: "Kontrol penuh daftar tamu, meja, dan layar sapaan.",
    badge: "Rekomendasi WO",
    priceShort: "Rp550rb",
    priceUnit: "/acara",
    priceNote: "Mendukung multi-operator penerima tamu.",
    chips: ["Hingga 1.000 Tamu", "Multi-Operator", "Tag VIP & Meja"],
    plusHeading: "Semua fitur QR Check-In, plus:",
    highlights: [
      "Dashboard admin live counter tamu masuk",
      "Pengelompokan VIP, keluarga, & nomor meja",
      "Kirim undangan + QR personal via WhatsApp",
      "Layar sapaan selamat datang (TV / Proyektor)",
      "Import daftar tamu massal dari Excel",
    ],
    demoHref: "/demo/dashboard-tamu-pro",
    waMessage:
      "Halo Tim Elve, saya tertarik memesan paket *Dashboard Tamu Pro* (*Rp550rb/acara* — hingga 1.000 tamu, VIP & Layar Sapaan). Mohon informasi detailnya. Terima kasih.",
    highlighted: true,
  },
  {
    id: "guest-enterprise",
    name: "EVENT & CUSTOM FLOW",
    ctaLabel: "Diskusi Kebutuhan",
    tagline: "Sistem tamu skala besar dengan alur khusus.",
    priceShort: "Rp950rb",
    priceUnit: "/mulai dari",
    priceNote: "Harga menyesuaikan jumlah sesi & integrasi.",
    chips: ["Unlimited Tamu", "Multi-Sesi", "Custom Domain"],
    plusHeading: "Semua fitur Dashboard Pro, plus:",
    highlights: [
      "Pembagian sesi acara & kuota per sesi",
      "Custom branding layar check-in & badge tamu",
      "Pendampingan teknis saat hari-H (online)",
      "Integrasi dengan undangan digital Elve",
    ],
    waMessage:
      "Halo Tim Elve, saya ingin berkonsultasi mengenai paket *Event & Custom Flow* (mulai *Rp950rb*) untuk kebutuhan sistem QR check-in & manajemen tamu acara kami. Terima kasih.",
  },
];

export const COMPANY_PROFILE_TIERS: PackageTier[] = [
  {
    id: "compro-landing",
    name: "BRAND LANDING",
    ctaLabel: "Pesan Brand Landing",
    tagline: "Satu halaman fokus konversi untuk UMKM & personal brand.",
    priceShort: "Rp850rb",
    priceUnit: "/proyek",
    priceNote: "Sudah termasuk optimasi mobile & kecepatan.",
    chips: ["1 Halaman Utama", "Animasi GSAP", "Integrasi WA"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Desain modern & responsif (desktop + mobile)",
      "Section Hero, Layanan, Portofolio, & Kontak",
      "Animasi scroll GSAP ringan & clean",
      "Integrasi tombol WhatsApp & Google Maps",
      "Setup domain & hosting (bantuan deploy)",
    ],
    waMessage:
      "Halo Tim Elve, saya tertarik dengan layanan pembuatan website paket *Brand Landing* (*Rp850rb/proyek*). Boleh dibantu informasi alur pengerjaan dan contoh portofolionya? Terima kasih.",
  },
  {
    id: "compro-corporate",
    name: "CORPORATE MULTI-PAGE",
    ctaLabel: "Pilih Corporate",
    tagline: "Website perusahaan lengkap dengan struktur editorial rapi.",
    badge: "Paling Populer",
    priceShort: "Rp1,8jt",
    priceUnit: "/proyek",
    priceNote: "Termasuk struktur SEO dasar & Google Analytics.",
    chips: ["Hingga 6 Halaman", "SEO Ready", "2x Revisi Desain"],
    plusHeading: "Semua fitur Brand Landing, plus:",
    highlights: [
      "Halaman Beranda, Tentang, Layanan, Karya, FAQ, Kontak",
      "Tata letak editorial khas studio kreatif",
      "Optimasi SEO on-page & OpenGraph share link",
      "Form kontak langsung ke email / WhatsApp",
      "Masa garansi maintenance teknis 1 bulan",
    ],
    waMessage:
      "Halo Tim Elve, saya tertarik dengan layanan pembuatan website Company Profile paket *Corporate Multi-Page* (*Rp1,8jt/proyek*). Mohon informasi detail cakupan dan estimasi pengerjaannya. Terima kasih.",
    highlighted: true,
  },
  {
    id: "compro-cms",
    name: "EDITORIAL + CMS",
    ctaLabel: "Konsultasi CMS",
    tagline: "Company profile dengan panel admin untuk update mandiri.",
    priceShort: "Rp3,2jt",
    priceUnit: "/mulai dari",
    priceNote: "Bebas kelola artikel, proyek, & katalog sendiri.",
    chips: ["Admin Panel", "Database", "Custom Animasi"],
    plusHeading: "Semua fitur Corporate, plus:",
    highlights: [
      "Dashboard admin untuk tambah/edit konten & foto",
      "Halaman Blog / Jurnal atau Studi Kasus dinamis",
      "Optimasi gambar otomatis (WebP / CDN)",
      "Arsitektur Next.js cepat & aman",
    ],
    waMessage:
      "Halo Tim Elve, saya ingin berkonsultasi mengenai pembuatan website paket *Editorial + CMS* (mulai *Rp3,2jt*) untuk perusahaan kami. Mohon informasi lebih lanjut. Terima kasih.",
  },
];

export const CUSTOM_WEB_TIERS: PackageTier[] = [
  {
    id: "web-catalog",
    name: "KATALOG & MICRO-STORE",
    ctaLabel: "Tanya Paket Katalog",
    tagline: "Etalase produk online dengan filter kategori & checkout WA.",
    priceShort: "Rp1,5jt",
    priceUnit: "/mulai dari",
    priceNote: "Cocok untuk F&B, fashion, vendor, & jasa.",
    chips: ["Filter Kategori", "Order ke WA", "Panel Produk"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Halaman showcase produk + pencarian & filter",
      "Detail varian, harga promo, & tombol pesan WA",
      "Panel admin kelola produk & stok sederhana",
      "Tampilan cepat & nyaman di HP pelanggan",
    ],
    waMessage:
      "Halo Tim Elve, saya tertarik dengan pembuatan website paket *Katalog & Micro-Store* (mulai *Rp1,5jt*). Boleh berdiskusi mengenai fitur dan kebutuhan produk kami? Terima kasih.",
  },
  {
    id: "web-booking",
    name: "BOOKING & PORTAL KLIEN",
    ctaLabel: "Konsultasi Sistem",
    tagline: "Sistem reservasi jadwal, antrean, atau form data klien.",
    badge: "Solusi Bisnis",
    priceShort: "Rp2,8jt",
    priceUnit: "/mulai dari",
    priceNote: "Alur disesuaikan dengan SOP bisnismu.",
    chips: ["Link Unik Klien", "Dashboard Admin", "Notifikasi"],
    plusHeading: "Yang kamu dapat:",
    highlights: [
      "Form booking / pengisian data mandiri via link token",
      "Dashboard admin untuk approve & kelola status",
      "Export laporan & riwayat data tersimpan aman",
      "Desain antarmuka clean sesuai identitas brand",
    ],
    waMessage:
      "Halo Tim Elve, saya ingin berkonsultasi mengenai pembuatan sistem *Booking & Portal Klien* (mulai *Rp2,8jt*). Boleh kita diskusikan alur yang sesuai untuk bisnis kami? Terima kasih.",
    highlighted: true,
  },
  {
    id: "web-custom-app",
    name: "CUSTOM WEB APP",
    ctaLabel: "Diskusi Proyek",
    tagline: "Aplikasi web & integrasi API khusus sesuai kebutuhan tim.",
    priceShort: "Custom",
    priceUnit: "/penawaran",
    priceNote: "Estimasi biaya & timeline disusun setelah brief.",
    chips: ["Fullstack Next.js", "Database & Auth", "Integrasi API"],
    plusHeading: "Cakupan pengerjaan:",
    highlights: [
      "Konsultasi arsitektur & wireframe alur pengguna",
      "Pengembangan frontend GSAP + backend database",
      "Role-based access (admin, staf, member)",
      "Dokumentasi & serah terima source code / deploy",
    ],
    waMessage:
      "Halo Tim Elve, saya memiliki kebutuhan pengembangan *Custom Web App* dan ingin menjadwalkan diskusi brief bersama tim Elve. Terima kasih.",
  },
];

export const COMPARISON_ROWS: {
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
    custom: "30 Foto",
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
    feature: "Perbaikan data mandiri (sebelum URL final)",
    classic: "Bebas Revisi",
    premium: "Bebas Revisi",
    custom: "Bebas Revisi",
  },
  {
    feature: "Masa aktif link undangan",
    classic: "4 Bulan",
    premium: "6 Bulan",
    custom: "1 Tahun",
  },
];

export const ADDON_CATEGORIES: { id: AddonCategory; label: string }[] = [
  { id: "populer", label: "Layanan & Domain" },
  { id: "desain", label: "Desain & Bahasa" },
  { id: "tamu", label: "Tamu & RSVP" },
  { id: "galeri", label: "Galeri & Revisi" },
];

export const ADDONS_LIST: AddonItem[] = [
  {
    name: "Express - One Day Service*",
    price: "Rp 50.000",
    note: "Pengerjaan prioritas selesai ≤24 jam setelah seluruh materi lengkap.",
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
    note: "Aktif selama Elve beroperasi.",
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
    note: "Contoh: https://namakamu.byelve.com",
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
    note: "Penyesuaian ornamen, susunan section, atau elemen visual dari tema katalog yang ada.",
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

export type InvitationPackageId =
  | "classic-text"
  | "classic-photo"
  | "premium"
  | "custom";

export interface InvitationPackagePreset {
  id: InvitationPackageId;
  label: string;
  shortLabel: string;
  hint: string;
  price: number;
  features: string[];
}

function dedupeFeatures(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    const item = raw.trim();
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

const classicTextHighlights = CLASSIC_VARIANTS["text-only"].highlights;
const classicPhotoHighlights = CLASSIC_VARIANTS["with-photo"].highlights;
const premiumTierHighlights =
  INVITATION_TIERS.find((t) => t.id === "amerta-premium")?.highlights ?? [];
const customTierHighlights =
  INVITATION_TIERS.find((t) => t.id === "amerta-custom")?.highlights ?? [];

export const INVITATION_PACKAGE_PRESETS: readonly InvitationPackagePreset[] = [
  {
    id: "classic-text",
    label: "Elve Classic — Teks Saja",
    shortLabel: "Classic Teks",
    hint: "0 foto · 4 bln",
    price: 69000,
    features: dedupeFeatures([...BASE_FEATURES, ...classicTextHighlights]),
  },
  {
    id: "classic-photo",
    label: "Elve Classic — Dengan Foto",
    shortLabel: "Classic Foto",
    hint: "9 foto · 4 bln",
    price: 129000,
    features: dedupeFeatures([
      ...BASE_FEATURES,
      "Tema clean & minimalis",
      ...classicPhotoHighlights,
      "Bebas revisi sebelum URL undangan final",
      "Masa aktif link 4 bulan",
    ]),
  },
  {
    id: "premium",
    label: "Elve Premium",
    shortLabel: "Premium",
    hint: "20 foto · 6 bln",
    price: 159000,
    features: dedupeFeatures([
      ...BASE_FEATURES,
      "Foto cover",
      "Foto profil mempelai",
      "Video highlight (YouTube / MP4)",
      ...premiumTierHighlights,
    ]),
  },
  {
    id: "custom",
    label: "Elve Custom",
    shortLabel: "Custom",
    hint: "30 foto · 1 thn",
    price: 350000,
    features: dedupeFeatures([
      ...BASE_FEATURES,
      "Foto cover",
      "Foto profil mempelai",
      "Video highlight (YouTube / MP4)",
      ...premiumTierHighlights.filter(
        (f) =>
          !f.toLowerCase().startsWith("masa aktif link") &&
          !f.toLowerCase().includes("foto galeri") &&
          !f.toLowerCase().includes("perbaikan data mandiri")
      ),
      ...customTierHighlights,
    ]),
  },
] as const;

export function getInvitationPackagePreset(
  id: InvitationPackageId
): InvitationPackagePreset {
  return (
    INVITATION_PACKAGE_PRESETS.find((pkg) => pkg.id === id) ??
    INVITATION_PACKAGE_PRESETS[1]
  );
}

export function getInvitationPackageFeatures(
  id: InvitationPackageId
): string[] {
  return [...getInvitationPackagePreset(id).features];
}
