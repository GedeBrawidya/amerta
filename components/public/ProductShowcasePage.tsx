"use client";

import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import { getEffectivePrice } from "@/lib/catalog-logic";
import { INVITATION_PACKAGE_PRESETS } from "@/lib/packages-data";
import {
  getTemplatePreviewImage,
  hasTemplatePreview,
  isMissingProductImage,
} from "@/lib/template-previews";
import type { PortfolioItem, Product, SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { ElveLogoPlaceholder } from "./ElveLogoPlaceholder";

type ProductCategoryId =
  | "wedding-invitation"
  | "guestbook-dashboard"
  | "website";

interface PortfolioHighlight {
  title: string;
  clientType: string;
  summary: string;
  metrics: string[];
  image: string;
}

interface SpecRow {
  label: string;
  value: string;
}

interface ShowcaseCardItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  href?: string;
  external?: boolean;
  missing?: boolean;
}

interface ProductCategoryConfig {
  id: ProductCategoryId;
  indexLabel: string;
  label: string;
  headlineTop: string;
  headlineAccent: string;
  description: string;
  priceDisplay: string;
  priceSuffix: string;
  heroImage: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  waMessage: string;
  specs: SpecRow[];
  portfolio: PortfolioHighlight[];
}

const EASE_EXPO_OUT = [0.16, 1, 0.3, 1] as const;

function mapScrollToSteppedSlide(
  p: number,
  morphEnd: number,
  slideEnd: number,
  maxIndex: number
): number {
  if (p <= morphEnd || maxIndex <= 0) return 0;
  if (p >= slideEnd) return maxIndex;

  const u = (p - morphEnd) / (slideEnd - morphEnd);
  const scaled = u * maxIndex;
  const seg = Math.floor(scaled);
  const local = scaled - seg;

  // Pause cleanly in the center of each slide before gliding to the next
  const holdStart = 0.24;
  const holdEnd = 0.84;
  if (local <= holdStart) return seg;
  if (local >= holdEnd) return seg + 1;

  const t = (local - holdStart) / (holdEnd - holdStart);
  const eased = t * t * t * (t * (t * 6 - 15) + 10);
  return seg + eased;
}

const PRODUCT_CATEGORIES: ProductCategoryConfig[] = [
  {
    id: "wedding-invitation",
    indexLabel: "01",
    label: "Wedding Invitation",
    headlineTop: "Undangan yang",
    headlineAccent: "berkesan.",
    description:
      "Tipografi editorial, musik latar, galeri ringan, dan RSVP personal untuk setiap tamu yang Anda undang.",
    priceDisplay: "Rp69.000",
    priceSuffix: "mulai dari",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880124/01-invitation-meja-taman-golden-hour.jpg",
    primaryCtaLabel: "Pesan Undangan",
    secondaryCtaLabel: "Buka Katalog",
    secondaryCtaHref: "/catalog",
    waMessage:
      "Halo Tim Elve, saya tertarik dengan layanan *Wedding Invitation Digital*. Mohon informasi pilihan paket dan katalog desainnya. Terima kasih.",
    specs: [
      { label: "Pilihan Gaya", value: "Clean, Adat & Custom" },
      { label: "Masa Aktif", value: "4 – 12 Bulan" },
      { label: "Link Tamu", value: "Tanpa Batas" },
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
    indexLabel: "02",
    label: "GuestBook Dashboard",
    headlineTop: "Buku tamu",
    headlineAccent: "real-time.",
    description:
      "Check-in QR cepat lewat kamera HP, pantauan tamu VIP & nomor meja, serta layar sapaan TV tanpa antrean.",
    priceDisplay: "Rp250.000",
    priceSuffix: "per acara",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/03-guestbook-meja-tablet-anggrek-bali.jpg",
    primaryCtaLabel: "Konsultasi Sistem",
    secondaryCtaLabel: "Coba Live Demo",
    secondaryCtaHref: "/demo/dashboard-tamu-pro",
    waMessage:
      "Halo Tim Elve, saya tertarik dengan sistem *GuestBook Dashboard & QR Check-In* (mulai *Rp250.000*). Boleh berkonsultasi mengenai paket yang sesuai untuk acara kami? Terima kasih.",
    specs: [
      { label: "Check-In", value: "QR Kamera HP" },
      { label: "Kapasitas", value: "300 – Unlimited" },
      { label: "Output", value: "Layar TV & Excel" },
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
    indexLabel: "03",
    label: "Website",
    headlineTop: "Website yang",
    headlineAccent: "berkarakter.",
    description:
      "Landing page, katalog produk, company profile, hingga web app custom berbasis Next.js yang cepat dan siap SEO.",
    priceDisplay: "Rp850.000",
    priceSuffix: "mulai dari",
    heroImage:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796880125/08-guestbook-meja-marmer-tablet-akrilik.jpg",
    primaryCtaLabel: "Konsultasi Proyek",
    secondaryCtaLabel: "Lihat Portofolio",
    secondaryCtaHref: "#explore",
    waMessage:
      "Halo Tim Elve, saya tertarik dengan layanan pembuatan *Website & Company Profile* (mulai *Rp850.000*). Boleh berkonsultasi mengenai kebutuhan proyek kami? Terima kasih.",
    specs: [
      { label: "Teknologi", value: "Next.js & SEO Ready" },
      { label: "Cakupan", value: "Landing – Web App" },
      { label: "Dukungan", value: "Panel Admin & Deploy" },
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

interface CarouselSlideCardProps {
  item: ShowcaseCardItem;
  index: number;
  isActive: boolean;
  slideFloat: MotionValue<number>;
  cardWidth: number;
  cardHeight: number;
  onSelect: () => void;
}

const CarouselSlideCard = memo(function CarouselSlideCard({
  item,
  index,
  isActive,
  slideFloat,
  cardWidth,
  cardHeight,
  onSelect,
}: CarouselSlideCardProps) {
  // Pure GPU compositor transforms (no per-frame CSS filter recalc)
  const scale = useTransform(slideFloat, (v) => {
    const dist = Math.min(1.5, Math.abs(v - index));
    return 1 - dist * 0.055;
  });
  const opacity = useTransform(slideFloat, (v) => {
    const dist = Math.min(1.5, Math.abs(v - index));
    return Math.max(0.45, 1 - dist * 0.36);
  });

  return (
    <motion.div
      style={{
        width: cardWidth,
        height: cardHeight,
        scale,
        opacity,
      }}
      onClick={onSelect}
      className="group relative shrink-0 transform-gpu cursor-pointer overflow-hidden rounded-[26px] bg-[#161311] shadow-[0_28px_70px_-20px_rgba(0,0,0,0.75)] will-change-transform"
    >
      {item.missing || !item.image ? (
        <ElveLogoPlaceholder variant="dark" label="Preview segera hadir" />
      ) : (
        <Image
          src={item.image}
          alt={item.title}
          fill
          sizes="56vw"
          className={`object-cover object-center transition-[filter,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isActive
              ? "scale-100 blur-0 group-hover:scale-[1.03]"
              : "scale-[1.04] blur-[4px]"
          }`}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-55 transition-opacity duration-300 group-hover:opacity-20" />
    </motion.div>
  );
});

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
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLElement | null>(null);
  const mobileRailRef = useRef<HTMLDivElement | null>(null);
  const dragStartXRef = useRef<number | null>(null);

  const [activeProductId, setActiveProductId] =
    useState<ProductCategoryId>("wedding-invitation");
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [heroInteractive, setHeroInteractive] = useState(true);
  const [galleryInteractive, setGalleryInteractive] = useState(false);
  const [isTrackActive, setIsTrackActive] = useState(false);
  const [vp, setVp] = useState({ width: 1440, height: 900 });

  useEffect(() => {
    const update = () => {
      setVp({ width: window.innerWidth, height: window.innerHeight });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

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

  const isMobile = vp.width < 768;
  // Lock card aspect ratio to the viewport so GPU-only hero scale() lands PIXEL-EXACTLY on Card 0 (zero ghost/jump, zero clip-path!)
  const cardWidth = Math.round(Math.min(vp.width * 0.56, 820));
  const cardHeight = Math.round(
    vp.width > 0 ? cardWidth * (vp.height / vp.width) : Math.min(vp.height * 0.6, 560)
  );
  const cardGap = 28;
  const stepPx = cardWidth + cardGap;

  const targetInsetX = Math.max(0, (vp.width - cardWidth) / 2);

  // Exact uniform scale & pre-scaled border radius matching rounded-[26px]
  const heroTargetScale = vp.width > 0 ? cardWidth / vp.width : 0.56;
  const heroTargetRadius = Math.round(26 / Math.max(0.2, heroTargetScale));

  const activeProduct =
    PRODUCT_CATEGORIES.find((p) => p.id === activeProductId) ??
    PRODUCT_CATEGORIES[0];

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === "published"),
    [products]
  );

  const cheapestWeddingPrice = useMemo(() => {
    const presetMin = Math.min(...INVITATION_PACKAGE_PRESETS.map((p) => p.price));
    const publishedMin =
      publishedProducts.length > 0
        ? Math.min(
            ...publishedProducts.map((p) => getEffectivePrice(p, referenceTime))
          )
        : presetMin;
    const min = Math.min(presetMin, publishedMin);
    return `Rp${min.toLocaleString("id-ID")}`;
  }, [publishedProducts, referenceTime]);

  const activePriceDisplay =
    activeProduct.id === "wedding-invitation"
      ? cheapestWeddingPrice
      : activeProduct.priceDisplay;

  const activeWaMessage =
    activeProduct.id === "wedding-invitation"
      ? `Halo Tim Elve, saya tertarik dengan layanan *Wedding Invitation Digital* (mulai *${activePriceDisplay}*). Mohon informasi pilihan paket dan katalog desainnya. Terima kasih.`
      : activeProduct.waMessage;

  const activeWaHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    activeWaMessage
  );

  const dynamicPortfolios = useMemo(
    () => portfolios.filter((p) => p.category === activeProduct.id),
    [portfolios, activeProduct.id]
  );

  const topWeddingTemplates = useMemo(() => {
    if (activeProduct.id !== "wedding-invitation") return [];
    return [...publishedProducts]
      .sort((a, b) => {
        if (a.override_best_seller !== b.override_best_seller) {
          return a.override_best_seller ? -1 : 1;
        }
        return b.jumlah_terjual - a.jumlah_terjual;
      })
      .slice(0, 6);
  }, [activeProduct.id, publishedProducts]);

  // Unified gallery list: Index 0 is ALWAYS the exact active Hero image
  const galleryItems = useMemo<ShowcaseCardItem[]>(() => {
    const heroCard: ShowcaseCardItem = {
      id: `hero-${activeProduct.id}`,
      title: activeProduct.label,
      subtitle: `${activePriceDisplay} · ${activeProduct.priceSuffix}`,
      image: activeProduct.heroImage,
      href: activeProduct.secondaryCtaHref.startsWith("#")
        ? undefined
        : activeProduct.secondaryCtaHref,
    };

    const extras: ShowcaseCardItem[] =
      dynamicPortfolios.length > 0
        ? dynamicPortfolios.map((porto) => ({
            id: `dyn-${porto.id}`,
            title: porto.title,
            subtitle: porto.category.replace("-", " "),
            image: porto.cover_url || "",
            href: porto.link_url || undefined,
            external: Boolean(porto.link_url),
            missing: !porto.cover_url,
          }))
        : activeProduct.id === "wedding-invitation" &&
            topWeddingTemplates.length > 0
          ? topWeddingTemplates.map((item) => {
              const rawFallback =
                item.media.find((m) => m.type === "image")?.url ?? "";
              const hasAuto = hasTemplatePreview(item.slug);
              const img = getTemplatePreviewImage(
                item.slug,
                "desktop",
                rawFallback
              );
              const effPrice = getEffectivePrice(item, referenceTime);
              return {
                id: `tpl-${item.id}`,
                title: item.nama,
                subtitle: `Rp${effPrice.toLocaleString("id-ID")} · ${item.jumlah_terjual}x dipilih`,
                image: img,
                href: `/demo/${item.slug}`,
                missing: !hasAuto && isMissingProductImage(img),
              };
            })
          : activeProduct.portfolio.map((porto, idx) => ({
              id: `static-${activeProduct.id}-${idx}`,
              title: porto.title,
              subtitle: porto.clientType,
              image: porto.image,
            }));

    return [heroCard, ...extras];
  }, [
    activeProduct,
    activePriceDisplay,
    dynamicPortfolios,
    topWeddingTemplates,
    referenceTime,
  ]);

  const totalSlides = galleryItems.length;
  const maxSlideIndex = Math.max(0, totalSlides - 1);

  // Desktop scroll budget (snappier & lighter)
  const MORPH_END = 0.22;
  const SLIDE_END = 0.94;
  const stageHeightVh =
    isMobile || prefersReducedMotion
      ? undefined
      : 100 + 56 + Math.max(1, maxSlideIndex) * 56;

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  // Crisp & light spring for hero fade/scale
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 30,
    mass: 0.35,
    restDelta: 0.001,
  });

  // 1) Hero UI fade out quickly
  const heroUiOpacity = useTransform(smoothProgress, [0, 0.09], [1, 0]);
  const heroUiY = useTransform(smoothProgress, [0, 0.1], [0, -20]);
  const heroOverlayOpacity = useTransform(smoothProgress, [0.02, 0.16], [1, 0]);

  // 2) GPU-only hero scale down -> lands pixel-exact on Card 0 at MORPH_END (no overlap/ghost!)
  const heroLayerScale = useTransform(
    smoothProgress,
    [0.03, MORPH_END],
    [1, heroTargetScale]
  );
  const heroLayerRadius = useTransform(
    smoothProgress,
    [0.03, MORPH_END],
    [0, heroTargetRadius]
  );

  // 3) Side cards & backdrop fade in once hero approaches card size
  const trackOpacity = useTransform(
    smoothProgress,
    [MORPH_END * 0.62, MORPH_END * 0.96],
    [0, 1]
  );

  // 4) Stepped dwell-and-glide target -> air-cushion spring
  const rawSlideTarget = useTransform(scrollYProgress, (p) =>
    mapScrollToSteppedSlide(p, MORPH_END, SLIDE_END, maxSlideIndex)
  );
  const slideFloat = useSpring(rawSlideTarget, {
    stiffness: 120,
    damping: 26,
    mass: 0.42,
    restDelta: 0.001,
  });

  const trackX = useTransform(slideFloat, (sf) => -sf * stepPx);

  // 5) Caption & Controls reveal
  const captionOpacity = useTransform(
    smoothProgress,
    [MORPH_END * 0.82, MORPH_END + 0.05],
    [0, 1]
  );
  const captionY = useTransform(
    smoothProgress,
    [MORPH_END * 0.82, MORPH_END + 0.05],
    [12, 0]
  );

  const progressBarScaleX = useTransform(slideFloat, (v) =>
    maxSlideIndex > 0 ? Math.max(0.08, v / maxSlideIndex) : 1
  );

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (isMobile) return;
    const nextHeroInt = latest < 0.1;
    setHeroInteractive((prev) => (prev === nextHeroInt ? prev : nextHeroInt));

    const nextTrackActive = latest >= MORPH_END - 0.004;
    setIsTrackActive((prev) =>
      prev === nextTrackActive ? prev : nextTrackActive
    );

    const nextGalleryInt = latest >= MORPH_END * 0.88;
    setGalleryInteractive((prev) =>
      prev === nextGalleryInt ? prev : nextGalleryInt
    );

    if (maxSlideIndex > 0) {
      const idx = Math.round(
        mapScrollToSteppedSlide(latest, MORPH_END, SLIDE_END, maxSlideIndex)
      );
      setActiveSlideIndex((prev) => (prev === idx ? prev : idx));
    }
  });

  const scrollToSlide = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(maxSlideIndex, targetIndex));
    if (isMobile) {
      setActiveSlideIndex(clamped);
      const rail = mobileRailRef.current;
      const child = rail?.children[clamped] as HTMLElement | undefined;
      child?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
      return;
    }

    const el = stageRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.offsetHeight - window.innerHeight);
    const ratio =
      maxSlideIndex > 0
        ? clamped === 0
          ? MORPH_END + (0.12 / maxSlideIndex) * (SLIDE_END - MORPH_END)
          : clamped >= maxSlideIndex
            ? SLIDE_END
            : MORPH_END +
              ((clamped + 0.1) / maxSlideIndex) * (SLIDE_END - MORPH_END)
        : MORPH_END;
    window.scrollTo({
      top: el.offsetTop + maxScroll * ratio,
      behavior: "smooth",
    });
  };

  const handleSelectProduct = (id: ProductCategoryId) => {
    setActiveProductId(id);
    setActiveSlideIndex(0);
    if (mobileRailRef.current) {
      mobileRailRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
    trackAmertaEvent("catalog_filter", { product: id });
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", id);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!galleryInteractive || isMobile) return;
    dragStartXRef.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!galleryInteractive || isMobile || dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    if (Math.abs(dx) > 44) {
      scrollToSlide(activeSlideIndex + (dx < 0 ? 1 : -1));
    }
  };

  const onMobileRailScroll = () => {
    const rail = mobileRailRef.current;
    if (!rail || rail.children.length === 0) return;
    const center = rail.scrollLeft + rail.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < rail.children.length; i += 1) {
      const child = rail.children[i] as HTMLElement;
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setActiveSlideIndex((prev) => (prev === bestIdx ? prev : bestIdx));
  };

  const activeItem = galleryItems[activeSlideIndex] ?? galleryItems[0];

  const heroContent = (
    <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-5 pt-28 pb-8 sm:px-8 sm:pt-32 sm:pb-12 lg:px-12 lg:pt-36 lg:pb-14">
      {/* Upper / Left Editorial Headline */}
      <div className="max-w-3xl pt-2 lg:pt-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={`copy-${activeProduct.id}`}
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.42, ease: EASE_EXPO_OUT }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#e8dfd1]/80">
              {activeProduct.label}
            </p>
            <h1 className="mt-3 font-sans text-[clamp(2.5rem,5.8vw,5.4rem)] font-light leading-[0.98] tracking-[-0.035em] text-white">
              <span className="block md:whitespace-nowrap">
                {activeProduct.headlineTop}
              </span>
              <span className="block font-semibold md:whitespace-nowrap">
                {activeProduct.headlineAccent}
              </span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80 sm:text-[15px]">
              {activeProduct.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Row: 3 Product Switcher Buttons + Glass Summary Card */}
      <div className="mt-10 flex flex-col gap-6 lg:mt-auto lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          {!prefersReducedMotion && !isMobile && (
            <button
              type="button"
              onClick={() => scrollToSlide(1)}
              className="hidden w-fit cursor-pointer items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/65 transition hover:text-white lg:inline-flex"
            >
              <span>Scroll to explore</span>
              <ArrowDown className="h-3 w-3 animate-bounce" aria-hidden="true" />
            </button>
          )}

          <div
            role="tablist"
            aria-label="Pilih produk Elve"
            className="grid w-full grid-cols-2 gap-2 sm:gap-2.5 lg:flex lg:w-auto lg:flex-wrap lg:items-center"
          >
            {PRODUCT_CATEGORIES.map((product, idx) => {
              const isActive = product.id === activeProductId;
              return (
                <button
                  key={product.id}
                  id={`product-tab-${product.id}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`product-panel-${product.id}`}
                  type="button"
                  onClick={() => handleSelectProduct(product.id)}
                  className={`relative flex cursor-pointer items-center justify-center rounded-full px-3.5 py-2.5 text-center text-xs font-medium tracking-wide transition-colors duration-200 sm:px-5 sm:py-3 sm:text-[13px] ${
                    idx === 0 ? "col-span-2 lg:col-span-1" : ""
                  } ${
                    isActive
                      ? "text-[#171310]"
                      : "border border-white/25 bg-black/25 text-white/85 backdrop-blur-md hover:border-white/50 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="product-hero-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-[#f0e9dc] shadow-md"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1.5 sm:gap-2">
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? "text-[#171310]/60" : "text-white/55"
                      }`}
                    >
                      {product.indexLabel}
                    </span>
                    <span className="whitespace-nowrap">{product.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`card-${activeProduct.id}`}
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.38, ease: EASE_EXPO_OUT }}
            className="w-full rounded-[26px] border border-white/20 bg-black/35 p-6 text-white shadow-[0_24px_60px_-16px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:max-w-[440px] sm:p-8 lg:w-[440px]"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/60">
              Ringkasan produk
            </p>
            <h2 className="mt-1.5 font-sans text-2xl font-medium tracking-tight text-white sm:text-[1.7rem]">
              {activeProduct.label}
            </h2>

            <div className="mt-6 divide-y divide-white/15 border-y border-white/15 text-sm">
              {activeProduct.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <span className="text-white/65">{spec.label}</span>
                  <span className="text-right font-medium text-white">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-baseline gap-2.5 tabular-nums">
              <span className="font-sans text-4xl font-light tracking-tight text-white sm:text-[2.6rem]">
                {activePriceDisplay}
              </span>
              <span className="text-sm text-white/65">
                {activeProduct.priceSuffix}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <a
                href={activeWaHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackAmertaEvent("cta_whatsapp", {
                    source: "product_hero_card",
                    product: activeProduct.id,
                  })
                }
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f0e9dc] px-6 text-[13px] font-semibold text-[#171310] transition hover:bg-white"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{activeProduct.primaryCtaLabel}</span>
              </a>

              {activeProduct.secondaryCtaHref.startsWith("#") ? (
                <button
                  type="button"
                  onClick={() => scrollToSlide(1)}
                  className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs font-medium text-white/80 transition hover:text-white"
                >
                  <span>{activeProduct.secondaryCtaLabel}</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={activeProduct.secondaryCtaHref}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full text-xs font-medium text-white/80 transition hover:text-white"
                >
                  <span>{activeProduct.secondaryCtaLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );

  // MOBILE: Pure native momentum scroll (zero scroll-hijack, zero stutter!)
  if (isMobile) {
    return (
      <div className="bg-[#0a0a0a] text-white">
        <section
          id={`product-panel-${activeProduct.id}`}
          role="tabpanel"
          aria-labelledby={`product-tab-${activeProduct.id}`}
          data-header-theme="dark"
          className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-[#161311]"
        >
          <Image
            src={activeProduct.heroImage}
            alt={activeProduct.label}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-[#0a0a0a]"
          />
          <div className="relative z-10 flex-1">{heroContent}</div>
        </section>

        {/* Native Touch Horizontal Snap Carousel */}
        <section
          data-header-theme="dark"
          className="relative -mt-px overflow-hidden bg-[#0a0a0a] pt-8 pb-14"
        >
          {/* Lightweight ambient blurred background matching active mobile slide */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          >
            <AnimatePresence mode="sync">
              {activeItem?.image && !activeItem.missing ? (
                <motion.div
                  key={`mobile-ambient-${activeItem.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: EASE_EXPO_OUT }}
                  className="absolute -inset-6 will-change-[opacity]"
                >
                  <Image
                    src={activeItem.image}
                    alt=""
                    fill
                    sizes="25vw"
                    quality={30}
                    className="scale-105 object-cover object-center blur-[16px] saturate-115"
                  />
                </motion.div>
              ) : null}
            </AnimatePresence>
            <div className="absolute inset-0 bg-black/52" />
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0a0a0a] via-[#0a0a0a]/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
          </div>

          <div className="relative z-10 mb-5 flex items-center justify-between px-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">
                Portofolio
              </p>
              <h2 className="mt-1 font-sans text-xl font-medium text-white">
                {activeProduct.label}
              </h2>
            </div>
            <span className="font-mono text-[11px] tracking-[0.14em] text-white/60 tabular-nums">
              {String(activeSlideIndex + 1).padStart(2, "0")} /{" "}
              {String(totalSlides).padStart(2, "0")}
            </span>
          </div>

          <div
            ref={mobileRailRef}
            onScroll={onMobileRailScroll}
            className="relative z-10 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {galleryItems.map((item, idx) => {
              const isCardActive = idx === activeSlideIndex;
              const cardInner = (
                <>
                  <div
                    className={`relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#161311] transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isCardActive
                        ? "scale-100 opacity-100"
                        : "scale-[0.95] opacity-65"
                    }`}
                  >
                    {item.missing || !item.image ? (
                      <ElveLogoPlaceholder
                        variant="dark"
                        label="Preview segera hadir"
                      />
                    ) : (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="84vw"
                        className={`object-cover object-center transition-[filter,transform] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isCardActive
                            ? "scale-100 blur-0"
                            : "scale-[1.04] blur-[4px]"
                        }`}
                      />
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
                        {item.subtitle}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-medium text-white">
                        {item.title}
                      </h3>
                    </div>
                    {item.href && (
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-white/65"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </>
              );

              return (
                <div key={item.id} className="w-[82vw] shrink-0 snap-center">
                  {item.href ? (
                    item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        {cardInner}
                      </a>
                    ) : (
                      <Link href={item.href} className="block">
                        {cardInner}
                      </Link>
                    )
                  ) : (
                    cardInner
                  )}
                </div>
              );
            })}
          </div>

          <div className="relative z-10 mt-5 flex justify-center">
            {activeProduct.id === "wedding-invitation" && (
              <Link
                href="/catalog"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-medium text-white/90"
              >
                <span>Lihat Katalog</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {activeProduct.id === "guestbook-dashboard" && (
              <Link
                href="/demo/dashboard-tamu-pro"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-medium text-white/90"
              >
                <span>Coba Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {activeProduct.id === "website" && (
              <a
                href={activeWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 text-xs font-medium text-white/90"
              >
                <span>Konsultasi Website</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </section>
      </div>
    );
  }

  // DESKTOP: Lightweight GPU-composited Hero -> Stepped Dwell Slider
  return (
    <div className="bg-[#0a0a0a] text-white">
      <section
        ref={stageRef}
        id={`product-panel-${activeProduct.id}`}
        role="tabpanel"
        aria-labelledby={`product-tab-${activeProduct.id}`}
        data-header-theme="dark"
        style={{ height: stageHeightVh ? `${stageHeightVh}vh` : undefined }}
        className="relative w-full bg-[#0a0a0a] text-white"
      >
        <div
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          className={`${
            prefersReducedMotion
              ? "relative min-h-[100dvh]"
              : "sticky top-0 h-[100dvh]"
          } w-full overflow-hidden bg-[#0a0a0a] select-none`}
        >
          {/* AMBIENT BLURRED BACKGROUND (lightweight tiny texture -> super fast GPU) */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ opacity: trackOpacity }}
              className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            >
              <AnimatePresence mode="sync">
                {activeItem?.image && !activeItem.missing ? (
                  <motion.div
                    key={`ambient-bg-${activeItem.id}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.65, ease: EASE_EXPO_OUT }}
                    className="absolute -inset-8 will-change-[opacity]"
                  >
                    <Image
                      src={activeItem.image}
                      alt=""
                      fill
                      sizes="25vw"
                      quality={30}
                      className="scale-105 object-cover object-center blur-[16px] saturate-115"
                    />
                  </motion.div>
                ) : null}
              </AnimatePresence>
              <div className="absolute inset-0 bg-black/48" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.08)_0%,rgba(10,10,10,0.68)_82%)]" />
              <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-b from-transparent to-[#0a0a0a]" />
            </motion.div>
          )}

          {/* CONTINUOUS HORIZONTAL SLIDER TRACK */}
          {!prefersReducedMotion && (
            <motion.div
              style={{ opacity: trackOpacity }}
              className={`absolute inset-0 z-10 flex items-center ${
                galleryInteractive ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              <motion.div
                style={{
                  x: trackX,
                  gap: cardGap,
                  paddingLeft: targetInsetX,
                  paddingRight: targetInsetX,
                }}
                className="flex transform-gpu items-center will-change-transform"
              >
                {galleryItems.map((item, idx) => (
                  <CarouselSlideCard
                    key={item.id}
                    item={item}
                    index={idx}
                    isActive={idx === activeSlideIndex}
                    slideFloat={slideFloat}
                    cardWidth={cardWidth}
                    cardHeight={cardHeight}
                    onSelect={() => scrollToSlide(idx)}
                  />
                ))}
              </motion.div>
            </motion.div>
          )}

          {/* GPU-ONLY FULL-BLEED HERO MORPH LAYER (pixel-exact scale handoff, zero ghosting!) */}
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : {
                    scale: heroLayerScale,
                    borderRadius: heroLayerRadius,
                  }
            }
            className={`pointer-events-none absolute inset-0 z-20 transform-gpu overflow-hidden will-change-transform ${
              isTrackActive && !prefersReducedMotion
                ? "opacity-0"
                : "opacity-100"
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-img-${activeProduct.id}`}
                initial={{ opacity: 0.35 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.45, ease: EASE_EXPO_OUT }}
                className="relative h-full w-full"
              >
                <Image
                  src={activeProduct.heroImage}
                  alt={activeProduct.label}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover object-center"
                />
              </motion.div>
            </AnimatePresence>

            <motion.div
              aria-hidden="true"
              style={
                prefersReducedMotion
                  ? undefined
                  : { opacity: heroOverlayOpacity }
              }
              className="absolute inset-0"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/72" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/15 to-transparent" />
            </motion.div>
          </motion.div>

          {/* GALLERY BOTTOM CAPTIONS, ARROWS & PROGRESS BAR */}
          {!prefersReducedMotion && (
            <motion.div
              style={{
                opacity: captionOpacity,
                y: captionY,
              }}
              className={`absolute inset-x-0 bottom-[5.5%] z-30 px-8 lg:px-12 ${
                galleryInteractive ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-end gap-4">
                <div className="flex items-center gap-2 justify-self-start">
                  {activeProduct.id === "wedding-invitation" && (
                    <Link
                      href="/catalog"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#0a0a0a]"
                    >
                      <span>Lihat Katalog</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                  {activeProduct.id === "guestbook-dashboard" && (
                    <Link
                      href="/demo/dashboard-tamu-pro"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#0a0a0a]"
                    >
                      <span>Live Demo</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                  {activeProduct.id === "website" && (
                    <a
                      href={activeWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#0a0a0a]"
                    >
                      <span>Konsultasi Web</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                <div className="flex flex-col items-center justify-self-center text-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`cap-${activeItem.id}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.28, ease: EASE_EXPO_OUT }}
                    >
                      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/55">
                        {activeItem.subtitle}
                      </p>
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <h2 className="font-sans text-xl font-medium tracking-tight text-white md:text-2xl">
                          {activeItem.title}
                        </h2>
                        {activeItem.href &&
                          (activeItem.external ? (
                            <a
                              href={activeItem.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka ${activeItem.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 text-white/85 transition hover:border-white hover:bg-white hover:text-[#0a0a0a]"
                            >
                              <ArrowUpRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          ) : (
                            <Link
                              href={activeItem.href}
                              aria-label={`Buka ${activeItem.title}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/25 text-white/85 transition hover:border-white hover:bg-white hover:text-[#0a0a0a]"
                            >
                              <ArrowUpRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => scrollToSlide(activeSlideIndex - 1)}
                      disabled={activeSlideIndex <= 0}
                      aria-label="Portofolio sebelumnya"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#0a0a0a] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[54px] font-mono text-[11px] tracking-[0.14em] text-white/65 tabular-nums">
                      {String(activeSlideIndex + 1).padStart(2, "0")} /{" "}
                      {String(totalSlides).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(activeSlideIndex + 1)}
                      disabled={activeSlideIndex >= maxSlideIndex}
                      aria-label="Portofolio berikutnya"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur-md transition hover:border-white hover:bg-white hover:text-[#0a0a0a] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex w-44 flex-col items-end gap-1.5 justify-self-end">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
                    Scroll to slide
                  </span>
                  <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                    <motion.div
                      style={{ scaleX: progressBarScaleX }}
                      className="h-full origin-left bg-[#f0e9dc]"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* HERO UI OVERLAY */}
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : { opacity: heroUiOpacity, y: heroUiY }
            }
            className={`relative z-40 h-full w-full will-change-[opacity,transform] ${
              heroInteractive ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            {heroContent}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
