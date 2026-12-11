"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight, MessageCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import { parseVideoUrl } from "@/lib/media";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, getGeneralWhatsAppUrl } from "@/lib/whatsapp";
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
  deliverables: string[];
  portfolio: PortfolioHighlight[];
}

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
    deliverables: [
      "Link personalisasi nama tamu tanpa batas",
      "Tema Clean, Luxury, Adat Jawa & Bali",
      "RSVP, ucapan tamu, & amplop digital",
      "Revisi mandiri lewat link khusus klien",
    ],
    portfolio: [
      {
        title: "Amerta Signature Editorial",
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
}

export function ProductShowcasePage({ settings }: ProductShowcasePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { scrollToId } = useSmoothScroll();

  const [activeProductId, setActiveProductId] =
    useState<ProductCategoryId>("wedding-invitation");
  const [videoFailed, setVideoFailed] = useState(false);

  const activeProduct =
    PRODUCT_CATEGORIES.find((p) => p.id === activeProductId) ??
    PRODUCT_CATEGORIES[0];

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
  const generalWaUrl = getGeneralWhatsAppUrl(settings);

  return (
    <div ref={rootRef} className="bg-paper text-midnight">
      {/* SECTION 1: FULL-BLEED HERO VIDEO WITH NOTCHED SHAPE & "SEE OUR PRODUCT" BUTTON */}
      <section
        data-header-theme="dark"
        aria-label="Video pengenalan produk Amerta"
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
              title="Amerta Product Showcase Video"
              allow="autoplay; fullscreen; picture-in-picture"
              className="pointer-events-none absolute inset-0 h-full w-full scale-[1.15] border-0 object-cover"
            />
          )
        ) : (
          <Image
            src={posterSrc}
            alt="Amerta Product Showcase"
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
        aria-label="Pilihan 3 produk utama Amerta"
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
              Unggulan Amerta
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

        {/* Editorial Brochure Spreads Layout (mirrors reference) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeProduct.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-12 max-w-[1440px] space-y-10 px-4 sm:px-6 lg:mt-14 lg:space-y-14 lg:px-8"
          >
            {/* SPREAD 1: Introduction & Table of Content */}
            <div className="grid grid-cols-1 overflow-hidden border border-hairline bg-white shadow-sm lg:grid-cols-2">
              {/* Left Page: Full-bleed Photo + Centered White Title Plaque & Quote Box */}
              <div className="relative flex min-h-[380px] flex-col items-center justify-center overflow-hidden bg-midnight/10 p-6 sm:min-h-[460px] sm:p-10 lg:shadow-[inset_-14px_0_28px_-18px_rgba(27,38,44,0.22)]">
                <Image
                  src={activeProduct.heroImage}
                  alt={activeProduct.headline}
                  fill
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-midnight/25"
                />

                <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-5">
                  <div className="w-full bg-white px-6 py-4 text-center shadow-sm">
                    <span className="font-display text-xl tracking-[0.14em] text-midnight uppercase sm:text-2xl">
                      {activeProduct.headline}
                    </span>
                  </div>

                  <div className="relative w-full border border-white/80 bg-white/92 p-5 text-center backdrop-blur-xs">
                    <span
                      aria-hidden="true"
                      className="absolute -right-1.5 -bottom-1.5 flex h-3 w-3 items-center justify-center text-xs leading-none text-midnight"
                    >
                      ✦
                    </span>
                    <p className="font-sans text-xs leading-relaxed text-midnight/85">
                      &ldquo;{activeProduct.quote}&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Page: Table of Content */}
              <div className="flex flex-col justify-between bg-white p-7 sm:p-11 lg:p-14 lg:shadow-[inset_14px_0_28px_-18px_rgba(27,38,44,0.12)]">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.24em] text-accent uppercase">
                    {activeProduct.microLabel}
                  </span>
                  <h3 className="mt-2 font-serif text-4xl leading-[1.08] font-normal text-midnight sm:text-[2.75rem]">
                    Table
                    <br />
                    of content
                  </h3>
                </div>

                <div className="mt-8 divide-y divide-hairline border-y border-hairline">
                  {[
                    {
                      num: "01",
                      title: "Konsep & Narasi",
                      desc: activeProduct.heroBadge,
                    },
                    {
                      num: "02",
                      title: "Elemen Desain",
                      desc: `${activeProduct.deliverables.length} fitur utama terkurasi`,
                    },
                    {
                      num: "03",
                      title: "Karya Terpilih",
                      desc: `${activeProduct.portfolio.length} sorotan portofolio`,
                    },
                    {
                      num: "04",
                      title: "Atelier Consultation",
                      desc: "Diskusi konsep & kustomisasi",
                    },
                  ].map((row) => (
                    <div
                      key={row.num}
                      className="grid grid-cols-[44px_1fr_1fr] items-baseline gap-3 py-3.5 text-xs sm:text-sm"
                    >
                      <span className="font-mono text-xs font-medium text-accent">
                        {row.num}
                      </span>
                      <span className="font-medium text-midnight">
                        {row.title}
                      </span>
                      <span className="text-right text-ink-muted">
                        {row.desc}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SPREAD 2: 01 Overview & Visual Story */}
            <div className="grid grid-cols-1 overflow-hidden border border-hairline bg-white shadow-sm lg:grid-cols-2">
              {/* Left Page: Oversized 01 + Vertical Label + Framed Photo + Accent Bar */}
              <div className="relative flex flex-col justify-between bg-white p-7 sm:p-10 lg:p-12 lg:shadow-[inset_-14px_0_28px_-18px_rgba(27,38,44,0.12)]">
                <div className="flex items-start gap-5">
                  <div className="flex flex-col items-center">
                    <span className="font-display text-6xl leading-none font-normal text-midnight sm:text-7xl">
                      01
                    </span>
                    <span className="mt-4 font-serif text-lg tracking-wide text-midnight [writing-mode:vertical-rl]">
                      {activeProduct.label}
                    </span>
                  </div>

                  <div className="flex-1">
                    <div className="mb-3 h-3 w-full bg-deep" />
                    <div className="relative aspect-[4/4.5] w-full overflow-hidden bg-midnight/10">
                      <Image
                        src={activeProduct.portfolio[0].image}
                        alt={activeProduct.portfolio[0].title}
                        fill
                        sizes="(max-width: 1024px) 80vw, 24vw"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-hairline pt-4 text-right">
                  <span className="font-mono text-[10px] tracking-[0.2em] text-accent uppercase">
                    {activeProduct.portfolio[0].clientType}
                  </span>
                  <p className="mt-1 font-serif text-lg text-midnight">
                    {activeProduct.portfolio[0].title}
                  </p>
                </div>
              </div>

              {/* Right Page: Tall Photo + Deep Caption Strip + Editorial Copy + Swatches */}
              <div className="grid grid-cols-1 gap-6 bg-paper-alt/45 p-7 sm:grid-cols-[1.05fr_0.95fr] sm:p-10 lg:p-12 lg:shadow-[inset_14px_0_28px_-18px_rgba(27,38,44,0.12)]">
                <div className="relative flex min-h-[280px] flex-col justify-end overflow-hidden bg-midnight/10 sm:min-h-[380px]">
                  <Image
                    src={
                      activeProduct.portfolio[1]?.image ||
                      activeProduct.heroImage
                    }
                    alt={
                      activeProduct.portfolio[1]?.title ||
                      activeProduct.headline
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 24vw"
                    className="object-cover"
                  />
                  <div className="relative z-10 m-3 bg-deep px-4 py-3 text-white">
                    <span className="font-mono text-[10px] tracking-[0.18em] text-ice uppercase">
                      FEATURED EDITION
                    </span>
                    <p className="mt-0.5 font-serif text-base">
                      {activeProduct.portfolio[1]?.title ||
                        activeProduct.headline}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.22em] text-accent uppercase">
                      PRODUCT OVERVIEW
                    </span>
                    <p className="mt-3 text-xs leading-relaxed text-midnight/85 sm:text-sm">
                      {activeProduct.portoDescription}
                    </p>
                  </div>

                  {/* Palette Swatches */}
                  <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
                    <span className="font-mono text-[10px] tracking-[0.18em] text-ink-muted uppercase">
                      AMERTA PALETTE
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 bg-midnight" />
                      <span className="h-3.5 w-3.5 bg-deep" />
                      <span className="h-3.5 w-3.5 bg-accent" />
                      <span className="h-3.5 w-3.5 bg-ice" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SPREAD 3: 02 Elemen Desain & Deliverables */}
            <div className="grid grid-cols-1 overflow-hidden border border-hairline bg-white shadow-sm lg:grid-cols-2">
              {/* Left Page: Deep Navy Editorial Spread with 02 & Framed Visual */}
              <div className="grid grid-cols-1 gap-6 bg-deep p-7 text-white sm:grid-cols-[0.9fr_1.1fr] sm:p-10 lg:p-12 lg:shadow-[inset_-14px_0_28px_-18px_rgba(0,0,0,0.35)]">
                <div className="relative min-h-[240px] overflow-hidden border border-white/20 bg-midnight/30 sm:min-h-[360px]">
                  <Image
                    src={
                      activeProduct.portfolio[2]?.image ||
                      activeProduct.heroImage
                    }
                    alt={
                      activeProduct.portfolio[2]?.title ||
                      activeProduct.headline
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 22vw"
                    className="object-cover"
                  />
                </div>

                <div className="flex flex-col justify-between">
                  <div>
                    <span className="font-display text-6xl leading-none font-normal text-white sm:text-7xl">
                      02
                    </span>
                    <h4 className="mt-2 font-serif text-3xl font-normal text-ice">
                      Elemen
                      <br />
                      Utama
                    </h4>
                  </div>

                  <div className="mt-6 border border-white/20 bg-white/10 p-4 backdrop-blur-xs">
                    <span className="font-mono text-[10px] tracking-[0.2em] text-ice uppercase">
                      {activeProduct.heroBadge}
                    </span>
                    <p className="mt-2 text-xs leading-relaxed text-white/85">
                      Dirancang agar setiap tamu merasakan detail estetika dan
                      kemudahan akses di perangkat apa pun.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Page: Numbered Circled Deliverables List */}
              <div className="flex flex-col justify-between bg-white p-7 sm:p-10 lg:p-12 lg:shadow-[inset_14px_0_28px_-18px_rgba(27,38,44,0.12)]">
                <div className="relative mb-6 h-36 w-full overflow-hidden bg-midnight/10 sm:h-44">
                  <Image
                    src={
                      activeProduct.portfolio[3]?.image ||
                      activeProduct.heroImage
                    }
                    alt={
                      activeProduct.portfolio[3]?.title ||
                      activeProduct.headline
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover"
                  />
                </div>

                <div className="divide-y divide-hairline border-y border-hairline">
                  {activeProduct.deliverables.map((item, idx) => (
                    <div
                      key={item}
                      className="flex items-center gap-4 py-3.5 text-xs sm:text-sm"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-deep/35 font-mono text-[11px] font-medium text-deep">
                        0{idx + 1}
                      </span>
                      <span className="text-midnight">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SPREAD 4: 03 Karya Terpilih & Konsultasi Atelier */}
            <div className="grid grid-cols-1 overflow-hidden border border-hairline bg-white shadow-sm lg:grid-cols-2">
              {/* Left Page: 03 + Alternating Dark/Light Portfolio Strips */}
              <div className="flex flex-col justify-between bg-white p-7 sm:p-10 lg:p-12 lg:shadow-[inset_-14px_0_28px_-18px_rgba(27,38,44,0.12)]">
                <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-hairline pb-4">
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-5xl leading-none font-normal text-midnight sm:text-6xl">
                      03
                    </span>
                    <h4 className="font-serif text-2xl font-normal text-midnight sm:text-3xl">
                      Karya Terpilih
                    </h4>
                  </div>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-accent uppercase">
                    CASEBOOK
                  </span>
                </div>

                <div className="space-y-3.5">
                  {activeProduct.portfolio.slice(0, 3).map((porto, idx) => {
                    const isDarkStrip = idx === 1;
                    return (
                      <div
                        key={`${activeProduct.id}-strip-${porto.title}`}
                        className={`grid grid-cols-[1fr_92px] items-stretch overflow-hidden border sm:grid-cols-[1fr_116px] ${
                          isDarkStrip
                            ? "border-midnight bg-midnight text-white"
                            : "border-hairline bg-paper-alt/65 text-midnight"
                        }`}
                      >
                        <div className="flex flex-col justify-center p-4">
                          <span
                            className={`font-mono text-[10px] tracking-[0.16em] uppercase ${
                              isDarkStrip ? "text-ice" : "text-accent"
                            }`}
                          >
                            {porto.clientType}
                          </span>
                          <h5 className="mt-1 font-serif text-lg font-normal">
                            {porto.title}
                          </h5>
                          <p
                            className={`mt-1 line-clamp-2 text-xs leading-relaxed ${
                              isDarkStrip ? "text-white/80" : "text-ink-muted"
                            }`}
                          >
                            {porto.summary}
                          </p>
                        </div>

                        <div className="relative min-h-[96px] bg-midnight/15">
                          <Image
                            src={porto.image}
                            alt={porto.title}
                            fill
                            sizes="120px"
                            className="object-cover"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Page: Deep Showcase Frame + Overlapping Swatches + Consultation CTA */}
              <div className="flex flex-col justify-between bg-midnight p-7 text-white sm:p-10 lg:p-12 lg:shadow-[inset_14px_0_28px_-18px_rgba(0,0,0,0.4)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[10px] tracking-[0.24em] text-ice uppercase">
                      04 · ATELIER CONSULTATION
                    </span>
                    <h4 className="mt-2 font-serif text-3xl font-normal text-white">
                      {activeProduct.label}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="h-3.5 w-3.5 rounded-full bg-ice" />
                    <span className="h-3.5 w-3.5 rounded-full bg-accent" />
                    <span className="h-3.5 w-3.5 rounded-full border border-white/50" />
                  </div>
                </div>

                <div className="relative my-7 border border-white/20 p-3">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-deep/40">
                    <Image
                      src={
                        activeProduct.portfolio[4]?.image ||
                        activeProduct.heroImage
                      }
                      alt={
                        activeProduct.portfolio[4]?.title ||
                        activeProduct.headline
                      }
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div className="border-t border-white/15 pt-5">
                  <p className="text-xs leading-relaxed text-white/80 sm:text-sm">
                    Konsultasikan konsep {activeProduct.label} Anda bersama tim
                    Amerta untuk mendapatkan rekomendasi desain dan fitur terbaik.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <a
                      href={
                        activeProduct.id === "wedding-invitation"
                          ? buildWhatsAppUrl(
                              settings.whatsapp_number,
                              `Halo Amerta, aku tertarik konsultasi produk *${activeProduct.label}*. Boleh info detailnya?`
                            )
                          : generalWaUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold tracking-wider text-midnight uppercase transition-colors hover:bg-ice"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Konsultasi WhatsApp
                    </a>

                    {activeProduct.id === "wedding-invitation" && (
                      <Link
                        href="/catalog"
                        className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-transparent px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-white/10"
                      >
                        Buka Katalog
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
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
