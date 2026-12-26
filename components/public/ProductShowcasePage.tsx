"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowUpRight,
  BarChart3,
  Clock,
  Globe,
  Layers,
  LayoutTemplate,
  MessageCircle,
  Palette,
  Play,
  QrCode,
  Send,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { trackAmertaEvent } from "@/lib/analytics";
import { getEffectivePrice } from "@/lib/catalog-logic";
import { parseVideoUrl } from "@/lib/media";
import type { PortfolioItem, Product, SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { GuestSystemCatalogDemos } from "./GuestSystemCatalogDemos";
import { useSmoothScroll } from "./SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

type ProductCategoryId = "wedding-invitation" | "guestbook-dashboard" | "website";

interface PortfolioHighlight {
  title: string;
  clientType: string;
  summary: string;
  metrics: string[];
  image: string;
}

interface BentoHighlight {
  title: string;
  desc: string;
  icon: "palette" | "layout" | "shield" | "clock" | "qr" | "chart" | "send" | "globe";
}

interface ProductCategoryConfig {
  id: ProductCategoryId;
  label: string;
  microLabel: string;
  quote: string;
  headline: string;
  portoDescription: string;
  priceRange: string;
  priceSummaryNote: string;
  heroImage: string;
  heroBadge: string;
  videoUrl?: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  tags: string[];
  watermark: [string, string];
  highlights: BentoHighlight[];
  deliverables: string[];
  portfolio: PortfolioHighlight[];
}

const EASE_KINETIC = [0.22, 1, 0.36, 1] as const;

const HIGHLIGHT_ICON_MAP = {
  palette: Palette,
  layout: LayoutTemplate,
  shield: ShieldCheck,
  clock: Clock,
  qr: QrCode,
  chart: BarChart3,
  send: Send,
  globe: Globe,
} as const;

const PRODUCT_CATEGORIES: ProductCategoryConfig[] = [
  {
    id: "wedding-invitation",
    label: "Wedding Invitation",
    microLabel: "01 · DIGITAL INVITATION",
    quote:
      "Dirancang dengan tipografi editorial, musik latar, serta alur RSVP yang personal untuk setiap tamu.",
    headline: "Wedding Invitation",
    portoDescription:
      "Lebih dari 500+ undangan pernikahan digital telah diterbitkan dengan pilihan gaya Clean Minimalist, Luxury Editorial, hingga Adat Jawa & Bali. Setiap undangan dilengkapi link personalisasi nama tamu, galeri foto terkompresi otomatis, peta lokasi, dan konfirmasi kehadiran real-time.",
    priceRange: "Rp69rb – Rp350rb",
    priceSummaryNote: "Tersedia varian Classic, Premium, hingga Custom Eksklusif.",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880124/01-invitation-meja-taman-golden-hour.jpg",
    heroBadge: "500+ Undangan Terbit",
    secondaryCtaLabel: "Buka Katalog",
    secondaryCtaHref: "/catalog",
    tags: ["#Editorial", "#AdatBali", "#ExpressDay"],
    watermark: ["elve", "story"],
    highlights: [
      {
        title: "Link Nama Tamu Tanpa Batas",
        desc: "Buat ribuan tautan personal untuk tiap tamu & share langsung ke WA.",
        icon: "send",
      },
      {
        title: "Tema Editorial, Jawa & Bali",
        desc: "Tipografi kurasi studio lengkap dengan animasi gebyok & gapura.",
        icon: "palette",
      },
      {
        title: "Portal Klien & Revisi Mandiri",
        desc: "Isi detail acara, unggah galeri foto WebP ringan, dan pantau RSVP tamu.",
        icon: "clock",
      },
    ],
    deliverables: [
      "Link personalisasi nama tamu tanpa batas",
      "Tema Clean, Luxury, Adat Jawa & Bali",
      "RSVP, ucapan tamu, & amplop digital",
      "Revisi mandiri lewat link khusus klien",
    ],
    portfolio: [
      {
        title: "Elve Signature Editorial",
        clientType: "Wedding Editorial · Jakarta",
        summary:
          "Undangan bernuansa editorial klasik dengan galeri prewedding hingga 20 foto, video highlight, dan penjadwalan akad serta resepsi.",
        metrics: ["Aktif 4–12 Bulan", "Auto WebP Gallery", "RSVP Real-Time"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880121/02-invitation-dua-ponsel-tirai-champagne.jpg",
      },
      {
        title: "Ivory Clean Minimalist",
        clientType: "Modern Intimate · Bandung",
        summary:
          "Tata letak bersih berbasis tipografi serif, musik latar otomatis, peta lokasi terintegrasi, dan buku ucapan tamu.",
        metrics: ["Clean Layout", "Musik Autoplay", "Google Maps"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880122/05-invitation-tangan-ponsel-taman-lampu.jpg",
      },
      {
        title: "Kraton Jawa & Gunungan",
        clientType: "Cultural Wedding · Solo",
        summary:
          "Ornamen tradisional gunungan & kawung yang dipadukan dengan tata letak modern, dress code palette, serta live streaming.",
        metrics: ["Ornamen Adat", "Dress Code Guide", "Amplop Digital"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880121/07-invitation-lengkungan-dinding-krem.jpg",
      },
      {
        title: "Puri Bali Heritage",
        clientType: "Destination Wedding · Ubud",
        summary:
          "Nuansa arsitektur Bali dengan multi-sesi acara, akomodasi tamu luar kota, dan konfirmasi kehadiran instan.",
        metrics: ["Multi-Sesi", "Info Akomodasi", "Link Nama Tamu"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880122/09-invitation-resepsi-malam-lilin-bokeh.jpg",
      },
      {
        title: "Senja Minimal Editorial",
        clientType: "Intimate Wedding · Yogyakarta",
        summary:
          "Komposisi tipografi editorial hangat dengan RSVP cepat dan galeri prewedding beresolusi tinggi.",
        metrics: ["Editorial Type", "RSVP Instan", "Galeri HD"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880124/01-invitation-meja-taman-golden-hour.jpg",
      },
    ],
  },
  {
    id: "guestbook-dashboard",
    label: "GuestBook Dashboard",
    microLabel: "02 · QR CHECK-IN & GUESTBOOK",
    quote:
      "Meja registrasi lebih tertib tanpa antrean panjang, dengan pantauan tamu VIP dan rekap kehadiran instan.",
    headline: "GuestBook Dashboard",
    portoDescription:
      "Sistem buku tamu digital dan QR check-in berbasis web yang digunakan oleh Wedding Organizer dan penyelenggara acara korporat. Cukup scan menggunakan kamera smartphone, data tamu VIP, nomor meja, hingga layar sapaan TV/proyektor langsung tersinkronisasi.",
    priceRange: "Rp250rb – Rp950rb+",
    priceSummaryNote: "Sekali bayar per acara, mendukung 300 hingga unlimited tamu.",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/03-guestbook-meja-tablet-anggrek-bali.jpg",
    heroBadge: "Real-Time QR Check-In",
    secondaryCtaLabel: "Coba Live Demo",
    secondaryCtaHref: "/demo/dashboard-tamu-pro",
    tags: ["#QRCheckIn", "#VIPReady", "#RealTime"],
    watermark: ["guest", "book"],
    highlights: [
      {
        title: "QR Check-in Instan",
        desc: "Scan tiket unik langsung dari kamera HP tanpa alat khusus.",
        icon: "qr",
      },
      {
        title: "Rekap Tamu Realtime",
        desc: "Live counter hadir, tag VIP/meja, & export laporan Excel instan.",
        icon: "chart",
      },
      {
        title: "Broadcast WhatsApp",
        desc: "Kirim undangan berisi kode QR personal ke seluruh daftar tamu.",
        icon: "send",
      },
    ],
    deliverables: [
      "Generate QR Code unik otomatis per tamu",
      "Scanner berbasis web via kamera HP",
      "Dashboard live counter & tag VIP / meja",
      "Layar sapaan selamat datang & export Excel",
    ],
    portfolio: [
      {
        title: "Reception Check-In 800+ Tamu",
        clientType: "Grand Ballroom · Surabaya",
        summary:
          "Operasional 3 meja penerima tamu secara bersamaan menggunakan multi-operator login dengan layar sapaan otomatis di pintu masuk.",
        metrics: ["Multi-Operator", "Tag VIP & Meja", "Export CSV/Excel"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880123/04-guestbook-flatlay-buku-tamu-travertine.jpg",
      },
      {
        title: "Layar Sapaan VIP & Proyektor",
        clientType: "Luxury Reception · Jakarta",
        summary:
          "Tampilan layar sambutan real-time saat tamu melakukan scan QR, lengkap dengan kategori VIP dan nomor meja.",
        metrics: ["Welcome Screen", "Real-Time Sync", "Tanpa Antrean"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880123/06-guestbook-podium-kayu-ukir-bali.jpg",
      },
      {
        title: "Corporate Gathering & Gala",
        clientType: "Event & Seminar · Bandung",
        summary:
          "Distribusi QR undangan personal via WhatsApp dan pembagian sesi acara dengan kuota check-in real-time.",
        metrics: ["Kirim QR via WA", "Multi-Sesi", "Custom Branding"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/08-guestbook-meja-marmer-tablet-akrilik.jpg",
      },
      {
        title: "Rekap Kehadiran & Souvenir",
        clientType: "Wedding Organizer · Yogyakarta",
        summary:
          "Pantau persentase kehadiran tamu, validasi pengambilan suvenir, dan unduh laporan Excel kapan saja.",
        metrics: ["Validasi Suvenir", "Live Counter", "Laporan Instan"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/10-guestbook-studio-podium-batu-anggrek.jpg",
      },
      {
        title: "Ivory Reception Desk",
        clientType: "Private Reception · Semarang",
        summary:
          "Meja check-in minimalis dengan pencarian nama tamu super cepat dan sinkronisasi antar-perangkat.",
        metrics: ["Fast Search", "Multi-Device", "Tanpa Kertas"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/03-guestbook-meja-tablet-anggrek-bali.jpg",
      },
    ],
  },
  {
    id: "website",
    label: "Website",
    microLabel: "03 · BRAND & CUSTOM WEBSITE",
    quote:
      "Website cepat dengan arsitektur modern, desain editorial khas studio, dan alur konversi yang rapi.",
    headline: "Website",
    portoDescription:
      "Layanan pembuatan website mulai dari Brand Landing Page, Katalog Micro-Store, Company Profile Multi-Page, hingga sistem Booking & Custom Web App berbasis Next.js. Dirancang ringan, SEO-ready, dan mudah dikelola melalui panel admin mandiri.",
    priceRange: "Rp850rb – Rp3,2jt+",
    priceSummaryNote: "Tersedia paket Landing Page, Corporate, Katalog, hingga Web App.",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/08-guestbook-meja-marmer-tablet-akrilik.jpg",
    heroBadge: "Next.js & GSAP Editorial",
    secondaryCtaLabel: "Lihat Studi Kasus",
    secondaryCtaHref: "#best-seller-grid",
    tags: ["#NextJS", "#SEOReady", "#Responsive"],
    watermark: ["web", "studio"],
    highlights: [
      {
        title: "Custom UI/UX",
        desc: "Tata letak editorial responsif yang dirancang sesuai identitas brand.",
        icon: "layout",
      },
      {
        title: "Performa & SEO Optimal",
        desc: "Arsitektur Next.js cepat dengan metadata OpenGraph siap terindeks.",
        icon: "globe",
      },
      {
        title: "Maintenance Terjamin",
        desc: "Garansi dukungan teknis, panel admin mandiri, & bantuan deploy.",
        icon: "shield",
      },
    ],
    deliverables: [
      "Desain editorial responsif desktop & mobile",
      "Optimasi kecepatan, SEO on-page & OpenGraph",
      "Integrasi WhatsApp, Maps, & Panel Admin",
      "Garansi maintenance teknis & bantuan deploy",
    ],
    portfolio: [
      {
        title: "Studio & Brand Company Profile",
        clientType: "Creative & Hospitality · Bali",
        summary:
          "Website profil perusahaan multi-halaman dengan animasi scroll halus, halaman karya/portofolio, dan CMS untuk update artikel mandiri.",
        metrics: ["Hingga 6+ Halaman", "CMS Admin Panel", "SEO Ready"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880123/04-guestbook-flatlay-buku-tamu-travertine.jpg",
      },
      {
        title: "Katalog Produk & Portal Klien",
        clientType: "Vendor & Bisnis Jasa · Jakarta",
        summary:
          "Etalase katalog dengan filter kategori, checkout langsung ke WhatsApp, serta portal pengisian data klien berbasis token unik.",
        metrics: ["Filter Kategori", "Portal Token Klien", "Order ke WA"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880121/07-invitation-lengkungan-dinding-krem.jpg",
      },
      {
        title: "Brand Landing Page",
        clientType: "UMKM & Produk Lokal · Indonesia",
        summary:
          "Halaman penawaran fokus konversi dengan copywriting terstruktur, galeri produk, FAQ, dan tombol CTA WhatsApp.",
        metrics: ["High Conversion", "Mobile-First", "Fast Load"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880124/01-invitation-meja-taman-golden-hour.jpg",
      },
      {
        title: "Custom Web App & Booking",
        clientType: "Hospitality & Jasa · Nusantara",
        summary:
          "Sistem reservasi jadwal, manajemen database terintegrasi, dan dashboard admin khusus sesuai alur bisnis Anda.",
        metrics: ["Custom Flow", "Next.js App", "Maintenance"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/10-guestbook-studio-podium-batu-anggrek.jpg",
      },
      {
        title: "Puri Hospitality Showcase",
        clientType: "Resort & Villa · Ubud",
        summary:
          "Website showcase visual dengan galeri penuh, pemesanan kamar langsung via WhatsApp, dan performa kilat.",
        metrics: ["Visual Showcase", "Direct WA", "Ultra Fast"],
        image:
          "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880122/05-invitation-tangan-ponsel-taman-lampu.jpg",
      },
    ],
  },
];

interface ProductShowcasePageProps {
  settings: SiteSettings;
  products?: Product[];
  portfolios?: PortfolioItem[];
  referenceTime?: string;
}

export function ProductShowcasePage({
  settings,
  products = [],
  portfolios = [],
  referenceTime,
}: ProductShowcasePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollToId } = useSmoothScroll();

  const [activeProductId, setActiveProductId] =
    useState<ProductCategoryId>("wedding-invitation");
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get("tab");
      if (
        t === "guestbook-dashboard" ||
        t === "wedding-invitation" ||
        t === "website"
      ) {
        queueMicrotask(() => setActiveProductId(t));
      }
    } catch {
      // ignore
    }
  }, []);

  const activeProduct =
    PRODUCT_CATEGORIES.find((p) => p.id === activeProductId) ??
    PRODUCT_CATEGORIES[0];

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === "published"),
    [products]
  );

  const cheapestWedding = useMemo(() => {
    if (publishedProducts.length === 0) return null;
    return [...publishedProducts].sort(
      (a, b) =>
        getEffectivePrice(a, referenceTime) -
        getEffectivePrice(b, referenceTime)
    )[0];
  }, [publishedProducts, referenceTime]);

  const top4BestSellers = useMemo(() => {
    return [...publishedProducts]
      .sort((a, b) => {
        if (a.override_best_seller !== b.override_best_seller) {
          return a.override_best_seller ? -1 : 1;
        }
        return b.jumlah_terjual - a.jumlah_terjual;
      })
      .slice(0, 4);
  }, [publishedProducts]);

  const PRODUCT_HERO_VIDEO_URL =
    "https://res.cloudinary.com/w5v9ktd6/video/upload/v1796877085/gemini_generated_video_a6c23c35.mp4";

  const videoSource = useMemo(() => {
    return parseVideoUrl(PRODUCT_HERO_VIDEO_URL, {
      autoplay: true,
      muted: true,
      loop: true,
      controls: false,
    });
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (el) {
      el.load();
      el.play().catch(() => {});
    }
  }, [videoSource]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".prod-hero-char", {
          yPercent: 110,
          opacity: 0,
          duration: 0.7,
          stagger: 0.065,
          delay: 0.2,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  const posterSrc = settings.hero_poster_url || "/images/hero-amerta.jpg";
  const defaultVideoSrc =
    videoSource?.kind === "mp4"
      ? videoSource.src
      : videoSource?.kind === "gdrive"
      ? videoSource.directSrc
      : PRODUCT_HERO_VIDEO_URL;
  // Per-tab video mapping (falls back cleanly to uploaded hero/product video)
  const categoryVideoMap: Record<ProductCategoryId, string> = {
    "wedding-invitation":
      PRODUCT_CATEGORIES[0].videoUrl || defaultVideoSrc,
    "guestbook-dashboard":
      PRODUCT_CATEGORIES[1].videoUrl || defaultVideoSrc,
    website: PRODUCT_CATEGORIES[2].videoUrl || defaultVideoSrc,
  };
  const activeVideoSrc = categoryVideoMap[activeProduct.id];
  const totalSold = publishedProducts.reduce(
    (sum, p) => sum + (p.jumlah_terjual ?? 0),
    0
  );
  const bentoPreviewImage =
    activeProduct.portfolio[0]?.image ||
    activeProduct.heroImage ||
    posterSrc;
  const categoryWaMessageMap: Record<ProductCategoryId, string> = {
    "wedding-invitation":
      "Halo Tim Elve, saya tertarik dengan layanan *Wedding Invitation Digital* (mulai *Rp69rb – Rp350rb*). Mohon informasi pilihan paket dan katalog desainnya. Terima kasih.",
    "guestbook-dashboard":
      "Halo Tim Elve, saya tertarik dengan sistem *GuestBook Dashboard & QR Check-In* (*Rp250rb – Rp950rb+*). Boleh berkonsultasi mengenai paket yang sesuai untuk acara kami? Terima kasih.",
    website:
      "Halo Tim Elve, saya tertarik dengan layanan pembuatan *Website & Company Profile* (*Rp850rb – Rp3,2jt+*). Boleh berkonsultasi mengenai kebutuhan proyek kami? Terima kasih.",
  };
  const activeWaHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    categoryWaMessageMap[activeProduct.id]
  );
  const getRevealProps = (yOffset: number, delay: number) =>
    prefersReducedMotion
      ? { initial: { opacity: 1 }, animate: { opacity: 1 } }
      : {
          initial: { opacity: 0, y: yOffset },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: EASE_KINETIC },
        };

  return (
    <div ref={rootRef} className="bg-paper text-midnight">
      {/* SECTION 1: FULL-BLEED HERO VIDEO WITH NOTCHED SHAPE & "SEE OUR PRODUCT" BUTTON */}
      <section
        data-header-theme="dark"
        aria-label="Video pengenalan produk Elve"
        className="relative flex h-[100dvh] min-h-[600px] w-full items-center justify-center overflow-hidden bg-midnight text-white"
      >
        {/* Video / Poster Layer */}
        {!videoFailed && videoSource ? (
          videoSource.kind === "mp4" || videoSource.kind === "gdrive" ? (
            <video
              ref={videoRef}
              src={
                videoSource.kind === "mp4"
                  ? videoSource.src
                  : videoSource.directSrc
              }
              poster={posterSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onError={() => setVideoFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <iframe
              src={videoSource.embedUrl}
              title="Elve Product Showcase Video"
              allow="autoplay; fullscreen; picture-in-picture"
              className="pointer-events-none absolute inset-0 h-full w-full scale-[1.15] border-0 object-cover"
            />
          )
        ) : (
          <Image
            src={posterSrc}
            alt="Elve Product Showcase"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}

        {/* Atmospheric Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-midnight/55 via-midnight/25 to-midnight/65"
        />

        {/* Center Editorial Title Overlay & "See Our Product" Button Below */}
        <div className="pointer-events-none relative z-10 flex flex-col items-center justify-center gap-7 px-6 text-center text-white sm:gap-8">
          <h1
            aria-label="Our Product"
            className="overflow-hidden font-serif text-[clamp(3.25rem,8.5vw,7.5rem)] leading-[1.02] font-normal tracking-[-0.02em] text-white drop-shadow-sm"
          >
            {"Our Product".split("").map((char, idx) => (
              <span
                key={`${char}-${idx}`}
                aria-hidden="true"
                className={`prod-hero-char inline-block ${
                  char === " " ? "w-[0.28em]" : ""
                }`}
              >
                {char === " " ? "\u00A0" : char}
              </span>
            ))}
          </h1>

          <button
            type="button"
            onClick={() => {
              trackAmertaEvent("see_detail", {
                target: "our-products",
              });
              scrollToId("our-products");
            }}
            className="pointer-events-auto inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white px-7 py-3 text-sm font-semibold text-midnight shadow-sm transition-all duration-300 hover:bg-ice focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice sm:px-9 sm:py-3.5"
          >
            <span>See Our Product</span>
            <ArrowDown className="h-4 w-4 text-midnight" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* SECTION 2: 3 PRODUCTS SELECTOR, STAGGERED PORTFOLIO CARDS & DESCRIPTION BELOW */}
      <section
        data-header-theme="light"
        aria-label="Pilihan 3 produk utama Elve"
        className="bg-paper pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pb-24"
      >
        <div
          id="our-products"
          className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-6 sm:pt-16 lg:px-8"
        >
          {/* Centered Serif Heading (mirrors reference) */}
          <div className="mx-auto max-w-2xl text-center">
            <span className="micro-label text-accent">
              01 — CURATED PRODUCTS
            </span>
            <h2 className="mt-3 font-serif text-[clamp(2.25rem,4.6vw,3.75rem)] leading-[1.06] font-normal tracking-[-0.02em] text-midnight">
              Tiga Produk <span className="italic text-deep">&amp;</span>{" "}
              Layanan
              <br />
              Unggulan Elve
            </h2>
          </div>

          {/* Exactly 3 Product Tabs with Sliding Pill Indicator */}
          <div
            role="tablist"
            aria-label="Pilih kategori produk"
            className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10"
          >
            {PRODUCT_CATEGORIES.map((product) => {
              const isActive = product.id === activeProductId;
              return (
                <button
                  key={product.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => {
                    setActiveProductId(product.id);
                    trackAmertaEvent("catalog_filter", {
                      product: product.id,
                    });
                  }}
                  className={`relative cursor-pointer rounded-[12px] px-6 py-3 text-sm font-medium transition-colors duration-200 sm:min-w-[190px] ${
                    isActive
                      ? "border border-transparent"
                      : "border border-hairline bg-white/70 hover:border-deep/40 hover:bg-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-product-tab-pill"
                      transition={{
                        duration: 0.35,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 rounded-[12px] bg-deep shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`relative z-10 transition-colors duration-200 ${
                      isActive ? "text-white" : "text-midnight"
                    }`}
                  >
                    {product.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editorial Brochure Spreads Layout (Kinetic Tab Transition with Depth Blur) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeProduct.id}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.99 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -12, scale: 0.99 }
            }
            transition={{ duration: 0.4, ease: EASE_KINETIC }}
            className="mx-auto mt-10 max-w-[1320px] space-y-12 px-4 sm:px-6 lg:mt-14 lg:space-y-16 lg:px-8"
          >
            {/* 1. Deskripsi Produk */}
            <div className="rounded-3xl border border-hairline bg-white p-6 shadow-xs sm:p-10">
              <p className="micro-label text-accent">{activeProduct.microLabel}</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-midnight sm:text-4xl">
                {activeProduct.headline}
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
                {activeProduct.portoDescription}
              </p>
            </div>

            {/* 2. Distinct Emerald Bento Showcase per Tab (Solid bg-deep — ZERO gradients) */}
            <div className="relative overflow-hidden rounded-[28px] bg-deep p-5 text-white shadow-[0_24px_60px_-24px_rgba(28,77,60,0.4)] sm:p-8 lg:rounded-[34px] lg:p-10">
              {activeProduct.id === "wedding-invitation" && (
                /* A. WEDDING INVITATION — Editorial Story (4–4–4) */
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left (4): Tall Story Video Card */}
                  <motion.div
                    {...getRevealProps(18, 0.04)}
                    className="relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[26px] border border-ice/20 bg-midnight p-5 lg:col-span-4 lg:min-h-[520px]"
                  >
                    <video
                      key={`wed-${activeVideoSrc}`}
                      autoPlay
                      loop
                      muted
                      playsInline
                      poster={activeProduct.heroImage || posterSrc}
                      className="absolute inset-0 h-full w-full object-cover"
                    >
                      <source src={activeVideoSrc} type="video/mp4" />
                    </video>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#092119]/45"
                    />

                    <div className="relative z-10 flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ice/35 bg-accent font-serif text-sm font-semibold text-white">
                        {(BRAND_NAME)
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                      <div className="text-left">
                        <p className="text-xs font-semibold text-white">
                          By Elve
                        </p>
                        <p className="text-[11px] text-ice/85">
                          {activeProduct.heroBadge}
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 mt-auto space-y-4">
                      <h3 className="font-serif text-3xl font-medium leading-[1.08] text-white sm:text-[2.15rem]">
                        {activeProduct.headline}
                      </h3>

                      <div className="space-y-1 border-t border-ice/25 pt-3.5">
                        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ice/80">
                          Mulai dari
                        </span>
                        {cheapestWedding ? (
                          <span className="block font-sans text-3xl font-semibold leading-none tracking-tight text-white sm:text-4xl tabular-nums">
                            Rp{getEffectivePrice(cheapestWedding, referenceTime).toLocaleString("id-ID")}
                          </span>
                        ) : (
                          <span className="block font-sans text-2xl font-semibold leading-none tracking-tight text-white sm:text-3xl tabular-nums">
                            {activeProduct.priceRange}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <motion.div
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.06, y: -2 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                        >
                          <Link
                            href="/catalog"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white transition hover:bg-ice hover:text-deep"
                            aria-label="Preview katalog undangan"
                          >
                            <Play className="h-4 w-4 fill-current" />
                          </Link>
                        </motion.div>
                        <motion.a
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.02, y: -2 }}
                          href={activeWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-white px-5 text-xs font-semibold text-deep transition hover:bg-ice"
                        >
                          Lihat Detail
                        </motion.a>
                      </div>
                    </div>
                  </motion.div>

                  {/* Middle (4): KPI Tile + Mini Theme Card + Tagline/Watermark */}
                  <motion.div
                    {...getRevealProps(-14, 0.12)}
                    className="flex flex-col justify-between gap-6 lg:col-span-4"
                  >
                    <div className="grid grid-cols-1 items-stretch gap-4 rounded-[26px] border border-ice/20 bg-white/[0.04] p-4 sm:grid-cols-12">
                      <div className="flex flex-col justify-between sm:col-span-6">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ice/75">
                          {BRAND_NAME}
                        </span>
                        <div className="mt-6">
                          <p className="font-sans text-4xl font-semibold tracking-tight text-white sm:text-5xl tabular-nums">
                            {totalSold}+
                          </p>
                          <p className="mt-1 text-xs text-ice/80">
                            Undangan Terjual
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between rounded-[20px] bg-ice p-3 text-deep sm:col-span-6">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold leading-snug text-midnight">
                            Koleksi Tema
                          </p>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-xl bg-paper-alt">
                          <Image
                            src={bentoPreviewImage}
                            alt={activeProduct.label}
                            fill
                            sizes="(max-width: 768px) 50vw, 180px"
                            className="object-cover"
                          />
                          <Link
                            href="/catalog"
                            aria-label="Buka katalog tema"
                            className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-deep shadow-sm transition hover:bg-accent hover:text-white"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-[22px] px-1 py-4">
                      <p className="relative z-10 max-w-[22ch] font-sans text-2xl font-normal leading-snug text-ice sm:text-[1.75rem]">
                        Undangan yang{" "}
                        <span className="font-serif italic text-white">
                          mencerminkan
                        </span>{" "}
                        cerita cintamu.
                      </p>
                      <p
                        aria-hidden="true"
                        className="pointer-events-none mt-2 select-none font-sans text-5xl font-semibold leading-[0.9] tracking-tight text-sage/25 sm:text-6xl"
                      >
                        {activeProduct.watermark[0]}
                        <br />
                        {activeProduct.watermark[1]}
                      </p>
                    </div>
                  </motion.div>

                  {/* Right (4): 3 Specific Wedding Highlights + Tilted Stacked Photo */}
                  <motion.div
                    {...getRevealProps(18, 0.2)}
                    className="flex flex-col justify-between gap-6 lg:col-span-4"
                  >
                    <ul className="space-y-4">
                      {activeProduct.highlights.map((item) => {
                        const Icon = HIGHLIGHT_ICON_MAP[item.icon];
                        return (
                          <li key={item.title} className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 pt-0.5">
                              <p className="text-sm font-semibold leading-snug text-white">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-ice/75">
                                {item.desc}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="relative overflow-hidden rounded-[24px] p-3">
                      <motion.div
                        whileHover={
                          prefersReducedMotion
                            ? undefined
                            : { scale: 1.02, y: -4, rotate: 0 }
                        }
                        transition={{ duration: 0.35, ease: EASE_KINETIC }}
                        className="relative"
                      >
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 -rotate-3 rounded-[22px] bg-sage/35"
                        />
                        <div className="relative isolate aspect-[16/11] w-full overflow-hidden rounded-[22px] border border-ice/25 bg-paper-alt shadow-lg">
                          <Image
                            src={activeProduct.heroImage || bentoPreviewImage}
                            alt={`Highlight ${activeProduct.label}`}
                            fill
                            sizes="(max-width: 1024px) 100vw, 33vw"
                            className="object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-[#092119]/30"
                          />
                          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-2 p-4">
                            {activeProduct.tags.map((tag) => (
                              <motion.span
                                key={tag}
                                whileHover={
                                  prefersReducedMotion
                                    ? undefined
                                    : { scale: 1.05, y: -2 }
                                }
                                className="rounded-full border border-white/35 bg-[#092119]/45 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm"
                              >
                                {tag}
                              </motion.span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              )}

              {activeProduct.id === "guestbook-dashboard" && (
                /* B. GUESTBOOK DASHBOARD — Asymmetric System Showcase (5–7) */
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left (5): Big System Metric Tile + 3 Specific Features */}
                  <motion.div
                    {...getRevealProps(18, 0.04)}
                    className="flex flex-col justify-between gap-6 lg:col-span-5"
                  >
                    <div className="rounded-[26px] border border-ice/20 bg-white/[0.04] p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ice/75">
                          Kecepatan Registrasi
                        </span>
                        <span className="rounded-full bg-accent px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                          Live Sync
                        </span>
                      </div>
                      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                        <div>
                          <p className="font-sans text-4xl font-semibold tracking-tight text-white sm:text-5xl tabular-nums">
                            {activeProduct.deliverables.length}+
                          </p>
                          <p className="mt-1 text-xs text-ice/80">
                            Fitur Sistem Terintegrasi
                          </p>
                        </div>
                        <div className="rounded-2xl border border-ice/20 bg-ice/10 px-4 py-2.5 text-right">
                          <p className="font-sans text-xl font-semibold text-ice tabular-nums">
                            &lt; 2 dtk
                          </p>
                          <p className="text-[11px] text-ice/75">
                            Rata-rata scan QR
                          </p>
                        </div>
                      </div>
                    </div>

                    <ul className="space-y-4">
                      {activeProduct.highlights.map((item) => {
                        const Icon = HIGHLIGHT_ICON_MAP[item.icon];
                        return (
                          <li key={item.title} className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 pt-0.5">
                              <p className="text-sm font-semibold leading-snug text-white">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-ice/75">
                                {item.desc}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="border-t border-ice/20 pt-4">
                      <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                        Estimasi Harga
                      </span>
                      <p className="mt-1.5 font-sans text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[2rem] tabular-nums">
                        {activeProduct.priceRange}
                      </p>
                      <p className="mt-1 text-xs text-ice/80">
                        {activeProduct.priceSummaryNote}
                      </p>
                    </div>
                  </motion.div>

                  {/* Right (7): Large Live Dashboard Preview Frame + Watermark */}
                  <motion.div
                    {...getRevealProps(-14, 0.14)}
                    className="relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-ice/20 bg-midnight/35 p-4 sm:p-5 lg:col-span-7"
                  >
                    <p
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 -bottom-6 select-none font-sans text-7xl font-semibold leading-none tracking-tight text-sage/20 sm:text-8xl"
                    >
                      {activeProduct.watermark[0]}
                    </p>

                    {/* Minimal Dashboard Top Bar */}
                    <div className="relative z-10 mb-3 flex items-center justify-between gap-3 rounded-2xl border border-ice/15 bg-midnight/75 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        <span className="font-mono text-[11px] text-ice/85">
                          checkin.byelve.id/live
                        </span>
                      </div>
                      <span className="rounded-full border border-ice/25 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ice">
                        Multi-Operator
                      </span>
                    </div>

                    {/* Preview Viewport with Floating Frosted Status Pills */}
                    <div className="relative z-10 aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-ice/20 bg-midnight">
                      <video
                        key={`gb-${activeVideoSrc}`}
                        autoPlay
                        loop
                        muted
                        playsInline
                        poster={activeProduct.heroImage || posterSrc}
                        className="h-full w-full object-cover"
                      >
                        <source src={activeVideoSrc} type="video/mp4" />
                      </video>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#092119]/35"
                      />

                      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                        {activeProduct.tags.map((tag) => (
                          <motion.span
                            key={tag}
                            whileHover={
                              prefersReducedMotion
                                ? undefined
                                : { scale: 1.05, y: -2 }
                            }
                            className="rounded-full border border-white/35 bg-white/20 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                          >
                            {tag}
                          </motion.span>
                        ))}
                      </div>

                      <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="rounded-2xl border border-white/25 bg-[#092119]/65 px-3.5 py-2 backdrop-blur-md">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ice/80">
                            Status Sistem
                          </p>
                          <p className="text-xs font-semibold text-white">
                            Siap untuk 300 – Unlimited Tamu
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <motion.a
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -2 }}
                            href={activeWaHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-white transition hover:bg-ice hover:text-deep"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Konsultasi</span>
                          </motion.a>
                          <Link
                            href="/demo/dashboard-tamu-pro"
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-white/35 bg-white/20 px-4 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white hover:text-deep"
                          >
                            <span>Coba Demo Pro</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}

              {activeProduct.id === "website" && (
                /* C. WEBSITE — Studio Browser Showcase (7–5) */
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Left (7): Wide Minimalist Browser Window Frame */}
                  <motion.div
                    {...getRevealProps(18, 0.04)}
                    className="flex flex-col overflow-hidden rounded-[26px] border border-ice/20 bg-midnight/45 p-3.5 sm:p-4 lg:col-span-7"
                  >
                    {/* Browser Control Bar */}
                    <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-ice/15 bg-midnight/80 px-3.5 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-ice/35" />
                        <span className="h-2.5 w-2.5 rounded-full bg-ice/25" />
                        <span className="h-2.5 w-2.5 rounded-full bg-ice/20" />
                      </div>
                      <span className="truncate rounded-full border border-ice/15 bg-white/5 px-3 py-0.5 font-mono text-[10px] text-ice/80 sm:text-[11px]">
                        byelve.id/studio
                      </span>
                      <span className="hidden rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white sm:inline-block">
                        Next.js
                      </span>
                    </div>

                    {/* Wide Preview Canvas */}
                    <div className="relative aspect-[16/11] w-full flex-1 overflow-hidden rounded-[18px] border border-ice/20 bg-midnight">
                      <video
                        key={`web-${activeVideoSrc}`}
                        autoPlay
                        loop
                        muted
                        playsInline
                        poster={activeProduct.heroImage || posterSrc}
                        className="h-full w-full object-cover"
                      >
                        <source src={activeVideoSrc} type="video/mp4" />
                      </video>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[#092119]/35"
                      />

                      <div className="absolute top-3 right-3 rounded-2xl border border-white/30 bg-[#092119]/75 px-4 py-2.5 backdrop-blur-sm">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
                          Estimasi Harga
                        </p>
                        <p className="mt-0.5 font-sans text-lg font-semibold leading-tight text-white sm:text-xl tabular-nums">
                          {activeProduct.priceRange}
                        </p>
                      </div>

                      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
                        <motion.div
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -2 }}
                        >
                          <Link
                            href="#best-seller-grid"
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-deep transition hover:bg-ice"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Lihat Studi Kasus</span>
                          </Link>
                        </motion.div>
                        <motion.a
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.03, y: -2 }}
                          href={activeWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/35 bg-white/20 px-4 text-xs font-semibold text-white backdrop-blur-md transition hover:border-accent hover:bg-accent"
                        >
                          <span>Konsultasi Proyek</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </motion.a>
                      </div>
                    </div>
                  </motion.div>

                  {/* Right (5): Tagline + Watermark + 3 Specific Deliverables + Tech Pills */}
                  <motion.div
                    {...getRevealProps(-14, 0.14)}
                    className="flex flex-col justify-between gap-6 lg:col-span-5"
                  >
                    <div className="relative overflow-hidden">
                      <p className="relative z-10 font-sans text-2xl font-normal leading-snug text-ice sm:text-[1.85rem]">
                        Website{" "}
                        <span className="font-serif italic text-white">
                          editorial
                        </span>{" "}
                        yang cepat &amp; siap konversi.
                      </p>
                      <p
                        aria-hidden="true"
                        className="pointer-events-none mt-1 select-none font-sans text-5xl font-semibold leading-[0.88] tracking-tight text-sage/20 sm:text-6xl"
                      >
                        {activeProduct.watermark[0]} {activeProduct.watermark[1]}
                      </p>
                    </div>

                    <ul className="space-y-4">
                      {activeProduct.highlights.map((item) => {
                        const Icon = HIGHLIGHT_ICON_MAP[item.icon];
                        return (
                          <li key={item.title} className="flex items-start gap-3.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 pt-0.5">
                              <p className="text-sm font-semibold leading-snug text-white">
                                {item.title}
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-ice/75">
                                {item.desc}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="rounded-[22px] border border-ice/20 bg-white/[0.04] p-4">
                      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ice/75">
                        Tech &amp; Fokus Studio
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeProduct.tags.map((tag) => (
                          <motion.span
                            key={tag}
                            whileHover={
                              prefersReducedMotion
                                ? undefined
                                : { scale: 1.05, y: -2 }
                            }
                            className="rounded-full border border-ice/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-ice backdrop-blur-md"
                          >
                            {tag}
                          </motion.span>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-ice/15 pt-3">
                        <span className="text-xs text-ice/75">
                          Landing, Company Profile &amp; Web App
                        </span>
                        <Link
                          href="#best-seller-grid"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white transition hover:bg-ice hover:text-deep"
                          aria-label="Lihat studi kasus website"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </div>

            {/* 2B. STEP-BY-STEP & 2 LIVE DEMOS (GuestBook Dashboard Tab Only) */}
            {activeProduct.id === "guestbook-dashboard" && (
              <div
                id="guestbook-step-by-step"
                className="scroll-mt-28 space-y-10"
              >
                {/* Redesigned Step-by-Step Card */}
                <div className="overflow-hidden rounded-[28px] border border-[#092119]/12 bg-white shadow-[0_18px_40px_-28px_rgba(9,33,25,0.22)]">
                  <div className="flex flex-col justify-between gap-4 border-b border-[#092119]/10 bg-[#F6F1E7] px-6 py-7 sm:px-10 lg:flex-row lg:items-end">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A27A41]">
                        ALUR PENGGUNAAN · 5 LANGKAH
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-semibold leading-tight text-[#092119] sm:text-4xl">
                        Cara Kerja Sistem{" "}
                        <span className="italic text-[#1C4D3C]">
                          QR Check-In &amp; Dashboard Pro
                        </span>
                      </h3>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#092119]/70">
                        Dari pemesanan undangan pernikahan hingga meja
                        registrasi di hari-H — seluruh daftar tamu terhubung
                        dalam satu ekosistem tanpa install aplikasi tambahan.
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-[#092119]/15 bg-[#092119] px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#E7DCCC]">
                      <QrCode className="h-3.5 w-3.5 text-[#A27A41]" aria-hidden="true" />
                      5 Langkah Praktis
                    </span>
                  </div>

                  {/* Balanced 3 + 2 Editorial Grid (no cramped 5-column cards) */}
                  <div className="grid grid-cols-1 gap-4 p-6 sm:p-8 md:grid-cols-2 lg:grid-cols-6">
                    {[
                      {
                        step: "01",
                        badge: "Integrasi Klien",
                        title: "Aktivasi & Hubungkan ke Undangan",
                        desc: "Pesan undangan saja memakai Daftar Tamu Standar, atau tambahkan paket QR Check-In / Dashboard Pro — admin Elve langsung mengaktifkan sistemnya pada link klien Anda.",
                      },
                      {
                        step: "02",
                        badge: "Input & Excel",
                        title: "Tambah Tamu, Tag VIP & Nomor Meja",
                        desc: "Masukkan nama tamu manual, ambil dari kontak HP, atau Import Excel (.CSV) ratusan tamu sekaligus lengkap dengan kategori VIP, Keluarga, dan Nomor Meja (Pro).",
                      },
                      {
                        step: "03",
                        badge: "Distribusi WA",
                        title: "Kirim Undangan + E-Ticket QR Personal",
                        desc: "Klik Kirim WA dari dashboard — setiap tamu menerima pesan personal berisi link undangan sekaligus E-Ticket QR unik (dan tombol Tiket QR di halaman undangan).",
                      },
                      {
                        step: "04",
                        badge: "Hari-H Resepsi",
                        title: "Scan Kamera HP & Multi-Operator WO",
                        desc: "Di meja penerima tamu, staf atau WO cukup membuka link Scanner Operator di HP/tablet, arahkan kamera ke QR tamu (atau cari nama cepat), serta validasi pengambilan suvenir.",
                      },
                      {
                        step: "05",
                        badge: "TV & Laporan",
                        title: "Layar Sapaan TV & Export Excel",
                        desc: "Saat QR di-scan, Layar Sapaan TV/Proyektor otomatis menampilkan nama tamu + badge VIP & Nomor Meja (Pro). Selesai acara, unduh rekap kehadiran Excel 1-klik.",
                      },
                    ].map((s, idx) => (
                      <div
                        key={s.step}
                        className={`group flex flex-col justify-between rounded-[22px] border border-[#092119]/10 bg-[#FAF8F4] p-5 transition-all duration-200 hover:border-[#1C4D3C]/35 hover:bg-white hover:shadow-[0_14px_28px_-18px_rgba(9,33,25,0.22)] sm:p-6 ${
                          idx < 3
                            ? "lg:col-span-2"
                            : idx === 3
                              ? "md:col-span-1 lg:col-span-3"
                              : "md:col-span-2 lg:col-span-3"
                        }`}
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#092119] font-mono text-sm font-bold text-[#F7E7C4] ring-1 ring-[#A27A41]/40">
                              {s.step}
                            </span>
                            <span className="rounded-full border border-[#092119]/12 bg-white px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#1C4D3C]">
                              {s.badge}
                            </span>
                          </div>
                          <h4 className="font-serif text-[1.2rem] font-semibold leading-snug text-[#092119]">
                            {s.title}
                          </h4>
                          <p className="text-[13px] leading-relaxed text-[#092119]/68">
                            {s.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2 Live Demo Package Cards */}
                <div className="pt-2">
                  <GuestSystemCatalogDemos settings={settings} />
                </div>
              </div>
            )}

            {/* 3. 4 Produk Paling Laris (Wedding) & Portofolio (Website only — Guestbook does not need portfolio) */}
            {activeProduct.id !== "guestbook-dashboard" && (
            <div id="best-seller-grid" className="scroll-mt-28 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="micro-label text-accent">Best Seller</p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-midnight sm:text-3xl">
                    {activeProduct.id === "wedding-invitation"
                      ? "4 Template Paling Laris"
                      : `Portofolio ${activeProduct.label}`}
                  </h3>
                </div>
                {activeProduct.id === "wedding-invitation" && (
                  <Link
                    href="/catalog"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent hover:underline"
                  >
                    Lihat Semua Katalog <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {activeProduct.id === "wedding-invitation" &&
              top4BestSellers.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {top4BestSellers.map((item) => {
                    const img =
                      item.media.find((m) => m.type === "image")?.url ??
                      "/images/catalog-amerta-signature.jpg";
                    const effPrice = getEffectivePrice(item, referenceTime);
                    return (
                      <Link
                        key={item.id}
                        href={`/demo/${item.slug}`}
                        className="group overflow-hidden rounded-2xl border border-hairline bg-white shadow-xs transition duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-[0_14px_30px_-14px_rgba(28,77,60,0.22)]"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-alt">
                          <Image
                            src={img}
                            alt={item.nama}
                            fill
                            sizes="(max-width: 768px) 100vw, 25vw"
                            className="object-cover transition duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-4">
                          <h4 className="font-serif text-base font-semibold text-midnight line-clamp-1">
                            {item.nama}
                          </h4>
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-accent">
                              Rp{effPrice.toLocaleString("id-ID")}
                            </span>
                            <span className="rounded-full border border-hairline bg-paper-alt px-2.5 py-0.5 text-[11px] font-medium text-deep">
                              {item.jumlah_terjual}x Transaksi
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {(() => {
                    const dynamicList = portfolios
                      .filter((p) => p.category === activeProduct.id)
                      .slice(0, 6);
                    if (dynamicList.length > 0) {
                      return dynamicList.map((porto) => (
                        <div
                          key={porto.id}
                          className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-xs"
                        >
                          {porto.cover_url && (
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-paper-alt">
                              <Image
                                src={porto.cover_url}
                                alt={porto.title}
                                fill
                                unoptimized
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="object-cover object-top"
                              />
                            </div>
                          )}
                          <div className="p-4">
                            <h4 className="font-serif text-lg font-semibold text-midnight">
                              {porto.title}
                            </h4>
                            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                              {porto.description}
                            </p>
                            {porto.link_url && (
                              <a
                                href={porto.link_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                              >
                                Lihat Proyek <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      ));
                    }
                    return activeProduct.portfolio.map((porto) => (
                      <div
                        key={porto.title}
                        className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-xs"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-paper-alt">
                          <Image
                            src={porto.image}
                            alt={porto.title}
                            fill
                            unoptimized
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover object-top"
                          />
                        </div>
                        <div className="p-4">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                            {porto.clientType}
                          </p>
                          <h4 className="mt-1 font-serif text-lg font-semibold text-midnight">
                            {porto.title}
                          </h4>
                          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                            {porto.summary}
                          </p>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              )}
            </div>
            )}

            {/* 4. Full-Bleed Video Banner CTA (NO gradient fill — per-tab video & secondary CTA) */}
            <div className="space-y-6 pt-2">
              <p className="mx-auto max-w-2xl text-center text-sm leading-relaxed text-deep sm:text-base">
                Kami membantu pasangan &amp; brand menghadirkan undangan digital,
                buku tamu QR, dan website yang berkesan.
              </p>

              <div className="group relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-[26px] border border-hairline bg-deep px-6 py-14 text-center text-white sm:min-h-[380px] sm:px-12">
                <video
                  key={`cta-${activeProduct.id}-${activeVideoSrc}`}
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster={activeProduct.heroImage || posterSrc}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 [@media(hover:hover)]:group-hover:scale-105"
                >
                  <source src={activeVideoSrc} type="video/mp4" />
                </video>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#092119]/50"
                />

                <div className="relative z-10 flex max-w-3xl flex-col items-center">
                  <h3 className="font-sans text-3xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl">
                    Siap membuat {activeProduct.label} berikutnya?
                  </h3>

                  <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                    <motion.a
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { scale: 1.06, y: -2 }
                      }
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.96 }
                      }
                      href={activeWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-md transition duration-300 hover:border-accent hover:bg-accent"
                      aria-label={`Konsultasi ${activeProduct.label} via WhatsApp`}
                    >
                      <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    </motion.a>
                    <motion.div
                      whileHover={
                        prefersReducedMotion
                          ? undefined
                          : { scale: 1.03, y: -2 }
                      }
                    >
                      <Link
                        href={activeProduct.secondaryCtaHref}
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/35 bg-white/15 px-6 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition hover:border-accent hover:bg-accent"
                      >
                        {activeProduct.secondaryCtaLabel}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </motion.div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
