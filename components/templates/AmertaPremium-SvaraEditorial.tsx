"use client";

import {
  AtSign,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Gift,
  MapPin,
  Menu,
  Music,
  Pause,
  Radio,
  Send,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { parseVideoUrl } from "@/lib/media";
import { useSmoothScroll } from "@/components/public/SmoothScrollProvider";

export interface InvitationData {
  coupleTitle: string;
  monogram: string;
  guestName: string;
  eventDateLabel: string;
  eventLocationLabel: string;
  targetDateIso: string;
  coverPhoto: string;
  quote3Lines: string;
  groomName: string;
  groomParents: string;
  groomPhoto: string;
  groomInstagram?: string;
  brideName: string;
  brideParents: string;
  bridePhoto: string;
  brideInstagram?: string;
  loveStories: { year: string; title: string; body: string }[];
  akadTitle: string;
  akadInfo: string;
  resepsiTitle: string;
  resepsiInfo: string;
  mapsUrl: string;
  dressCodeColors: { hex: string; name: string }[];
  dressCodePhoto: string;
  liveStreamSchedule: string;
  liveStreamUrl: string;
  videoUrl: string;
  galleryPhotos: string[];
  closingQuote: string;
  closingQuoteSource: string;
  giftPhoto: string;
  bankAccountText: string;
  giftConfirmWaNumber?: string;
  backHref?: string;
  backLabel?: string;
}

const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

const FADE_UP_VIEWPORT = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.16 },
  transition: { duration: 0.75, ease: EASE_LUXURY },
};

const NAV_SECTIONS = [
  { id: "inv-hero", label: "Pembuka" },
  { id: "inv-couple", label: "Mempelai" },
  { id: "inv-story", label: "Cerita Cinta" },
  { id: "inv-countdown", label: "Hitung Mundur" },
  { id: "inv-events", label: "Waktu & Tempat" },
  { id: "inv-gallery", label: "Galeri Momen" },
  { id: "inv-rsvp", label: "RSVP & Ucapan" },
  { id: "inv-gift", label: "Wedding Gift" },
];

function CornerOrnament({
  className = "",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${
        flip ? "rotate-180" : ""
      } ${className}`}
    >
      <path
        d="M8 112C8 56 56 8 112 8"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.45"
      />
      <path
        d="M22 112C22 64 64 22 112 22"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.28"
        strokeDasharray="3 4"
      />
      <circle cx="112" cy="8" r="2.5" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

export function SvaraEditorialTemplate({ data }: { data: InvitationData }) {
  const [coverOpen, setCoverOpen] = useState(true);
  const [heroOrnamentsReady, setHeroOrnamentsReady] = useState(false);
  const [scrolledPast100, setScrolledPast100] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedGift, setCopiedGift] = useState(false);
  const [rsvpName, setRsvpName] = useState(
    data.guestName !== "Tamu Undangan" ? data.guestName : ""
  );
  const [rsvpStatus, setRsvpStatus] = useState<"hadir" | "ragu" | "tidak">(
    "hadir"
  );
  const [rsvpWish, setRsvpWish] = useState("");
  const [wishPage, setWishPage] = useState(1);
  const [wishes, setWishes] = useState<
    { id: string; name: string; status: string; message: string }[]
  >([
    {
      id: "w1",
      name: "Keluarga Besar Jakarta",
      status: "Hadir",
      message:
        "Selamat menempuh hidup baru, semoga selalu diberi keberkahan dan kebahagiaan.",
    },
    {
      id: "w2",
      name: "Dimas & Clarissa",
      status: "Hadir",
      message:
        "Turut berbahagia untuk kalian berdua! Sampai jumpa di hari bahagia.",
    },
    {
      id: "w3",
      name: "Bagas Prakoso",
      status: "Masih Ragu",
      message:
        "Semoga acara akad dan resepsi berjalan lancar penuh kehangatan.",
    },
  ]);

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const audioCtxRef = useRef<HTMLAudioElement | null>(null);
  const { setLocked } = useSmoothScroll();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });
  const leftPanelScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);

  // Lock page scroll (native + Lenis) while Cover Overlay is active
  useEffect(() => {
    setLocked(coverOpen);
    document.documentElement.style.overflow = coverOpen ? "hidden" : "";
    return () => {
      setLocked(false);
      document.documentElement.style.overflow = "";
    };
  }, [coverOpen, setLocked]);

  // Trigger staggered Hero corner ornaments 0.4s after cover starts dissolving
  const handleOpenInvitation = () => {
    setCoverOpen(false);
    window.setTimeout(() => {
      setHeroOrnamentsReady(true);
    }, 450);
  };

  // Track scrollY > 100px to collapse bottom-right guest badge smoothly
  useEffect(() => {
    const onScroll = () => {
      setScrolledPast100(window.scrollY > 100);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Real-time countdown tick
  useEffect(() => {
    const target = new Date(data.targetDateIso).getTime();
    const update = () => {
      const diff = Math.max(0, target - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [data.targetDateIso]);

  const toggleMusic = () => {
    setMusicPlaying((prev) => !prev);
  };

  const scrollToSection = (id: string) => {
    setDrawerOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    const statusLabel =
      rsvpStatus === "hadir"
        ? "Hadir"
        : rsvpStatus === "ragu"
          ? "Masih Ragu"
          : "Berhalangan";
    setWishes((prev) => [
      {
        id: `w-${Date.now()}`,
        name: rsvpName.trim(),
        status: statusLabel,
        message:
          rsvpWish.trim() || "Doa terbaik untuk kebahagiaan kalian berdua.",
      },
      ...prev,
    ]);
    setWishPage(1);
    setRsvpWish("");
  };

  const WISHES_PER_PAGE = 20;
  const totalWishPages = Math.max(1, Math.ceil(wishes.length / WISHES_PER_PAGE));
  const safeWishPage = Math.min(wishPage, totalWishPages);
  const visibleWishes = wishes.slice(
    (safeWishPage - 1) * WISHES_PER_PAGE,
    safeWishPage * WISHES_PER_PAGE
  );

  const parsedVideo = useMemo(
    () =>
      parseVideoUrl(data.videoUrl, {
        autoplay: false,
        muted: false,
        loop: false,
        controls: true,
      }),
    [data.videoUrl]
  );

  const handleCopyGift = async () => {
    await navigator.clipboard.writeText(data.bankAccountText).catch(() => {});
    setCopiedGift(true);
    window.setTimeout(() => setCopiedGift(false), 2000);
  };

  const giftConfirmWaUrl = useMemo(() => {
    const raw = (data.giftConfirmWaNumber || "").replace(/[^\d]/g, "");
    const normalized = raw.startsWith("0")
      ? `62${raw.slice(1)}`
      : raw || "6281234567890";
    const text = `Halo ${data.coupleTitle}, saya ingin mengkonfirmasi pengiriman tanda kasih/kado pernikahan.`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  }, [data.giftConfirmWaNumber, data.coupleTitle]);

  // 20 gallery photos distributed across sections (excluding left cover, couple portraits, and dress code)
  const galleryPool = data.galleryPhotos;
  const heroRightPhoto = galleryPool[0] ?? data.coverPhoto;
  const countdownCoverPhoto = galleryPool[5] ?? data.coverPhoto;
  const topBatch = galleryPool.slice(6, 10);
  const bottomBatch = galleryPool.slice(10, 18);
  const closingPhoto = galleryPool[18] ?? data.coverPhoto;
  const giftBannerPhoto = galleryPool[19] ?? data.giftPhoto;

  const tokenStyles = {
    "--bg-base": "#F4F7FA",
    "--bg-surface": "#FFFFFF",
    "--text-primary": "#1B262C",
    "--text-muted": "#51616D",
    "--accent": "#0F4C75",
    "--accent-soft": "#3282B8",
    "--border-hairline": "rgba(15, 76, 117, 0.14)",
  } as CSSProperties;

  return (
    <div
      style={tokenStyles}
      className="relative min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]"
    >
      <audio ref={audioCtxRef} className="hidden" />

      {/* Top Reading Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-40 h-[2px] origin-left bg-[var(--accent-soft)]"
      />

      {/* A. Fullscreen Cover Overlay (z-50) with 1.25s Cross-Fade Dissolve */}
      <AnimatePresence>
        {coverOpen ? (
          <motion.div
            key="inv-cover-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.25, ease: EASE_LUXURY }}
            className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-midnight px-6 text-center text-white"
          >
            <Image
              src={data.coverPhoto}
              alt={data.coupleTitle}
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-35"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-midnight/75 via-midnight/50 to-deep/85" />

            <div className="relative z-10 flex max-w-md flex-col items-center">
              {/* 1. Monogram Frame */}
              <div className="flex h-20 w-20 items-center justify-center rounded-t-full rounded-b-[4px] border border-ice/45 bg-white/5 font-serif text-2xl tracking-widest text-ice backdrop-blur-xs">
                {data.monogram}
              </div>

              {/* 2. Main Title */}
              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.26em] text-ice/80">
                THE WEDDING OF
              </p>
              <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">
                {data.coupleTitle}
              </h1>

              {/* 3. Guest Greeting Block */}
              <div className="mt-7 border-y border-ice/25 px-6 py-3.5">
                <p className="text-xs text-ice/75">
                  Kepada Yth. Bapak/Ibu/Saudara/i
                </p>
                <p className="mt-1 font-serif text-xl font-medium text-white">
                  {data.guestName}
                </p>
              </div>

              {/* 4. Capsule CTA Button */}
              <button
                type="button"
                onClick={handleOpenInvitation}
                className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-full bg-white px-8 py-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-midnight shadow-lg transition-transform duration-250 hover:scale-[1.02] active:scale-[0.98]"
              >
                Buka Undangan
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* C. Floating Persistent UI (z-40) */}
      <div className="pointer-events-none fixed inset-0 z-40">
        {/* Top-right floating capsule menu button */}
        <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-2 sm:top-6 sm:right-6">
          {data.backHref ? (
            <Link
              href={data.backHref}
              className="inline-flex h-10 items-center rounded-full border border-white/30 bg-midnight/85 px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white backdrop-blur-md transition-transform hover:scale-[1.02]"
            >
              {data.backLabel || "Kembali"}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label="Buka menu undangan"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/30 bg-midnight/85 px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white shadow-lg backdrop-blur-md transition-transform hover:scale-[1.02]"
          >
            {drawerOpen ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Menu className="h-3.5 w-3.5" />
            )}
            <span>Menu</span>
          </button>
        </div>

        {/* Fullscreen Editorial Menu Drawer (matches main Navbar animation) */}
        <AnimatePresence>
          {drawerOpen ? (
            <motion.div
              key="inv-drawer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between bg-midnight p-6 text-white sm:p-10"
            >
              <div className="flex items-center justify-between border-b border-ice/15 pb-5">
                <span className="font-serif text-2xl font-medium tracking-tight text-white">
                  {data.coupleTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu undangan"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-[2px] bg-accent font-mono text-[10px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-deep"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="my-auto flex flex-col gap-3">
                {NAV_SECTIONS.map((sec, idx) => (
                  <motion.button
                    key={sec.id}
                    type="button"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      delay: 0.04 * idx,
                      duration: 0.35,
                      ease: EASE_LUXURY,
                    }}
                    onClick={() => scrollToSection(sec.id)}
                    className="flex items-baseline gap-4 border-b border-ice/10 pb-2.5 text-left transition-colors hover:text-ice"
                  >
                    <span className="font-mono text-xs text-accent">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl font-medium sm:text-3xl">
                      {sec.label}
                    </span>
                  </motion.button>
                ))}
              </nav>

              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ice/60">
                Amerta Digital Atelier · {data.eventDateLabel}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Bottom-right collapsible Guest Badge + Square Utility Buttons */}
        <div className="pointer-events-auto absolute right-4 bottom-4 flex items-center gap-2 sm:right-6 sm:bottom-6">
          <AnimatePresence initial={false}>
            {!scrolledPast100 ? (
              <motion.div
                key="guest-pill"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.28, ease: EASE_LUXURY }}
                className="overflow-hidden whitespace-nowrap rounded-[4px] border border-white/25 bg-midnight/85 px-3 py-2 text-[11px] text-ice backdrop-blur-md"
              >
                Tamu: <strong className="text-white">{data.guestName}</strong>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <button
            type="button"
            onClick={toggleMusic}
            aria-label={musicPlaying ? "Matikan musik" : "Putar musik"}
            className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/25 bg-midnight/85 text-white backdrop-blur-md transition-transform hover:scale-[1.04]"
          >
            {musicPlaying ? (
              <Pause className="h-4 w-4 text-ice" />
            ) : (
              <Music className="h-4 w-4 text-ice" />
            )}
          </button>
        </div>
      </div>

      {/* B. Asymmetric Split-Screen Layout */}
      <div className="flex flex-col lg:flex-row">
        {/* Left Sticky Panel (~62% Desktop only) */}
        <aside className="relative hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[62%] lg:shrink-0 lg:overflow-hidden bg-midnight">
          <motion.div
            style={{ scale: leftPanelScale }}
            className="relative h-full w-full"
          >
            <Image
              src={data.coverPhoto}
              alt={data.coupleTitle}
              fill
              priority
              sizes="62vw"
              className="object-cover"
            />
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/90 via-midnight/25 to-transparent" />

          <div className="absolute bottom-12 left-12 z-10 max-w-lg text-white">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-ice/85">
              AMERTA EDITORIAL · {data.eventDateLabel}
            </p>
            <h2 className="mt-2 font-serif text-5xl font-medium tracking-tight text-white">
              {data.coupleTitle}
            </h2>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ice/90">
              {data.quote3Lines}
            </p>
          </div>
        </aside>

        {/* Right Scrollable Column (~38% Desktop, 100% Mobile) */}
        <main className="w-full lg:w-[38%] lg:min-w-[420px] lg:border-l lg:border-[var(--border-hairline)]">
          {/* 1. HERO SECTION (100dvh centered with Cover Backdrop) */}
          <section
            id="inv-hero"
            className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[var(--bg-surface)] px-6 py-20 text-center"
          >
            <Image
              src={heroRightPhoto}
              alt={`${data.coupleTitle} Cover`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover opacity-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/85 via-white/70 to-white/90"
            />
            {/* z-10 Corner Ornaments (Staggered Entrance after Cover Dissolve) */}
            <motion.div
              initial={{ opacity: 0, x: -24, y: -24 }}
              animate={
                heroOrnamentsReady
                  ? { opacity: 1, x: 0, y: 0 }
                  : { opacity: 0, x: -24, y: -24 }
              }
              transition={{ duration: 0.85, ease: EASE_LUXURY }}
              className="pointer-events-none absolute top-4 left-4 z-10 text-[var(--accent)]"
            >
              <CornerOrnament className="h-24 w-24" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 24, y: 24 }}
              animate={
                heroOrnamentsReady
                  ? { opacity: 1, x: 0, y: 0 }
                  : { opacity: 0, x: 24, y: 24 }
              }
              transition={{ duration: 0.85, delay: 0.12, ease: EASE_LUXURY }}
              className="pointer-events-none absolute right-4 bottom-4 z-10 text-[var(--accent)]"
            >
              <CornerOrnament className="h-24 w-24" flip />
            </motion.div>

            <div className="relative z-20 mx-auto max-w-sm space-y-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--accent-soft)]">
                UNDANGAN PERNIKAHAN
              </p>
              <h2 className="font-serif text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-5xl">
                {data.coupleTitle}
              </h2>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-muted)]">
                {data.eventDateLabel} · {data.eventLocationLabel}
              </p>
              <p className="pt-2 text-sm italic leading-relaxed text-[var(--text-muted)]">
                &ldquo;{data.quote3Lines}&rdquo;
              </p>
            </div>

            {/* Capsule Mouse Scroll-Down Indicator */}
            <div className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2">
              <div className="flex h-10 w-6 justify-center rounded-full border border-[var(--accent)]/45 p-1.5">
                <motion.span
                  animate={{ y: [0, 12, 0] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-2 w-1 rounded-full bg-[var(--accent)]"
                />
              </div>
            </div>
          </section>

          {/* 2. PROFIL MEMPELAI (1-Col Center + Arch Frame + Horizontal '&' Divider) */}
          <section
            id="inv-couple"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-20 text-center"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-12">
              <motion.div {...FADE_UP_VIEWPORT}>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  MEMPELAI BERBAHAGIA
                </p>
                <div className="relative mx-auto mt-6 w-52">
                  <CornerOrnament className="absolute -top-4 -left-4 z-10 h-16 w-16 text-[var(--accent)]" />
                  <div className="relative z-20 aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[6px] border border-[var(--border-hairline)] bg-white">
                    <Image
                      src={data.groomPhoto}
                      alt={data.groomName}
                      fill
                      sizes="208px"
                      className="object-cover"
                    />
                  </div>
                </div>
                <h3 className="mt-5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {data.groomName}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {data.groomParents}
                </p>
                {data.groomInstagram ? (
                  <a
                    href={data.groomInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-white px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-transform hover:scale-[1.02]"
                  >
                    <AtSign className="h-3 w-3" />
                    <span>Instagram</span>
                  </a>
                ) : null}
              </motion.div>

              {/* Horizontal Divider with & in center */}
              <div className="flex items-center gap-4">
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
                <span className="font-serif text-3xl italic text-[var(--accent)]">
                  &amp;
                </span>
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              </div>

              <motion.div {...FADE_UP_VIEWPORT}>
                <div className="relative mx-auto w-52">
                  <CornerOrnament
                    className="absolute -right-4 -bottom-4 z-10 h-16 w-16 text-[var(--accent)]"
                    flip
                  />
                  <div className="relative z-20 aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[6px] border border-[var(--border-hairline)] bg-white">
                    <Image
                      src={data.bridePhoto}
                      alt={data.brideName}
                      fill
                      sizes="208px"
                      className="object-cover"
                    />
                  </div>
                </div>
                <h3 className="mt-5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {data.brideName}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {data.brideParents}
                </p>
                {data.brideInstagram ? (
                  <a
                    href={data.brideInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-white px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-transform hover:scale-[1.02]"
                  >
                    <AtSign className="h-3 w-3" />
                    <span>Instagram</span>
                  </a>
                ) : null}
              </motion.div>
            </div>
          </section>

          {/* 3. LOVE STORY / TIMELINE (4 Borderless Zig-Zag Blocks) */}
          <section
            id="inv-story"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-20"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-8">
              <motion.div {...FADE_UP_VIEWPORT} className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  PERJALANAN KAMI
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Love Story
                </h3>
              </motion.div>

              <div className="space-y-7 pt-2">
                {data.loveStories.slice(0, 4).map((story, idx) => {
                  const photoFirst = idx % 2 === 0;
                  const storyPhoto =
                    data.galleryPhotos[1 + idx] ??
                    data.galleryPhotos[idx] ??
                    data.coverPhoto;
                  return (
                    <motion.div
                      key={`${story.year}-${idx}`}
                      {...FADE_UP_VIEWPORT}
                      className="grid grid-cols-12 items-center gap-4"
                    >
                      <div
                        className={`col-span-5 ${
                          photoFirst ? "order-1" : "order-2"
                        }`}
                      >
                        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[6px] border border-[var(--border-hairline)]">
                          <Image
                            src={storyPhoto}
                            alt={story.title}
                            fill
                            sizes="180px"
                            className="object-cover"
                          />
                        </div>
                      </div>
                      <div
                        className={`col-span-7 ${
                          photoFirst
                            ? "order-2 text-left"
                            : "order-1 text-right"
                        }`}
                      >
                        <span className="font-mono text-[11px] font-semibold tracking-widest text-[var(--accent-soft)]">
                          {story.year}
                        </span>
                        <h4 className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)]">
                          {story.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                          {story.body}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. COUNTDOWN / SAVE THE DATE (with 1 Cover Backdrop + Tabular Nums + Pill CTA) */}
          <section
            id="inv-countdown"
            className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-20 text-center"
          >
            <Image
              src={countdownCoverPhoto}
              alt="Menuju Hari Bahagia"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover opacity-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[var(--bg-base)]/80 via-[var(--bg-base)]/75 to-[var(--bg-base)]/85"
            />
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                SAVE THE DATE
              </p>
              <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                Menuju Hari Bahagia
              </h3>

              <div className="mt-8 grid grid-cols-4 gap-2.5 tabular-nums">
                {[
                  { label: "Hari", value: countdown.days },
                  { label: "Jam", value: countdown.hours },
                  { label: "Menit", value: countdown.minutes },
                  { label: "Detik", value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="flex flex-col items-center justify-center py-2"
                  >
                    <span className="font-serif text-3xl font-medium text-[var(--text-primary)]">
                      {String(unit.value).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>

              <a
                href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                  `Pernikahan ${data.coupleTitle}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-white transition-transform hover:scale-[1.02]"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Simpan di Kalender</span>
              </a>
            </motion.div>
          </section>

          {/* 5. DATE & PLACE (Organic Curved Divider + Left/Right Ornaments + 2 Vertical Events) */}
          <section
            id="inv-events"
            className="relative overflow-x-hidden bg-[var(--bg-surface)] px-6 pt-12 pb-20 text-center"
          >
            {/* Organic Curved Top Divider */}
            <svg
              viewBox="0 0 400 28"
              fill="none"
              aria-hidden="true"
              className="mx-auto mb-10 w-full text-[var(--accent)]/30"
            >
              <path
                d="M0 14 Q100 0 200 14 T400 14"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>

            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, ease: EASE_LUXURY }}
              className="pointer-events-none absolute top-24 -left-6 z-10 text-[var(--accent)]/35"
            >
              <CornerOrnament className="h-20 w-20" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, ease: EASE_LUXURY }}
              className="pointer-events-none absolute right-0 bottom-12 z-10 text-[var(--accent)]/35"
            >
              <CornerOrnament className="h-20 w-20" flip />
            </motion.div>

            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-10"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  RANGKAIAN ACARA
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Waktu &amp; Tempat
                </h3>
              </div>

              <div className="space-y-4 border-y border-[var(--border-hairline)] py-6">
                <h4 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {data.akadTitle}
                </h4>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {data.akadInfo}
                </p>
                <a
                  href={data.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--accent)]/35 px-5 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-transform hover:scale-[1.02]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Lihat Lokasi</span>
                </a>
              </div>

              <div className="space-y-4 pb-2">
                <h4 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                  {data.resepsiTitle}
                </h4>
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {data.resepsiInfo}
                </p>
                <a
                  href={data.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--accent)]/35 px-5 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-transform hover:scale-[1.02]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Buka Google Maps</span>
                </a>
              </div>
            </motion.div>
          </section>

          {/* 6. DRESS CODE GUIDE (Center + 4 Solid Color Circles + Full-Bleed Bottom Photo) */}
          <section className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] pt-20 pb-0 text-center">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-6 px-6"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  DRESS CODE GUIDE
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Palet Busana Tamu
                </h3>
              </div>

              <div className="flex items-center justify-center gap-4">
                {data.dressCodeColors.slice(0, 4).map((swatch) => (
                  <div
                    key={swatch.name}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span
                      style={{ backgroundColor: swatch.hex }}
                      className="h-10 w-10 rounded-full border border-white shadow-sm"
                    />
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      {swatch.name}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Single Full-Bleed Photo (Flush Left, Right, Bottom) */}
            <div className="relative mt-8 aspect-[4/3] w-full overflow-hidden">
              <Image
                src={data.dressCodePhoto}
                alt="Inspirasi palet busana tamu"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
          </section>

          {/* 7. LIVE STREAMING (Intentional Left-Align right below Landscape Photo) */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-left">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-4"
            >
              <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent-soft)]">
                <Radio className="h-3.5 w-3.5" />
                <span>LIVE STREAMING</span>
              </div>
              <h3 className="font-serif text-3xl font-medium text-[var(--text-primary)]">
                Saksikan Secara Daring
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                {data.liveStreamSchedule}. Bagi keluarga dan sahabat yang berhalangan hadir langsung, silakan bergabung melalui siaran langsung kami.
              </p>
              <a
                href={data.liveStreamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2 font-mono text-[11px] uppercase tracking-wider text-white transition-transform hover:scale-[1.02]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Tonton Live</span>
              </a>
            </motion.div>
          </section>

          {/* 8. VIDEO HIGHLIGHT (Full-width 16:9 YouTube / Video Edge-to-Edge) */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 space-y-4 text-center"
            >
              <p className="px-6 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                VIDEO HIGHLIGHT
              </p>
              <div className="relative aspect-video w-full overflow-hidden bg-midnight">
                {parsedVideo && parsedVideo.kind === "youtube" ? (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={`Video Highlight ${data.coupleTitle}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : parsedVideo && parsedVideo.kind === "gdrive" ? (
                  <video
                    src={parsedVideo.directSrc}
                    controls
                    playsInline
                    poster={data.coverPhoto}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <video
                    src={data.videoUrl}
                    controls
                    playsInline
                    poster={data.coverPhoto}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </motion.div>
          </section>

          {/* 9. GALERI / OUR MOMENT (Editorial Varied Grid: 4 Top + 6 Bottom Staggered Zoom-Fade) */}
          <section
            id="inv-gallery"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-20"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-6">
              <motion.div {...FADE_UP_VIEWPORT} className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  OUR MOMENT
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Galeri Foto
                </h3>
              </motion.div>

              {/* Top Batch (4 photos — Asymmetric Editorial: 1 Wide Hero + 2 Portrait + 1 Wide) */}
              <div className="grid grid-cols-2 gap-2.5">
                {topBatch.map((src, idx) => {
                  const isWide = idx === 0 || idx === 3;
                  return (
                    <motion.div
                      key={`top-${src}-${idx}`}
                      {...FADE_UP_VIEWPORT}
                      className={`relative overflow-hidden rounded-[6px] border border-[var(--border-hairline)] ${
                        isWide
                          ? "col-span-2 aspect-[16/10]"
                          : "aspect-[3/4]"
                      }`}
                    >
                      <Image
                        src={src}
                        alt={`Momen ${idx + 1}`}
                        fill
                        sizes={isWide ? "380px" : "190px"}
                        className="object-cover"
                      />
                    </motion.div>
                  );
                })}
              </div>

              {/* Bottom Batch (8 photos — Balanced 6-Col Mosaic with Zero Empty Gaps) */}
              {bottomBatch.length > 0 ? (
                <div className="grid grid-cols-6 gap-2.5">
                  {bottomBatch.map((src, idx) => {
                    const layoutClasses = [
                      "col-span-4 h-44",
                      "col-span-2 h-44",
                      "col-span-3 h-40",
                      "col-span-3 h-40",
                      "col-span-2 h-44",
                      "col-span-4 h-44",
                      "col-span-3 h-40",
                      "col-span-3 h-40",
                    ];
                    const spanClass = layoutClasses[idx % layoutClasses.length];
                    return (
                      <motion.div
                        key={`bot-${src}-${idx}`}
                        initial={{ opacity: 0, scale: 0.92 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.7,
                          delay: (idx % 6) * 0.09,
                          ease: EASE_LUXURY,
                        }}
                        className={`relative overflow-hidden rounded-[6px] border border-[var(--border-hairline)] ${spanClass}`}
                      >
                        <Image
                          src={src}
                          alt={`Momen galeri ${idx + 5}`}
                          fill
                          sizes="240px"
                          className="object-cover"
                        />
                      </motion.div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </section>

          {/* 11. CLOSING QUOTE (Center 4-line Quote + Full-Width Ornamental Strip) */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] pt-20 pb-0 text-center">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm px-6 pb-16"
            >
              <div className="relative mx-auto mb-7 aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-[var(--border-hairline)]">
                <Image
                  src={closingPhoto}
                  alt="Momen penutup"
                  fill
                  sizes="380px"
                  className="object-cover"
                />
              </div>
              <p className="font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                &ldquo;{data.closingQuote}&rdquo;
              </p>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent-soft)]">
                — {data.closingQuoteSource}
              </p>
            </motion.div>

            {/* Full-width Horizontal Ornamental Strip */}
            <div className="flex w-full items-center justify-center border-y border-[var(--border-hairline)] bg-[var(--bg-base)] py-3 font-mono text-[10px] uppercase tracking-[0.35em] text-[var(--accent)]/60">
              · &nbsp; {data.monogram} &nbsp; · &nbsp; AMERTA &nbsp; ·
            </div>
          </section>

          {/* 12. RSVP & WISHES (Minimalist 1-Col Form + Vertical Radio Group) */}
          <section
            id="inv-rsvp"
            className="relative overflow-x-hidden bg-[var(--bg-surface)] px-6 py-20"
          >
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm"
            >
              <div className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  RSVP &amp; WISHES
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Ucapan &amp; Kehadiran
                </h3>
              </div>

              <form onSubmit={handleRsvpSubmit} className="mt-7 space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Nama Tamu
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-1.5 min-h-[44px] w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-base)] px-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Konfirmasi Kehadiran
                  </span>
                  {[
                    { value: "hadir", label: "Saya Berkenan Hadir" },
                    { value: "ragu", label: "Masih Menyesuaikan Jadwal" },
                    { value: "tidak", label: "Berhalangan Hadir" },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex min-h-[40px] cursor-pointer items-center gap-3 rounded-[4px] border border-[var(--border-hairline)] px-3.5 text-xs"
                    >
                      <input
                        type="radio"
                        name="rsvp-status"
                        checked={rsvpStatus === opt.value}
                        onChange={() =>
                          setRsvpStatus(opt.value as "hadir" | "ragu" | "tidak")
                        }
                        className="accent-[var(--accent)]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Doa &amp; Ucapan
                  </label>
                  <textarea
                    rows={3}
                    value={rsvpWish}
                    onChange={(e) => setRsvpWish(e.target.value)}
                    placeholder="Tuliskan doa terbaik untuk kedua mempelai..."
                    className="mt-1.5 w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-base)] p-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[4px] bg-[var(--accent)] px-5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white transition-transform hover:scale-[1.01]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Ucapan</span>
                </button>
              </form>

              <div className="mt-8 space-y-3 border-t border-[var(--border-hairline)] pt-6">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                  <span>Ucapan Tamu ({wishes.length})</span>
                  {totalWishPages > 1 ? (
                    <span>
                      Hal {safeWishPage}/{totalWishPages}
                    </span>
                  ) : null}
                </div>

                <div className="space-y-3">
                  <AnimatePresence mode="popLayout">
                    {visibleWishes.map((w, idx) => (
                      <motion.div
                        key={w.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{
                          duration: 0.35,
                          delay: Math.min(idx * 0.03, 0.25),
                          ease: EASE_LUXURY,
                        }}
                        className="rounded-lg border border-[var(--border-hairline)] bg-white p-4 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-base)] font-serif text-xs font-semibold text-[var(--accent)]">
                              {w.name.charAt(0).toUpperCase()}
                            </span>
                            <strong className="font-medium text-[var(--text-primary)]">
                              {w.name}
                            </strong>
                          </div>
                          <span className="rounded-full bg-[var(--bg-base)] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--accent-soft)]">
                            {w.status}
                          </span>
                        </div>
                        <p className="mt-2.5 pl-9 leading-relaxed text-[var(--text-muted)]">
                          {w.message}
                        </p>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {totalWishPages > 1 ? (
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={safeWishPage <= 1}
                      onClick={() => setWishPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-hairline)] px-3 font-mono text-[10px] uppercase disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3 w-3" />
                      <span>Prev</span>
                    </button>
                    <button
                      type="button"
                      disabled={safeWishPage >= totalWishPages}
                      onClick={() =>
                        setWishPage((p) => Math.min(totalWishPages, p + 1))
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-hairline)] px-3 font-mono text-[10px] uppercase disabled:opacity-40"
                    >
                      <span>Next</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
              </div>
            </motion.div>
          </section>

          {/* 13. WEDDING GIFT (Center + Rounded Landscape Header Photo + 50/50 2-Col CTAs) */}
          <section
            id="inv-gift"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-20 text-center"
          >
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-5"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)]">
                <Image
                  src={giftBannerPhoto}
                  alt="Wedding Gift"
                  fill
                  sizes="380px"
                  className="object-cover"
                />
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-soft)]">
                  WEDDING GIFT
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Tanda Kasih
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  Doa restu Anda merupakan karunia terindah. Apabila berkenan memberikan tanda kasih, dapat disalurkan melalui rekening berikut:
                </p>
                <p className="mt-3 rounded-[4px] border border-[var(--border-hairline)] bg-white px-4 py-2.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                  {data.bankAccountText}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyGift}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] border border-[var(--accent)] bg-white px-3 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--accent)]"
                >
                  {copiedGift ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin Rekening</span>
                    </>
                  )}
                </button>
                <a
                  href={giftConfirmWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[4px] bg-[var(--accent)] px-3 font-mono text-[10px] font-medium uppercase tracking-wider text-white"
                >
                  <Gift className="h-3.5 w-3.5" />
                  <span>Konfirmasi</span>
                </a>
              </div>
            </motion.div>
          </section>

          {/* 14. CLOSING & FOOTER (Monogram Bookend + Thank-you + Small Credit) */}
          <footer className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-midnight px-6 py-20 text-center text-white">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-5"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-t-full rounded-b-[4px] border border-ice/45 bg-white/5 font-serif text-xl tracking-widest text-ice">
                {data.monogram}
              </div>
              <p className="text-xs leading-relaxed text-ice/80">
                Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
              </p>
              <p className="font-serif text-2xl font-medium text-white">
                {data.coupleTitle}
              </p>
              <p className="pt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-ice/55">
                Crafted by Amerta Digital Atelier
              </p>
            </motion.div>
          </footer>
        </main>
      </div>
    </div>
  );
}
