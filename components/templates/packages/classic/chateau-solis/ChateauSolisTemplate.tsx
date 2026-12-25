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
  CHATEAU_SOLIS_DEFAULT_GIFT_ACCOUNTS,
  CHATEAU_SOLIS_DEFAULT_STORIES,
  CHATEAU_SOLIS_DEMO_DEFAULTS,
  CHATEAU_SOLIS_DRESS_CODE_COLORS,
  INITIAL_CHATEAU_SOLIS_GUESTBOOK,
  type ChateauSolisDressCodeColor,
  type ChateauSolisGuestbookEntry,
} from "./chateau-solis-data";

const EASE_FILM = [0.22, 1, 0.36, 1] as const;

const STAGGER_CONTAINER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const FADE_UP_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: EASE_FILM },
  },
};

const NAV_ITEMS = [
  { id: "cs-hero", label: "Pembuka" },
  { id: "cs-quote", label: "Kutipan" },
  { id: "cs-couple", label: "Mempelai" },
  { id: "cs-story", label: "Kisah" },
  { id: "cs-countdown", label: "Waktu" },
  { id: "cs-events", label: "Acara" },
  { id: "cs-dresscode", label: "Busana" },
  { id: "cs-rsvp", label: "RSVP" },
  { id: "cs-gift", label: "Tanda Kasih" },
  { id: "cs-gallery", label: "Galeri" },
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
    .replace(
      /^(R\.A\.|R\.|Ir\.|Dr\.|Drs\.|H\.|Hj\.|I\s+(Putu|Made|Nyoman|Ketut)|Ni\s+(Luh|Wayan|Made|Nyoman|Ketut))\s+/i,
      ""
    )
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
    ? new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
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

/* Bespoke inline SVG Riviera ornaments (zero external assets) */
function RivieraSunburstCrest({
  monogram,
  dark = true,
  size = "md",
}: {
  monogram: string;
  dark?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "sm" ? "h-12 w-12" : size === "lg" ? "h-28 w-28" : "h-24 w-24";
  const textSize =
    size === "sm"
      ? "text-[9px] tracking-[0.12em]"
      : size === "lg"
      ? "text-xl tracking-[0.15em]"
      : "text-base tracking-[0.14em]";

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${dim} ${
        dark ? "text-[#C79B52]" : "text-[#9C7535]"
      }`}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        aria-hidden="true"
        className="h-full w-full"
      >
        <circle
          cx="50"
          cy="50"
          r="40"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <circle
          cx="50"
          cy="50"
          r="33"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeOpacity="0.45"
        />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="50"
            y1="5"
            x2="50"
            y2="11"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeOpacity="0.7"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-cinzel uppercase ${textSize} ${
          dark ? "text-[#F8F4EC]" : "text-[#1B2A3D]"
        }`}
      >
        {monogram}
      </span>
    </div>
  );
}

function CoastalWaveDivider({ dark = false }: { dark?: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.85, ease: EASE_FILM }}
      className={`mx-auto flex items-center justify-center gap-3 origin-center ${
        dark ? "text-[#C79B52]" : "text-[#9C7535]"
      }`}
    >
      <span className="h-px w-10 bg-current opacity-40" />
      <svg
        viewBox="0 0 48 12"
        fill="none"
        aria-hidden="true"
        className="h-3 w-12 opacity-80"
      >
        <path
          d="M2 6C8 2 14 10 20 6C26 2 32 10 38 6C42 3.5 44 6 46 6"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
      <span className="h-px w-10 bg-current opacity-40" />
    </motion.div>
  );
}

function RivieraShutterFrame({
  photoUrl,
  alt,
  monogram,
  maxWidth = "max-w-[265px]",
}: {
  photoUrl: string | null;
  alt: string;
  monogram: string;
  maxWidth?: string;
}) {
  return (
    <div
      className={`relative mx-auto w-full ${maxWidth} aspect-[3/4] rounded-t-full border border-[#C79B52]/65 p-2.5`}
    >
      <div className="h-full w-full overflow-hidden rounded-t-full border border-[#C79B52]/35 bg-[#24364E]">
        {photoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={photoUrl}
            alt={alt}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <RivieraSunburstCrest monogram={monogram} dark size="lg" />
          </div>
        )}
      </div>
    </div>
  );
}

function AudioEqualizerBars({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          className="w-[1.5px] rounded-full bg-[#C79B52]"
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
                  duration: 0.9 + bar * 0.14,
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

function useRivieraAudio(audioUrl?: string) {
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
      // Soft coastal nylon arpeggio in C major 9
      const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63];
      let step = 0;

      const pluck = () => {
        if (!playingRef.current || !ctxRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.028, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.05);
        step += 1;
      };

      pluck();
      timerRef.current = window.setInterval(pluck, 1600);
    } catch {
      // Ignore autoplay blocks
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
      audioRef.current.play().catch(() => startSynth());
    } else {
      startSynth();
    }
  }, [audioUrl, startSynth]);

  const pause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    if (audioRef.current) audioRef.current.pause();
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
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return timeLeft;
}

export function ChateauSolisTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [expIdx, setExpIdx] = useState(0);
  const [opened, setOpened] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeDressIdx, setActiveDressIdx] = useState(0);

  const audio = useRivieraAudio(data.audioUrl);

  const [queryGuest, setQueryGuest] = useState<string | null>(null);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const to = params.get("to")?.trim();
      if (to) queueMicrotask(() => setQueryGuest(to));
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Distinct Opening Animation: 35mm Film-Strip / Shutter Exposure (01 -> 06)
  useEffect(() => {
    if (prefersReduced) {
      queueMicrotask(() => setPreloaderDone(true));
      return;
    }
    let idx = 0;
    const total = 6;
    const stepMs = 280;
    const intervalId = window.setInterval(() => {
      idx += 1;
      if (idx < total) {
        setExpIdx(idx);
      } else {
        window.clearInterval(intervalId);
      }
    }, stepMs);
    const doneId = window.setTimeout(
      () => setPreloaderDone(true),
      stepMs * total + 380
    );
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(doneId);
    };
  }, [prefersReduced]);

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
  const heroY = useTransform(heroProgress, [0, 1], [0, prefersReduced ? 0 : 34]);
  const heroScale = useTransform(
    heroProgress,
    [0, 1],
    [1, prefersReduced ? 1 : 1.05]
  );

  const emptyBlank = Boolean(data.emptyWhenBlank);
  const coupleTitle =
    data.coupleTitle?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.coupleTitle);
  const monogram =
    data.monogram?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.monogram);
  const guestLabel = queryGuest || data.guestName?.trim() || "Tamu Undangan";
  const eventDateLabel =
    data.eventDateLabel?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.eventDateLabel);
  const eventLocationLabel =
    data.eventLocationLabel?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.eventLocationLabel);
  const fallbackTargetIso = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString();
  }, []);
  const targetDateIso = data.targetDateIso?.trim() || fallbackTargetIso;
  const countdown = useCountdown(targetDateIso);

  const eventYear = useMemo(() => {
    const d = new Date(targetDateIso);
    const y = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
    const s = String(y).padStart(4, "0");
    return { left: s.slice(0, 2), right: s.slice(2, 4) };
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
        .filter((u): u is string => Boolean(u))
        .slice(0, 9),
    [data.galleryPhotos]
  );

  const filmPhotos = useMemo(() => {
    const pool = [...galleryPhotos, coverPhoto, groomPhoto, bridePhoto].filter(
      (u): u is string => Boolean(u)
    );
    return Array.from(new Set(pool));
  }, [galleryPhotos, coverPhoto, groomPhoto, bridePhoto]);

  const activeFilmPhoto =
    filmPhotos.length > 0 ? filmPhotos[expIdx % filmPhotos.length] : null;

  const groomName =
    data.groomName?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.groomName);
  const groomParents =
    data.groomParents?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.groomParents);
  const brideName =
    data.brideName?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.brideName);
  const brideParents =
    data.brideParents?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.brideParents);

  const groomFirst = getFirstName(groomName) || "Mempelai Pria";
  const brideFirst = getFirstName(brideName) || "Mempelai Wanita";

  const quoteText =
    data.quote3Lines?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.quote);
  const quoteSource =
    data.quoteSource?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.quoteSource);

  const loveStories = useMemo(() => {
    const incoming = (data.loveStories ?? []).filter(
      (s) => s.title.trim() || s.body.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((s, idx) => ({
        index: `Reel ${String(idx + 1).padStart(2, "0")}`,
        year: s.year.trim(),
        title: s.title.trim(),
        epigraph: "",
        body: s.body.trim(),
      }));
    }
    return emptyBlank ? [] : [...CHATEAU_SOLIS_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);

  const showEvent1 = data.event1Enabled !== false;
  const showEvent2 = data.event2Enabled !== false;

  const event1 = useMemo(() => {
    const parsed = parseEventParts(
      data.akadInfo,
      eventDateLabel,
      CHATEAU_SOLIS_DEMO_DEFAULTS.event1Time,
      CHATEAU_SOLIS_DEMO_DEFAULTS.event1Venue,
      CHATEAU_SOLIS_DEMO_DEFAULTS.event1Address
    );
    return {
      title: data.akadTitle?.trim() || CHATEAU_SOLIS_DEMO_DEFAULTS.event1Title,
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
      CHATEAU_SOLIS_DEMO_DEFAULTS.event2Time,
      CHATEAU_SOLIS_DEMO_DEFAULTS.event2Venue,
      CHATEAU_SOLIS_DEMO_DEFAULTS.event2Address
    );
    return {
      title:
        data.resepsiTitle?.trim() || CHATEAU_SOLIS_DEMO_DEFAULTS.event2Title,
      date: data.event2Date?.trim() || parsed.date,
      time: data.event2Time?.trim() || parsed.time,
      venue: data.event2Venue?.trim() || parsed.venue,
      address: data.event2Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const dressColors: ChateauSolisDressCodeColor[] = useMemo(() => {
    const incoming = (data.dressCodeColors ?? []).filter(
      (c) => c.hex?.trim() && c.name?.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((c, idx) => ({
        hex: c.hex.trim(),
        name: c.name.trim(),
        note:
          CHATEAU_SOLIS_DRESS_CODE_COLORS[idx]?.note ||
          "Pilih siluet santai nan elegan yang serasi dengan nuansa pesisir senja.",
      }));
    }
    return [...CHATEAU_SOLIS_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);

  const activeDress =
    dressColors[activeDressIdx] ??
    dressColors[0] ??
    CHATEAU_SOLIS_DRESS_CODE_COLORS[0];

  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        data,
        emptyBlank ? [] : [...CHATEAU_SOLIS_DEFAULT_GIFT_ACCOUNTS],
        coupleTitle || "Mempelai"
      ),
    [data, emptyBlank, coupleTitle]
  );

  const giftShipping = useMemo(() => resolveGiftShipping(data), [data]);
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

  const storageKey = `chateau-solis-rsvp-${coupleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  const { entries: rawWishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoStorageKey: storageKey,
    demoFallbackEntries: emptyBlank
      ? []
      : INITIAL_CHATEAU_SOLIS_GUESTBOOK.map((g) => ({
          ...g,
          eventChoice: g.eventChoice ?? "",
        })),
  });
  const entries: ChateauSolisGuestbookEntry[] = useMemo(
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
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
    const highlight = CHATEAU_SOLIS_DEMO_DEFAULTS.quoteHighlight;
    if (!quoteText.includes(highlight)) return quoteText;
    const [before, after] = quoteText.split(highlight);
    return (
      <>
        {before}
        <span className="font-semibold text-[#1B2A3D]">{highlight}</span>
        {after}
      </>
    );
  };

  const mapsHref = data.mapsUrl?.trim() || "https://maps.google.com";
  const hashtag =
    data.closingHashtag?.trim() ||
    (emptyBlank ? "" : CHATEAU_SOLIS_DEMO_DEFAULTS.hashtag);

  const navVisible = NAV_ITEMS.filter(
    (item) => item.id !== "cs-gallery" || galleryPhotos.length > 0
  );

  return (
    <div className="min-h-screen w-full bg-[#1B2A3D] text-[#1B2A3D] font-dm-sans lg:flex lg:h-screen lg:overflow-hidden">
      {/* Desktop Left Showcase Panel */}
      <aside className="relative hidden lg:flex lg:flex-1 lg:flex-col lg:items-center lg:justify-center overflow-hidden bg-[#1B2A3D] text-[#F8F4EC]">
        {coverPhoto ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverPhoto}
              alt={coupleTitle}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B2A3D]/90 via-[#1B2A3D]/45 to-[#1B2A3D]/65" />
          </>
        ) : null}

        <div className="relative z-10 max-w-xl px-12 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#C79B52]">
            Chateau Solis · 35mm Editorial
          </p>
          <div className="my-7">
            <RivieraSunburstCrest monogram={monogram} dark size="md" />
          </div>
          <h2 className="font-serif text-5xl italic tracking-[-0.01em] text-[#F8F4EC] xl:text-6xl">
            {coupleTitle}
          </h2>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#C4CED9]">
            {eventDateLabel}
          </p>
          <p className="mt-2 font-serif text-base italic text-[#C79B52]">
            {eventLocationLabel}
          </p>
        </div>

        <div className="pointer-events-none absolute inset-6 border border-[#C79B52]/25" />
      </aside>

      {/* Right Scrollable Column */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full bg-[#FAF6F0] lg:h-screen lg:w-[440px] lg:shrink-0 lg:border-l lg:border-[#C79B52]/25 ${
          opened ? "lg:overflow-y-auto" : "lg:overflow-hidden"
        }`}
      >
        {opened && (
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: "top" }}
            className="pointer-events-none fixed right-0 top-0 z-40 h-full w-[2px] bg-[#C79B52]"
          />
        )}

        {/* Scene 0 — Distinct Opening: 35mm Film-Strip Exposure Preloader */}
        <AnimatePresence>
          {!opened && (
            <motion.div
              key="cs-cover"
              initial={{ opacity: 1 }}
              exit={{
                opacity: 0,
                y: prefersReduced ? 0 : -28,
                transition: { duration: 0.72, ease: EASE_FILM },
              }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#1B2A3D] text-[#F8F4EC] lg:absolute"
            >
              <AnimatePresence>
                {!preloaderDone && (
                  <motion.div
                    key="cs-preloader"
                    initial={{ opacity: 1 }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.5, ease: EASE_FILM },
                    }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#FAF6F0] px-8 text-center text-[#1B2A3D]"
                  >
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.28em] text-[#9C7535]">
                      35MM · EXP 0{expIdx + 1} / 06
                    </p>

                    {/* 35mm Film Strip Frame with sprocket holes */}
                    <div className="my-6 w-64 rounded-sm bg-[#1B2A3D] px-3 py-2.5 shadow-lg">
                      <div className="mb-2 flex justify-between px-1">
                        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                          <span
                            key={`top-${h}`}
                            className="h-1.5 w-2.5 rounded-[1px] bg-[#FAF6F0]/80"
                          />
                        ))}
                      </div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#24364E]">
                        {activeFilmPhoto ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            key={`${activeFilmPhoto}-${expIdx}`}
                            src={activeFilmPhoto}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <RivieraSunburstCrest
                              monogram={monogram}
                              dark
                              size="md"
                            />
                          </div>
                        )}
                      </div>
                      <div className="mt-2 flex justify-between px-1">
                        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                          <span
                            key={`bot-${h}`}
                            className="h-1.5 w-2.5 rounded-[1px] bg-[#FAF6F0]/80"
                          />
                        ))}
                      </div>
                    </div>

                    <p className="font-serif text-lg italic text-[#4E5D6C]">
                      Developing our favorite moments
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {coverPhoto ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverPhoto}
                    alt={coupleTitle}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[#1B2A3D]/60" />
                </>
              ) : null}

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{
                  opacity: preloaderDone ? 1 : 0,
                  y: preloaderDone ? 0 : 14,
                }}
                transition={{ duration: 0.78, ease: EASE_FILM }}
                className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-14 text-center"
              >
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
                    Côte d&apos;Azur · Bali Edition
                  </p>
                  <div className="mt-5">
                    <RivieraSunburstCrest monogram={monogram} dark size="md" />
                  </div>
                </div>

                <div>
                  <h1 className="font-serif text-[2.65rem] italic leading-[1.06] text-[#F8F4EC]">
                    {coupleTitle}
                  </h1>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#C4CED9]">
                    {eventDateLabel}
                  </p>
                </div>

                <div className="w-full max-w-[290px]">
                  <div className="border-y border-[#C79B52]/40 py-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#C79B52]">
                      Kepada Yth.
                    </p>
                    <p className="mt-1.5 font-serif text-lg text-[#F8F4EC]">
                      {guestLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenInvitation}
                    className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-full border border-[#C79B52]/75 bg-[#F8F4EC] px-7 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-[#1B2A3D] transition-all hover:bg-[#F2EAE0]"
                  >
                    <span>Buka Undangan</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="relative w-full">
          {/* Scene 1 — Hero */}
          <section
            id="cs-hero"
            ref={heroSectionRef}
            className="relative flex h-[100dvh] flex-col items-center justify-between overflow-hidden bg-[#1B2A3D] px-7 py-14 text-center text-[#F8F4EC]"
          >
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
                <div className="absolute inset-0 bg-gradient-to-b from-[#1B2A3D]/65 via-[#1B2A3D]/35 to-[#1B2A3D]/85" />
              </motion.div>
            ) : null}

            <p className="relative z-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
              The Wedding Celebration of
            </p>

            <div className="relative z-10">
              <h1 className="font-serif text-[3rem] italic leading-[1.05] text-[#F8F4EC]">
                {coupleTitle}
              </h1>
              <div className="mx-auto my-5 h-px w-12 bg-[#C79B52]/75" />
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F8F4EC]/90">
                {eventDateLabel}
              </p>
              <p className="mt-2 font-serif text-base italic text-[#C4CED9]">
                {eventLocationLabel}
              </p>
            </div>

            <div className="relative z-10 flex flex-col items-center gap-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.28em] text-[#C4CED9]/80">
                Scroll
              </span>
              <motion.span
                className="h-10 w-px bg-[#C79B52]/80 origin-top"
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

          {/* Scene 2 — Opening Quote */}
          {quoteText && (
            <section
              id="cs-quote"
              className="bg-[#FAF6F0] px-7 py-20 text-center text-[#1B2A3D]"
            >
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                className="mx-auto max-w-[330px]"
              >
                <motion.p
                  variants={FADE_UP_ITEM}
                  className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C7535]"
                >
                  Sunlit Notes
                </motion.p>
                <motion.blockquote
                  variants={FADE_UP_ITEM}
                  className="mt-6 font-serif text-[19px] leading-[1.7] text-[#4E5D6C]"
                >
                  “{renderQuoteWithHighlight()}”
                </motion.blockquote>
                {quoteSource && (
                  <motion.p
                    variants={FADE_UP_ITEM}
                    className="mt-6 font-serif text-sm italic text-[#9C7535]"
                  >
                    — {quoteSource}
                  </motion.p>
                )}
                <div className="mt-10">
                  <CoastalWaveDivider />
                </div>
              </motion.div>
            </section>
          )}

          {/* Scene 3 — Couple & Families */}
          <section
            id="cs-couple"
            className="bg-[#1B2A3D] px-7 py-20 text-center text-[#F8F4EC]"
          >
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="space-y-12"
            >
              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
                  The Groom
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em]">
                  {groomName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#C4CED9]">
                  {groomParents}
                </p>
                {data.groomInstagram?.trim() && (
                  <a
                    href={data.groomInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#C79B52]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C79B52]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>

              {hasDistinctPortraits ? (
                <div className="space-y-8">
                  <div className="flex justify-start pl-1">
                    <RivieraShutterFrame
                      photoUrl={groomPhoto}
                      alt={groomName}
                      monogram={monogram}
                      maxWidth="max-w-[225px]"
                    />
                  </div>
                  <div className="flex justify-end pr-1">
                    <RivieraShutterFrame
                      photoUrl={bridePhoto}
                      alt={brideName}
                      monogram={monogram}
                      maxWidth="max-w-[225px]"
                    />
                  </div>
                </div>
              ) : (
                <RivieraShutterFrame
                  photoUrl={coverPhoto || groomPhoto || bridePhoto}
                  alt={coupleTitle}
                  monogram={monogram}
                />
              )}

              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
                  The Bride
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em]">
                  {brideName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#C4CED9]">
                  {brideParents}
                </p>
                {data.brideInstagram?.trim() && (
                  <a
                    href={data.brideInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#C79B52]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C79B52]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>
            </motion.div>
          </section>

          {/* Scene 4 — Love Story */}
          {loveStories.length > 0 && (
            <section
              id="cs-story"
              className="bg-[#FAF6F0] px-7 py-20 text-[#1B2A3D]"
            >
              <div className="mb-12 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C7535]">
                  Our Film Story
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic leading-[1.18] text-[#4E5D6C]">
                  Potret kecil di balik layar kami
                </h2>
              </div>

              <div className="space-y-12">
                {loveStories.map((chapter, idx) => (
                  <motion.article
                    key={`${chapter.title}-${idx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.72, ease: EASE_FILM }}
                    className={
                      idx > 0 ? "border-t border-[#C79B52]/35 pt-10" : ""
                    }
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9C7535]">
                        {chapter.index}
                      </span>
                      {chapter.year && (
                        <span className="font-mono text-[9px] tabular-nums tracking-[0.22em] text-[#9C7535]">
                          {chapter.year}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-2xl italic text-[#1B2A3D]">
                      {chapter.title}
                    </h3>
                    {chapter.epigraph && (
                      <p className="mt-2 font-serif text-sm italic text-[#9C7535]">
                        {chapter.epigraph}
                      </p>
                    )}
                    <p className="mt-3 text-[12.5px] leading-7 text-[#4E5D6C]">
                      {chapter.body}
                    </p>
                  </motion.article>
                ))}
              </div>
            </section>
          )}

          {/* Scene 5 — Countdown */}
          <section
            id="cs-countdown"
            className="relative overflow-hidden bg-[#1B2A3D] px-7 py-24 text-center text-[#F8F4EC]"
          >
            {galleryPhotos[1] || coverPhoto ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryPhotos[1] || coverPhoto || ""}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
                />
                <div className="pointer-events-none absolute inset-0 bg-[#1B2A3D]/70" />
              </>
            ) : null}

            <div className="relative z-10 mx-auto max-w-[340px]">
              <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
                Counting Down to Sunset
              </p>

              <div className="mt-9 flex items-center justify-center gap-4">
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
                        className="h-7 w-px bg-[#C79B52]/40"
                      />
                    )}
                    <div className="flex flex-col items-center">
                      <span className="font-serif text-4xl font-normal tabular-nums leading-none">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.24em] text-[#C4CED9]">
                        {unit.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-9 text-[12px] leading-6 text-[#C4CED9]">
                Sampai jumpa di bawah langit sore Uluwatu untuk merayakan awal
                perjalanan kami.
              </p>

              <div className="mt-6">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-b border-[#C79B52]/70 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#C79B52]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>(Simpan Tanggal)</span>
                </a>
              </div>
            </div>
          </section>

          {/* Scene 6 — Events */}
          <section
            id="cs-events"
            className="bg-[#FAF6F0] px-7 py-20 text-center text-[#1B2A3D]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="flex items-center justify-center gap-6 text-[#9C7535]">
                <span className="font-serif text-lg tabular-nums">
                  ({eventYear.left})
                </span>
                <RivieraSunburstCrest monogram="✦" dark={false} size="sm" />
                <span className="font-serif text-lg tabular-nums">
                  ({eventYear.right})
                </span>
              </div>

              <h2 className="mt-7 font-serif text-[2rem] italic">
                Rangkaian Acara
              </h2>
              <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#9C7535]">
                {eventDateLabel}
              </p>

              {showEvent1 && (
                <div className="mt-12 space-y-2">
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9C7535]">
                    01 / Sesi Pertama
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event1.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#4E5D6C]">
                    {event1.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event1.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#4E5D6C]">
                    {event1.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1B2A3D]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </div>
              )}

              {showEvent1 && showEvent2 && (
                <div className="my-10">
                  <CoastalWaveDivider />
                </div>
              )}

              {showEvent2 && (
                <div className={showEvent1 ? "space-y-2" : "mt-12 space-y-2"}>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9C7535]">
                    {showEvent1 ? "02 / Sesi Kedua" : "01 / Acara Utama"}
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event2.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#4E5D6C]">
                    {event2.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event2.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#4E5D6C]">
                    {event2.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1B2A3D]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Scene 7 — Dress Code (Color Bullets) */}
          <section
            id="cs-dresscode"
            className="bg-[#F2EAE0] px-7 py-20 text-center text-[#1B2A3D]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="flex items-center justify-between gap-3 border-y border-[#C79B52]/45 py-3">
                <span className="flex-1 text-left font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {groomFirst}
                </span>
                <RivieraSunburstCrest monogram={monogram} dark={false} size="sm" />
                <span className="flex-1 text-right font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {brideFirst}
                </span>
              </div>

              <p className="mt-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C7535]">
                Attire Guide
              </p>
              <h2 className="mt-2 font-serif text-[2rem] italic">
                {data.dressCodeTitle?.trim() || "Panduan Busana"}
              </h2>
              <p className="mt-4 text-[12.5px] leading-6 text-[#4E5D6C]">
                {data.dressCodeDescription?.trim() ||
                  "Kenakan busana formal santai bernuansa pesisir dan linen hangat agar nyaman menikmati senja bersama kami."}
              </p>

              <div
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
                      className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ${
                        isActive
                          ? "border-[#9C7535] scale-110"
                          : "border-transparent hover:border-[#C79B52]/50"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-[#1B2A3D]/15 shadow-inner"
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDress.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE_FILM }}
                  className="mt-7 border-t border-[#1B2A3D]/12 pt-5"
                >
                  <p className="font-cinzel text-xs uppercase tracking-[0.14em]">
                    {activeDress.name}
                    <span className="ml-2 font-mono text-[9px] text-[#9C7535]">
                      {activeDress.hex}
                    </span>
                  </p>
                  <p className="mt-2 text-[12px] leading-6 text-[#4E5D6C]">
                    {activeDress.note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Scene 8 — RSVP & Wishes */}
          <section
            id="cs-rsvp"
            className="bg-[#FAF6F0] px-7 py-20 text-[#1B2A3D]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C7535]">
                  RSVP &amp; Wishes
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic">
                  Konfirmasi Kehadiran
                </h2>
              </div>

              <form onSubmit={handleSubmitRsvp} className="mt-10 space-y-7">
                <div>
                  <label
                    htmlFor="cs-name"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9C7535]"
                  >
                    01 / Nama Lengkap
                  </label>
                  <input
                    id="cs-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-2 w-full border-b border-[#1B2A3D]/30 bg-transparent pb-2 text-[13px] placeholder:text-[#4E5D6C]/60 focus:border-[#1B2A3D] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9C7535]">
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
                          className="inline-flex items-center gap-2.5 text-[12.5px]"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              active ? "border-[#1B2A3D]" : "border-[#1B2A3D]/35"
                            }`}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#1B2A3D]" />
                            )}
                          </span>
                          <span>{status}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cs-event"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9C7535]"
                  >
                    03 / Pilih Acara
                  </label>
                  <select
                    id="cs-event"
                    value={formEventChoice}
                    onChange={(e) => setFormEventChoice(e.target.value)}
                    className="mt-2 w-full border-b border-[#1B2A3D]/30 bg-transparent pb-2 text-[13px] focus:border-[#1B2A3D] focus:outline-none"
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

                {formAttendance === "Hadir" && (
                  <div>
                    <label
                      htmlFor="cs-guests"
                      className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9C7535]"
                    >
                      04 / Jumlah Tamu
                    </label>
                    <select
                      id="cs-guests"
                      value={formGuests}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-2 w-full border-b border-[#1B2A3D]/30 bg-transparent pb-2 text-[13px] focus:border-[#1B2A3D] focus:outline-none"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="cs-message"
                      className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#9C7535]"
                    >
                      05 / Ucapan &amp; Doa
                    </label>
                    <span className="font-mono text-[9px] tabular-nums text-[#4E5D6C]/75">
                      {formMessage.length}/500
                    </span>
                  </div>
                  <textarea
                    id="cs-message"
                    rows={3}
                    maxLength={500}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Tuliskan doa dan ucapan hangat..."
                    className="mt-2 w-full resize-none border-b border-[#1B2A3D]/30 bg-transparent pb-2 text-[13px] leading-6 placeholder:text-[#4E5D6C]/60 focus:border-[#1B2A3D] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#1B2A3D] py-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F8F4EC] transition-colors hover:bg-[#24364E]"
                >
                  Kirim Konfirmasi
                </button>
              </form>

              {entries.length > 0 && (
                <div className="mt-14 divide-y divide-[#1B2A3D]/15 border-t border-[#1B2A3D]/15">
                  {entries.map((entry) => (
                    <div key={entry.id} className="py-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-serif text-base font-medium">
                          {entry.name}
                        </p>
                        <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#9C7535]">
                          {entry.attendance}
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] leading-6 text-[#4E5D6C]">
                        {entry.message}
                      </p>
                      <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#4E5D6C]/70">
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

          {/* Scene 9 — Wedding Gift */}
          <section
            id="cs-gift"
            className="bg-[#1B2A3D] px-7 py-20 text-center text-[#F8F4EC]"
          >
            <div className="mx-auto max-w-[330px]">
              <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C79B52]">
                Wedding Gift
              </p>
              <h2 className="mt-3 font-serif text-[2rem] italic leading-tight">
                Tanda Kasih &amp; Kehadiran Anda
              </h2>
              <p className="mt-4 text-[12px] leading-6 text-[#C4CED9]">
                Kehadiran dan doa restu Anda adalah kado terindah bagi kami.
                Namun bila berkenan mengirimkan tanda kasih, dapat disalurkan
                melalui rekening berikut.
              </p>

              {giftAccounts.length > 0 && (
                <div className="mt-10 border-t border-[#F8F4EC]/15 text-left">
                  {giftAccounts.map((acc, idx) => {
                    const key = `acc-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 border-b border-[#F8F4EC]/15 py-5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#C79B52]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1 font-serif text-xl tabular-nums">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#C4CED9]">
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
                          className="inline-flex shrink-0 items-center gap-1.5 border-b border-[#C79B52]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C79B52]"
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
                </div>
              )}

              {giftShipping && (
                <div className="border-b border-[#F8F4EC]/15 py-5 text-left">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#C79B52]">
                    Alamat Pengiriman Kado
                  </p>
                  <p className="mt-1.5 font-serif text-base">
                    {giftShipping.recipientName}
                  </p>
                  {giftShipping.phone && (
                    <p className="font-mono text-[10px] text-[#C4CED9]">
                      {giftShipping.phone}
                    </p>
                  )}
                  <p className="mt-1 text-[12px] leading-6 text-[#C4CED9]">
                    {giftShipping.address}
                  </p>
                </div>
              )}

              {giftConfirmWaUrl && (
                <div className="mt-8">
                  <a
                    href={giftConfirmWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border-b border-[#F8F4EC]/45 pb-1 font-mono text-[9px] uppercase tracking-[0.24em]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Scene 10 — 35mm Numbered Gallery (Up to 9 Photos) */}
          {galleryPhotos.length > 0 && (
            <section
              id="cs-gallery"
              className="bg-[#FAF6F0] px-6 py-20 text-[#1B2A3D]"
            >
              <div className="mb-12 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C7535]">
                  35mm Film Gallery
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic">
                  Koleksi Momen Kami
                </h2>
              </div>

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
                      transition={{ duration: 0.65, ease: EASE_FILM }}
                      onClick={() => setLightboxIdx(idx)}
                      className={`group text-left ${isWide ? "col-span-2" : "col-span-1"}`}
                    >
                      <div className="overflow-hidden bg-[#F2EAE0]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Galeri ${coupleTitle} ${idx + 1}`}
                          className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${
                            isWide ? "aspect-[4/3]" : "aspect-[3/4]"
                          }`}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between border-b border-[#1B2A3D]/15 pb-1.5 font-mono text-[9px] tabular-nums tracking-[0.2em] text-[#9C7535]">
                        <span>EXP {String(idx + 1).padStart(2, "0")}</span>
                        <ArrowUpRight className="h-3 w-3 stroke-[1.5]" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Scene 11 — Closing */}
          <section className="relative overflow-hidden bg-[#1B2A3D] px-7 py-24 text-center text-[#F8F4EC]">
            {galleryPhotos[galleryPhotos.length - 1] || coverPhoto ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    galleryPhotos[galleryPhotos.length - 1] || coverPhoto || ""
                  }
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131F2E] via-[#1B2A3D]/70 to-[#1B2A3D]/80" />
              </>
            ) : null}

            <div className="relative z-10 mx-auto max-w-[310px]">
              <RivieraSunburstCrest monogram={monogram} dark size="md" />
              <p className="mt-8 text-[12.5px] leading-7 text-[#C4CED9]">
                {data.closingQuote?.trim() ||
                  CHATEAU_SOLIS_DEMO_DEFAULTS.closingQuote}
              </p>
              <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em] text-[#C79B52]">
                {data.closingQuoteSource?.trim() ||
                  CHATEAU_SOLIS_DEMO_DEFAULTS.closingQuoteSource}
              </p>
              <h2 className="mt-3 font-serif text-4xl italic">{coupleTitle}</h2>
              {hashtag && (
                <p className="mt-3 font-mono text-[9.5px] tracking-[0.18em] text-[#C4CED9]/80">
                  #{hashtag.replace(/^#/, "")}
                </p>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-10 inline-flex items-center gap-2 border-b border-[#C79B52]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#C79B52]"
              >
                <ArrowUp className="h-3 w-3 stroke-[1.5]" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={coupleTitle}
            theme={{
              bg: "#131F2E",
              text: "#F8F4EC",
              muted: "#C4CED9",
              accent: "#C79B52",
              border: "rgba(199, 155, 82, 0.25)",
              isDark: true,
            }}
          />
        </main>

        {/* Floating Controls */}
        {opened && (
          <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoScroll((p) => !p)}
              aria-label={autoScroll ? "Hentikan gulir otomatis" : "Gulir otomatis"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C79B52]/45 bg-[#1B2A3D]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F8F4EC] shadow-lg backdrop-blur-md"
            >
              {autoScroll ? (
                <Pause className="h-3 w-3 text-[#C79B52]" />
              ) : (
                <Play className="h-3 w-3 text-[#C79B52]" />
              )}
              <span>AUTO</span>
            </button>
            <button
              type="button"
              onClick={audio.toggle}
              aria-label={audio.playing ? "Matikan musik" : "Nyalakan musik"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C79B52]/45 bg-[#1B2A3D]/90 shadow-lg backdrop-blur-md"
            >
              <AudioEqualizerBars playing={audio.playing} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C79B52]/45 bg-[#1B2A3D]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F8F4EC] shadow-lg backdrop-blur-md"
            >
              <Menu className="h-3.5 w-3.5 text-[#C79B52]" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="cs-menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1B2A3D]/96 px-8 py-10 text-[#F8F4EC] backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-[#C79B52]/25 pb-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#C79B52]">
                    Chateau Solis
                  </p>
                  <p className="font-serif text-xl italic">{coupleTitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C79B52]/40"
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
                    className="flex items-baseline gap-4 border-b border-[#F8F4EC]/10 pb-2 text-left hover:text-[#C79B52]"
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#C79B52]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl italic">
                      {item.label}
                    </span>
                  </button>
                ))}
              </nav>
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#C4CED9]/70">
                {eventDateLabel}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Fullscreen Lightbox */}
        <AnimatePresence>
          {lightboxIdx !== null && galleryPhotos[lightboxIdx] && (
            <motion.div
              key="cs-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#131F2E]/95 p-5 backdrop-blur-sm"
            >
              <button
                type="button"
                aria-label="Tutup galeri"
                onClick={() => setLightboxIdx(null)}
                className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C79B52]/45 text-[#F8F4EC]"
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
                    className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C79B52]/35 bg-[#1B2A3D]/70 text-[#F8F4EC]"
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
                    className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C79B52]/35 bg-[#1B2A3D]/70 text-[#F8F4EC]"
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
                <p className="font-mono text-[10px] tabular-nums tracking-[0.24em] text-[#C79B52]">
                  EXP {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
                  {String(galleryPhotos.length).padStart(2, "0")}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              key="cs-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#C79B52]/50 bg-[#1B2A3D]/95 px-5 py-2.5 font-mono text-[10px] text-[#F8F4EC] shadow-xl backdrop-blur-md"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
