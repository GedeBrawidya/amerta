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
import { getEffectivePrice, isProductPromoActive } from "@/lib/catalog-logic";
import { parseVideoUrl } from "@/lib/media";
import type { PortfolioItem, Product, SiteSettings } from "@/lib/types";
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
  const { scrollToId } = useSmoothScroll();

  const [activeProductId, setActiveProductId] =
    useState<ProductCategoryId>("wedding-invitation");
  const [videoFailed, setVideoFailed] = useState(false);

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
            className="mx-auto mt-10 max-w-[1320px] space-y-12 px-4 sm:px-6 lg:mt-14 lg:space-y-16 lg:px-8"
          >
            {/* 1. Deskripsi Produk (menggantikan Table of Contents) */}
            <div className="rounded-3xl border border-hairline bg-white p-6 shadow-xs sm:p-10">
              <p className="micro-label text-accent">{activeProduct.microLabel}</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-midnight sm:text-4xl">
                {activeProduct.headline}
              </h2>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
                {activeProduct.portoDescription}
              </p>
            </div>

            {/* 2. Keunggulan + Start From Price & Floating Laptop/Phone Video Mockup */}
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div
                className={`space-y-6 lg:col-span-5 ${
                  activeProduct.id !== "wedding-invitation" ? "lg:order-2" : ""
                }`}
              >
                <div>
                  <p className="micro-label text-accent">Keunggulan &amp; Harga</p>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-midnight sm:text-3xl">
                    Dirancang untuk Pengalaman Terbaik
                  </h3>
                </div>

                <ul className="space-y-3">
                  {activeProduct.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm text-midnight/90"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Start From
                  </p>
                  {activeProduct.id === "wedding-invitation" && cheapestWedding ? (
                    <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                      <span className="font-serif text-3xl font-bold text-midnight">
                        Rp{getEffectivePrice(cheapestWedding, referenceTime).toLocaleString("id-ID")}
                      </span>
                      {isProductPromoActive(cheapestWedding, referenceTime) && (
                        <span className="text-sm text-ink-muted line-through">
                          Rp{cheapestWedding.harga.toLocaleString("id-ID")}
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 font-serif text-3xl font-bold text-midnight">
                      {activeProduct.priceRange}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs text-ink-muted">
                    {activeProduct.priceSummaryNote}
                  </p>
                </div>
              </div>

              {/* Floating Laptop + Phone Video Mockup */}
              <div
                className={`relative flex items-center justify-center py-6 lg:col-span-7 ${
                  activeProduct.id !== "wedding-invitation" ? "lg:order-1" : ""
                }`}
              >
                <div className="relative w-full max-w-[540px] rounded-2xl border border-slate-200/80 bg-midnight p-2.5 shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
                  <div className="mb-2 flex items-center gap-1.5 px-1">
                    <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                    <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                    <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-black">
                    <video
                      autoPlay
                      loop
                      muted
                      playsInline
                      poster={posterSrc}
                      className="h-full w-full object-cover"
                    >
                      <source src="/videos/hero-amerta.mp4" type="video/mp4" />
                    </video>
                  </div>
                </div>

                <div className="absolute -bottom-2 right-2 w-[130px] rounded-[24px] border-4 border-midnight bg-midnight p-1.5 shadow-[0_20px_50px_rgba(15,23,42,0.3)] sm:right-6 sm:w-[165px]">
                  <div className="relative aspect-[9/19] w-full overflow-hidden rounded-[18px] bg-black">
                    <video
                      autoPlay
                      loop
                      muted
                      playsInline
                      poster={posterSrc}
                      className="h-full w-full object-cover"
                    >
                      <source src="/videos/hero-amerta.mp4" type="video/mp4" />
                    </video>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. 4 Produk Paling Laris (dengan jumlah transaksi) */}
            <div className="space-y-6">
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
                        className="group overflow-hidden rounded-2xl border border-hairline bg-white shadow-xs transition hover:-translate-y-1 hover:shadow-md"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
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
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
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
                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                              <Image
                                src={porto.cover_url}
                                alt={porto.title}
                                fill
                                sizes="(max-width: 768px) 100vw, 33vw"
                                className="object-cover"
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
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                          <Image
                            src={porto.image}
                            alt={porto.title}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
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

            {/* 4. Bottom CTA */}
            <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-midnight px-6 py-10 text-center text-white sm:flex-row sm:px-10 sm:text-left">
              <div>
                <h3 className="font-serif text-2xl font-semibold sm:text-3xl">
                  Siap Membuat {activeProduct.label}?
                </h3>
                <p className="mt-2 max-w-xl text-sm text-white/75">
                  Konsultasikan kebutuhan acara Anda bersama tim Amerta dan dapatkan rekomendasi terbaik.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsapp_number,
                    `Halo Amerta, saya ingin konsultasi mengenai produk ${activeProduct.label}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-midnight transition hover:bg-white/90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Konsultasi WhatsApp
                </a>
                {activeProduct.id === "wedding-invitation" && (
                  <Link
                    href="/catalog"
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-transparent px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/10"
                  >
                    Buka Katalog
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
