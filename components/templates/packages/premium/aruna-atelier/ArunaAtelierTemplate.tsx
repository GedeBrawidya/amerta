"use client";

import {
  AtSign,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Heart,
  MapPin,
  Menu,
  MessageCircle,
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

export type { InvitationData } from "@/components/templates/core/invitation-types";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";

const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

const FADE_UP_VIEWPORT = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.16 },
  transition: { duration: 0.85, ease: EASE_LUXURY },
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
        strokeOpacity="0.55"
      />
      <path
        d="M22 112C22 64 64 22 112 22"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.32"
        strokeDasharray="3 4"
      />
      <path
        d="M8 112L24 96"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeOpacity="0.3"
      />
      <circle cx="112" cy="8" r="2.5" fill="currentColor" fillOpacity="0.6" />
      <circle cx="8" cy="112" r="2" fill="currentColor" fillOpacity="0.4" />
    </svg>
  );
}

function EditorialDivider({ symbol = "✦" }: { symbol?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-1">
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-[var(--gold)]/60" />
      <span className="text-[10px] text-[var(--gold)]">{symbol}</span>
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-[var(--gold)]/60" />
    </div>
  );
}

export function ArunaAtelierTemplate({ data }: { data: InvitationData }) {
  const [coverOpen, setCoverOpen] = useState(true);
  const [heroOrnamentsReady, setHeroOrnamentsReady] = useState(false);
  const [scrolledPast100, setScrolledPast100] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState("inv-hero");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [copiedGiftKey, setCopiedGiftKey] = useState<string | null>(null);
  const [rsvpSubmitted, setRsvpSubmitted] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const [displayGuestName, setDisplayGuestName] = useState(
    data.guestName || "Tamu Undangan"
  );
  const [rsvpName, setRsvpName] = useState(
    data.guestName !== "Tamu Undangan" ? data.guestName : ""
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toParam = params.get("to")?.trim();
    queueMicrotask(() => {
      if (toParam) {
        setDisplayGuestName(toParam);
        setRsvpName(toParam);
        return;
      }
      if (data.guestName) {
        setDisplayGuestName(data.guestName);
      }
    });
  }, [data.guestName]);
  const [rsvpStatus, setRsvpStatus] = useState<"hadir" | "ragu" | "tidak">(
    "hadir"
  );
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [rsvpWish, setRsvpWish] = useState("");
  const [wishPage, setWishPage] = useState(1);
  const {
    entries: wishEntries,
    submitWish,
    toggleLike: toggleLikeWish,
  } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoStorageKey: "amerta_aruna_wishes_v1",
    demoFallbackEntries: data.emptyWhenBlank
      ? []
      : [
          {
            id: "w1",
            name: "Keluarga Besar Jakarta",
            attendance: "Hadir",
            guests: 2,
            eventChoice: "",
            message:
              "Selamat menempuh hidup baru, semoga selalu diberi keberkahan dan kebahagiaan.",
            createdAt: "Baru saja",
          },
          {
            id: "w2",
            name: "Dimas & Clarissa",
            attendance: "Hadir",
            guests: 2,
            eventChoice: "",
            message:
              "Turut berbahagia untuk kalian berdua! Sampai jumpa di hari bahagia.",
            createdAt: "1 jam lalu",
          },
          {
            id: "w3",
            name: "Bagas Prakoso",
            attendance: "Masih Ragu",
            guests: 1,
            eventChoice: "",
            message:
              "Semoga acara akad dan resepsi berjalan lancar penuh kehangatan.",
            createdAt: "3 jam lalu",
          },
        ],
  });
  const wishes = useMemo(
    () =>
      wishEntries.map((entry) => ({
        id: entry.id,
        name: entry.name,
        status: entry.attendance,
        message: entry.message,
        liked: entry.liked,
      })),
    [wishEntries]
  );

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { setLocked } = useSmoothScroll();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });
  const leftPanelScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);

  // Lock page scroll while Cover Overlay or Lightbox is active
  useEffect(() => {
    const shouldLock = coverOpen || lightboxIdx !== null;
    setLocked(shouldLock);
    document.documentElement.style.overflow = shouldLock ? "hidden" : "";
    return () => {
      setLocked(false);
      document.documentElement.style.overflow = "";
    };
  }, [coverOpen, lightboxIdx, setLocked]);

  // Track active section for Living Left Sticky Panel chapter indicator
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSectionId(entry.target.id);
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    NAV_SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Open invitation + auto-start music if audioUrl provided
  const handleOpenInvitation = () => {
    setCoverOpen(false);
    if (audioRef.current && data.audioUrl) {
      audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    }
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
    if (audioRef.current && data.audioUrl) {
      if (musicPlaying) {
        audioRef.current.pause();
        setMusicPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setMusicPlaying(true))
          .catch(() => setMusicPlaying((p) => !p));
      }
    } else {
      setMusicPlaying((prev) => !prev);
    }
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
    void submitWish({
      name: rsvpName.trim(),
      attendance: statusLabel,
      guests: rsvpStatus === "tidak" ? 0 : 1,
      message:
        rsvpWish.trim() || "Doa terbaik untuk kebahagiaan kalian berdua.",
    });
    setWishPage(1);
    setRsvpWish("");
    setRsvpSubmitted(true);
    window.setTimeout(() => setRsvpSubmitted(false), 3500);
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

  const giftAccounts = useMemo(
    () => resolveGiftAccounts(data, [], data.coupleTitle),
    [data]
  );

  const giftShipping = useMemo(
    () => resolveGiftShipping(data),
    [data]
  );

  const handleCopyText = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => {});
    setCopiedGiftKey(key);
    window.setTimeout(() => {
      setCopiedGiftKey((curr) => (curr === key ? null : curr));
    }, 2200);
  };

  const giftConfirmWaUrl = useMemo(
    () => buildGiftConfirmWaUrl(data.giftConfirmWaNumber, data.coupleTitle),
    [data.giftConfirmWaNumber, data.coupleTitle]
  );

  // Gallery distribution (fallback to full pool when <= 6 photos so gallery never renders empty)
  const galleryPool = data.galleryPhotos;
  const heroRightPhoto = galleryPool[0] ?? data.coverPhoto;
  const countdownCoverPhoto = galleryPool[5] ?? data.coverPhoto;
  const curatedGalleryPhotos = useMemo(() => {
    if (galleryPool.length > 6) return galleryPool.slice(6, 18);
    if (galleryPool.length > 0) return galleryPool;
    return data.coverPhoto ? [data.coverPhoto] : [];
  }, [galleryPool, data.coverPhoto]);
  const lightboxPhotos = curatedGalleryPhotos;
  const closingPhoto = galleryPool[18] ?? data.coverPhoto;
  const giftBannerPhoto = galleryPool[19] ?? data.giftPhoto;

  // Dynamic photo for Left Sticky Panel based on active chapter
  const activeChapterIdx = Math.max(
    0,
    NAV_SECTIONS.findIndex((s) => s.id === activeSectionId)
  );
  const activeChapter = NAV_SECTIONS[activeChapterIdx] ?? NAV_SECTIONS[0];
  const leftShowcasePhoto = useMemo(() => {
    if (activeSectionId === "inv-story" && galleryPool[1]) return galleryPool[1];
    if (activeSectionId === "inv-gallery" && galleryPool[6]) return galleryPool[6];
    if (activeSectionId === "inv-gift" && closingPhoto) return closingPhoto;
    return data.coverPhoto;
  }, [activeSectionId, galleryPool, closingPhoto, data.coverPhoto]);

  // Warm Editorial Luxury Palette (harmonizes with warm & cool wedding photography)
  const tokenStyles = {
    "--bg-base": "#F8F6F1",
    "--bg-surface": "#FFFFFF",
    "--text-primary": "#1A242D",
    "--text-muted": "#5C6873",
    "--accent": "#0F4C75",
    "--accent-soft": "#3282B8",
    "--gold": "#C4A472",
    "--border-hairline": "rgba(15, 76, 117, 0.13)",
  } as CSSProperties;

  return (
    <div
      style={tokenStyles}
      className="relative min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)] selection:bg-[var(--gold)]/25"
    >
      <audio ref={audioRef} src={data.audioUrl} loop className="hidden" />

      {/* Top Reading Progress Bar (Gold-to-Accent gradient) */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-40 h-[2.5px] origin-left bg-gradient-to-r from-[var(--gold)] via-[var(--accent-soft)] to-[var(--accent)]"
      />

      {/* A. Fullscreen Cinematic Cover Overlay (z-50) */}
      <AnimatePresence>
        {coverOpen ? (
          <motion.div
            key="inv-cover-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 1.25, ease: EASE_LUXURY }}
            className="fixed inset-0 z-50 flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-midnight px-6 text-center text-white"
          >
            {/* Cover Photo with subtle Ken Burns */}
            <div className="absolute inset-0">
              <Image
                src={data.coverPhoto}
                alt={data.coupleTitle}
                fill
                priority
                sizes="100vw"
                className="amerta-ken-burns object-cover opacity-42"
              />
            </div>

            {/* Cinematic Vignette */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-midnight/80 via-midnight/45 to-midnight/90" />

            {/* Subtle Editorial Inner Frame */}
            <div className="pointer-events-none absolute inset-4 rounded-[4px] border border-[var(--gold)]/25 sm:inset-7" />

            <div className="relative z-10 flex max-w-md flex-col items-center">
              {/* 1. Double-Ring Monogram Arch */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, ease: EASE_LUXURY }}
                className="amerta-breathe relative flex h-24 w-20 items-center justify-center rounded-t-full rounded-b-[4px] border border-[var(--gold)]/55 bg-white/5 font-serif text-2xl tracking-widest text-ice backdrop-blur-sm"
              >
                <span className="pointer-events-none absolute inset-1 rounded-t-full rounded-b-[2px] border border-white/15" />
                {data.monogram}
              </motion.div>

              {/* 2. Main Title */}
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.15, ease: EASE_LUXURY }}
                className="mt-7 font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--gold)]"
              >
                THE WEDDING OF
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.25, ease: EASE_LUXURY }}
                className="mt-2 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl"
              >
                {data.coupleTitle}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.9, delay: 0.35 }}
                className="mt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-ice/70"
              >
                {data.eventDateLabel}
              </motion.p>

              {/* 3. Guest Greeting Block */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.4, ease: EASE_LUXURY }}
                className="mt-7 border-y border-[var(--gold)]/30 px-7 py-4 backdrop-blur-[2px]"
              >
                <p className="text-[11px] tracking-wide text-ice/75">
                  Kepada Yth. Bapak/Ibu/Saudara/i
                </p>
                <p className="mt-1.5 font-serif text-xl font-medium text-white">
                  {displayGuestName}
                </p>
              </motion.div>

              {/* 4. Tactile Capsule CTA Button */}
              <motion.button
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, delay: 0.55, ease: EASE_LUXURY }}
                type="button"
                onClick={handleOpenInvitation}
                className="group mt-8 inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full bg-white px-8 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight shadow-xl transition-all duration-300 hover:scale-[1.03] hover:bg-[#FAF8F5] active:scale-[0.98]"
              >
                <span>Buka Undangan</span>
              </motion.button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* C. Floating Persistent UI (z-40) */}
      <div className="pointer-events-none fixed inset-0 z-40">
        {/* Top-right floating frosted capsule menu */}
        <div className="pointer-events-auto absolute top-4 right-4 flex items-center gap-2 sm:top-6 sm:right-6">
          {data.backHref ? (
            <Link
              href={data.backHref}
              className="inline-flex h-10 items-center rounded-full border border-white/25 bg-midnight/75 px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white shadow-md backdrop-blur-md transition-all hover:bg-midnight"
            >
              {data.backLabel || "Kembali"}
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label="Buka menu undangan"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-midnight/75 px-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white shadow-md backdrop-blur-md transition-all hover:bg-midnight"
          >
            {drawerOpen ? (
              <X className="h-3.5 w-3.5" />
            ) : (
              <Menu className="h-3.5 w-3.5" />
            )}
            <span>Menu</span>
          </button>
        </div>

        {/* Fullscreen Editorial Menu Drawer */}
        <AnimatePresence>
          {drawerOpen ? (
            <motion.div
              key="inv-drawer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between bg-midnight/95 p-6 text-white backdrop-blur-lg sm:p-10"
            >
              <div className="flex items-center justify-between border-b border-[var(--gold)]/20 pb-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[var(--gold)]">
                    NAVIGASI UNDANGAN
                  </p>
                  <span className="font-serif text-2xl font-medium tracking-tight text-white">
                    {data.coupleTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup menu undangan"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="my-auto flex flex-col gap-3">
                {NAV_SECTIONS.map((sec, idx) => {
                  const isActive = activeSectionId === sec.id;
                  return (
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
                      className={`flex items-baseline gap-4 border-b border-ice/10 pb-2.5 text-left transition-colors ${
                        isActive ? "text-[var(--gold)]" : "hover:text-ice"
                      }`}
                    >
                      <span className="font-mono text-xs text-[var(--gold)]/80">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-serif text-2xl font-medium sm:text-3xl">
                        {sec.label}
                      </span>
                    </motion.button>
                  );
                })}
              </nav>

              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ice/60">
                By Elve · {data.eventDateLabel}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Bottom-right collapsible Guest Badge + Animated Music Button */}
        <div className="pointer-events-auto absolute right-4 bottom-4 flex items-center gap-2 sm:right-6 sm:bottom-6">
          <AnimatePresence initial={false}>
            {!scrolledPast100 ? (
              <motion.div
                key="guest-pill"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.28, ease: EASE_LUXURY }}
                className="overflow-hidden whitespace-nowrap rounded-full border border-white/25 bg-midnight/80 px-3.5 py-2 text-[11px] text-ice shadow-md backdrop-blur-md"
              >
                Tamu: <strong className="text-white">{displayGuestName}</strong>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <button
            type="button"
            onClick={toggleMusic}
            aria-label={musicPlaying ? "Matikan musik" : "Putar musik"}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--gold)]/45 bg-midnight/85 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-[1.06]"
          >
            {musicPlaying ? (
              <span className="flex items-end gap-[2px] h-3.5">
                {[0, 1, 2].map((bar) => (
                  <motion.span
                    key={bar}
                    animate={{ height: ["35%", "100%", "45%"] }}
                    transition={{
                      duration: 0.75 + bar * 0.15,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="w-[2px] rounded-full bg-[var(--gold)]"
                  />
                ))}
              </span>
            ) : (
              <Music className="h-4 w-4 text-ice" />
            )}
          </button>
        </div>
      </div>

      {/* B. Asymmetric Split-Screen Layout */}
      <div className="flex flex-col lg:flex-row">
        {/* Left Living Sticky Panel (~62% Desktop only) */}
        <aside className="relative hidden bg-midnight lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[62%] lg:shrink-0 lg:overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={leftShowcasePhoto}
              initial={{ opacity: 0.35, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 1.1, ease: EASE_LUXURY }}
              style={{ scale: leftPanelScale }}
              className="relative h-full w-full"
            >
              <Image
                src={leftShowcasePhoto}
                alt={data.coupleTitle}
                fill
                priority
                sizes="62vw"
                className="amerta-ken-burns object-cover"
              />
            </motion.div>
          </AnimatePresence>

          {/* Editorial Vignette & Inner Hairline Frame */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/90 via-midnight/20 to-midnight/30" />
          <div className="pointer-events-none absolute inset-6 rounded-[4px] border border-white/15" />

          {/* Top-left Live Chapter Indicator */}
          <div className="absolute top-10 left-12 z-10 flex items-center gap-3 text-white/90">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gold)]/55 bg-midnight/40 font-serif text-xs tracking-wider text-[var(--gold)] backdrop-blur-sm">
              {data.monogram}
            </span>
            <div className="h-px w-8 bg-white/30" />
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-ice/90">
              {String(activeChapterIdx + 1).padStart(2, "0")} · {activeChapter.label}
            </span>
          </div>

          {/* Bottom-left Editorial Caption */}
          <div className="absolute bottom-12 left-12 z-10 max-w-lg text-white">
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
              ELVE EDITORIAL · {data.eventDateLabel}
            </p>
            <h2 className="mt-2 font-serif text-5xl font-medium tracking-tight text-white">
              {data.coupleTitle}
            </h2>
            <p className="mt-3 line-clamp-3 border-l border-[var(--gold)]/50 pl-4 text-sm italic leading-relaxed text-ice/90">
              &ldquo;{data.quote3Lines}&rdquo;
            </p>
          </div>
        </aside>

        {/* Right Scrollable Column (~38% Desktop, 100% Mobile) */}
        <main className="w-full lg:w-[38%] lg:min-w-[420px] lg:border-l lg:border-[var(--border-hairline)]">
          {/* 1. HERO SECTION */}
          <section
            id="inv-hero"
            className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[var(--bg-surface)] px-8 py-28 text-center"
          >
            <Image
              src={heroRightPhoto}
              alt={`${data.coupleTitle} Cover`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover opacity-[0.16] saturate-75"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF8F5]/90 via-white/75 to-[#FAF8F5]/95"
            />
            <div
              aria-hidden="true"
              className="amerta-glow-pulse pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(196,164,114,0.22),transparent_58%)]"
            />

            {/* Corner Ornaments */}
            <motion.div
              initial={{ opacity: 0, x: -24, y: -24 }}
              animate={
                heroOrnamentsReady
                  ? { opacity: 1, x: 0, y: 0 }
                  : { opacity: 0, x: -24, y: -24 }
              }
              transition={{ duration: 0.9, ease: EASE_LUXURY }}
              className="pointer-events-none absolute top-5 left-5 z-10 text-[var(--gold)]"
            >
              <CornerOrnament className="amerta-float-sway h-20 w-20 sm:h-24 sm:w-24" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 24, y: 24 }}
              animate={
                heroOrnamentsReady
                  ? { opacity: 1, x: 0, y: 0 }
                  : { opacity: 0, x: 24, y: 24 }
              }
              transition={{ duration: 0.9, delay: 0.12, ease: EASE_LUXURY }}
              className="pointer-events-none absolute right-5 bottom-16 z-10 text-[var(--gold)]"
            >
              <CornerOrnament className="amerta-float-sway h-20 w-20 sm:h-24 sm:w-24" flip />
            </motion.div>

            <div className="relative z-20 mx-auto max-w-sm space-y-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[var(--gold)]">
                UNDANGAN PERNIKAHAN
              </p>
              <h2 className="font-serif text-4xl font-medium tracking-tight text-[var(--text-primary)] sm:text-5xl">
                {data.coupleTitle}
              </h2>
              <EditorialDivider />
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                {data.eventDateLabel} · {data.eventLocationLabel}
              </p>
              <p className="pt-2 font-serif text-base italic leading-relaxed text-[var(--text-muted)]">
                &ldquo;{data.quote3Lines}&rdquo;
              </p>
            </div>

            {/* Scroll-Down Indicator */}
            <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.28em] text-[var(--text-muted)]/70">
                Gulir
              </span>
              <div className="flex h-9 w-5 justify-center rounded-full border border-[var(--gold)]/60 p-1">
                <motion.span
                  animate={{ y: [0, 12, 0] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="h-1.5 w-1 rounded-full bg-[var(--accent)]"
                />
              </div>
            </div>
          </section>

          {/* 2. PROFIL MEMPELAI */}
          <section
            id="inv-couple"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-24 text-center"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-14">
              <motion.div {...FADE_UP_VIEWPORT}>
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  MEMPELAI BERBAHAGIA
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami bermaksud menyelenggarakan pernikahan putra-putri kami:
                </p>

                {/* Groom Arch Portrait with Double-Ring Editorial Frame */}
                <div className="relative mx-auto mt-8 w-52">
                  <CornerOrnament className="amerta-float-slow absolute -top-5 -left-5 z-10 h-16 w-16 text-[var(--gold)]" />
                  <div className="pointer-events-none absolute -inset-2 rounded-t-full rounded-b-[10px] border border-[var(--gold)]/35" />
                  <div className="group relative z-20 aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[6px] border border-[var(--border-hairline)] bg-white shadow-sm">
                    <Image
                      src={data.groomPhoto}
                      alt={data.groomName}
                      fill
                      sizes="208px"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>
                <div className="mx-auto mt-5 max-w-[290px] rounded-2xl border border-[var(--border-hairline)] bg-white/85 px-5 py-5 shadow-xs backdrop-blur-xs">
                  <h3 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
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
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/40 bg-white px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] shadow-2xs transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      <AtSign className="h-3 w-3" />
                      <span>Instagram</span>
                    </a>
                  ) : null}
                </div>
              </motion.div>

              {/* Ornamental '&' Divider */}
              <div className="flex items-center gap-4">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--gold)]/45 to-[var(--gold)]/45" />
                <span className="amerta-breathe font-serif text-4xl italic text-[var(--gold)]">
                  &amp;
                </span>
                <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--gold)]/45 to-[var(--gold)]/45" />
              </div>

              <motion.div {...FADE_UP_VIEWPORT}>
                {/* Bride Arch Portrait */}
                <div className="relative mx-auto w-52">
                  <CornerOrnament
                    className="amerta-float-slow absolute -right-5 -bottom-5 z-10 h-16 w-16 text-[var(--gold)]"
                    flip
                  />
                  <div className="pointer-events-none absolute -inset-2 rounded-t-full rounded-b-[10px] border border-[var(--gold)]/35" />
                  <div className="group relative z-20 aspect-[3/4] overflow-hidden rounded-t-full rounded-b-[6px] border border-[var(--border-hairline)] bg-white shadow-sm">
                    <Image
                      src={data.bridePhoto}
                      alt={data.brideName}
                      fill
                      sizes="208px"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                </div>
                <div className="mx-auto mt-5 max-w-[290px] rounded-2xl border border-[var(--border-hairline)] bg-white/85 px-5 py-5 shadow-xs backdrop-blur-xs">
                  <h3 className="font-serif text-2xl font-medium text-[var(--text-primary)]">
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
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/40 bg-white px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] shadow-2xs transition-all hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                    >
                      <AtSign className="h-3 w-3" />
                      <span>Instagram</span>
                    </a>
                  ) : null}
                </div>
              </motion.div>
            </div>
          </section>

          {/* 3. LOVE STORY — Interactive Magazine Chapter Dossier */}
          <section
            id="inv-story"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-24"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-7">
              <motion.div {...FADE_UP_VIEWPORT} className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  PERJALANAN KAMI
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Love Story
                </h3>
                <div className="mt-3">
                  <EditorialDivider />
                </div>
              </motion.div>

              {(() => {
                const stories = data.loveStories.slice(0, 4);
                const safeIdx = Math.min(
                  activeStoryIdx,
                  Math.max(0, stories.length - 1)
                );
                const activeStory = stories[safeIdx];
                if (!activeStory) return null;
                const storyPhoto =
                  activeStory.photo?.trim() ||
                  data.galleryPhotos[1 + safeIdx] ||
                  data.galleryPhotos[safeIdx] ||
                  data.coverPhoto;

                return (
                  <div className="space-y-5">
                    {/* Horizontal Editorial Chapter Tabs */}
                    <div className="grid grid-cols-4 border-b border-[var(--border-hairline)]">
                      {stories.map((story, idx) => {
                        const isActive = idx === safeIdx;
                        return (
                          <button
                            key={`${story.year}-${idx}`}
                            type="button"
                            onClick={() => setActiveStoryIdx(idx)}
                            className={`relative pb-3 text-center transition-colors ${
                              isActive
                                ? "text-[var(--text-primary)]"
                                : "text-[var(--text-muted)]/70 hover:text-[var(--text-primary)]"
                            }`}
                          >
                            <span className="block font-mono text-[9px] uppercase tracking-[0.18em]">
                              0{idx + 1}
                            </span>
                            <span className="mt-0.5 block font-serif text-sm font-medium">
                              {story.year}
                            </span>
                            {isActive ? (
                              <motion.span
                                layoutId="svaraStoryTab"
                                transition={{
                                  type: "spring",
                                  stiffness: 340,
                                  damping: 30,
                                }}
                                className="absolute inset-x-1 bottom-0 h-[2px] bg-[var(--gold)]"
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>

                    {/* Magazine Editorial Spread Card */}
                    <AnimatePresence mode="wait">
                      <motion.article
                        key={`svara-story-${safeIdx}`}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.36, ease: EASE_LUXURY }}
                        className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-base)]/80 p-3 shadow-sm"
                      >
                        {/* Matted Editorial Photo Frame */}
                        <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-t-[20px] rounded-b-lg border border-[var(--gold)]/25 bg-white p-1.5">
                          <div className="relative h-full w-full overflow-hidden rounded-t-[16px] rounded-b-md">
                            <Image
                              src={storyPhoto}
                              alt={activeStory.title}
                              fill
                              sizes="360px"
                              className="object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-midnight/75 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-ice backdrop-blur-xs">
                              Chapter 0{safeIdx + 1}
                            </span>
                          </div>
                        </div>

                        {/* Clean Non-Overlapping Story Body */}
                        <div className="px-3 pt-4 pb-2 text-left">
                          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--gold)]">
                            <span>{activeStory.year}</span>
                            <span className="h-px flex-1 bg-[var(--gold)]/35" />
                            <span className="text-[var(--text-muted)]">
                              0{safeIdx + 1} / 0{stories.length}
                            </span>
                          </div>
                          <h4 className="mt-2 font-serif text-2xl font-medium text-[var(--text-primary)]">
                            {activeStory.title}
                          </h4>
                          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                            {activeStory.body}
                          </p>

                          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3.5">
                            <button
                              type="button"
                              aria-label="Bab sebelumnya"
                              onClick={() =>
                                setActiveStoryIdx(
                                  (safeIdx - 1 + stories.length) % stories.length
                                )
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--gold)]/40 bg-white text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <div className="flex items-center gap-1.5">
                              {stories.map((_, i) => (
                                <button
                                  key={`sv-dot-${i}`}
                                  type="button"
                                  aria-label={`Pilih bab ${i + 1}`}
                                  onClick={() => setActiveStoryIdx(i)}
                                  className={`h-1.5 rounded-full transition-all ${
                                    i === safeIdx
                                      ? "w-5 bg-[var(--accent)]"
                                      : "w-1.5 bg-[var(--gold)]/40 hover:bg-[var(--gold)]"
                                  }`}
                                />
                              ))}
                            </div>
                            <button
                              type="button"
                              aria-label="Bab berikutnya"
                              onClick={() =>
                                setActiveStoryIdx((safeIdx + 1) % stories.length)
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--gold)]/40 bg-[var(--accent)] text-white transition hover:bg-midnight"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    </AnimatePresence>
                  </div>
                );
              })()}
            </div>
          </section>

          {/* 4. COUNTDOWN / SAVE THE DATE (Editorial Glass Cards) */}
          <section
            id="inv-countdown"
            className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-24 text-center"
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
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F8F6F1]/85 via-[#F8F6F1]/75 to-[#F8F6F1]/90"
            />
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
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
                    className="flex flex-col items-center justify-center rounded-lg border border-[var(--gold)]/30 bg-white/75 py-3.5 shadow-2xs backdrop-blur-sm"
                  >
                    <span className="font-serif text-3xl font-medium text-[var(--text-primary)]">
                      {String(unit.value).padStart(2, "0")}
                    </span>
                    <span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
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
                className="relative mt-8 inline-flex min-h-[46px] items-center gap-2 overflow-hidden rounded-full bg-[var(--accent)] px-7 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-white shadow-md transition-all hover:scale-[1.02] hover:bg-midnight"
              >
                <span
                  aria-hidden="true"
                  className="amerta-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                />
                <CalendarPlus className="relative z-10 h-3.5 w-3.5 text-[var(--gold)]" />
                <span className="relative z-10">Simpan di Kalender</span>
              </a>
            </motion.div>
          </section>

          {/* 5. DATE & PLACE */}
          <section
            id="inv-events"
            className="relative overflow-x-hidden bg-[var(--bg-surface)] px-6 pt-12 pb-24 text-center"
          >
            <svg
              viewBox="0 0 400 28"
              fill="none"
              aria-hidden="true"
              className="mx-auto mb-10 w-full text-[var(--gold)]/45"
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
              className="pointer-events-none absolute top-24 -left-6 z-10 text-[var(--gold)]/35"
            >
              <CornerOrnament className="h-20 w-20" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.8, ease: EASE_LUXURY }}
              className="pointer-events-none absolute right-0 bottom-12 z-10 text-[var(--gold)]/35"
            >
              <CornerOrnament className="h-20 w-20" flip />
            </motion.div>

            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-8"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  RANGKAIAN ACARA
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Waktu &amp; Tempat
                </h3>
              </div>

              {data.event1Enabled !== false && (
                <div className="relative space-y-4 overflow-hidden rounded-2xl border border-[var(--gold)]/35 bg-white/92 p-6 shadow-xs backdrop-blur-xs">
                  <span
                    aria-hidden="true"
                    className="amerta-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--gold)]/12 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-xl border border-[var(--border-hairline)]"
                  />
                  <span className="relative font-mono text-[9px] uppercase tracking-[0.24em] text-[var(--gold)]">
                    BAGIAN I
                  </span>
                  <h4 className="relative font-serif text-2xl font-medium text-[var(--text-primary)]">
                    {data.akadTitle}
                  </h4>
                  <p className="relative text-xs leading-relaxed text-[var(--text-muted)]">
                    {data.akadInfo}
                  </p>
                  <a
                    href={data.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-white px-5 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-all hover:bg-[var(--accent)] hover:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Lihat Lokasi</span>
                  </a>
                </div>
              )}

              {data.event2Enabled !== false && (
                <div className="relative space-y-4 overflow-hidden rounded-2xl border border-[var(--gold)]/35 bg-white/92 p-6 shadow-xs backdrop-blur-xs">
                  <span
                    aria-hidden="true"
                    className="amerta-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--gold)]/12 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-xl border border-[var(--border-hairline)]"
                  />
                  <span className="relative font-mono text-[9px] uppercase tracking-[0.24em] text-[var(--gold)]">
                    {data.event1Enabled !== false ? "BAGIAN II" : "BAGIAN I"}
                  </span>
                  <h4 className="relative font-serif text-2xl font-medium text-[var(--text-primary)]">
                    {data.resepsiTitle}
                  </h4>
                  <p className="relative text-xs leading-relaxed text-[var(--text-muted)]">
                    {data.resepsiInfo}
                  </p>
                  <a
                    href={data.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--accent)]/35 bg-white px-5 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-all hover:bg-[var(--accent)] hover:text-white"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Buka Google Maps</span>
                  </a>
                </div>
              )}
            </motion.div>
          </section>

          {/* 6. DRESS CODE GUIDE */}
          <section className="relative overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] pt-20 pb-0 text-center">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-6 px-6"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  DRESS CODE GUIDE
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  {data.dressCodeTitle?.trim() || "Palet Busana Tamu"}
                </h3>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-5">
                {data.dressCodeColors.slice(0, 5).map((swatch) => (
                  <div
                    key={swatch.name}
                    className="group flex flex-col items-center gap-2"
                  >
                    <span
                      style={{ backgroundColor: swatch.hex }}
                      className="h-11 w-11 rounded-full border-2 border-white shadow-sm ring-1 ring-[var(--gold)]/30 transition-transform duration-300 group-hover:scale-110"
                    />
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                      {swatch.name}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="relative mt-9 aspect-[4/3] w-full overflow-hidden">
              <Image
                src={data.dressCodePhoto}
                alt="Inspirasi palet busana tamu"
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
          </section>

          {/* 7. LIVE STREAMING */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-16 text-left">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-4"
            >
              <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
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
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-2 font-mono text-[11px] uppercase tracking-wider text-white transition-all hover:scale-[1.02] hover:bg-midnight"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Tonton Live</span>
              </a>
            </motion.div>
          </section>

          {/* 8. VIDEO HIGHLIGHT */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 space-y-4 text-center"
            >
              <p className="px-6 font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                VIDEO HIGHLIGHT
              </p>
              <div className="relative aspect-video w-full overflow-hidden bg-midnight shadow-sm">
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

          {/* 9. GALERI / OUR MOMENT — Curated 12-Col Editorial Art-Book Layout */}
          <section
            id="inv-gallery"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-24"
          >
            <div className="relative z-20 mx-auto max-w-sm space-y-6">
              <motion.div {...FADE_UP_VIEWPORT} className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  OUR MOMENT
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Galeri Foto
                </h3>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Ketuk foto untuk memperbesar
                </p>
              </motion.div>

              <div className="grid grid-cols-12 gap-3">
                {curatedGalleryPhotos.map((src, idx) => {
                  const layoutPattern = [
                    "col-span-12 aspect-[16/10] rounded-t-[28px] rounded-b-xl",
                    "col-span-7 aspect-[3/4] rounded-xl",
                    "col-span-5 aspect-[4/5] self-end rounded-xl",
                    "col-span-5 aspect-[4/5] rounded-xl",
                    "col-span-7 aspect-[4/3] rounded-xl",
                    "col-span-12 aspect-[21/10] rounded-xl",
                  ];
                  const tileClass =
                    layoutPattern[idx % layoutPattern.length] ??
                    "col-span-6 aspect-[4/5] rounded-xl";
                  return (
                    <motion.button
                      key={`art-${src}-${idx}`}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      initial={{ opacity: 0, y: 18, scale: 0.97 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{
                        duration: 0.65,
                        delay: (idx % 6) * 0.06,
                        ease: EASE_LUXURY,
                      }}
                      className={`group relative overflow-hidden border border-[var(--border-hairline)] bg-white p-1.5 shadow-xs transition-colors hover:border-[var(--gold)]/60 focus:outline-none ${tileClass}`}
                    >
                      <div className="relative h-full w-full overflow-hidden rounded-[inherit]">
                        <Image
                          src={src}
                          alt={`Momen ${idx + 1}`}
                          fill
                          sizes={idx % 6 === 0 || idx % 6 === 5 ? "380px" : "240px"}
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 11. CLOSING QUOTE */}
          <section className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] pt-20 pb-0 text-center">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm px-6 pb-16"
            >
              <div className="relative mx-auto mb-8 aspect-[16/10] w-full overflow-hidden rounded-[10px] border border-[var(--gold)]/30 p-1.5 shadow-xs">
                <div className="relative h-full w-full overflow-hidden rounded-[6px]">
                  <Image
                    src={closingPhoto}
                    alt="Momen penutup"
                    fill
                    sizes="380px"
                    className="object-cover"
                  />
                </div>
              </div>
              <p className="font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
                &ldquo;{data.closingQuote}&rdquo;
              </p>
              <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">
                — {data.closingQuoteSource}
              </p>
            </motion.div>

            <div className="flex w-full items-center justify-center border-y border-[var(--border-hairline)] bg-[var(--bg-base)] py-3.5 font-mono text-[10px] uppercase tracking-[0.38em] text-[var(--gold)]">
              · &nbsp; {data.monogram} &nbsp; · &nbsp; ELVE &nbsp; ·
            </div>
          </section>

          {/* 12. RSVP & WISHES (Tactile Pills + Confirmation Toast + Likeable Wishes) */}
          <section
            id="inv-rsvp"
            className="relative overflow-x-hidden bg-[var(--bg-surface)] px-6 py-24"
          >
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm"
            >
              <div className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  RSVP &amp; WISHES
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Ucapan &amp; Kehadiran
                </h3>
              </div>

              <form onSubmit={handleRsvpSubmit} className="mt-8 space-y-4">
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
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-base)] px-3.5 text-sm transition-colors focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    Konfirmasi Kehadiran
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "hadir", label: "Hadir" },
                      { value: "ragu", label: "Masih Ragu" },
                      { value: "tidak", label: "Berhalangan" },
                    ].map((opt) => {
                      const active = rsvpStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setRsvpStatus(opt.value as "hadir" | "ragu" | "tidak")
                          }
                          className={`min-h-[40px] rounded-lg border px-2 font-mono text-[10px] uppercase tracking-wider transition-all ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs"
                              : "border-[var(--border-hairline)] bg-[var(--bg-base)] text-[var(--text-muted)] hover:border-[var(--gold)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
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
                    className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-base)] p-3.5 text-sm transition-colors focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-white shadow-sm transition-all hover:scale-[1.01] hover:bg-midnight"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Kirim Ucapan</span>
                </button>

                <AnimatePresence>
                  {rsvpSubmitted ? (
                    <motion.p
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="rounded-lg border border-[var(--gold)]/40 bg-[var(--bg-base)] px-3.5 py-2.5 text-center text-xs text-[var(--accent)]"
                    >
                      Terima kasih atas doa restu &amp; konfirmasi Anda.
                    </motion.p>
                  ) : null}
                </AnimatePresence>
              </form>

              <div className="mt-9 space-y-3 border-t border-[var(--border-hairline)] pt-6">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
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
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-base)]/55 p-4 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/35 bg-white font-serif text-xs font-semibold text-[var(--accent)]">
                              {w.name.charAt(0).toUpperCase()}
                            </span>
                            <strong className="font-medium text-[var(--text-primary)]">
                              {w.name}
                            </strong>
                          </div>
                          <span className="rounded-full border border-[var(--border-hairline)] bg-white px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--accent-soft)]">
                            {w.status}
                          </span>
                        </div>
                        <p className="mt-2.5 pl-9 leading-relaxed text-[var(--text-muted)]">
                          {w.message}
                        </p>
                        <div className="mt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggleLikeWish(w.id)}
                            aria-label="Sukai ucapan"
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] transition-colors ${
                              w.liked
                                ? "text-rose-500"
                                : "text-[var(--text-muted)]/60 hover:text-rose-400"
                            }`}
                          >
                            <Heart
                              className={`h-3 w-3 ${w.liked ? "fill-rose-500" : ""}`}
                            />
                          </button>
                        </div>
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

          {/* 13. WEDDING GIFT (Luxury Keepsake Digital Card) */}
          <section
            id="inv-gift"
            className="relative overflow-x-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-base)] px-6 py-24 text-center"
          >
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-6"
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
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--gold)]">
                  WEDDING GIFT
                </p>
                <h3 className="mt-2 font-serif text-3xl font-medium text-[var(--text-primary)]">
                  Tanda Kasih
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  Doa restu Anda merupakan karunia terindah. Apabila berkenan memberikan tanda kasih, dapat disalurkan melalui rekening berikut:
                </p>
              </div>

              {/* Luxury Editorial Bank Cards */}
              {giftAccounts.length > 0 ? (
                <div className="space-y-3">
                  {giftAccounts.map((acc, idx) => {
                    const copyKey = `acc-${idx}`;
                    const isCopied = copiedGiftKey === copyKey;
                    return (
                      <div
                        key={`${acc.bankName}-${acc.accountNumber}-${idx}`}
                        className="relative overflow-hidden rounded-xl bg-gradient-to-br from-midnight via-[#16364D] to-[#0F4C75] p-5 text-left text-white shadow-lg"
                      >
                        <div className="pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full bg-[var(--gold)]/15 blur-xl" />
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[var(--gold)]">
                            {acc.bankName}
                          </span>
                          <span className="font-serif text-sm tracking-widest text-white/75">
                            {data.monogram}
                          </span>
                        </div>
                        <p className="mt-4 font-mono text-base font-semibold tracking-wider text-white">
                          {acc.accountNumber}
                        </p>
                        <p className="mt-1 font-serif text-xs italic text-ice/80">
                          a.n. {acc.accountHolder}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyText(copyKey, acc.accountNumber)
                          }
                          className="mt-4 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 font-mono text-[10px] font-medium uppercase tracking-wider text-white transition-all hover:bg-white/20"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              <span>Nomor Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[var(--gold)]" />
                              <span>Salin Nomor Rekening</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-5 text-xs text-[var(--text-muted)]">
                  Belum ada data rekening. Silakan isi di form Hadiah &amp; Amplop Digital.
                </div>
              )}

              {giftShipping ? (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-white p-4 text-left shadow-xs">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">
                    Kirim Kado
                  </p>
                  {giftShipping.recipientName ? (
                    <p className="mt-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      {giftShipping.recipientName}
                      {giftShipping.phone ? ` (${giftShipping.phone})` : ""}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {giftShipping.address}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyText(
                        "shipping",
                        [
                          giftShipping.recipientName,
                          giftShipping.phone,
                          giftShipping.address,
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      )
                    }
                    className="mt-3 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--accent)] px-3.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-all hover:bg-[var(--bg-base)]"
                  >
                    {copiedGiftKey === "shipping" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>Alamat Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Salin Alamat</span>
                      </>
                    )}
                  </button>
                </div>
              ) : null}

              {giftConfirmWaUrl ? (
                <a
                  href={giftConfirmWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 font-mono text-[10px] font-medium uppercase tracking-wider text-white transition-all hover:bg-midnight"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[var(--gold)]" />
                  <span>Konfirmasi via WhatsApp</span>
                </a>
              ) : null}
            </motion.div>
          </section>

          {/* 14. CLOSING & FOOTER */}
          <footer className="relative overflow-x-hidden border-t border-[var(--gold)]/20 bg-midnight px-6 py-24 text-center text-white">
            <motion.div
              {...FADE_UP_VIEWPORT}
              className="relative z-20 mx-auto max-w-sm space-y-5"
            >
              <div className="mx-auto flex h-20 w-16 items-center justify-center rounded-t-full rounded-b-[4px] border border-[var(--gold)]/55 bg-white/5 font-serif text-xl tracking-widest text-ice">
                {data.monogram}
              </div>
              <p className="text-xs leading-relaxed text-ice/80">
                Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
              </p>
              <p className="font-serif text-3xl font-medium text-white">
                {data.coupleTitle}
              </p>
              <EditorialDivider />
            </motion.div>
          </footer>
          <AmertaWatermarkFooter
            coupleTitle={data.coupleTitle}
            theme={{
              bg: "#0B1A26",
              text: "#FFFFFF",
              muted: "#CBD5E1",
              accent: "#C9A96E",
              border: "rgba(201, 169, 110, 0.3)",
              isDark: true,
            }}
          />
        </main>
      </div>

      {/* Fullscreen Interactive Gallery Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && lightboxPhotos[lightboxIdx] ? (
          <motion.div
            key="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/95 p-4 backdrop-blur-md sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Tutup galeri"
              className="absolute top-5 right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((prev) =>
                  prev === null
                    ? null
                    : (prev - 1 + lightboxPhotos.length) % lightboxPhotos.length
                );
              }}
              aria-label="Foto sebelumnya"
              className="absolute left-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.div
              key={lightboxPhotos[lightboxIdx]}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: EASE_LUXURY }}
              onClick={(e) => e.stopPropagation()}
              className="relative h-[78vh] w-full max-w-3xl overflow-hidden rounded-lg"
            >
              <Image
                src={lightboxPhotos[lightboxIdx]}
                alt={`Galeri ${lightboxIdx + 1}`}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </motion.div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIdx((prev) =>
                  prev === null ? null : (prev + 1) % lightboxPhotos.length
                );
              }}
              aria-label="Foto berikutnya"
              className="absolute right-4 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 font-mono text-[11px] tracking-[0.25em] text-ice/80">
              {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
              {String(lightboxPhotos.length).padStart(2, "0")}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}