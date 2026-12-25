"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Menu,
  MessageCircle,
  Pause,
  Play,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  INITIAL_VILLA_OLIVA_GUESTBOOK,
  VILLA_OLIVA_ASSETS,
  VILLA_OLIVA_DEFAULT_GIFT_ACCOUNTS,
  VILLA_OLIVA_DEFAULT_STORIES,
  VILLA_OLIVA_DEMO_DEFAULTS,
  VILLA_OLIVA_DRESS_CODE_COLORS,
  type VillaOlivaDressCodeColor,
  type VillaOlivaGuestbookEntry,
} from "./villa-oliva-data";

const EASE_ATELIER = [0.22, 1, 0.36, 1] as const;

const PRELOADER_FRAME_SHAPES = [
  "h-36 w-28 rounded-none",
  "h-36 w-28 rounded-t-full",
  "h-32 w-32 rounded-none",
  "h-36 w-28 rounded-full",
  "h-28 w-40 rounded-sm",
  "h-36 w-28 rounded-b-full",
  "h-36 w-24 rounded-full",
  "h-32 w-32 rounded-2xl",
  "h-32 w-32 rounded-tl-full rounded-br-full",
  "h-32 w-32 rounded-full",
] as const;

const STAGGER_CONTAINER = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

const FADE_UP_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, ease: EASE_ATELIER },
  },
};

const NAV_ITEMS = [
  { id: "vo-hero", label: "Pembuka" },
  { id: "vo-quote", label: "Kutipan" },
  { id: "vo-couple", label: "Mempelai" },
  { id: "vo-story", label: "Kisah" },
  { id: "vo-countdown", label: "Waktu" },
  { id: "vo-events", label: "Acara" },
  { id: "vo-dresscode", label: "Busana" },
  { id: "vo-rsvp", label: "RSVP" },
  { id: "vo-gift", label: "Tanda Kasih" },
  { id: "vo-gallery", label: "Galeri" },
] as const;

const BLOCKED_MEDIA_PATTERN =
  /(\.(mp4|webm|mov|m4v|avi|mkv|ogv)(\?|#|$))|(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com)/i;

function sanitizePhotoUrl(raw?: string | null): string | null {
  const url = raw?.trim();
  if (!url) return null;
  if (BLOCKED_MEDIA_PATTERN.test(url)) return null;
  if (url.startsWith("/") || /^https?:\/\//i.test(url)) return url;
  return null;
}

function getFirstName(fullName: string): string {
  const cleaned = fullName
    .replace(/^(R\.A\.|R\.|Ir\.|Dr\.|Drs\.|H\.|Hj\.|I\s+(Putu|Made|Nyoman|Ketut)|Ni\s+(Luh|Wayan|Made|Nyoman|Ketut))\s+/i, "")
    .split(",")[0]
    .trim();
  return cleaned.split(/\s+/)[0] || fullName;
}

function parseEventParts(
  info: string | undefined,
  fallbackDate: string,
  fallbackTime: string,
  fallbackVenue: string,
  fallbackAddress: string
) {
  const segments = (info ?? "")
    .split("·")
    .map((s) => s.trim())
    .filter(Boolean);
  if (segments.length >= 3) {
    const venueRaw = segments.slice(2).join(", ");
    const venueSplit = venueRaw.split(",");
    return {
      date: segments[0] || fallbackDate,
      time: segments[1] || fallbackTime,
      venue: venueSplit[0]?.trim() || fallbackVenue,
      address: venueSplit.slice(1).join(",").trim() || fallbackAddress,
    };
  }
  return {
    date: fallbackDate,
    time: segments[0] || fallbackTime,
    venue: segments[1] || fallbackVenue,
    address: fallbackAddress,
  };
}

function formatIsoToCalendarStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function buildGoogleCalendarUrl(
  title: string,
  targetIso: string,
  location: string,
  details: string
): string {
  const parsed = new Date(targetIso);
  const start = Number.isNaN(parsed.getTime())
    ? new Date("2026-10-24T02:30:00.000Z")
    : parsed;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${formatIsoToCalendarStamp(start)}/${formatIsoToCalendarStamp(end)}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function useAtelierAudio(audioUrl?: string) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const playingRef = useRef(false);

  const stopSynth = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
  }, []);

  const startSynth = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      // Soft harp/piano arpeggio in D major 9
      const notes = [293.66, 369.99, 440.0, 554.37, 659.25, 554.37, 440.0, 369.99];
      let step = 0;

      const pluck = () => {
        if (!playingRef.current || !ctxRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        const freq = notes[step % notes.length];
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = "triangle";
        overtone.frequency.setValueAtTime(freq * 2, now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1100, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.032, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc.connect(filter);
        overtone.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 2.25);
        overtone.stop(now + 2.25);
        step += 1;
      };

      pluck();
      timerRef.current = window.setInterval(pluck, 1650);
    } catch {
      // Silently ignore autoplay / Web Audio blocks
    }
  }, []);

  const play = useCallback(() => {
    if (playingRef.current) return;
    playingRef.current = true;
    setPlaying(true);

    if (audioUrl?.trim()) {
      if (!audioRef.current) {
        const el = new Audio(audioUrl.trim());
        el.loop = true;
        el.volume = 0.42;
        audioRef.current = el;
      }
      audioRef.current.play().catch(() => {
        startSynth();
      });
    } else {
      startSynth();
    }
  }, [audioUrl, startSynth]);

  const pause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    stopSynth();
  }, [stopSynth]);

  const toggle = useCallback(() => {
    if (playingRef.current) pause();
    else play();
  }, [pause, play]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopSynth();
    };
  }, [stopSynth]);

  return { playing, play, pause, toggle };
}

function OliveDivider({
  dark = false,
  className = "",
}: {
  dark?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.9, ease: EASE_ATELIER }}
      className={`mx-auto flex items-center justify-center origin-center ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={VILLA_OLIVA_ASSETS.oliveDivider}
        alt=""
        aria-hidden="true"
        className={`h-6 w-auto max-w-[180px] object-contain select-none pointer-events-none ${
          dark ? "invert opacity-45" : "opacity-75 mix-blend-multiply"
        }`}
      />
    </motion.div>
  );
}

function OliveCrestMonogram({
  monogram,
  dark = true,
  size = "md",
}: {
  monogram: string;
  dark?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm"
      ? "h-12 w-12"
      : size === "lg"
      ? "h-28 w-28"
      : "h-22 w-22";
  const textClass =
    size === "sm"
      ? "text-[9px] tracking-[0.12em]"
      : size === "lg"
      ? "text-xl tracking-[0.14em]"
      : "text-base tracking-[0.14em]";

  return (
    <div className={`relative mx-auto flex items-center justify-center ${sizeClass}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={VILLA_OLIVA_ASSETS.oliveCrest}
        alt=""
        aria-hidden="true"
        className={`h-full w-full object-contain select-none pointer-events-none ${
          dark
            ? "brightness-125 opacity-85"
            : "opacity-80 mix-blend-multiply"
        }`}
      />
      <span
        className={`absolute inset-0 flex items-center justify-center font-cinzel uppercase ${textClass} ${
          dark ? "text-[#F3EDE2]" : "text-[#1E2623]"
        }`}
      >
        {monogram}
      </span>
    </div>
  );
}

function PalladianPortraitFrame({
  photoUrl,
  alt,
  monogram,
  aspect = "aspect-[3/4]",
  maxWidth = "max-w-[270px]",
}: {
  photoUrl: string | null;
  alt: string;
  monogram: string;
  aspect?: string;
  maxWidth?: string;
}) {
  return (
    <div className={`relative mx-auto w-full ${maxWidth} ${aspect} p-4`}>
      <div className="relative h-full w-full overflow-hidden rounded-t-full bg-[#1A2D27]">
        {photoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={photoUrl}
            alt={alt}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#1A2D27]">
            <OliveCrestMonogram monogram={monogram} dark size="lg" />
          </div>
        )}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={VILLA_OLIVA_ASSETS.palladianFrame}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-fill select-none opacity-90"
      />
    </div>
  );
}

function AudioEqualizerBars({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          className="w-[1.5px] rounded-full bg-[#B89B6A]"
          animate={
            playing
              ? {
                  height:
                    bar === 0
                      ? ["35%", "95%", "45%", "35%"]
                      : bar === 1
                      ? ["85%", "30%", "100%", "85%"]
                      : ["45%", "100%", "30%", "45%"],
                }
              : { height: "30%" }
          }
          transition={
            playing
              ? {
                  duration: 0.9 + bar * 0.15,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }
              : { duration: 0.3 }
          }
        />
      ))}
    </span>
  );
}

function useCountdown(targetIso: string) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return timeLeft;
}

export function VillaOlivaTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preloaderFrameIdx, setPreloaderFrameIdx] = useState(0);
  const [opened, setOpened] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeDressIdx, setActiveDressIdx] = useState(0);

  const audio = useAtelierAudio(data.audioUrl);

  // Resolve guest name (supports ?to= query parameter on client)
  const [queryGuest, setQueryGuest] = useState<string | null>(null);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const to = params.get("to")?.trim();
      if (to) queueMicrotask(() => setQueryGuest(to));
    } catch {
      // Ignore SSR/URL errors
    }
  }, []);

  // Detect desktop split-screen breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Poetic preloader cycling through 10 distinct frame shapes (~2.6s, skipped for reduced motion)
  useEffect(() => {
    if (prefersReduced) {
      queueMicrotask(() => setPreloaderDone(true));
      return;
    }
    const stepMs = 220;
    const totalFrames = PRELOADER_FRAME_SHAPES.length;
    let current = 0;
    const intervalId = window.setInterval(() => {
      current += 1;
      if (current < totalFrames) {
        setPreloaderFrameIdx(current);
      } else {
        window.clearInterval(intervalId);
      }
    }, stepMs);
    const doneId = window.setTimeout(
      () => setPreloaderDone(true),
      stepMs * totalFrames + 420
    );
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(doneId);
    };
  }, [prefersReduced]);

  // Body scroll lock for mobile cover / lightbox
  useEffect(() => {
    if ((!isDesktop && !opened) || lightboxIdx !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDesktop, opened, lightboxIdx]);

  // Smooth auto-scroll (works for both desktop inner column & mobile window)
  useEffect(() => {
    if (!autoScroll || !opened || lightboxIdx !== null) return;
    let rafId = 0;
    const step = () => {
      if (isDesktop && scrollContainerRef.current) {
        const el = scrollContainerRef.current;
        el.scrollTop += 0.75;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
          setAutoScroll(false);
          return;
        }
      } else {
        window.scrollBy({ top: 0.75, behavior: "instant" as ScrollBehavior });
        if (
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2
        ) {
          setAutoScroll(false);
          return;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoScroll, opened, lightboxIdx, isDesktop]);

  // Scroll-linked reading progress bar & hero parallax
  const { scrollYProgress } = useScroll(
    isDesktop ? { container: scrollContainerRef } : undefined
  );
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroSectionRef,
    container: isDesktop ? scrollContainerRef : undefined,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroProgress, [0, 1], [0, prefersReduced ? 0 : 36]);
  const heroScale = useTransform(
    heroProgress,
    [0, 1],
    [1, prefersReduced ? 1 : 1.05]
  );

  // Derived content with graceful fallbacks
  const emptyBlank = Boolean(data.emptyWhenBlank);
  const coupleTitle =
    data.coupleTitle?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.coupleTitle);
  const monogram =
    data.monogram?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.monogram);
  const guestLabel = queryGuest || data.guestName?.trim() || "Tamu Undangan";
  const eventDateLabel =
    data.eventDateLabel?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.eventDateLabel);
  const eventLocationLabel =
    data.eventLocationLabel?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.eventLocationLabel);
  const targetDateIso = data.targetDateIso?.trim() || "2026-10-24T02:30:00.000Z";
  const countdown = useCountdown(targetDateIso);

  const eventYear = useMemo(() => {
    const d = new Date(targetDateIso);
    const y = Number.isNaN(d.getTime()) ? 2026 : d.getFullYear();
    const s = String(y).padStart(4, "0");
    return { left: s.slice(0, 2), right: s.slice(2, 4), full: s };
  }, [targetDateIso]);

  const coverPhoto = sanitizePhotoUrl(data.coverPhoto);
  const groomPhoto = sanitizePhotoUrl(data.groomPhoto);
  const bridePhoto = sanitizePhotoUrl(data.bridePhoto);
  const hasDistinctPortraits = Boolean(
    groomPhoto && bridePhoto && groomPhoto !== bridePhoto
  );

  const galleryPhotos = useMemo(
    () =>
      (data.galleryPhotos ?? [])
        .map((url) => sanitizePhotoUrl(url))
        .filter((u): u is string => Boolean(u)),
    [data.galleryPhotos]
  );

  const preloaderPhotos = useMemo(() => {
    const pool = [...galleryPhotos, coverPhoto, groomPhoto, bridePhoto].filter(
      (u): u is string => Boolean(u)
    );
    return Array.from(new Set(pool));
  }, [galleryPhotos, coverPhoto, groomPhoto, bridePhoto]);

  const activePreloaderPhoto =
    preloaderPhotos.length > 0
      ? preloaderPhotos[preloaderFrameIdx % preloaderPhotos.length]
      : null;

  const storyLeadPhoto = galleryPhotos[0] || coverPhoto;

  const groomName =
    data.groomName?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.groomName);
  const groomParents =
    data.groomParents?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.groomParents);
  const brideName =
    data.brideName?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.brideName);
  const brideParents =
    data.brideParents?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.brideParents);

  const groomFirst = getFirstName(groomName) || "Mempelai Pria";
  const brideFirst = getFirstName(brideName) || "Mempelai Wanita";

  const quoteText =
    data.quote3Lines?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.quote);
  const quoteSource =
    data.quoteSource?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.quoteSource);

  const loveStories = useMemo(() => {
    const incoming = (data.loveStories ?? []).filter(
      (s) => s.title.trim() || s.body.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((s, idx) => ({
        index: `Bab ${["I", "II", "III", "IV", "V", "VI"][idx] ?? idx + 1}`,
        year: s.year.trim(),
        title: s.title.trim(),
        epigraph: "",
        body: s.body.trim(),
      }));
    }
    return emptyBlank ? [] : [...VILLA_OLIVA_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);

  const showEvent1 = data.event1Enabled !== false;
  const showEvent2 = data.event2Enabled !== false;

  const event1 = useMemo(() => {
    const parsed = parseEventParts(
      data.akadInfo,
      eventDateLabel,
      VILLA_OLIVA_DEMO_DEFAULTS.event1Time,
      VILLA_OLIVA_DEMO_DEFAULTS.event1Venue,
      VILLA_OLIVA_DEMO_DEFAULTS.event1Address
    );
    return {
      title:
        data.akadTitle?.trim() || VILLA_OLIVA_DEMO_DEFAULTS.event1Title,
      date: data.event1Date?.trim() || parsed.date,
      time: data.event1Time?.trim() || parsed.time,
      venue: data.event1Venue?.trim() || parsed.venue,
      address: data.event1Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const event2 = useMemo(() => {
    const parsed = parseEventParts(
      data.resepsiInfo,
      eventDateLabel,
      VILLA_OLIVA_DEMO_DEFAULTS.event2Time,
      VILLA_OLIVA_DEMO_DEFAULTS.event2Venue,
      VILLA_OLIVA_DEMO_DEFAULTS.event2Address
    );
    return {
      title:
        data.resepsiTitle?.trim() || VILLA_OLIVA_DEMO_DEFAULTS.event2Title,
      date: data.event2Date?.trim() || parsed.date,
      time: data.event2Time?.trim() || parsed.time,
      venue: data.event2Venue?.trim() || parsed.venue,
      address: data.event2Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const dressColors: VillaOlivaDressCodeColor[] = useMemo(() => {
    const incoming = (data.dressCodeColors ?? []).filter(
      (c) => c.hex?.trim() && c.name?.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((c, idx) => ({
        hex: c.hex.trim(),
        name: c.name.trim(),
        note:
          VILLA_OLIVA_DRESS_CODE_COLORS[idx]?.note ||
          "Padukan potongan formal dan lembut yang selaras dengan nuansa taman klasik.",
      }));
    }
    return [...VILLA_OLIVA_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);

  const activeDress =
    dressColors[activeDressIdx] ?? dressColors[0] ?? VILLA_OLIVA_DRESS_CODE_COLORS[0];

  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        data,
        emptyBlank ? [] : [...VILLA_OLIVA_DEFAULT_GIFT_ACCOUNTS],
        coupleTitle || "Mempelai"
      ),
    [data, emptyBlank, coupleTitle]
  );

  const giftShipping = useMemo(
    () => resolveGiftShipping(data),
    [data]
  );

  const giftConfirmWaUrl = useMemo(
    () =>
      buildGiftConfirmWaUrl(
        data.giftConfirmWaNumber,
        coupleTitle || "Mempelai"
      ),
    [data.giftConfirmWaNumber, coupleTitle]
  );

  const calendarUrl = useMemo(
    () =>
      buildGoogleCalendarUrl(
        `Pernikahan ${coupleTitle}`,
        targetDateIso,
        eventLocationLabel,
        `Undangan pernikahan ${coupleTitle} di ${eventLocationLabel}.`
      ),
    [coupleTitle, targetDateIso, eventLocationLabel]
  );

  // RSVP & Guestbook state
  const storageKey = `villa-oliva-rsvp-${coupleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  const { entries: rawWishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoStorageKey: storageKey,
    demoFallbackEntries: emptyBlank
      ? []
      : INITIAL_VILLA_OLIVA_GUESTBOOK.map((g) => ({
          ...g,
          eventChoice: g.eventChoice ?? "",
        })),
  });
  const entries: VillaOlivaGuestbookEntry[] = useMemo(
    () =>
      rawWishEntries.map((w) => ({
        id: w.id,
        name: w.name,
        attendance:
          w.attendance === "Berhalangan" || w.attendance === "Tidak Dapat Hadir"
            ? "Berhalangan"
            : "Hadir",
        eventChoice: w.eventChoice || undefined,
        guests: w.guests,
        message: w.message,
        createdAt: w.createdAt,
      })),
    [rawWishEntries]
  );
  const [formName, setFormName] = useState(
    queryGuest || (data.guestName !== "Bapak/Ibu/Saudara/i" ? data.guestName : "")
  );
  const [formAttendance, setFormAttendance] = useState<"Hadir" | "Berhalangan">(
    "Hadir"
  );
  const [formEventChoice, setFormEventChoice] = useState(
    showEvent1 && showEvent2
      ? "Kedua Acara"
      : showEvent1
      ? event1.title
      : event2.title
  );
  const [formGuests, setFormGuests] = useState(2);
  const [formMessage, setFormMessage] = useState("");

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIdx === null || galleryPhotos.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight")
        setLightboxIdx((i) =>
          i === null ? null : (i + 1) % galleryPhotos.length
        );
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null
            ? null
            : (i - 1 + galleryPhotos.length) % galleryPhotos.length
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, galleryPhotos.length]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const handleOpenInvitation = () => {
    if (opened) return;
    audio.play();
    setOpened(true);
  };

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`${label} berhasil disalin.`);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 2200);
    } catch {
      showToast("Gagal menyalin teks.");
    }
  };

  const handleSubmitRsvp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanMsg = formMessage.trim();
    if (!cleanName || !cleanMsg) {
      showToast("Mohon lengkapi nama dan ucapan Anda.");
      return;
    }
    void submitWish({
      name: cleanName,
      attendance: formAttendance,
      eventChoice: formEventChoice,
      guests: formAttendance === "Berhalangan" ? 0 : formGuests,
      message: cleanMsg.slice(0, 500),
    }).then((res) => {
      if (!res.ok && res.error) showToast(res.error);
    });
    setFormMessage("");
    showToast("Terima kasih — konfirmasi & ucapan Anda telah tersimpan.");
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    setAutoScroll(false);
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToTop = () => {
    setAutoScroll(false);
    if (isDesktop && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderQuoteWithHighlight = () => {
    const highlight = VILLA_OLIVA_DEMO_DEFAULTS.quoteHighlight;
    if (!quoteText.includes(highlight)) {
      return quoteText;
    }
    const [before, after] = quoteText.split(highlight);
    return (
      <>
        {before}
        <span className="font-semibold text-[#1E2623]">{highlight}</span>
        {after}
      </>
    );
  };

  const mapsHref = data.mapsUrl?.trim() || "https://maps.google.com";
  const hashtag =
    data.closingHashtag?.trim() ||
    (emptyBlank ? "" : VILLA_OLIVA_DEMO_DEFAULTS.hashtag);

  const navVisible = NAV_ITEMS.filter(
    (item) => item.id !== "vo-gallery" || galleryPhotos.length > 0
  );

  return (
    <div className="min-h-screen w-full bg-[#13221D] text-[#1E2623] font-dm-sans lg:flex lg:h-screen lg:overflow-hidden">
      {/* ============================================================
          DESKTOP LEFT SHOWCASE PANEL (Fixed Atmospheric Editorial)
         ============================================================ */}
      <aside className="relative hidden lg:flex lg:flex-1 lg:flex-col lg:items-center lg:justify-center overflow-hidden bg-[#13221D] text-[#F3EDE2]">
        {/* Forest cotton paper texture */}
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
          style={{
            backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
          }}
        />
        {coverPhoto ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverPhoto}
              alt={coupleTitle}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#13221D]/90 via-[#13221D]/45 to-[#13221D]/65" />
          </>
        ) : (
          /* Solid anchored conservatory arch when no photo */
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={VILLA_OLIVA_ASSETS.conservatoryArch}
              alt=""
              aria-hidden="true"
              className="h-[58vh] w-auto object-contain object-bottom opacity-35"
            />
          </div>
        )}

        <div className="relative z-10 max-w-xl px-12 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#B89B6A]">
            Villa Oliva · Editorial Invitation
          </p>
          <div className="my-7">
            <OliveCrestMonogram monogram={monogram} dark size="md" />
          </div>
          <h2 className="font-serif text-5xl italic tracking-[-0.01em] text-[#F3EDE2] xl:text-6xl">
            {coupleTitle}
          </h2>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#BFC6BF]">
            {eventDateLabel}
          </p>
          <p className="mt-2 font-serif text-base italic text-[#B89B6A]">
            {eventLocationLabel}
          </p>
        </div>

        <div className="pointer-events-none absolute inset-6 border border-[#B89B6A]/20" />
      </aside>

      {/* ============================================================
          RIGHT EDITORIAL COLUMN (440px desktop / full mobile)
         ============================================================ */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full bg-[#F2ECE1] lg:h-screen lg:w-[440px] lg:shrink-0 lg:border-l lg:border-[#B89B6A]/25 ${
          opened ? "lg:overflow-y-auto" : "lg:overflow-hidden"
        }`}
      >
        {/* Reading Progress Bar (thin brass hairline on right edge) */}
        {opened && (
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: "top" }}
            className="pointer-events-none fixed right-0 top-0 z-40 h-full w-[2px] bg-[#B89B6A]"
          />
        )}

        {/* ============================================================
            SCENE 0 — POETIC PRELOADER & COVER (No Layout Shift)
           ============================================================ */}
        <AnimatePresence>
          {!opened && (
            <motion.div
              key="vo-cover"
              initial={{ opacity: 1 }}
              exit={{
                opacity: 0,
                y: prefersReduced ? 0 : -28,
                transition: { duration: 0.75, ease: EASE_ATELIER },
              }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#13221D] text-[#F3EDE2] lg:absolute"
            >
              {/* Short poetic preloader overlay */}
              <AnimatePresence>
                {!preloaderDone && (
                  <motion.div
                    key="vo-preloader"
                    initial={{ opacity: 1 }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.55, ease: EASE_ATELIER },
                    }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#F2ECE1] px-8 text-center text-[#1E2623]"
                  >
                    <div
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                      style={{
                        backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
                      }}
                    />
                    <div className="relative z-10 flex flex-col items-center gap-6">
                      <p className="font-serif text-lg italic tracking-wide text-[#525B56]">
                        Sebuah babak baru
                      </p>
                      <div className="flex h-40 w-44 items-center justify-center">
                        <div
                          className={`overflow-hidden border border-[#B89B6A]/55 bg-[#13221D] p-1 shadow-sm transition-all duration-200 ${PRELOADER_FRAME_SHAPES[preloaderFrameIdx]}`}
                        >
                          {activePreloaderPhoto ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              key={`${activePreloaderPhoto}-${preloaderFrameIdx}`}
                              src={activePreloaderPhoto}
                              alt=""
                              className="h-full w-full object-cover transition-opacity duration-200"
                              style={{
                                borderRadius: "inherit",
                              }}
                            />
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={VILLA_OLIVA_ASSETS.conservatoryArch}
                              alt=""
                              className="h-full w-full object-contain object-bottom p-2"
                            />
                          )}
                        </div>
                      </div>
                      <p className="font-serif text-lg italic tracking-wide text-[#525B56]">
                        segera dimulai
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Cover background */}
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
                style={{
                  backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
                }}
              />
              {coverPhoto ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverPhoto}
                    alt={coupleTitle}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[#13221D]/60" />
                </>
              ) : (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={VILLA_OLIVA_ASSETS.conservatoryArch}
                    alt=""
                    aria-hidden="true"
                    className="h-[46vh] w-auto object-contain object-bottom opacity-40"
                  />
                </div>
              )}

              {/* Cover Content */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{
                  opacity: preloaderDone ? 1 : 0,
                  y: preloaderDone ? 0 : 14,
                }}
                transition={{ duration: 0.8, ease: EASE_ATELIER }}
                className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-14 text-center"
              >
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B89B6A]">
                    The Beginning of Always
                  </p>
                  <div className="mt-5">
                    <OliveCrestMonogram monogram={monogram} dark size="md" />
                  </div>
                </div>

                <div>
                  <h1 className="font-serif text-[2.65rem] italic leading-[1.08] tracking-[-0.01em] text-[#F3EDE2]">
                    {coupleTitle}
                  </h1>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#BFC6BF]">
                    {eventDateLabel}
                  </p>
                </div>

                <div className="w-full max-w-[290px]">
                  <div className="border-y border-[#B89B6A]/35 py-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#B89B6A]">
                      Kepada Yth.
                    </p>
                    <p className="mt-1.5 font-serif text-lg text-[#F3EDE2]">
                      {guestLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenInvitation}
                    className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-full border border-[#B89B6A]/70 bg-[#F3EDE2] px-7 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-[#13221D] transition-all duration-300 hover:bg-[#EAE2D3] active:scale-[0.98]"
                  >
                    <span>Buka Undangan</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ============================================================
            MAIN SCROLLABLE INVITATION CONTENT
           ============================================================ */}
        <main className="relative w-full">
          {/* ------------------------------------------------------------
              SCENE 1 — ATMOSPHERIC HERO (#13221D / Full-Bleed Photo)
             ------------------------------------------------------------ */}
          <section
            id="vo-hero"
            ref={heroSectionRef}
            className="relative flex h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-[#13221D] px-7 py-14 text-center text-[#F3EDE2]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
              }}
            />
            {coverPhoto ? (
              <motion.div
                style={{ y: heroY, scale: heroScale }}
                className="pointer-events-none absolute inset-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPhoto}
                  alt={coupleTitle}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#13221D]/65 via-[#13221D]/35 to-[#13221D]/85" />
              </motion.div>
            ) : (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={VILLA_OLIVA_ASSETS.conservatoryArch}
                  alt=""
                  aria-hidden="true"
                  className="h-[52vh] w-auto object-contain object-bottom opacity-50"
                />
              </div>
            )}

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: EASE_ATELIER }}
              className="relative z-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#B89B6A]"
            >
              The Wedding Celebration of
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.35, ease: EASE_ATELIER }}
              className="relative z-10"
            >
              <h1 className="font-serif text-[3rem] italic leading-[1.05] tracking-[-0.01em] text-[#F3EDE2]">
                {coupleTitle}
              </h1>
              <div className="mx-auto my-5 h-px w-12 bg-[#B89B6A]/70" />
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F3EDE2]/90">
                {eventDateLabel}
              </p>
              <p className="mt-2 font-serif text-base italic text-[#BFC6BF]">
                {eventLocationLabel}
              </p>
            </motion.div>

            {/* Ultra-thin vertical scroll indicator */}
            <div className="relative z-10 flex flex-col items-center gap-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.28em] text-[#BFC6BF]/80">
                Scroll
              </span>
              <motion.span
                className="h-10 w-px bg-[#B89B6A]/75 origin-top"
                animate={
                  prefersReduced
                    ? undefined
                    : { scaleY: [0.3, 1, 0.3], opacity: [0.4, 1, 0.4] }
                }
                transition={{
                  duration: 2.2,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
              />
            </div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 2 — KUTIPAN PEMBUKA (Light Canvas #F2ECE1)
             ------------------------------------------------------------ */}
          {quoteText && (
            <section
              id="vo-quote"
              className="relative overflow-hidden bg-[#F2ECE1] px-7 py-20 text-center text-[#1E2623]"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                style={{
                  backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
                }}
              />
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                className="relative z-10 mx-auto max-w-[330px]"
              >
                <motion.div variants={FADE_UP_ITEM}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={VILLA_OLIVA_ASSETS.swansEtching}
                    alt="Sepasang angsa klasik"
                    className="mx-auto h-24 w-auto object-contain opacity-90 mix-blend-multiply select-none pointer-events-none"
                  />
                </motion.div>
                <motion.blockquote
                  variants={FADE_UP_ITEM}
                  className="mt-8 font-serif text-[19px] leading-[1.68] text-[#525B56]"
                >
                  “{renderQuoteWithHighlight()}”
                </motion.blockquote>
                {quoteSource && (
                  <motion.p
                    variants={FADE_UP_ITEM}
                    className="mt-6 font-serif text-sm italic tracking-wide text-[#8E7349]"
                  >
                    — {quoteSource}
                  </motion.p>
                )}
                <div className="mt-10">
                  <OliveDivider />
                </div>
              </motion.div>
            </section>
          )}

          {/* ------------------------------------------------------------
              SCENE 3 — MEMPELAI & KELUARGA (Dark Heritage Band #13221D)
             ------------------------------------------------------------ */}
          <section
            id="vo-couple"
            className="relative overflow-hidden bg-[#13221D] px-7 py-20 text-center text-[#F3EDE2]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
              }}
            />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="relative z-10 space-y-12"
            >
              {/* Groom block */}
              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B89B6A]">
                  The Groom
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em] text-[#F3EDE2]">
                  {groomName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#BFC6BF]">
                  {groomParents}
                </p>
                {data.groomInstagram?.trim() && (
                  <a
                    href={data.groomInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#B89B6A]/60 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B89B6A] transition-opacity hover:opacity-80"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>

              {/* Center Focal Palladian Frame(s) */}
              {hasDistinctPortraits ? (
                <div className="space-y-8">
                  <motion.div
                    variants={FADE_UP_ITEM}
                    className="flex justify-start pl-1"
                  >
                    <PalladianPortraitFrame
                      photoUrl={groomPhoto}
                      alt={groomName}
                      monogram={monogram}
                      maxWidth="max-w-[235px]"
                    />
                  </motion.div>
                  <motion.div
                    variants={FADE_UP_ITEM}
                    className="flex justify-end pr-1"
                  >
                    <PalladianPortraitFrame
                      photoUrl={bridePhoto}
                      alt={brideName}
                      monogram={monogram}
                      maxWidth="max-w-[235px]"
                    />
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.85, ease: EASE_ATELIER }}
                >
                  <PalladianPortraitFrame
                    photoUrl={coverPhoto || groomPhoto || bridePhoto}
                    alt={coupleTitle}
                    monogram={monogram}
                  />
                </motion.div>
              )}

              {/* Bride block */}
              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B89B6A]">
                  The Bride
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em] text-[#F3EDE2]">
                  {brideName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#BFC6BF]">
                  {brideParents}
                </p>
                {data.brideInstagram?.trim() && (
                  <a
                    href={data.brideInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#B89B6A]/60 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B89B6A] transition-opacity hover:opacity-80"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>
            </motion.div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 4 — ESAI KISAH CINTA (Light Canvas #F2ECE1)
             ------------------------------------------------------------ */}
          {loveStories.length > 0 && (
            <section
              id="vo-story"
              className="relative overflow-hidden bg-[#F2ECE1] px-7 py-20 text-[#1E2623]"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                style={{
                  backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
                }}
              />
              <div className="relative z-10">
                {/* Editorial Lead Frame */}
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.75, ease: EASE_ATELIER }}
                  className="mb-12 text-center"
                >
                  <div className="mx-auto mb-8 max-w-[300px] overflow-hidden border border-[#B89B6A]/45 p-1.5">
                    {storyLeadPhoto ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={storyLeadPhoto}
                        alt={coupleTitle}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={VILLA_OLIVA_ASSETS.conservatoryArch}
                        alt=""
                        aria-hidden="true"
                        className="aspect-[4/3] w-full object-cover object-bottom opacity-75 mix-blend-multiply"
                      />
                    )}
                  </div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E7349]">
                    Our Story
                  </p>
                  <h2 className="mt-3 font-serif text-[2rem] italic leading-[1.18] tracking-[-0.01em] text-[#525B56]">
                    Perjalanan dua hati dalam satu cerita
                  </h2>
                </motion.div>

                {/* Chapters (Literary Essay Style — no vertical timeline, no heavy boxes) */}
                <div className="space-y-12">
                  {loveStories.map((chapter, idx) => (
                    <motion.article
                      key={`${chapter.title}-${idx}`}
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.75, ease: EASE_ATELIER }}
                      className={
                        idx > 0 ? "border-t border-[#B89B6A]/35 pt-10" : ""
                      }
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E7349]">
                          {chapter.index}
                        </span>
                        {chapter.year && (
                          <span className="font-mono text-[9px] tabular-nums tracking-[0.22em] text-[#8E7349]">
                            {chapter.year}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-2xl italic leading-snug text-[#1E2623]">
                        {chapter.title}
                      </h3>
                      {chapter.epigraph && (
                        <p className="mt-2 font-serif text-sm italic text-[#8E7349]">
                          {chapter.epigraph}
                        </p>
                      )}
                      <p className="mt-3 text-[12.5px] leading-7 text-[#525B56]">
                        {chapter.body}
                      </p>
                    </motion.article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ------------------------------------------------------------
              SCENE 5 — HITUNG MUNDUR SINEMATIK (Dark / Full-Bleed Dimmed)
             ------------------------------------------------------------ */}
          <section
            id="vo-countdown"
            className="relative overflow-hidden bg-[#13221D] px-7 py-24 text-center text-[#F3EDE2]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
              }}
            />
            {galleryPhotos[1] || coverPhoto ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryPhotos[1] || coverPhoto || ""}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-[#13221D]/70" />
              </>
            ) : null}

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="relative z-10 mx-auto max-w-[340px]"
            >
              <motion.p
                variants={FADE_UP_ITEM}
                className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B89B6A]"
              >
                Counting The Days
              </motion.p>

              {/* Boxless Countdown Row */}
              <motion.div
                variants={FADE_UP_ITEM}
                className="mt-9 flex items-center justify-center gap-4"
              >
                {[
                  { value: countdown.days, label: "Hari" },
                  { value: countdown.hours, label: "Jam" },
                  { value: countdown.minutes, label: "Menit" },
                  { value: countdown.seconds, label: "Detik" },
                ].map((unit, idx) => (
                  <div key={unit.label} className="flex items-center gap-4">
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="h-7 w-px bg-[#B89B6A]/35"
                      />
                    )}
                    <div className="flex flex-col items-center">
                      <span className="font-serif text-4xl font-normal tabular-nums leading-none text-[#F3EDE2]">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.24em] text-[#BFC6BF]">
                        {unit.label}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>

              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-9 text-[12px] leading-6 text-[#BFC6BF]"
              >
                Setiap detik membawa kami lebih dekat pada hari di mana doa,
                restu, dan kebahagiaan bertemu di bawah atap kaca yang hangat.
              </motion.p>

              <motion.div variants={FADE_UP_ITEM} className="mt-6">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-b border-[#B89B6A]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#B89B6A] transition-opacity hover:opacity-80"
                >
                  <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>(Simpan Tanggal)</span>
                </a>
              </motion.div>
            </motion.div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 6 — RANGKAIAN ACARA & LOKASI (Light Canvas #F2ECE1)
             ------------------------------------------------------------ */}
          <section
            id="vo-events"
            className="relative overflow-hidden bg-[#F2ECE1] px-7 py-20 text-center text-[#1E2623]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
              }}
            />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="relative z-10 mx-auto max-w-[330px]"
            >
              {/* Pocket Watch flanked by split year numerals */}
              <motion.div
                variants={FADE_UP_ITEM}
                className="flex items-center justify-center gap-6"
              >
                <span className="font-serif text-lg tabular-nums tracking-wider text-[#8E7349]">
                  ({eventYear.left})
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={VILLA_OLIVA_ASSETS.pocketWatch}
                  alt="Jam saku antik"
                  className="h-20 w-auto object-contain opacity-85 mix-blend-multiply select-none pointer-events-none"
                />
                <span className="font-serif text-lg tabular-nums tracking-wider text-[#8E7349]">
                  ({eventYear.right})
                </span>
              </motion.div>

              <motion.h2
                variants={FADE_UP_ITEM}
                className="mt-7 font-serif text-[2rem] italic leading-tight text-[#1E2623]"
              >
                Rangkaian Hari Bahagia
              </motion.h2>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#8E7349]"
              >
                {eventDateLabel}
              </motion.p>

              {/* Event 1 */}
              {showEvent1 && (
                <motion.div variants={FADE_UP_ITEM} className="mt-12 space-y-2">
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E7349]">
                    01 / Sesi Pertama
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em] text-[#1E2623]">
                    {event1.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#525B56]">
                    {event1.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic text-[#1E2623]">
                    {event1.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#525B56]">
                    {event1.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1E2623]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em] text-[#1E2623] transition-opacity hover:opacity-70"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </motion.div>
              )}

              {showEvent1 && showEvent2 && <OliveDivider className="my-10" />}

              {/* Event 2 */}
              {showEvent2 && (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className={showEvent1 ? "space-y-2" : "mt-12 space-y-2"}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E7349]">
                    {showEvent1 ? "02 / Sesi Kedua" : "01 / Acara Utama"}
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em] text-[#1E2623]">
                    {event2.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#525B56]">
                    {event2.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic text-[#1E2623]">
                    {event2.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#525B56]">
                    {event2.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1E2623]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em] text-[#1E2623] transition-opacity hover:opacity-70"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 7 — PANDUAN BUSANA / DRESS CODE (#EAE2D3, Bullets Only)
             ------------------------------------------------------------ */}
          <section
            id="vo-dresscode"
            className="relative overflow-hidden bg-[#EAE2D3] px-7 py-20 text-center text-[#1E2623]"
          >
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mx-auto max-w-[330px]"
            >
              {/* 3-Column Hairline Header */}
              <motion.div
                variants={FADE_UP_ITEM}
                className="flex items-center justify-between gap-3 border-y border-[#B89B6A]/45 py-3"
              >
                <span className="flex-1 text-left font-cinzel text-[11px] uppercase tracking-[0.14em] text-[#1E2623]">
                  {groomFirst}
                </span>
                <OliveCrestMonogram monogram="" dark={false} size="sm" />
                <span className="flex-1 text-right font-cinzel text-[11px] uppercase tracking-[0.14em] text-[#1E2623]">
                  {brideFirst}
                </span>
              </motion.div>

              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E7349]"
              >
                Attire Guide
              </motion.p>
              <motion.h2
                variants={FADE_UP_ITEM}
                className="mt-2 font-serif text-[2rem] italic text-[#1E2623]"
              >
                {data.dressCodeTitle?.trim() || "Panduan Busana"}
              </motion.h2>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-4 text-[12.5px] leading-6 text-[#525B56]"
              >
                {data.dressCodeDescription?.trim() ||
                  "Kami mengundang Anda untuk mengenakan busana formal bernuansa alam yang tenang dan abadi agar serasi dengan suasana conservatory."}
              </motion.p>

              {/* Interactive Circular Color Bullets (no illustration image) */}
              <motion.div
                variants={FADE_UP_ITEM}
                className="mt-9 flex flex-wrap items-center justify-center gap-4"
                role="radiogroup"
                aria-label="Palet warna busana"
              >
                {dressColors.map((swatch, idx) => {
                  const isActive = idx === activeDressIdx;
                  return (
                    <button
                      key={`${swatch.hex}-${swatch.name}`}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={`${swatch.name} (${swatch.hex})`}
                      onClick={() => setActiveDressIdx(idx)}
                      onMouseEnter={() => setActiveDressIdx(idx)}
                      className={`group flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ${
                        isActive
                          ? "border-[#8E7349] scale-110"
                          : "border-transparent hover:border-[#B89B6A]/50"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-[#1E2623]/15 shadow-inner"
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  );
                })}
              </motion.div>

              {/* Active Color Caption */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDress.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28, ease: EASE_ATELIER }}
                  className="mt-7 border-t border-[#1E2623]/12 pt-5"
                >
                  <p className="font-cinzel text-xs uppercase tracking-[0.14em] text-[#1E2623]">
                    {activeDress.name}
                    <span className="ml-2 font-mono text-[9px] text-[#8E7349]">
                      {activeDress.hex}
                    </span>
                  </p>
                  <p className="mt-2 text-[12px] leading-6 text-[#525B56]">
                    {activeDress.note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 8 — RSVP & UCAPAN TAMU (Light Canvas #F2ECE1)
             ------------------------------------------------------------ */}
          <section
            id="vo-rsvp"
            className="relative overflow-hidden bg-[#F2ECE1] px-7 py-20 text-[#1E2623]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
              }}
            />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <div className="text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E7349]">
                  RSVP &amp; Wishes
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic text-[#1E2623]">
                  Konfirmasi Kehadiran
                </h2>
              </div>

              <form onSubmit={handleSubmitRsvp} className="mt-10 space-y-7">
                {/* 01 / Nama Lengkap */}
                <div>
                  <label
                    htmlFor="vo-name"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E7349]"
                  >
                    01 / Nama Lengkap
                  </label>
                  <input
                    id="vo-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-2 w-full border-b border-[#1E2623]/30 bg-transparent pb-2 text-[13px] text-[#1E2623] placeholder:text-[#525B56]/60 focus:border-[#13221D] focus:outline-none"
                  />
                </div>

                {/* 02 / Status Kehadiran */}
                <div>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E7349]">
                    02 / Status Kehadiran
                  </span>
                  <div className="mt-3 flex items-center gap-6">
                    {(["Hadir", "Berhalangan"] as const).map((status) => {
                      const active = formAttendance === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFormAttendance(status)}
                          className="inline-flex items-center gap-2.5 text-[12.5px] text-[#1E2623]"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              active ? "border-[#13221D]" : "border-[#1E2623]/35"
                            }`}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#13221D]" />
                            )}
                          </span>
                          <span>{status}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 03 / Pilih Acara */}
                <div>
                  <label
                    htmlFor="vo-event-choice"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E7349]"
                  >
                    03 / Pilih Acara
                  </label>
                  <select
                    id="vo-event-choice"
                    value={formEventChoice}
                    onChange={(e) => setFormEventChoice(e.target.value)}
                    className="mt-2 w-full border-b border-[#1E2623]/30 bg-transparent pb-2 text-[13px] text-[#1E2623] focus:border-[#13221D] focus:outline-none"
                  >
                    {showEvent1 && showEvent2 && (
                      <option value="Kedua Acara">Kedua Acara</option>
                    )}
                    {showEvent1 && (
                      <option value={event1.title}>{event1.title}</option>
                    )}
                    {showEvent2 && (
                      <option value={event2.title}>{event2.title}</option>
                    )}
                  </select>
                </div>

                {/* 04 / Jumlah Tamu */}
                {formAttendance === "Hadir" && (
                  <div>
                    <label
                      htmlFor="vo-guests"
                      className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E7349]"
                    >
                      04 / Jumlah Tamu
                    </label>
                    <select
                      id="vo-guests"
                      value={formGuests}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-2 w-full border-b border-[#1E2623]/30 bg-transparent pb-2 text-[13px] text-[#1E2623] focus:border-[#13221D] focus:outline-none"
                    >
                      {[1, 2, 3, 4].map((num) => (
                        <option key={num} value={num}>
                          {num} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 05 / Ucapan & Doa */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="vo-message"
                      className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E7349]"
                    >
                      05 / Ucapan &amp; Doa
                    </label>
                    <span className="font-mono text-[9px] tabular-nums text-[#525B56]/75">
                      {formMessage.length}/500
                    </span>
                  </div>
                  <textarea
                    id="vo-message"
                    rows={3}
                    maxLength={500}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Tuliskan doa dan ucapan hangat untuk kedua mempelai..."
                    className="mt-2 w-full resize-none border-b border-[#1E2623]/30 bg-transparent pb-2 text-[13px] leading-6 text-[#1E2623] placeholder:text-[#525B56]/60 focus:border-[#13221D] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#13221D] py-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F3EDE2] transition-colors hover:bg-[#1E342C]"
                >
                  Kirim Konfirmasi
                </button>
              </form>

              {/* Hairline Guestbook List */}
              {entries.length > 0 && (
                <div className="mt-14 divide-y divide-[#1E2623]/15 border-t border-[#1E2623]/15">
                  {entries.map((entry) => (
                    <div key={entry.id} className="py-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-serif text-base font-medium text-[#1E2623]">
                          {entry.name}
                        </p>
                        <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#8E7349]">
                          {entry.attendance}
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] leading-6 text-[#525B56]">
                        {entry.message}
                      </p>
                      <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#525B56]/70">
                        {entry.createdAt}
                        {entry.attendance === "Hadir" && entry.guests > 0
                          ? ` · ${entry.guests} Tamu`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 9 — TANDA KASIH / WEDDING GIFT (Dark Heritage #13221D)
             ------------------------------------------------------------ */}
          <section
            id="vo-gift"
            className="relative overflow-hidden bg-[#13221D] px-7 py-20 text-center text-[#F3EDE2]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
              }}
            />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="relative z-10 mx-auto max-w-[330px]"
            >
              <motion.div variants={FADE_UP_ITEM}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={VILLA_OLIVA_ASSETS.waxEnvelope}
                  alt="Amplop bersegel lilin"
                  className="mx-auto h-20 w-auto object-contain opacity-90 select-none pointer-events-none"
                />
              </motion.div>
              <motion.h2
                variants={FADE_UP_ITEM}
                className="mt-6 font-serif text-[2rem] italic leading-tight text-[#F3EDE2]"
              >
                Tanda Kasih &amp; Kehadiran Anda
              </motion.h2>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-4 text-[12px] leading-6 text-[#BFC6BF]"
              >
                Kehadiran dan doa restu Anda merupakan karunia terindah bagi
                kami. Namun apabila Anda ingin memberikan tanda kasih, dapat
                disalurkan melalui rekening berikut.
              </motion.p>

              {/* Editorial Hairline Bank Table */}
              {giftAccounts.length > 0 && (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className="mt-10 border-t border-[#F3EDE2]/15 text-left"
                >
                  {giftAccounts.map((acc, idx) => {
                    const key = `acc-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 border-b border-[#F3EDE2]/15 py-5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#B89B6A]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1 font-serif text-xl tabular-nums text-[#F3EDE2]">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#BFC6BF]">
                            a.n. {acc.accountHolder}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              acc.accountNumber,
                              key,
                              `No. Rekening ${acc.bankName}`
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 border-b border-[#B89B6A]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B89B6A] transition-opacity hover:opacity-80"
                        >
                          {isCopied ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{isCopied ? "Tersalin" : "Salin"}</span>
                        </button>
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {/* Optional Physical Gift Shipping Address */}
              {giftShipping && (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className="border-b border-[#F3EDE2]/15 py-5 text-left"
                >
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#B89B6A]">
                    Alamat Pengiriman Kado
                  </p>
                  <p className="mt-1.5 font-serif text-base text-[#F3EDE2]">
                    {giftShipping.recipientName}
                  </p>
                  {giftShipping.phone && (
                    <p className="font-mono text-[10px] text-[#BFC6BF]">
                      {giftShipping.phone}
                    </p>
                  )}
                  <p className="mt-1 text-[12px] leading-6 text-[#BFC6BF]">
                    {giftShipping.address}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `${giftShipping.recipientName} — ${giftShipping.address}`,
                        "shipping",
                        "Alamat pengiriman"
                      )
                    }
                    className="mt-3 inline-flex items-center gap-1.5 border-b border-[#B89B6A]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B89B6A]"
                  >
                    {copiedKey === "shipping" ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>
                      {copiedKey === "shipping" ? "Tersalin" : "Salin Alamat"}
                    </span>
                  </button>
                </motion.div>
              )}

              {/* Optional WhatsApp Confirmation */}
              {giftConfirmWaUrl && (
                <motion.div variants={FADE_UP_ITEM} className="mt-8">
                  <a
                    href={giftConfirmWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border-b border-[#F3EDE2]/45 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#F3EDE2] transition-opacity hover:opacity-80"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </motion.div>
              )}
            </motion.div>
          </section>

          {/* ------------------------------------------------------------
              SCENE 10 — GALERI EDITORIAL BERNOMOR (Light Canvas #F2ECE1)
             ------------------------------------------------------------ */}
          {galleryPhotos.length > 0 && (
            <section
              id="vo-gallery"
              className="relative overflow-hidden bg-[#F2ECE1] px-6 py-20 text-[#1E2623]"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
                style={{
                  backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgLimestonePaper})`,
                }}
              />
              <div className="relative z-10">
                <div className="mb-12 text-center">
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E7349]">
                    The Gallery
                  </p>
                  <h2 className="mt-2 font-serif text-[2rem] italic text-[#1E2623]">
                    Sebuah Perayaan Cinta
                  </h2>
                  <p className="mx-auto mt-2 max-w-[260px] text-[12px] leading-6 text-[#525B56]">
                    Potret tenang sebelum dua perjalanan menyatu menjadi satu.
                  </p>
                </div>

                {/* Asymmetric Magazine Grid (1 wide + 2 portrait rhythm) */}
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
                  {galleryPhotos.map((src, idx) => {
                    const isWide = idx % 3 === 0;
                    return (
                      <motion.button
                        key={`${src}-${idx}`}
                        type="button"
                        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.7, ease: EASE_ATELIER }}
                        onClick={() => setLightboxIdx(idx)}
                        className={`group text-left ${isWide ? "col-span-2" : "col-span-1"}`}
                      >
                        <div className="overflow-hidden bg-[#EAE2D3]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Galeri ${coupleTitle} ${idx + 1}`}
                            className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${
                              isWide ? "aspect-[4/3]" : "aspect-[3/4]"
                            }`}
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between border-b border-[#1E2623]/15 pb-1.5 font-mono text-[9px] tabular-nums tracking-[0.2em] text-[#8E7349]">
                          <span>{String(idx + 1).padStart(2, "0")} /</span>
                          <ArrowUpRight className="h-3 w-3 stroke-[1.5] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ------------------------------------------------------------
              SCENE 11 — PENUTUP (Full-Bleed Warm Scrim / Forest Paper)
             ------------------------------------------------------------ */}
          <section className="relative overflow-hidden bg-[#13221D] px-7 py-24 text-center text-[#F3EDE2]">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
              style={{
                backgroundImage: `url(${VILLA_OLIVA_ASSETS.bgForestPaper})`,
              }}
            />
            {galleryPhotos[galleryPhotos.length - 1] || coverPhoto ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    galleryPhotos[galleryPhotos.length - 1] || coverPhoto || ""
                  }
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1A16] via-[#13221D]/70 to-[#13221D]/80" />
              </>
            ) : (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={VILLA_OLIVA_ASSETS.conservatoryArch}
                  alt=""
                  aria-hidden="true"
                  className="h-64 w-auto object-contain object-bottom opacity-35"
                />
              </div>
            )}

            <div className="relative z-10 mx-auto max-w-[310px]">
              <OliveCrestMonogram monogram={monogram} dark size="md" />
              <p className="mt-8 text-[12.5px] leading-7 text-[#BFC6BF]">
                {data.closingQuote?.trim() ||
                  VILLA_OLIVA_DEMO_DEFAULTS.closingQuote}
              </p>
              <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em] text-[#B89B6A]">
                {data.closingQuoteSource?.trim() ||
                  VILLA_OLIVA_DEMO_DEFAULTS.closingQuoteSource}
              </p>
              <h2 className="mt-3 font-serif text-4xl italic text-[#F3EDE2]">
                {coupleTitle}
              </h2>
              {hashtag && (
                <p className="mt-3 font-mono text-[9.5px] tracking-[0.18em] text-[#BFC6BF]/80">
                  #{hashtag.replace(/^#/, "")}
                </p>
              )}

              <button
                type="button"
                onClick={scrollToTop}
                className="mt-10 inline-flex items-center gap-2 border-b border-[#B89B6A]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#B89B6A] transition-opacity hover:opacity-80"
              >
                <ArrowUp className="h-3 w-3 stroke-[1.5]" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={coupleTitle}
            theme={{
              bg: "#0E1A16",
              text: "#F3EDE2",
              muted: "#BFC6BF",
              accent: "#B89B6A",
              border: "rgba(184, 155, 106, 0.22)",
              isDark: true,
            }}
          />
        </main>

        {/* ============================================================
            FLOATING CONTROLS (Menu · AUTO · Audio Equalizer Bar)
           ============================================================ */}
        {opened && (
          <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoScroll((prev) => !prev)}
              aria-label={autoScroll ? "Hentikan gulir otomatis" : "Gulir otomatis"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#B89B6A]/45 bg-[#13221D]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F3EDE2] shadow-lg backdrop-blur-md transition-colors hover:bg-[#1A2D27]"
            >
              {autoScroll ? (
                <Pause className="h-3 w-3 text-[#B89B6A]" />
              ) : (
                <Play className="h-3 w-3 text-[#B89B6A]" />
              )}
              <span>AUTO</span>
            </button>

            <button
              type="button"
              onClick={audio.toggle}
              aria-label={audio.playing ? "Matikan musik" : "Nyalakan musik"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#B89B6A]/45 bg-[#13221D]/90 text-[#F3EDE2] shadow-lg backdrop-blur-md transition-colors hover:bg-[#1A2D27]"
            >
              <AudioEqualizerBars playing={audio.playing} />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#B89B6A]/45 bg-[#13221D]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F3EDE2] shadow-lg backdrop-blur-md transition-colors hover:bg-[#1A2D27]"
            >
              <Menu className="h-3.5 w-3.5 text-[#B89B6A]" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Navigation Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="vo-menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#13221D]/96 px-8 py-10 text-[#F3EDE2] backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-[#B89B6A]/25 pb-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#B89B6A]">
                    Villa Oliva
                  </p>
                  <p className="font-serif text-xl italic text-[#F3EDE2]">
                    {coupleTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#B89B6A]/40 text-[#F3EDE2]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="my-auto flex flex-col gap-3">
                {navVisible.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="flex items-baseline gap-4 border-b border-[#F3EDE2]/10 pb-2 text-left transition-colors hover:text-[#B89B6A]"
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#B89B6A]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl italic">
                      {item.label}
                    </span>
                  </button>
                ))}
              </nav>

              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#BFC6BF]/70">
                {eventDateLabel}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Fullscreen Lightbox */}
        <AnimatePresence>
          {lightboxIdx !== null && galleryPhotos[lightboxIdx] && (
            <motion.div
              key="vo-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setLightboxIdx(null)}
              onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
              onTouchEnd={(e) => {
                if (touchStartX === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX;
                const delta = endX - touchStartX;
                if (Math.abs(delta) > 45) {
                  setLightboxIdx((i) => {
                    if (i === null) return null;
                    return delta < 0
                      ? (i + 1) % galleryPhotos.length
                      : (i - 1 + galleryPhotos.length) % galleryPhotos.length;
                  });
                }
                setTouchStartX(null);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1A16]/95 p-5 backdrop-blur-sm"
            >
              <button
                type="button"
                aria-label="Tutup galeri"
                onClick={() => setLightboxIdx(null)}
                className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#B89B6A]/45 text-[#F3EDE2]"
              >
                <X className="h-5 w-5" />
              </button>

              {galleryPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto sebelumnya"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx(
                        (i) =>
                          ((i ?? 0) - 1 + galleryPhotos.length) %
                          galleryPhotos.length
                      );
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#B89B6A]/35 bg-[#13221D]/70 text-[#F3EDE2]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Foto berikutnya"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx((i) => ((i ?? 0) + 1) % galleryPhotos.length);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#B89B6A]/35 bg-[#13221D]/70 text-[#F3EDE2]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              <div
                className="flex max-h-[82vh] max-w-2xl flex-col items-center gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryPhotos[lightboxIdx]}
                  alt={`Galeri ${lightboxIdx + 1}`}
                  className="max-h-[76vh] w-auto object-contain"
                />
                <p className="font-mono text-[10px] tabular-nums tracking-[0.24em] text-[#B89B6A]">
                  {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
                  {String(galleryPhotos.length).padStart(2, "0")}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key="vo-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25 }}
              className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#B89B6A]/50 bg-[#13221D]/95 px-5 py-2.5 font-mono text-[10px] tracking-[0.08em] text-[#F3EDE2] shadow-xl backdrop-blur-md"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
