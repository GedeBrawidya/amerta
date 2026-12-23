"use client";
/* eslint @next/next/no-img-element: off -- Cloudinary URLs are configured as direct invitation assets. */

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowUp,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  MapPin,
  Menu,
  Pause,
  Play,
  Send,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type TouchEvent,
} from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  CHINESE_CLASSIC_ASSETS,
  INITIAL_CHINESE_GUESTBOOK,
  chineseClassicData,
  type ChineseClassicGuestbookEntry,
} from "../cs-data";

const EASE_IMPERIAL = [0.22, 1, 0.36, 1] as const;
const GUESTBOOK_STORAGE_KEY = "elve_chinese_classic_photo_rsvp_v1";
const MAX_GALLERY_PHOTOS = 6;

const VIDEO_EXT_PATTERN = /\.(mp4|webm|mov|m4v|avi|mkv|ogv)(\?.*|#.*)?$/i;
const VIDEO_HOST_PATTERN =
  /(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com|vm\.tiktok\.com)/i;

/**
 * Rejects any video URL or video hosting link so the template stays strictly photo-only.
 */
export function sanitizePhotoUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (VIDEO_EXT_PATTERN.test(trimmed)) return null;
  if (VIDEO_HOST_PATTERN.test(trimmed)) return null;
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return null;
}

interface ChineseClassicPhotoTemplateProps {
  data?: Partial<InvitationData>;
  guestName?: string;
}

function useGuzheng(audioUrl?: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const stopSynth = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => undefined);
      ctxRef.current = null;
    }
  }, []);

  const startSynth = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
      let step = 0;

      const pluck = () => {
        if (!ctxRef.current || ctx.state === "closed") return;
        const now = ctx.currentTime;
        const freq = notes[step % notes.length];
        step += 1;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.3);
      };

      pluck();
      timerRef.current = window.setInterval(pluck, 1900);
    } catch {
      // Ignore autoplay errors gracefully
    }
  }, []);

  const start = useCallback(() => {
    if (audioUrl && audioUrl.trim()) {
      try {
        if (!audioRef.current) {
          audioRef.current = new Audio(audioUrl.trim());
          audioRef.current.loop = true;
          audioRef.current.volume = 0.45;
        }
        void audioRef.current.play().catch(() => startSynth());
        setPlaying(true);
        return;
      } catch {
        // Fallback to synth
      }
    }
    startSynth();
    setPlaying(true);
  }, [audioUrl, startSynth]);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    stopSynth();
    setPlaying(false);
  }, [stopSynth]);

  const toggle = useCallback(() => {
    if (playing) {
      stop();
    } else {
      start();
    }
  }, [playing, start, stop]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopSynth();
    };
  }, [stopSynth]);

  return { playing, start, stop, toggle };
}

function useCountdown(targetIso: string) {
  const [left, setLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const target = new Date(targetIso).getTime();
    const update = () => {
      if (Number.isNaN(target)) return;
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / 86_400_000);
      const hours = Math.floor((diff / 3_600_000) % 24);
      const minutes = Math.floor((diff / 60_000) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setLeft({ days, hours, minutes, seconds });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return left;
}

function buildGoogleCalendarUrl(
  title: string,
  targetIso: string,
  details: string,
  location: string
): string {
  const start = new Date(targetIso);
  if (Number.isNaN(start.getTime())) {
    return "https://calendar.google.com";
  }
  const end = new Date(start.getTime() + 3 * 3_600_000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(start)}/${fmt(end)}`,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function CornerFrames({ sizeClass = "h-9 w-9" }: { sizeClass?: string }) {
  return (
    <>
      <img
        src={CHINESE_CLASSIC_ASSETS.cornerFrame}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 left-2 ${sizeClass} object-contain opacity-75`}
      />
      <img
        src={CHINESE_CLASSIC_ASSETS.cornerFrame}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 right-2 ${sizeClass} -scale-x-100 object-contain opacity-75`}
      />
      <img
        src={CHINESE_CLASSIC_ASSETS.cornerFrame}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2 left-2 ${sizeClass} -scale-y-100 object-contain opacity-75`}
      />
      <img
        src={CHINESE_CLASSIC_ASSETS.cornerFrame}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute right-2 bottom-2 ${sizeClass} -scale-100 object-contain opacity-75`}
      />
    </>
  );
}

function GroundedLanterns({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between border-t border-[#D4AF37]/45 px-5 sm:px-7"
    >
      {[0, 1].map((idx) => (
        <motion.div
          key={idx}
          className="flex origin-top flex-col items-center"
          animate={
            reducedMotion
              ? undefined
              : { rotate: idx === 0 ? [-1.2, 1.2, -1.2] : [1.2, -1.2, 1.2] }
          }
          transition={
            reducedMotion
              ? undefined
              : {
                  duration: 7.5,
                  ease: "easeInOut",
                  repeat: Infinity,
                }
          }
        >
          <span className="h-3 w-[1.5px] bg-[#D4AF37]/75" />
          <img
            src={CHINESE_CLASSIC_ASSETS.hangingLantern}
            alt=""
            className="h-14 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
          />
        </motion.div>
      ))}
    </div>
  );
}

function KnotDivider({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
    <motion.div
      initial={reducedMotion ? undefined : { opacity: 0, scaleX: 0 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.7, ease: EASE_IMPERIAL }}
      className="mx-auto mt-3 flex justify-center"
    >
      <img
        src={CHINESE_CLASSIC_ASSETS.dividerKnot}
        alt=""
        aria-hidden="true"
        className="h-5 w-44 object-contain opacity-90"
      />
    </motion.div>
  );
}

function CountdownUnit({
  value,
  label,
  reducedMotion,
}: {
  value: number;
  label: string;
  reducedMotion: boolean | null;
}) {
  const display = String(value).padStart(2, "0");
  return (
    <div className="relative flex flex-col items-center rounded-lg border border-[#D4AF37]/35 bg-[#110D0D]/80 px-2 py-3 backdrop-blur-sm">
      <div className="relative h-8 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={display}
            initial={reducedMotion ? undefined : { y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reducedMotion ? undefined : { y: 8, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_IMPERIAL }}
            className="block font-mono text-2xl font-semibold text-[#E7CA7E] tabular-nums"
          >
            {display}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.28em] text-[#CBBFA8]">
        {label}
      </span>
    </div>
  );
}

const SECTION_NAV = [
  { id: "ccp-hero", label: "Beranda" },
  { id: "ccp-couple", label: "Mempelai" },
  { id: "ccp-event", label: "Acara" },
  { id: "ccp-story", label: "Kisah" },
  { id: "ccp-gallery", label: "Galeri" },
  { id: "ccp-angpao", label: "Angpao" },
  { id: "ccp-rsvp", label: "RSVP" },
] as const;

export function CspTemplate({
  data,
  guestName: propGuestName,
}: ChineseClassicPhotoTemplateProps) {
  const reducedMotion = useReducedMotion();
  const base = chineseClassicData.invitation;

  const inv: InvitationData = useMemo(
    () => ({
      ...base,
      ...data,
      loveStories:
        data?.loveStories && data.loveStories.length > 0
          ? data.loveStories
          : base.loveStories,
    }),
    [base, data]
  );

  // Strict max 9 photo slots: 1 Cover + 1 Groom + 1 Bride + max 6 Gallery
  const coverPhoto =
    sanitizePhotoUrl(inv.coverPhoto) ?? CHINESE_CLASSIC_ASSETS.bannerPavilion;
  const groomPhoto =
    sanitizePhotoUrl(inv.groomPhoto) ?? CHINESE_CLASSIC_ASSETS.frameCouple;
  const bridePhoto =
    sanitizePhotoUrl(inv.bridePhoto) ?? CHINESE_CLASSIC_ASSETS.frameCouple;

  const galleryPhotos = useMemo(() => {
    const valid = (inv.galleryPhotos ?? [])
      .map((url) => sanitizePhotoUrl(url))
      .filter((u): u is string => Boolean(u));
    return valid.slice(0, MAX_GALLERY_PHOTOS);
  }, [inv.galleryPhotos]);

  const [urlGuest, setUrlGuest] = useState<string>("");
  const [opened, setOpened] = useState(false);
  const [openingDoors, setOpeningDoors] = useState(false);
  const [activeEventTab, setActiveEventTab] = useState<"event1" | "event2">(
    "event1"
  );
  const [angpaoOpen, setAngpaoOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [nearFooter, setNearFooter] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const [guestbook, setGuestbook] = useState<ChineseClassicGuestbookEntry[]>(
    INITIAL_CHINESE_GUESTBOOK
  );
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState<
    "Hadir" | "Masih Ragu" | "Berhalangan"
  >("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState("");

  const scrollPanelRef = useRef<HTMLDivElement | null>(null);
  const footerSentinelRef = useRef<HTMLDivElement | null>(null);
  const autoScrollRef = useRef<number | null>(null);

  const guzheng = useGuzheng(inv.audioUrl);
  const countdown = useCountdown(inv.targetDateIso);

  const resolvedGuestName =
    urlGuest || propGuestName || inv.guestName || "Bapak/Ibu/Saudara/i";

  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        inv,
        base.giftAccounts ?? [],
        inv.coupleTitle || "Kevin & Mei"
      ),
    [base.giftAccounts, inv]
  );

  const giftShipping = useMemo(
    () => resolveGiftShipping(inv, base.giftShipping),
    [base.giftShipping, inv]
  );

  const waConfirmUrl = useMemo(
    () =>
      buildGiftConfirmWaUrl(
        inv.giftConfirmWaNumber,
        inv.coupleTitle,
        "Angpao Digital"
      ),
    [inv.coupleTitle, inv.giftConfirmWaNumber]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const to = params.get("to")?.trim();
      if (to) setUrlGuest(to);
    } catch {
      // Ignore query parse error
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(GUESTBOOK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChineseClassicGuestbookEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setGuestbook(parsed);
        }
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    if (!opened) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
  }, [opened]);

  useEffect(() => {
    if (!opened || !footerSentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setNearFooter(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 }
    );
    observer.observe(footerSentinelRef.current);
    return () => observer.disconnect();
  }, [opened]);

  useEffect(() => {
    if (!autoScroll || !opened) {
      if (autoScrollRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRef.current);
        autoScrollRef.current = null;
      }
      return;
    }

    const step = () => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      if (isDesktop && scrollPanelRef.current) {
        const el = scrollPanelRef.current;
        if (el.scrollTop + el.clientHeight < el.scrollHeight - 2) {
          el.scrollTop += 0.85;
          autoScrollRef.current = window.requestAnimationFrame(step);
        } else {
          setAutoScroll(false);
        }
      } else {
        if (
          window.scrollY + window.innerHeight <
          document.documentElement.scrollHeight - 2
        ) {
          window.scrollBy({ top: 0.85 });
          autoScrollRef.current = window.requestAnimationFrame(step);
        } else {
          setAutoScroll(false);
        }
      }
    };

    autoScrollRef.current = window.requestAnimationFrame(step);
    return () => {
      if (autoScrollRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRef.current);
        autoScrollRef.current = null;
      }
    };
  }, [autoScroll, opened]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (lightboxIdx === null || galleryPhotos.length === 0) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      }
      if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % galleryPhotos.length
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIdx, galleryPhotos.length]);

  const handleOpenInvitation = () => {
    if (openingDoors || opened) return;
    setOpeningDoors(true);
    guzheng.start();
    const delay = reducedMotion ? 80 : 1050;
    window.setTimeout(() => {
      setOpened(true);
    }, delay);
  };

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`${label} berhasil disalin`);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2000);
    } catch {
      showToast(`Gagal menyalin ${label.toLowerCase()}`);
    }
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    setAutoScroll(false);
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
  };

  const scrollToTop = () => {
    setAutoScroll(false);
    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    if (isDesktop && scrollPanelRef.current) {
      scrollPanelRef.current.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const handleRsvpSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = rsvpName.trim();
    const cleanMsg = rsvpMessage.trim();
    if (!cleanName || !cleanMsg) {
      showToast("Mohon lengkapi nama dan ucapan Anda");
      return;
    }

    const entry: ChineseClassicGuestbookEntry = {
      id: `wish-${Date.now()}`,
      name: cleanName,
      attendance: rsvpAttendance,
      guests: rsvpAttendance === "Berhalangan" ? 0 : rsvpGuests,
      message: cleanMsg,
      createdAt: "Baru saja",
    };

    const next = [entry, ...guestbook];
    setGuestbook(next);
    try {
      window.localStorage.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }

    setRsvpName("");
    setRsvpMessage("");
    setRsvpGuests(1);
    setRsvpAttendance("Hadir");
    showToast("Terima kasih, doa & RSVP Anda telah tersimpan");
  };

  const handleTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (touchStartXRef.current === null || lightboxIdx === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    if (Math.abs(delta) > 45 && galleryPhotos.length > 1) {
      if (delta > 0) {
        setLightboxIdx(
          (lightboxIdx - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      } else {
        setLightboxIdx((lightboxIdx + 1) % galleryPhotos.length);
      }
    }
    touchStartXRef.current = null;
  };

  const currentEvent =
    activeEventTab === "event1"
      ? {
          title: inv.akadTitle,
          date: inv.event1Date || inv.eventDateLabel,
          time: inv.event1Time || "09.00 – 11.30 WIB",
          venue: inv.event1Venue || inv.eventLocationLabel,
          address:
            inv.event1Address ||
            "Jl. Jend. Sudirman Kav. 52–53, SCBD, Jakarta Selatan",
        }
      : {
          title: inv.resepsiTitle,
          date: inv.event2Date || inv.eventDateLabel,
          time: inv.event2Time || "18.30 – 21.30 WIB",
          venue: inv.event2Venue || inv.eventLocationLabel,
          address:
            inv.event2Address ||
            "Jl. Jend. Sudirman Kav. 52–53, SCBD, Jakarta Selatan",
        };

  const calendarUrl = buildGoogleCalendarUrl(
    `${inv.coupleTitle} — ${currentEvent.title}`,
    inv.targetDateIso,
    `Undangan Pernikahan ${inv.coupleTitle}`,
    `${currentEvent.venue}, ${currentEvent.address}`
  );

  return (
    <div
      className="relative min-h-screen bg-[#110D0D] text-[#F5ECD7]"
      style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}
    >
      {/* Subtle Silk Brocade Texture Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.06]"
        style={{
          backgroundImage: `url(${CHINESE_CLASSIC_ASSETS.bgSilkBrocade})`,
          backgroundRepeat: "repeat",
          backgroundSize: "360px 360px",
        }}
      />

      {/* SCENE 0 — OPENING COVER WITH SPLIT PALACE DOORS */}
      <AnimatePresence>
        {!opened ? (
          <motion.div
            key="ccp-cover"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.6, ease: EASE_IMPERIAL }}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#110D0D]"
          >
            <motion.img
              src={CHINESE_CLASSIC_ASSETS.coverPalaceDoors}
              alt=""
              aria-hidden="true"
              style={{ clipPath: "inset(0 50% 0 0)" }}
              animate={openingDoors ? { x: "-26%" } : { x: "0%" }}
              transition={{ duration: reducedMotion ? 0.1 : 1.15, ease: EASE_IMPERIAL }}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <motion.img
              src={CHINESE_CLASSIC_ASSETS.coverPalaceDoors}
              alt=""
              aria-hidden="true"
              style={{ clipPath: "inset(0 0 0 50%)" }}
              animate={openingDoors ? { x: "26%" } : { x: "0%" }}
              transition={{ duration: reducedMotion ? 0.1 : 1.15, ease: EASE_IMPERIAL }}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#110D0D]/80 via-[#110D0D]/55 to-[#110D0D]/90"
            />

            <motion.div
              animate={openingDoors ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_IMPERIAL }}
              className="relative z-10 mx-auto flex w-full max-w-sm flex-col items-center px-6 text-center"
            >
              <img
                src={CHINESE_CLASSIC_ASSETS.shuangxiEmblem}
                alt="Shuangxi Double Happiness"
                className="h-16 w-16 object-contain drop-shadow-[0_6px_18px_rgba(212,175,55,0.3)]"
              />
              <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
                The Wedding Invitation
              </p>
              <h1 className="mt-2 font-cinzel text-3xl font-semibold tracking-[0.06em] text-[#F5ECD7] sm:text-4xl">
                {inv.coupleTitle}
              </h1>
              <p className="mt-2 font-serif text-lg italic text-[#E7CA7E]">
                {inv.eventDateLabel}
              </p>

              <div className="relative mt-7 w-full rounded-lg border border-[#D4AF37]/40 bg-[#140F0F]/85 px-6 py-4 backdrop-blur-sm">
                <CornerFrames sizeClass="h-6 w-6" />
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#CBBFA8]">
                  Kepada Yth.
                </p>
                <p className="mt-1.5 font-serif text-xl italic text-[#F5ECD7]">
                  {resolvedGuestName}
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenInvitation}
                className="mt-7 inline-flex h-11 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#6E1418] px-8 font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-[#F5ECD7] shadow-[0_8px_24px_rgba(110,20,24,0.45)] transition hover:bg-[#841A1F] active:scale-[0.98]"
              >
                Buka Undangan
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* MAIN SPLIT-SCREEN SHELL */}
      <div className="relative z-10 flex min-h-screen w-full">
        {/* LEFT FIXED DESKTOP PANEL (Cover Photo Slot 1 or Pavilion Fallback) */}
        <aside className="relative hidden overflow-hidden border-r border-[#D4AF37]/30 bg-[#140F0F] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-1 lg:flex-col lg:items-center lg:justify-between">
          <img
            src={coverPhoto}
            alt={inv.coupleTitle}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#110D0D] via-[#110D0D]/45 to-[#110D0D]/80"
          />

          <div className="relative z-10 flex w-full flex-col items-center pt-16 text-center">
            <img
              src={CHINESE_CLASSIC_ASSETS.shuangxiEmblem}
              alt="Shuangxi"
              className="h-20 w-20 object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
            />
            <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.34em] text-[#E7CA7E]">
              {chineseClassicData.chineseBlessing.hanzi}
            </p>
            <h2 className="mt-3 font-cinzel text-5xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
              {inv.coupleTitle}
            </h2>
            <p className="mt-2 font-serif text-xl italic text-[#E7CA7E]">
              {inv.eventDateLabel}
            </p>
          </div>

          <div className="relative z-10 w-full max-w-md px-10 pb-12 text-center">
            <p className="text-xs leading-6 text-[#CBBFA8]">
              {chineseClassicData.chineseBlessing.meaning}
            </p>
            <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-[#D4AF37]/80">
              {inv.eventLocationLabel}
            </p>
          </div>
        </aside>

        {/* RIGHT SCROLLABLE PANEL */}
        <main
          ref={scrollPanelRef}
          className="relative w-full bg-[#140F0F] lg:h-screen lg:w-[450px] lg:shrink-0 lg:overflow-y-auto xl:w-[460px]"
        >
          {/* SCENE 1 — HERO (Slot Foto 1 dalam Bingkai Arch) */}
          <section
            id="ccp-hero"
            className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden border-b border-[#D4AF37]/25 bg-[#110D0D] px-6 pt-24 pb-12 text-center"
          >
            <GroundedLanterns reducedMotion={reducedMotion} />

            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, ease: EASE_IMPERIAL }}
              className="relative z-10 flex w-full flex-col items-center"
            >
              <img
                src={CHINESE_CLASSIC_ASSETS.shuangxiEmblem}
                alt="Shuangxi"
                className="h-14 w-14 object-contain"
              />
              <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
                Undangan Pernikahan
              </p>

              {/* Arch Photo Frame (Slot 1 — Cover Photo) */}
              <div className="relative mt-5 h-72 w-52 overflow-hidden rounded-t-full border border-[#D4AF37]/50 bg-[#181212] p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.5)]">
                <img
                  src={coverPhoto}
                  alt={inv.coupleTitle}
                  className="h-full w-full rounded-t-full object-cover"
                />
              </div>

              <h1 className="mt-5 font-cinzel text-3xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                {inv.coupleTitle}
              </h1>
              <KnotDivider reducedMotion={reducedMotion} />
              <p className="mt-3 font-serif text-xl italic text-[#E7CA7E]">
                {inv.eventDateLabel}
              </p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.28em] text-[#CBBFA8]">
                {inv.eventLocationLabel}
              </p>
            </motion.div>
          </section>

          {/* SCENE 2 — KUTIPAN & PROFIL MEMPELAI (Slot Foto 2 & 3) */}
          <section
            id="ccp-couple"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#181212] px-6 py-16 text-center"
          >
            <img
              src={CHINESE_CLASSIC_ASSETS.peonyCluster}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-28 w-28 object-contain opacity-30"
            />
            <img
              src={CHINESE_CLASSIC_ASSETS.peonyCluster}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-28 w-28 -scale-100 object-contain opacity-30"
            />

            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
              whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.7, ease: EASE_IMPERIAL }}
              className="relative z-10"
            >
              <img
                src={CHINESE_CLASSIC_ASSETS.goldCloud}
                alt=""
                aria-hidden="true"
                className="mx-auto h-8 w-36 object-contain opacity-90"
              />
              <p className="mt-3 font-serif text-lg italic text-[#E7CA7E]">
                {chineseClassicData.chineseBlessing.pinyin}
              </p>
              <p className="mx-auto mt-3 max-w-xs whitespace-pre-line text-xs leading-6 text-[#CBBFA8]">
                {inv.quote3Lines}
              </p>
              <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-[#D4AF37]">
                {inv.quoteSource}
              </p>
              <KnotDivider reducedMotion={reducedMotion} />
            </motion.div>

            <div className="relative z-10 mt-10 space-y-6">
              {/* Groom Card (Slot Foto 2) */}
              <motion.div
                initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, ease: EASE_IMPERIAL }}
                className="relative overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#140F0F] px-6 py-8"
              >
                <CornerFrames sizeClass="h-9 w-9" />
                <div className="relative mx-auto h-40 w-32 overflow-hidden rounded-t-full border border-[#D4AF37]/50 bg-[#181212] p-1">
                  <img
                    src={groomPhoto}
                    alt={inv.groomName}
                    className="h-full w-full rounded-t-full object-cover"
                  />
                </div>
                <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.3em] text-[#E7CA7E]">
                  Mempelai Pria
                </p>
                <h3 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
                  {inv.groomName}
                </h3>
                <p className="mt-2.5 text-xs leading-5 text-[#CBBFA8]">
                  {inv.groomParents}
                </p>
              </motion.div>

              {/* Folding Fan Divider */}
              <div className="flex items-center justify-center gap-3 px-4">
                <span className="h-px flex-1 bg-[#D4AF37]/35" />
                <img
                  src={CHINESE_CLASSIC_ASSETS.foldingFan}
                  alt=""
                  aria-hidden="true"
                  className="h-12 w-12 object-contain"
                />
                <span className="h-px flex-1 bg-[#D4AF37]/35" />
              </div>

              {/* Bride Card (Slot Foto 3) */}
              <motion.div
                initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, ease: EASE_IMPERIAL }}
                className="relative overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#140F0F] px-6 py-8"
              >
                <CornerFrames sizeClass="h-9 w-9" />
                <div className="relative mx-auto h-40 w-32 overflow-hidden rounded-t-full border border-[#D4AF37]/50 bg-[#181212] p-1">
                  <img
                    src={bridePhoto}
                    alt={inv.brideName}
                    className="h-full w-full rounded-t-full object-cover"
                  />
                </div>
                <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.3em] text-[#E7CA7E]">
                  Mempelai Wanita
                </p>
                <h3 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
                  {inv.brideName}
                </h3>
                <p className="mt-2.5 text-xs leading-5 text-[#CBBFA8]">
                  {inv.brideParents}
                </p>
              </motion.div>
            </div>
          </section>

          {/* SCENE 3 — COUNTDOWN, JADWAL ACARA & MAPS */}
          <section
            id="ccp-event"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#110D0D] px-6 py-16 text-center"
          >
            <img
              src={CHINESE_CLASSIC_ASSETS.frameEvent}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#110D0D]/75"
            />

            <div className="relative z-10">
              <p className="font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
                Menuju Hari Bahagia
              </p>
              <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
                Rangkaian Acara
              </h2>
              <KnotDivider reducedMotion={reducedMotion} />

              <div className="mt-7 grid grid-cols-4 gap-2">
                <CountdownUnit
                  value={countdown.days}
                  label="Hari"
                  reducedMotion={reducedMotion}
                />
                <CountdownUnit
                  value={countdown.hours}
                  label="Jam"
                  reducedMotion={reducedMotion}
                />
                <CountdownUnit
                  value={countdown.minutes}
                  label="Menit"
                  reducedMotion={reducedMotion}
                />
                <CountdownUnit
                  value={countdown.seconds}
                  label="Detik"
                  reducedMotion={reducedMotion}
                />
              </div>

              <img
                src={CHINESE_CLASSIC_ASSETS.teaPaiSet}
                alt="Prosesi Tea Pai"
                className="mx-auto mt-8 h-20 w-20 object-contain"
              />

              <div className="mx-auto mt-4 inline-flex rounded-full border border-[#D4AF37]/35 bg-[#181212] p-1">
                {[
                  { id: "event1" as const, label: inv.akadTitle },
                  { id: "event2" as const, label: inv.resepsiTitle },
                ].map((tab) => {
                  const active = activeEventTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveEventTab(tab.id)}
                      className={`relative rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] transition ${
                        active ? "text-[#F5ECD7]" : "text-[#CBBFA8]"
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="cc-event-tab-pill-photo"
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full bg-[#6E1418]"
                        />
                      ) : null}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative mt-6 overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#181212]/90 px-6 py-8">
                <CornerFrames sizeClass="h-9 w-9" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeEventTab}
                    initial={reducedMotion ? undefined : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: EASE_IMPERIAL }}
                  >
                    <h3 className="font-cinzel text-xl font-semibold tracking-[0.04em] text-[#E7CA7E]">
                      {currentEvent.title}
                    </h3>
                    <p className="mt-2 font-serif text-lg italic text-[#F5ECD7]">
                      {currentEvent.date}
                    </p>
                    <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-[#CBBFA8]">
                      {currentEvent.time}
                    </p>

                    <div className="mt-5 flex items-start justify-center gap-2 text-center">
                      <img
                        src={CHINESE_CLASSIC_ASSETS.iconMapsPin}
                        alt=""
                        aria-hidden="true"
                        className="mt-0.5 h-5 w-5 shrink-0 object-contain"
                      />
                      <div className="text-left">
                        <p className="text-xs font-semibold text-[#F5ECD7]">
                          {currentEvent.venue}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-[#CBBFA8]">
                          {currentEvent.address}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                      <a
                        href={inv.mapsUrl || "https://maps.google.com"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#6E1418] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5ECD7] transition hover:bg-[#841A1F]"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Buka Maps</span>
                      </a>
                      <a
                        href={calendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-transparent px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E7CA7E] transition hover:bg-[#D4AF37]/10"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Kalender</span>
                      </a>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </section>

          {/* SCENE 4 — LOVE STORY (uses chapter photo / gallery fallback / bridge illustration) */}
          <section
            id="ccp-story"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#1B1111] px-6 py-16"
          >
            <div className="text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
                Perjalanan Cinta
              </p>
              <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
                Kisah Kami
              </h2>
              <KnotDivider reducedMotion={reducedMotion} />
            </div>

            <div className="relative mt-8 space-y-6 border-l border-[#D4AF37]/35 pl-5">
              {inv.loveStories.slice(0, 4).map((story, idx) => {
                const storyPhoto =
                  sanitizePhotoUrl(story.photo) ??
                  galleryPhotos[idx] ??
                  CHINESE_CLASSIC_ASSETS.loveStoryBridge;

                return (
                  <motion.div
                    key={`${story.year}-${idx}`}
                    initial={reducedMotion ? undefined : { opacity: 0, y: 14 }}
                    whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      duration: 0.65,
                      delay: idx * 0.05,
                      ease: EASE_IMPERIAL,
                    }}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full border border-[#D4AF37] bg-[#6E1418]"
                    />
                    <div className="overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#140F0F]">
                      <img
                        src={storyPhoto}
                        alt={story.title}
                        className="h-32 w-full object-cover"
                      />
                      <div className="p-4">
                        <p className="font-mono text-[10px] tracking-[0.26em] text-[#E7CA7E]">
                          {story.year}
                        </p>
                        <h3 className="mt-1 font-cinzel text-base font-semibold text-[#F5ECD7]">
                          {story.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-5 text-[#CBBFA8]">
                          {story.body}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* SCENE 5 — GALERI FOTO (MAX 6 FOTO: SLOT 4–9) */}
          <section
            id="ccp-gallery"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#140F0F] px-6 py-16 text-center"
          >
            <p className="font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
              Momen Abadi
            </p>
            <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
              Galeri Foto
            </h2>
            <KnotDivider reducedMotion={reducedMotion} />

            {galleryPhotos.length > 0 ? (
              <div className="mt-7 grid grid-cols-2 gap-3">
                {galleryPhotos.map((photo, idx) => (
                  <button
                    key={`${photo}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-[#D4AF37]/35 bg-[#181212] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                  >
                    <img
                      src={photo}
                      alt={`Galeri ${idx + 1}`}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="relative mt-7 overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-[#181212] p-6">
                <CornerFrames sizeClass="h-8 w-8" />
                <img
                  src={CHINESE_CLASSIC_ASSETS.loveStoryBridge}
                  alt="Ilustrasi Momen Abadi"
                  className="mx-auto h-36 w-full rounded-lg object-cover opacity-80"
                />
                <p className="mt-3 text-xs leading-5 text-[#CBBFA8]">
                  Slot galeri siap menampung hingga {MAX_GALLERY_PHOTOS} foto
                  momen spesial mempelai.
                </p>
              </div>
            )}
          </section>

          {/* SCENE 6 — ANGPAO DIGITAL */}
          <section
            id="ccp-angpao"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#181212] px-6 py-16 text-center"
          >
            <img
              src={CHINESE_CLASSIC_ASSETS.peonyCluster}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 h-24 w-24 -scale-x-100 object-contain opacity-25"
            />

            <p className="font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
              Tanda Kasih
            </p>
            <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
              Angpao Digital
            </h2>
            <KnotDivider reducedMotion={reducedMotion} />
            <p className="mx-auto mt-4 max-w-xs text-xs leading-5 text-[#CBBFA8]">
              Doa restu Anda merupakan karunia terindah bagi kami. Bila berkenan
              memberikan tanda kasih, dapat disalurkan melalui amplop digital di
              bawah ini.
            </p>

            <div className="mt-7 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setAngpaoOpen((prev) => !prev)}
                className="group flex flex-col items-center gap-3 focus:outline-none"
              >
                <img
                  src={CHINESE_CLASSIC_ASSETS.iconAngpao}
                  alt="Amplop Angpao"
                  className="h-20 w-20 object-contain transition duration-300 group-hover:scale-105"
                />
                <span className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#6E1418] px-6 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#F5ECD7] transition hover:bg-[#841A1F]">
                  <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{angpaoOpen ? "Tutup Angpao" : "Buka Angpao"}</span>
                </span>
              </button>
            </div>

            <AnimatePresence initial={false}>
              {angpaoOpen ? (
                <motion.div
                  key="angpao-body-photo"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE_IMPERIAL }}
                  className="overflow-hidden"
                >
                  <div className="mt-6 space-y-4 text-left">
                    {giftAccounts.map((acc, idx) => {
                      const key = `acc-${idx}`;
                      return (
                        <div
                          key={key}
                          className="relative overflow-hidden rounded-xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#3A0E10] to-[#1D0B0C] p-5"
                        >
                          <CornerFrames sizeClass="h-7 w-7" />
                          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E7CA7E]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1.5 font-mono text-lg font-semibold tracking-wider text-[#F5ECD7] tabular-nums">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 text-xs text-[#CBBFA8]">
                            a.n. {acc.accountHolder}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                acc.accountNumber,
                                key,
                                `Nomor rekening ${acc.bankName}`
                              )
                            }
                            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#110D0D]/60 px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E7CA7E] transition hover:bg-[#D4AF37]/15"
                          >
                            {copiedKey === key ? (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>
                              {copiedKey === key ? "Tersalin" : "Salin Nomor"}
                            </span>
                          </button>
                        </div>
                      );
                    })}

                    {giftShipping ? (
                      <div className="rounded-xl border border-[#D4AF37]/35 bg-[#140F0F] p-5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E7CA7E]">
                          Alamat Kirim Kado
                        </p>
                        <p className="mt-2 text-xs font-semibold text-[#F5ECD7]">
                          {giftShipping.recipientName}
                          {giftShipping.phone ? ` · ${giftShipping.phone}` : ""}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#CBBFA8]">
                          {giftShipping.address}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              `${giftShipping.recipientName} (${giftShipping.phone ?? ""}) - ${giftShipping.address}`,
                              "shipping",
                              "Alamat kado"
                            )
                          }
                          className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-transparent px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E7CA7E] transition hover:bg-[#D4AF37]/15"
                        >
                          {copiedKey === "shipping" ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {copiedKey === "shipping"
                              ? "Tersalin"
                              : "Salin Alamat"}
                          </span>
                        </button>
                      </div>
                    ) : null}

                    {waConfirmUrl ? (
                      <a
                        href={waConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#6E1418] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F5ECD7] transition hover:bg-[#841A1F]"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Konfirmasi via WhatsApp</span>
                      </a>
                    ) : null}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>

          {/* SCENE 7 — RSVP & BUKU TAMU */}
          <section
            id="ccp-rsvp"
            className="relative overflow-hidden border-b border-[#D4AF37]/25 bg-[#140F0F] px-6 py-16"
          >
            <div className="text-center">
              <img
                src={CHINESE_CLASSIC_ASSETS.iconRsvpScroll}
                alt="RSVP"
                className="mx-auto h-16 w-16 object-contain"
              />
              <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.34em] text-[#E7CA7E]">
                Konfirmasi Kehadiran
              </p>
              <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.05em] text-[#F5ECD7]">
                RSVP & Buku Tamu
              </h2>
              <KnotDivider reducedMotion={reducedMotion} />
            </div>

            <form
              onSubmit={handleRsvpSubmit}
              className="mt-7 space-y-4 rounded-xl border border-[#D4AF37]/35 bg-[#181212] p-5"
            >
              <div>
                <label
                  htmlFor="cc-photo-name"
                  className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.24em] text-[#E7CA7E]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="cc-photo-name"
                  type="text"
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Tulis nama Anda"
                  className="h-10 w-full rounded-lg border border-[#D4AF37]/30 bg-[#140F0F] px-3 text-xs text-[#F5ECD7] placeholder:text-[#9C907F] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cc-photo-attendance"
                    className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.24em] text-[#E7CA7E]"
                  >
                    Kehadiran
                  </label>
                  <select
                    id="cc-photo-attendance"
                    value={rsvpAttendance}
                    onChange={(e) =>
                      setRsvpAttendance(
                        e.target.value as
                          | "Hadir"
                          | "Masih Ragu"
                          | "Berhalangan"
                      )
                    }
                    className="h-10 w-full rounded-lg border border-[#D4AF37]/30 bg-[#140F0F] px-2.5 text-xs text-[#F5ECD7] focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="Hadir">Hadir</option>
                    <option value="Masih Ragu">Masih Ragu</option>
                    <option value="Berhalangan">Berhalangan</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cc-photo-guests"
                    className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.24em] text-[#E7CA7E]"
                  >
                    Jumlah Tamu
                  </label>
                  <select
                    id="cc-photo-guests"
                    disabled={rsvpAttendance === "Berhalangan"}
                    value={rsvpGuests}
                    onChange={(e) => setRsvpGuests(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-[#D4AF37]/30 bg-[#140F0F] px-2.5 text-xs text-[#F5ECD7] focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
                  >
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num}>
                        {num} Orang
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="cc-photo-msg"
                  className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.24em] text-[#E7CA7E]"
                >
                  Ucapan & Doa
                </label>
                <textarea
                  id="cc-photo-msg"
                  rows={3}
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Tuliskan doa dan ucapan terbaik..."
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#140F0F] p-3 text-xs leading-5 text-[#F5ECD7] placeholder:text-[#9C907F] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#6E1418] font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-[#F5ECD7] transition hover:bg-[#841A1F]"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kirim Ucapan</span>
              </button>
            </form>

            <div className="mt-6 max-h-72 space-y-3 overflow-y-auto pr-1">
              {guestbook.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#D4AF37]/25 bg-[#181212] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F5ECD7]">
                      {item.name}
                    </p>
                    <span className="rounded-full border border-[#D4AF37]/35 bg-[#6E1418]/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#E7CA7E]">
                      {item.attendance}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-[#CBBFA8]">
                    {item.message}
                  </p>
                  <p className="mt-2 font-mono text-[9px] text-[#9C907F]">
                    {item.createdAt}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* SCENE 8 — PENUTUP & FOOTER */}
          <section className="relative overflow-hidden bg-[#110D0D] px-6 pt-24 pb-12 text-center">
            <GroundedLanterns reducedMotion={reducedMotion} />
            <img
              src={CHINESE_CLASSIC_ASSETS.peonyCluster}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-28 w-28 -scale-y-100 object-contain opacity-30"
            />
            <img
              src={CHINESE_CLASSIC_ASSETS.peonyCluster}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute right-0 bottom-0 h-28 w-28 -scale-100 object-contain opacity-30"
            />

            <div className="relative z-10 overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#181212]/90 px-6 py-10">
              <CornerFrames sizeClass="h-9 w-9" />
              <img
                src={CHINESE_CLASSIC_ASSETS.shuangxiEmblem}
                alt="Shuangxi"
                className="mx-auto h-14 w-14 object-contain"
              />
              <p className="mt-4 text-xs leading-6 text-[#CBBFA8]">
                {inv.closingQuote}
              </p>
              <p className="mt-4 font-serif text-lg italic text-[#E7CA7E]">
                {inv.closingGreeting || "Xie Xie — Kami Yang Berbahagia"}
              </p>
              <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                {inv.coupleTitle}
              </h2>
              {inv.closingHashtag ? (
                <p className="mt-2 font-mono text-[10px] tracking-[0.22em] text-[#D4AF37]">
                  {inv.closingHashtag}
                </p>
              ) : null}

              <button
                type="button"
                onClick={scrollToTop}
                className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-transparent px-4 font-mono text-[10px] uppercase tracking-[0.2em] text-[#E7CA7E] transition hover:bg-[#D4AF37]/15"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <div ref={footerSentinelRef}>
            <AmertaWatermarkFooter
              coupleTitle={inv.coupleTitle}
              theme={{
                bg: "#110D0D",
                text: "#F5ECD7",
                muted: "#CBBFA8",
                accent: "#D4AF37",
                border: "rgba(212, 175, 55, 0.25)",
                isDark: true,
              }}
            />
          </div>
        </main>
      </div>

      {/* FULLSCREEN LIGHTBOX */}
      <AnimatePresence>
        {lightboxIdx !== null && galleryPhotos[lightboxIdx] ? (
          <motion.div
            key="ccp-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-[#0A0707]/95 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Tutup Galeri"
              className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#140F0F] text-[#E7CA7E] hover:bg-[#6E1418]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            {galleryPhotos.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx(
                    (lightboxIdx - 1 + galleryPhotos.length) %
                      galleryPhotos.length
                  )
                }
                aria-label="Foto Sebelumnya"
                className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#140F0F]/80 text-[#E7CA7E] hover:bg-[#6E1418] sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <img
              src={galleryPhotos[lightboxIdx]}
              alt={`Galeri ${lightboxIdx + 1}`}
              className="max-h-[82vh] max-w-full rounded-xl border border-[#D4AF37]/35 object-contain"
            />

            {galleryPhotos.length > 1 ? (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx + 1) % galleryPhotos.length)
                }
                aria-label="Foto Berikutnya"
                className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#140F0F]/80 text-[#E7CA7E] hover:bg-[#6E1418] sm:right-6"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <p className="absolute bottom-5 left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.24em] text-[#E7CA7E]">
              {lightboxIdx + 1} / {galleryPhotos.length}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* FLOATING CONTROLS */}
      <AnimatePresence>
        {opened && !nearFooter ? (
          <motion.div
            key="ccp-float-controls"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: EASE_IMPERIAL }}
            className="fixed right-4 bottom-4 z-40 flex items-center gap-2 lg:right-6 lg:bottom-6"
          >
            <div className="relative">
              <AnimatePresence>
                {menuOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.2, ease: EASE_IMPERIAL }}
                    className="absolute right-0 bottom-12 w-36 overflow-hidden rounded-xl border border-[#D4AF37]/40 bg-[#140F0F]/95 p-1.5 backdrop-blur-md"
                  >
                    {SECTION_NAV.map((nav) => (
                      <button
                        key={nav.id}
                        type="button"
                        onClick={() => scrollToSection(nav.id)}
                        className="block w-full rounded-lg px-3 py-1.5 text-left font-mono text-[10px] uppercase tracking-[0.16em] text-[#E7CA7E] transition hover:bg-[#6E1418]/60 hover:text-[#F5ECD7]"
                      >
                        {nav.label}
                      </button>
                    ))}
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Menu Navigasi"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#140F0F]/90 text-[#E7CA7E] shadow-lg backdrop-blur-md transition hover:bg-[#6E1418]"
              >
                {menuOpen ? (
                  <X className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Menu className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAutoScroll((prev) => !prev)}
              className={`inline-flex h-10 items-center gap-1 rounded-full border px-3 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] shadow-lg backdrop-blur-md transition ${
                autoScroll
                  ? "border-[#D4AF37] bg-[#6E1418] text-[#F5ECD7]"
                  : "border-[#D4AF37]/45 bg-[#140F0F]/90 text-[#E7CA7E] hover:bg-[#1B1111]"
              }`}
            >
              {autoScroll ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
              <span>AUTO</span>
            </button>

            <motion.button
              type="button"
              onClick={guzheng.toggle}
              aria-label={guzheng.playing ? "Matikan musik" : "Putar musik"}
              animate={
                guzheng.playing && !reducedMotion ? { rotate: 360 } : { rotate: 0 }
              }
              transition={
                guzheng.playing && !reducedMotion
                  ? { duration: 18, ease: "linear", repeat: Infinity }
                  : { duration: 0.3 }
              }
              className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-[#D4AF37]/60 bg-[#140F0F]/95 shadow-lg"
            >
              <img
                src={CHINESE_CLASSIC_ASSETS.iconMusicGuzheng}
                alt="Kontrol Musik Guzheng"
                className="h-9 w-9 object-contain"
              />
            </motion.button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* TOAST */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            key="ccp-toast"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25, ease: EASE_IMPERIAL }}
            className="fixed bottom-20 left-1/2 z-[120] -translate-x-1/2 rounded-full border border-[#D4AF37]/50 bg-[#140F0F]/95 px-5 py-2.5 text-xs font-medium text-[#F5ECD7] shadow-xl backdrop-blur-md"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
