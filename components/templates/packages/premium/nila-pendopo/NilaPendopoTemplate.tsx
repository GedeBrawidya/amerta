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
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  INITIAL_NILA_PENDOPO_GUESTBOOK,
  NILA_PENDOPO_ASSETS,
  NILA_PENDOPO_DEFAULT_GIFT_ACCOUNTS,
  NILA_PENDOPO_DEFAULT_STORIES,
  NILA_PENDOPO_DEMO_DEFAULTS,
  NILA_PENDOPO_DRESS_CODE_COLORS,
  type NilaPendopoDressCodeColor,
  type NilaPendopoGuestbookEntry,
} from "./nila-pendopo-data";

const EASE_KRATON = [0.22, 1, 0.36, 1] as const;

type ViewportOption = {
  root?: RefObject<Element | null>;
  once: true;
  amount: number;
};

const NAV_ITEMS = [
  { id: "np-hero", label: "Pembuka" },
  { id: "np-quote", label: "Kutipan" },
  { id: "np-couple", label: "Mempelai" },
  { id: "np-story", label: "Kisah" },
  { id: "np-countdown", label: "Waktu" },
  { id: "np-events", label: "Acara" },
  { id: "np-dresscode", label: "Busana" },
  { id: "np-rsvp", label: "RSVP" },
  { id: "np-gift", label: "Tanda Kasih" },
  { id: "np-gallery", label: "Galeri" },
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

/** Slendro-inspired meditative gamelan (Web Audio fallback when no audioUrl) */
function useGamelanSlendro(audioUrl?: string) {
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

      const base = 220;
      const scale = [0, 1, 2, 3, 4].map((k) => base * Math.pow(2, k / 5));
      const pattern = [2, 4, 3, 1, 2, 0, 1, 3, 4, 2, 3, 1];
      let step = 0;

      const strike = () => {
        if (!playingRef.current || !ctxRef.current) return;
        const now = ctx.currentTime;
        const degree = pattern[step % pattern.length];
        const octave = step % 4 === 0 ? 0.5 : 1;
        const freq = scale[degree] * octave;

        const osc = ctx.createOscillator();
        const bell = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        bell.type = "sine";
        bell.frequency.setValueAtTime(freq * 2.76, now);
        const bellGain = ctx.createGain();
        bellGain.gain.setValueAtTime(0.25, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.03, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

        osc.connect(gain);
        bell.connect(bellGain);
        bellGain.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        bell.start(now);
        osc.stop(now + 2.7);
        bell.stop(now + 2.7);
        step += 1;
      };

      strike();
      timerRef.current = window.setInterval(strike, 1900);
    } catch {
      // Ignore autoplay / Web Audio blocks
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

/** Inline SVG sketch: tiered ceremonial umbrella (Payung Susun) in prada gold */
function PayungSusunSketch({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 220"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <line
        x1="60"
        y1="18"
        x2="60"
        y2="218"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      {[0, 1, 2].map((tier) => {
        const y = 34 + tier * 26;
        const half = 22 + tier * 12;
        return (
          <g key={tier}>
            <path
              d={`M${60 - half} ${y + 18}Q60 ${y - 14} ${60 + half} ${y + 18}`}
              stroke="currentColor"
              strokeWidth="1.1"
            />
            <path
              d={`M${60 - half} ${y + 18}Q${60 - half / 2} ${y + 24} 60 ${y + 18}Q${60 + half / 2} ${y + 24} ${60 + half} ${y + 18}`}
              stroke="currentColor"
              strokeWidth="0.8"
              strokeOpacity="0.8"
            />
          </g>
        );
      })}
      <circle cx="60" cy="14" r="3" fill="currentColor" />
    </svg>
  );
}

function PayungPair({
  className = "",
  tone = "light",
  mode = "inview",
  opened = false,
  viewport,
  delay = 0.5,
  targetOpacity = 0.9,
}: {
  className?: string;
  tone?: "light" | "dark";
  mode?: "hero" | "inview";
  opened?: boolean;
  viewport?: ViewportOption;
  delay?: number;
  targetOpacity?: number;
}) {
  const prefersReduced = useReducedMotion();
  const color = tone === "light" ? "text-[#9E7D3F]" : "text-[#C5A059]";

  const leftEnterProps =
    mode === "hero"
      ? {
          initial: prefersReduced ? false : { opacity: 0, x: -24 },
          animate:
            prefersReduced || opened
              ? { opacity: targetOpacity, x: 0 }
              : { opacity: 0, x: -24 },
          transition: { duration: 0.95, delay, ease: EASE_KRATON },
        }
      : {
          initial: prefersReduced ? false : { opacity: 0, x: -24 },
          whileInView: { opacity: targetOpacity, x: 0 },
          viewport,
          transition: { duration: 0.95, delay, ease: EASE_KRATON },
        };

  const rightEnterProps =
    mode === "hero"
      ? {
          initial: prefersReduced ? false : { opacity: 0, x: 24 },
          animate:
            prefersReduced || opened
              ? { opacity: targetOpacity, x: 0 }
              : { opacity: 0, x: 24 },
          transition: { duration: 0.95, delay, ease: EASE_KRATON },
        }
      : {
          initial: prefersReduced ? false : { opacity: 0, x: 24 },
          whileInView: { opacity: targetOpacity, x: 0 },
          viewport,
          transition: { duration: 0.95, delay, ease: EASE_KRATON },
        };

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 ${className}`}
    >
      <motion.div
        {...leftEnterProps}
        className={`absolute -left-6 bottom-0 h-44 w-24 ${color}`}
      >
        <motion.div
          className="h-full w-full origin-bottom"
          animate={prefersReduced ? undefined : { rotate: [-0.8, 0.8, -0.8] }}
          transition={{
            duration: 8,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        >
          <PayungSusunSketch className="h-full w-full" />
        </motion.div>
      </motion.div>

      <motion.div
        {...rightEnterProps}
        className={`absolute -right-6 bottom-0 h-44 w-24 ${color}`}
      >
        <motion.div
          className="h-full w-full origin-bottom -scale-x-100"
          animate={prefersReduced ? undefined : { rotate: [0.8, -0.8, 0.8] }}
          transition={{
            duration: 8,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
        >
          <PayungSusunSketch className="h-full w-full" />
        </motion.div>
      </motion.div>
    </div>
  );
}

function MelatiDivider({
  dark = false,
  className = "",
  viewport,
  heroTrigger,
  delay = 0,
}: {
  dark?: boolean;
  className?: string;
  viewport?: ViewportOption;
  heroTrigger?: boolean;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  const isHero = heroTrigger !== undefined;
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scaleX: 0 }}
      {...(isHero
        ? {
            animate:
              prefersReduced || heroTrigger
                ? { opacity: 1, scaleX: 1 }
                : { opacity: 0, scaleX: 0 },
          }
        : {
            whileInView: { opacity: 1, scaleX: 1 },
            viewport: viewport ?? { once: true, amount: 0.16 },
          })}
      transition={{ duration: 0.75, delay, ease: EASE_KRATON }}
      className={`mx-auto flex origin-center items-center justify-center ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={NILA_PENDOPO_ASSETS.melatiDivider}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none h-4 w-36 select-none object-contain ${
          dark
            ? "brightness-0 invert opacity-50"
            : "opacity-80 mix-blend-multiply"
        }`}
      />
    </motion.div>
  );
}

function GununganMark({
  className = "h-16",
  dark = true,
  opacity = "opacity-80",
}: {
  className?: string;
  dark?: boolean;
  opacity?: string;
}) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={NILA_PENDOPO_ASSETS.gununganCrest}
      alt=""
      aria-hidden="true"
      className={`pointer-events-none mx-auto w-auto select-none object-contain ${className} ${opacity} ${
        dark ? "brightness-0 invert" : "mix-blend-multiply"
      }`}
    />
  );
}

function GebyokPortrait({
  photoUrl,
  alt,
  maxWidth = "max-w-[270px]",
  viewport,
  variant = "dark",
}: {
  photoUrl: string | null;
  alt: string;
  maxWidth?: string;
  viewport?: ViewportOption;
  variant?: "dark" | "light";
}) {
  const prefersReduced = useReducedMotion();
  return (
    <div className={`relative mx-auto aspect-[3/4] w-full ${maxWidth}`}>
      {/* Photo sits sharply inside the Gebyok arched opening */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scale: 1.05 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={viewport ?? { once: true, amount: 0.16 }}
        transition={{ duration: 0.95, ease: EASE_KRATON }}
        className={`absolute inset-x-[17%] bottom-[13%] top-[16.5%] overflow-hidden rounded-t-[108px] ${
          variant === "dark" ? "bg-[#1B2638]" : "bg-[#E7DEC8]"
        }`}
      >
        {photoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={photoUrl}
            alt={alt}
            className="h-full w-full object-cover object-top opacity-100"
          />
        ) : (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={viewport ?? { once: true, amount: 0.16 }}
            transition={{ duration: 0.85, ease: EASE_KRATON }}
            className="flex h-full w-full items-center justify-center pb-4"
          >
            <GununganMark
              className="h-20"
              dark={variant === "dark"}
              opacity="opacity-75"
            />
          </motion.div>
        )}
      </motion.div>

      {/* Gebyok carving with exact aspect ratio (never stretched) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={NILA_PENDOPO_ASSETS.gebyokFrame}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 h-full w-full select-none object-contain ${
          variant === "dark" ? "brightness-110 contrast-105" : ""
        }`}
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
          className="w-[1.5px] rounded-full bg-[#C5A059]"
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
                  duration: 1 + bar * 0.15,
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

export function NilaPendopoTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const [phase, setPhase] = useState<"closed" | "opening" | "opened">("closed");
  const opened = phase === "opened";
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeDressIdx, setActiveDressIdx] = useState(0);

  const audio = useGamelanSlendro(data.audioUrl);

  // Desktop-safe viewport for inner scroll container
  const viewport: ViewportOption = useMemo(
    () => ({
      root: isDesktop ? scrollContainerRef : undefined,
      once: true,
      amount: 0.16,
    }),
    [isDesktop]
  );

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
  const mountainsParallaxY = useTransform(
    heroProgress,
    [0, 1],
    [0, prefersReduced ? 0 : 28]
  );

  const emptyBlank = Boolean(data.emptyWhenBlank);
  const coupleTitle =
    data.coupleTitle?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.coupleTitle);
  const guestLabel = queryGuest || data.guestName?.trim() || "Tamu Undangan";
  const eventDateLabel =
    data.eventDateLabel?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.eventDateLabel);
  const eventLocationLabel =
    data.eventLocationLabel?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.eventLocationLabel);

  const fallbackTargetIso = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString();
  }, []);
  const targetDateIso = data.targetDateIso?.trim() || fallbackTargetIso;
  const countdown = useCountdown(targetDateIso);

  const eventYear = useMemo(() => {
    const d = new Date(targetDateIso);
    const y = Number.isNaN(d.getTime())
      ? new Date().getFullYear()
      : d.getFullYear();
    const s = String(y).padStart(4, "0");
    return { left: s.slice(0, 2), right: s.slice(2, 4) };
  }, [targetDateIso]);

  const coverPhoto = sanitizePhotoUrl(data.coverPhoto);
  const hasCoverPhoto = Boolean(coverPhoto);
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

  const groomName =
    data.groomName?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.groomName);
  const groomParents =
    data.groomParents?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.groomParents);
  const brideName =
    data.brideName?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.brideName);
  const brideParents =
    data.brideParents?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.brideParents);

  const groomFirst = getFirstName(groomName) || "Mempelai Pria";
  const brideFirst = getFirstName(brideName) || "Mempelai Wanita";

  const quoteText =
    data.quote3Lines?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.quote);
  const quoteSource =
    data.quoteSource?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.quoteSource);

  const loveStories = useMemo(() => {
    const incoming = (data.loveStories ?? []).filter(
      (s) => s.title.trim() || s.body.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((s, idx) => ({
        index: `Bab ${["I", "II", "III", "IV", "V", "VI"][idx] ?? idx + 1}`,
        year: s.year.trim(),
        title: s.title.trim(),
        body: s.body.trim(),
      }));
    }
    return emptyBlank ? [] : [...NILA_PENDOPO_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);

  const showEvent1 = data.event1Enabled !== false;
  const showEvent2 = data.event2Enabled !== false;

  const event1 = useMemo(() => {
    const parsed = parseEventParts(
      data.akadInfo,
      eventDateLabel,
      NILA_PENDOPO_DEMO_DEFAULTS.event1Time,
      NILA_PENDOPO_DEMO_DEFAULTS.event1Venue,
      NILA_PENDOPO_DEMO_DEFAULTS.event1Address
    );
    return {
      title: data.akadTitle?.trim() || NILA_PENDOPO_DEMO_DEFAULTS.event1Title,
      time: data.event1Time?.trim() || parsed.time,
      venue: data.event1Venue?.trim() || parsed.venue,
      address: data.event1Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const event2 = useMemo(() => {
    const parsed = parseEventParts(
      data.resepsiInfo,
      eventDateLabel,
      NILA_PENDOPO_DEMO_DEFAULTS.event2Time,
      NILA_PENDOPO_DEMO_DEFAULTS.event2Venue,
      NILA_PENDOPO_DEMO_DEFAULTS.event2Address
    );
    return {
      title:
        data.resepsiTitle?.trim() || NILA_PENDOPO_DEMO_DEFAULTS.event2Title,
      time: data.event2Time?.trim() || parsed.time,
      venue: data.event2Venue?.trim() || parsed.venue,
      address: data.event2Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const dressColors: NilaPendopoDressCodeColor[] = useMemo(() => {
    const incoming = (data.dressCodeColors ?? []).filter(
      (c) => c.hex?.trim() && c.name?.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((c, idx) => ({
        hex: c.hex.trim(),
        name: c.name.trim(),
        note:
          NILA_PENDOPO_DRESS_CODE_COLORS[idx]?.note ||
          "Padukan dengan batik, kebaya, atau busana formal yang selaras dengan nuansa pendopo.",
      }));
    }
    return [...NILA_PENDOPO_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);

  const activeDress =
    dressColors[activeDressIdx] ??
    dressColors[0] ??
    NILA_PENDOPO_DRESS_CODE_COLORS[0];

  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        data,
        emptyBlank ? [] : [...NILA_PENDOPO_DEFAULT_GIFT_ACCOUNTS],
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

  const storageKey = `nila-pendopo-rsvp-${coupleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  const [entries, setEntries] = useState<NilaPendopoGuestbookEntry[]>(
    emptyBlank ? [] : [...INITIAL_NILA_PENDOPO_GUESTBOOK]
  );
  const [formName, setFormName] = useState(
    queryGuest ||
      (data.guestName !== "Bapak/Ibu/Saudara/i" ? data.guestName : "")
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
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as NilaPendopoGuestbookEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          queueMicrotask(() => setEntries(parsed));
        }
      }
    } catch {
      // Ignore
    }
  }, [storageKey]);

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
    if (phase !== "closed") return;
    audio.play();
    if (prefersReduced) {
      setPhase("opened");
      return;
    }
    setPhase("opening");
    window.setTimeout(() => setPhase("opened"), 1200);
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
    const nextEntry: NilaPendopoGuestbookEntry = {
      id: `np-${Date.now()}`,
      name: cleanName,
      attendance: formAttendance,
      eventChoice: formEventChoice,
      guests: formAttendance === "Berhalangan" ? 0 : formGuests,
      message: cleanMsg.slice(0, 500),
      createdAt: "Baru saja",
    };
    const next = [nextEntry, ...entries];
    setEntries(next);
    setFormMessage("");
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore
    }
    showToast("Matur nuwun — konfirmasi & ucapan Anda telah tersimpan.");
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
    const highlight = NILA_PENDOPO_DEMO_DEFAULTS.quoteHighlight;
    if (!quoteText.includes(highlight)) return quoteText;
    const [before, after] = quoteText.split(highlight);
    return (
      <>
        {before}
        <span className="font-semibold text-[#182334]">{highlight}</span>
        {after}
      </>
    );
  };

  const mapsHref = data.mapsUrl?.trim() || "https://maps.google.com";
  const hashtag =
    data.closingHashtag?.trim() ||
    (emptyBlank ? "" : NILA_PENDOPO_DEMO_DEFAULTS.hashtag);

  const navVisible = NAV_ITEMS.filter(
    (item) => item.id !== "np-gallery" || galleryPhotos.length > 0
  );

  const ivoryTexture = {
    backgroundImage: `url(${NILA_PENDOPO_ASSETS.bgIvoryPaper})`,
  };
  const indigoTexture = {
    backgroundImage: `url(${NILA_PENDOPO_ASSETS.bgIndigoPaper})`,
  };

  // Helper props for hero stagger (waits until opened === true)
  const heroAnim = (
    initial: Record<string, number>,
    target: Record<string, number>,
    duration: number,
    delay: number
  ) => ({
    initial: prefersReduced ? false : initial,
    animate: prefersReduced || opened ? target : initial,
    transition: { duration, delay, ease: EASE_KRATON },
  });

  return (
    <div className="min-h-screen w-full bg-[#141D2B] font-dm-sans text-[#182334] lg:flex lg:h-screen lg:overflow-hidden">
      {/* Desktop Left Showcase Panel */}
      <aside className="relative hidden overflow-hidden bg-[#141D2B] text-[#F4EFE4] lg:flex lg:flex-1 lg:flex-col lg:items-center lg:justify-center">
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
          style={indigoTexture}
        />
        {coverPhoto ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverPhoto}
              alt={coupleTitle}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141D2B]/90 via-[#141D2B]/45 to-[#141D2B]/70" />
          </>
        ) : (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={NILA_PENDOPO_ASSETS.jogloPendopo}
              alt=""
              aria-hidden="true"
              className="h-auto w-full max-w-[640px] object-contain object-bottom brightness-0 invert opacity-25"
            />
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={NILA_PENDOPO_ASSETS.gebyokFrame}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain brightness-0 invert opacity-20"
        />

        <div className="relative z-10 max-w-xl px-14 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#C5A059]">
            Nila Pendopo · Javanese Heritage Editorial
          </p>
          <div className="my-7">
            <GununganMark className="h-20" dark opacity="opacity-85" />
          </div>
          <h2 className="font-cinzel text-5xl tracking-[0.06em] text-[#F4EFE4] xl:text-6xl">
            {coupleTitle}
          </h2>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#B8C1CE]">
            {eventDateLabel}
          </p>
          <p className="mt-2 font-serif text-base italic text-[#C5A059]">
            {eventLocationLabel}
          </p>
        </div>
      </aside>

      {/* Right Editorial Column */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full bg-[#F4EFE4] lg:h-screen lg:w-[440px] lg:shrink-0 lg:border-l lg:border-[#C5A059]/30 ${
          opened ? "lg:overflow-y-auto" : "lg:overflow-hidden"
        }`}
      >
        {opened && (
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: "top" }}
            className="pointer-events-none fixed right-0 top-0 z-40 h-full w-[2px] bg-[#C5A059]"
          />
        )}

        {/* Scene 0 — Theatrical Curtain Cover (on-mount entrance, then parts on click) */}
        {phase !== "opened" && (
          <div
            className={`fixed inset-0 z-50 overflow-hidden lg:absolute ${
              phase === "opening" ? "pointer-events-none" : ""
            }`}
          >
            {/* Cover paper */}
            <motion.div
              className="absolute inset-0 bg-[#F4EFE4]"
              initial={{ opacity: 1 }}
              animate={{ opacity: phase === "opening" ? 0 : 1 }}
              transition={{ duration: 0.9, delay: 0.25, ease: EASE_KRATON }}
            >
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60"
                style={ivoryTexture}
              />
            </motion.div>

            {/* Left Curtain Drape */}
            <motion.div
              className="absolute bottom-0 left-0 top-0 z-10 w-[44%]"
              initial={prefersReduced ? false : { opacity: 0, x: -18 }}
              animate={
                phase === "opening"
                  ? { opacity: 1, x: "-105%" }
                  : { opacity: 1, x: 0 }
              }
              transition={{
                duration: phase === "opening" ? 1.1 : 0.85,
                ease: EASE_KRATON,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={NILA_PENDOPO_ASSETS.curtainDrape}
                alt=""
                aria-hidden="true"
                className="h-full w-full select-none object-cover object-right"
              />
            </motion.div>

            {/* Right Curtain Drape */}
            <motion.div
              className="absolute bottom-0 right-0 top-0 z-10 w-[44%]"
              initial={prefersReduced ? false : { opacity: 0, x: 18 }}
              animate={
                phase === "opening"
                  ? { opacity: 1, x: "105%" }
                  : { opacity: 1, x: 0 }
              }
              transition={{
                duration: phase === "opening" ? 1.1 : 0.85,
                ease: EASE_KRATON,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={NILA_PENDOPO_ASSETS.curtainDrape}
                alt=""
                aria-hidden="true"
                className="h-full w-full -scale-x-100 select-none object-cover object-right"
              />
            </motion.div>

            {/* Cover content */}
            <motion.div
              className="relative z-20 flex h-full w-full flex-col items-center justify-between px-10 py-12 text-center text-[#182334]"
              animate={{
                opacity: phase === "opening" ? 0 : 1,
                y: phase === "opening" ? -14 : 0,
              }}
              transition={{ duration: 0.6, ease: EASE_KRATON }}
            >
              <div className="flex flex-col items-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9E7D3F]">
                  Ngunduh Mantu · The Wedding Of
                </p>
                <motion.div
                  initial={
                    prefersReduced ? false : { opacity: 0, y: 16, scale: 0.94 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.85, delay: 0.1, ease: EASE_KRATON }}
                  className="mt-4"
                >
                  <GununganMark
                    className="h-14"
                    dark={false}
                    opacity="opacity-90"
                  />
                </motion.div>
              </div>

              <div className="flex flex-col items-center">
                <motion.div
                  initial={
                    prefersReduced ? false : { opacity: 0, y: 16, scale: 0.94 }
                  }
                  animate={{ opacity: 0.92, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.85,
                    delay: 0.18,
                    ease: EASE_KRATON,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={NILA_PENDOPO_ASSETS.wayangCouple}
                    alt=""
                    aria-hidden="true"
                    className="h-24 w-auto select-none object-contain mix-blend-multiply"
                  />
                </motion.div>
                <motion.h1
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.95,
                    delay: 0.25,
                    ease: EASE_KRATON,
                  }}
                  className="mt-5 font-cinzel text-[2rem] leading-tight tracking-[0.06em] text-[#182334]"
                >
                  {coupleTitle}
                </motion.h1>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#4E5866]">
                  {eventDateLabel}
                </p>
              </div>

              <div className="w-full max-w-[290px]">
                <div className="border-y border-[#C5A059]/50 py-4">
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]">
                    Kepada Yth.
                  </p>
                  <p className="mt-1.5 font-serif text-lg text-[#182334]">
                    {guestLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-full border border-[#C5A059] bg-[#141D2B] px-7 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-[#F4EFE4] transition-colors hover:bg-[#1B2638]"
                >
                  <span>Buka Undangan</span>
                  <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                </button>
              </div>
            </motion.div>
          </div>
        )}

        <main className="relative w-full">
          {/* Scene 1 — Clean Non-Overlapping Flex-Column Hero (triggers on opened === true) */}
          <section
            id="np-hero"
            ref={heroSectionRef}
            className="relative flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-hidden bg-[#F4EFE4] px-6 pb-24 pt-16 text-center text-[#182334]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
              style={ivoryTexture}
            />

            {hasCoverPhoto ? (
              /* MODE A: FULL LAYERED KERATON HERO (Mountains + Joglo + Payung behind sharp Gebyok Photo) */
              <>
                {/* Layer 0: Subtle editorial hairline border */}
                <motion.div
                  aria-hidden="true"
                  {...heroAnim({ opacity: 0 }, { opacity: 1 }, 0.8, 0.05)}
                  className="pointer-events-none absolute inset-3 z-0 border border-[#C5A059]/30"
                />

                {/* Layer 1 (Back): Java Mountains horizon with top fade mask + parallax */}
                <motion.div
                  style={{ y: mountainsParallaxY }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex h-[48%] items-end"
                >
                  <motion.img
                    src={NILA_PENDOPO_ASSETS.javaMountains}
                    alt=""
                    aria-hidden="true"
                    {...heroAnim(
                      { opacity: 0, y: 28 },
                      { opacity: 0.28, y: 0 },
                      1.1,
                      0.14
                    )}
                    style={{
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, black 45%, black 100%)",
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, black 45%, black 100%)",
                    }}
                    className="h-full w-full select-none object-cover object-bottom mix-blend-multiply"
                  />
                </motion.div>

                {/* Layer 2 (Mid-Back): Joglo Pendopo grounding the bottom softly */}
                <motion.div
                  {...heroAnim(
                    { opacity: 0, y: 24 },
                    { opacity: 0.34, y: 0 },
                    1.05,
                    0.24
                  )}
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex justify-center"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={NILA_PENDOPO_ASSETS.jogloPendopo}
                    alt=""
                    aria-hidden="true"
                    className="h-auto w-[96%] max-w-[420px] select-none object-contain object-bottom mix-blend-multiply"
                  />
                </motion.div>

                {/* Layer 3 (Mid-Front): Soft bottom cream veil so date/venue text stays 100% readable */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-40 bg-gradient-to-t from-[#F4EFE4] via-[#F4EFE4]/75 to-transparent"
                />

                {/* Layer 4 (Flanking Accents): Pair of Payung Susun framing left & right */}
                <PayungPair
                  mode="hero"
                  opened={opened}
                  tone="light"
                  delay={0.42}
                  targetOpacity={0.72}
                  className="z-[4] pb-16"
                />

                {/* Layer 5 (Foreground Centerpiece): 3 clean zones with zero overlap */}
                {/* Zone 1 — Header Typography */}
                <div className="relative z-10 flex flex-col items-center">
                  <motion.p
                    {...heroAnim({ opacity: 0, y: 12 }, { opacity: 1, y: 0 }, 0.65, 0.08)}
                    className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]"
                  >
                    The Wedding of
                  </motion.p>
                  <motion.h1
                    {...heroAnim({ opacity: 0, y: 16 }, { opacity: 1, y: 0 }, 0.8, 0.16)}
                    className="mt-2 font-cinzel text-[1.95rem] leading-[1.12] tracking-[0.06em] text-[#182334]"
                  >
                    {coupleTitle}
                  </motion.h1>
                  <MelatiDivider
                    className="mt-3"
                    heroTrigger={opened}
                    delay={0.24}
                  />
                </div>

                {/* Zone 2 — Gebyok Arch Frame + Sharp Couple Photo (cleanly tucked inside arch) */}
                <div className="relative z-10 my-4 flex flex-col items-center">
                  <div className="relative aspect-[3/4] w-[248px] sm:w-[266px]">
                    {/* Sharp Couple Photo neatly clipped inside Gebyok pillars & base */}
                    <motion.div
                      {...heroAnim(
                        { opacity: 0, scale: 1.07 },
                        { opacity: 1, scale: 1 },
                        1.05,
                        0.34
                      )}
                      className="absolute inset-x-[17%] bottom-[13%] top-[16.5%] overflow-hidden rounded-t-[108px] bg-[#1B2638]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coverPhoto!}
                        alt={coupleTitle}
                        className="h-full w-full object-cover object-top opacity-100"
                      />
                    </motion.div>

                    {/* Gebyok Arch Frame (exact 3:4 aspect, object-contain) */}
                    <motion.img
                      src={NILA_PENDOPO_ASSETS.gebyokFrame}
                      alt=""
                      aria-hidden="true"
                      {...heroAnim(
                        { opacity: 0, y: 20, scale: 0.96 },
                        { opacity: 1, y: 0, scale: 1 },
                        0.95,
                        0.26
                      )}
                      className="pointer-events-none absolute inset-0 z-10 h-full w-full select-none object-contain"
                    />
                  </div>

                  {/* Hairline base line right beneath the Gebyok pillars */}
                  <motion.div
                    {...heroAnim(
                      { opacity: 0, scaleX: 0 },
                      { opacity: 1, scaleX: 1 },
                      0.75,
                      0.5
                    )}
                    className="-mt-7 h-px w-[82%] origin-center bg-[#C5A059]/50"
                  />
                </div>

                {/* Zone 3 — Date & Venue (crisp over soft bottom cream veil) */}
                <motion.div
                  {...heroAnim(
                    { opacity: 0, y: 12 },
                    { opacity: 1, y: 0 },
                    0.7,
                    0.52
                  )}
                  className="relative z-10 flex flex-col items-center"
                >
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.26em] text-[#182334]">
                    {eventDateLabel}
                  </p>
                  <p className="mt-1.5 font-serif text-base italic text-[#4E5866]">
                    {eventLocationLabel}
                  </p>
                </motion.div>
              </>
            ) : (
              /* MODE B: SCENIC KERATON HERO (NO Gebyok frame) */
              <>
                {/* Hairline outer frame */}
                <motion.div
                  aria-hidden="true"
                  {...heroAnim({ opacity: 0 }, { opacity: 1 }, 0.8, 0.05)}
                  className="pointer-events-none absolute inset-3 z-0 border border-[#C5A059]/30"
                />

                {/* Top Zone — Clean Sky + Crest + Typography */}
                <div className="relative z-10 flex flex-col items-center pt-4">
                  <motion.div
                    {...heroAnim(
                      { opacity: 0, y: 14, scale: 0.9 },
                      { opacity: 0.92, y: 0, scale: 1 },
                      0.8,
                      0.12
                    )}
                  >
                    <GununganMark
                      className="h-14 w-14"
                      dark={false}
                      opacity="opacity-100"
                    />
                  </motion.div>
                  <motion.p
                    {...heroAnim(
                      { opacity: 0, y: 12 },
                      { opacity: 1, y: 0 },
                      0.7,
                      0.2
                    )}
                    className="mt-4 font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]"
                  >
                    The Wedding of
                  </motion.p>
                  <motion.h1
                    {...heroAnim(
                      { opacity: 0, y: 16 },
                      { opacity: 1, y: 0 },
                      0.85,
                      0.28
                    )}
                    className="mt-2 font-cinzel text-[2.05rem] leading-[1.12] tracking-[0.06em] text-[#182334]"
                  >
                    {coupleTitle}
                  </motion.h1>
                  <MelatiDivider
                    className="mt-3"
                    heroTrigger={opened}
                    delay={0.36}
                  />
                  <motion.p
                    {...heroAnim(
                      { opacity: 0, y: 12 },
                      { opacity: 1, y: 0 },
                      0.7,
                      0.44
                    )}
                    className="mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[#182334]"
                  >
                    {eventDateLabel}
                  </motion.p>
                  <motion.p
                    {...heroAnim(
                      { opacity: 0, y: 12 },
                      { opacity: 1, y: 0 },
                      0.7,
                      0.52
                    )}
                    className="mt-1.5 font-serif text-base italic text-[#4E5866]"
                  >
                    {eventLocationLabel}
                  </motion.p>
                </div>

                {/* Bottom Zone — Grounded Scenic Landscape above safe pb-24 */}
                <div className="pointer-events-none absolute inset-x-0 bottom-20 z-[2] h-[44%]">
                  {/* Mountains with top fade mask + gentle scroll parallax */}
                  <motion.div
                    style={{ y: mountainsParallaxY }}
                    className="absolute inset-0 flex items-end"
                  >
                    <motion.img
                      src={NILA_PENDOPO_ASSETS.javaMountains}
                      alt=""
                      aria-hidden="true"
                      {...heroAnim(
                        { opacity: 0, y: 32 },
                        { opacity: 0.3, y: 0 },
                        1.05,
                        0.26
                      )}
                      style={{
                        WebkitMaskImage:
                          "linear-gradient(to bottom, transparent 0%, black 42%, black 100%)",
                        maskImage:
                          "linear-gradient(to bottom, transparent 0%, black 42%, black 100%)",
                      }}
                      className="h-full w-full select-none object-cover object-bottom mix-blend-multiply"
                    />
                  </motion.div>

                  {/* Joglo Pendopo centered */}
                  <motion.div
                    {...heroAnim(
                      { opacity: 0, y: 28 },
                      { opacity: 1, y: 0 },
                      1.0,
                      0.38
                    )}
                    className="absolute inset-x-0 bottom-0 flex flex-col items-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={NILA_PENDOPO_ASSETS.jogloPendopo}
                      alt=""
                      aria-hidden="true"
                      className="h-auto w-[92%] max-w-[360px] select-none object-contain object-bottom mix-blend-multiply"
                    />
                    <div className="h-px w-[86%] bg-[#C5A059]/40" />
                  </motion.div>

                  {/* Pair of Payung Susun framing left & right */}
                  <PayungPair
                    mode="hero"
                    opened={opened}
                    tone="light"
                    delay={0.5}
                    targetOpacity={0.9}
                  />
                </div>
              </>
            )}
          </section>

          {/* Scene 2 — Opening Quote */}
          {quoteText && (
            <section
              id="np-quote"
              className="relative overflow-hidden bg-[#F4EFE4] px-7 py-20 text-center"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
                style={ivoryTexture}
              />
              <div className="relative z-10 mx-auto max-w-[330px]">
                <motion.div
                  initial={
                    prefersReduced ? false : { opacity: 0, y: 20, scale: 0.95 }
                  }
                  whileInView={{ opacity: 0.92, y: 0, scale: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.9, ease: EASE_KRATON }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={NILA_PENDOPO_ASSETS.wayangCouple}
                    alt="Sketsa wayang pasangan"
                    className="mx-auto h-32 w-auto select-none object-contain mix-blend-multiply"
                  />
                </motion.div>
                <motion.blockquote
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{
                    duration: 0.8,
                    delay: 0.1,
                    ease: EASE_KRATON,
                  }}
                  className="mt-8 font-serif text-[19px] leading-[1.68] text-[#4E5866]"
                >
                  “{renderQuoteWithHighlight()}”
                </motion.blockquote>
                {quoteSource && (
                  <motion.p
                    initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewport}
                    transition={{
                      duration: 0.7,
                      delay: 0.18,
                      ease: EASE_KRATON,
                    }}
                    className="mt-6 font-serif text-sm italic text-[#9E7D3F]"
                  >
                    — {quoteSource}
                  </motion.p>
                )}
                <div className="mt-10">
                  <MelatiDivider viewport={viewport} delay={0.15} />
                </div>
              </div>
            </section>
          )}

          {/* Scene 3 — Couple & Families */}
          <section
            id="np-couple"
            className="relative overflow-hidden bg-[#141D2B] px-7 py-20 text-center text-[#F4EFE4]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
              style={indigoTexture}
            />
            <div className="relative z-10 space-y-12">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_KRATON }}
                className="space-y-3"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C5A059]">
                  The Groom
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em]">
                  {groomName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#B8C1CE]">
                  {groomParents}
                </p>
                {data.groomInstagram?.trim() && (
                  <a
                    href={data.groomInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#C5A059]/60 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C5A059]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>

              {hasDistinctPortraits ? (
                <div className="space-y-8">
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={viewport}
                    transition={{ duration: 0.85, ease: EASE_KRATON }}
                    className="flex justify-start pl-1"
                  >
                    <GebyokPortrait
                      photoUrl={groomPhoto}
                      alt={groomName}
                      maxWidth="max-w-[225px]"
                      viewport={viewport}
                    />
                  </motion.div>
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={viewport}
                    transition={{ duration: 0.85, ease: EASE_KRATON }}
                    className="flex justify-end pr-1"
                  >
                    <GebyokPortrait
                      photoUrl={bridePhoto}
                      alt={brideName}
                      maxWidth="max-w-[225px]"
                      viewport={viewport}
                    />
                  </motion.div>
                </div>
              ) : (
                <motion.div
                  initial={
                    prefersReduced ? false : { opacity: 0, y: 18, scale: 0.96 }
                  }
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.85, ease: EASE_KRATON }}
                >
                  <GebyokPortrait
                    photoUrl={coverPhoto || groomPhoto || bridePhoto}
                    alt={coupleTitle}
                    viewport={viewport}
                  />
                </motion.div>
              )}

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_KRATON }}
                className="space-y-3"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#C5A059]">
                  The Bride
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em]">
                  {brideName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#B8C1CE]">
                  {brideParents}
                </p>
                {data.brideInstagram?.trim() && (
                  <a
                    href={data.brideInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#C5A059]/60 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C5A059]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>
            </div>
          </section>

          {/* Scene 4 — Love Story Essay */}
          {loveStories.length > 0 && (
            <section
              id="np-story"
              className="relative overflow-hidden bg-[#F4EFE4] px-7 py-20"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
                style={ivoryTexture}
              />
              <div className="relative z-10">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.75, ease: EASE_KRATON }}
                  className="mb-12 text-center"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9E7D3F]">
                    Our Story
                  </p>
                  <h2 className="mt-2 font-serif text-[2rem] italic leading-[1.18] text-[#4E5866]">
                    Perjalanan dua hati dalam satu cerita
                  </h2>
                </motion.div>

                <div className="space-y-12">
                  {loveStories.map((chapter, idx) => (
                    <motion.article
                      key={`${chapter.title}-${idx}`}
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={viewport}
                      transition={{ duration: 0.75, ease: EASE_KRATON }}
                    >
                      {idx > 0 && (
                        <MelatiDivider className="mb-10" viewport={viewport} />
                      )}
                      <div className="flex items-end justify-between gap-4">
                        <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]">
                          {chapter.index}
                        </span>
                        {chapter.year && (
                          <span className="font-serif text-5xl tabular-nums leading-none text-[#182334]/15">
                            {chapter.year}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-2xl italic leading-snug text-[#182334]">
                        {chapter.title}
                      </h3>
                      <p className="mt-3 text-[12.5px] leading-7 text-[#4E5866]">
                        {chapter.body}
                      </p>
                    </motion.article>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Scene 5 — Countdown */}
          <section
            id="np-countdown"
            className="relative overflow-hidden bg-[#141D2B] px-7 py-24 text-center text-[#F4EFE4]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
              style={indigoTexture}
            />
            <div className="relative z-10 mx-auto max-w-[340px]">
              <motion.div
                initial={
                  prefersReduced ? false : { opacity: 0, y: 16, scale: 0.92 }
                }
                whileInView={{ opacity: 0.85, y: 0, scale: 1 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_KRATON }}
              >
                <GununganMark className="h-16" dark opacity="opacity-100" />
              </motion.div>
              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.7, delay: 0.08, ease: EASE_KRATON }}
                className="mt-5 font-mono text-[9px] uppercase tracking-[0.28em] text-[#C5A059]"
              >
                Menuju Hari Bahagia
              </motion.p>

              <div className="mt-9 flex items-center justify-center gap-4">
                {[
                  { value: countdown.days, label: "Hari" },
                  { value: countdown.hours, label: "Jam" },
                  { value: countdown.minutes, label: "Menit" },
                  { value: countdown.seconds, label: "Detik" },
                ].map((unit, idx) => (
                  <motion.div
                    key={unit.label}
                    initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewport}
                    transition={{
                      duration: 0.65,
                      delay: idx * 0.08,
                      ease: EASE_KRATON,
                    }}
                    className="flex items-center gap-4"
                  >
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="h-7 w-px bg-[#C5A059]/30"
                      />
                    )}
                    <div className="flex flex-col items-center">
                      <span className="font-serif text-4xl tabular-nums leading-none text-[#F4EFE4]">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.24em] text-[#B8C1CE]">
                        {unit.label}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.7, delay: 0.2, ease: EASE_KRATON }}
                className="mt-9 text-[12px] leading-6 text-[#B8C1CE]"
              >
                Dengan penuh hormat, kami menanti kehadiran Anda untuk
                menyaksikan dan mendoakan awal perjalanan kami.
              </motion.p>
              <div className="mt-6">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-b border-[#C5A059]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#C5A059]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>(Simpan Tanggal)</span>
                </a>
              </div>
            </div>
          </section>

          {/* Scene 6 — Events */}
          <section
            id="np-events"
            className="relative overflow-hidden bg-[#F4EFE4] px-7 py-20 text-center"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
              style={ivoryTexture}
            />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <div className="flex items-center justify-center gap-5">
                <motion.span
                  initial={prefersReduced ? false : { opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={viewport}
                  transition={{
                    duration: 0.75,
                    delay: 0.15,
                    ease: EASE_KRATON,
                  }}
                  className="font-serif text-lg tabular-nums text-[#9E7D3F]"
                >
                  ({eventYear.left})
                </motion.span>
                <motion.img
                  src={NILA_PENDOPO_ASSETS.jogloPendopo}
                  alt="Sketsa joglo pendopo"
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 0.85, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.9, ease: EASE_KRATON }}
                  className="h-24 w-auto select-none object-contain object-bottom mix-blend-multiply"
                />
                <motion.span
                  initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={viewport}
                  transition={{
                    duration: 0.75,
                    delay: 0.15,
                    ease: EASE_KRATON,
                  }}
                  className="font-serif text-lg tabular-nums text-[#9E7D3F]"
                >
                  ({eventYear.right})
                </motion.span>
              </div>

              <motion.h2
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.75, ease: EASE_KRATON }}
                className="mt-7 font-serif text-[2rem] italic text-[#182334]"
              >
                Rangkaian Hari Bahagia
              </motion.h2>
              <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#9E7D3F]">
                {eventDateLabel}
              </p>

              {showEvent1 && (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.75, ease: EASE_KRATON }}
                  className="mt-12 space-y-2"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]">
                    01 / Acara Pertama
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event1.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#4E5866]">
                    {event1.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event1.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#4E5866]">
                    {event1.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#182334]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </motion.div>
              )}

              {showEvent1 && showEvent2 && (
                <MelatiDivider className="my-10" viewport={viewport} />
              )}

              {showEvent2 && (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.75, ease: EASE_KRATON }}
                  className={showEvent1 ? "space-y-2" : "mt-12 space-y-2"}
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#9E7D3F]">
                    {showEvent1 ? "02 / Acara Kedua" : "01 / Acara Utama"}
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event2.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#4E5866]">
                    {event2.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event2.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#4E5866]">
                    {event2.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#182334]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </motion.div>
              )}
            </div>
          </section>

          {/* Scene 7 — Dress Code (color swatches) */}
          <section
            id="np-dresscode"
            className="bg-[#EBE4D5] px-7 py-20 text-center text-[#182334]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="flex items-center justify-between gap-3 border-y border-[#C5A059]/50 py-3">
                <span className="flex-1 text-left font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {groomFirst}
                </span>
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.88 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.7, ease: EASE_KRATON }}
                >
                  <GununganMark
                    className="h-9"
                    dark={false}
                    opacity="opacity-85"
                  />
                </motion.div>
                <span className="flex-1 text-right font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {brideFirst}
                </span>
              </div>

              <p className="mt-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9E7D3F]">
                Attire Guide
              </p>
              <h2 className="mt-2 font-serif text-[2rem] italic">
                {data.dressCodeTitle?.trim() || "Panduan Busana"}
              </h2>
              <p className="mt-4 text-[12.5px] leading-6 text-[#4E5866]">
                {data.dressCodeDescription?.trim() ||
                  "Kami mengundang Anda mengenakan batik tulis, kebaya, beskap, atau busana formal bernuansa palet berikut agar serasi dengan suasana pendopo."}
              </p>

              <div
                className="mt-9 flex flex-wrap items-center justify-center gap-4"
                role="radiogroup"
                aria-label="Palet warna busana"
              >
                {dressColors.map((swatch, idx) => {
                  const isActive = idx === activeDressIdx;
                  return (
                    <motion.button
                      key={`${swatch.hex}-${swatch.name}`}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      aria-label={`${swatch.name} (${swatch.hex})`}
                      initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={viewport}
                      transition={{
                        duration: 0.55,
                        delay: idx * 0.07,
                        ease: EASE_KRATON,
                      }}
                      onClick={() => setActiveDressIdx(idx)}
                      onMouseEnter={() => setActiveDressIdx(idx)}
                      className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-300 ${
                        isActive
                          ? "scale-110 border-[#9E7D3F]"
                          : "border-transparent hover:border-[#C5A059]/50"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-[#182334]/15 shadow-inner"
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDress.name}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28, ease: EASE_KRATON }}
                  className="mt-7 border-t border-[#182334]/12 pt-5"
                >
                  <p className="font-cinzel text-xs uppercase tracking-[0.14em]">
                    {activeDress.name}
                    <span className="ml-2 font-mono text-[9px] text-[#9E7D3F]">
                      {activeDress.hex}
                    </span>
                  </p>
                  <p className="mt-2 text-[12px] leading-6 text-[#4E5866]">
                    {activeDress.note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Scene 8 — RSVP & Wishes */}
          <section
            id="np-rsvp"
            className="relative overflow-hidden bg-[#F4EFE4] px-7 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
              style={ivoryTexture}
            />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.7, ease: EASE_KRATON }}
                className="text-center"
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9E7D3F]">
                  RSVP &amp; Wishes
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic">
                  Konfirmasi Kehadiran
                </h2>
              </motion.div>

              <form onSubmit={handleSubmitRsvp} className="mt-10 space-y-7">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.6, delay: 0.0, ease: EASE_KRATON }}
                >
                  <label
                    htmlFor="np-name"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9E7D3F]"
                  >
                    01 / Nama Lengkap
                  </label>
                  <input
                    id="np-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-2 w-full border-b border-[#182334]/30 bg-transparent pb-2 text-[13px] placeholder:text-[#4E5866]/60 focus:border-[#141D2B] focus:outline-none"
                  />
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.6, delay: 0.06, ease: EASE_KRATON }}
                >
                  <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9E7D3F]">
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
                              active ? "border-[#141D2B]" : "border-[#182334]/35"
                            }`}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#141D2B]" />
                            )}
                          </span>
                          <span>{status}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.6, delay: 0.12, ease: EASE_KRATON }}
                >
                  <label
                    htmlFor="np-event"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9E7D3F]"
                  >
                    03 / Pilih Acara
                  </label>
                  <select
                    id="np-event"
                    value={formEventChoice}
                    onChange={(e) => setFormEventChoice(e.target.value)}
                    className="mt-2 w-full border-b border-[#182334]/30 bg-transparent pb-2 text-[13px] focus:border-[#141D2B] focus:outline-none"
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
                </motion.div>

                {formAttendance === "Hadir" && (
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewport}
                    transition={{
                      duration: 0.6,
                      delay: 0.18,
                      ease: EASE_KRATON,
                    }}
                  >
                    <label
                      htmlFor="np-guests"
                      className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#9E7D3F]"
                    >
                      04 / Jumlah Tamu
                    </label>
                    <select
                      id="np-guests"
                      value={formGuests}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-2 w-full border-b border-[#182334]/30 bg-transparent pb-2 text-[13px] focus:border-[#141D2B] focus:outline-none"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </motion.div>
                )}

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.6, delay: 0.24, ease: EASE_KRATON }}
                >
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="np-message"
                      className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#9E7D3F]"
                    >
                      05 / Ucapan &amp; Doa
                    </label>
                    <span className="font-mono text-[9px] tabular-nums text-[#4E5866]/75">
                      {formMessage.length}/500
                    </span>
                  </div>
                  <textarea
                    id="np-message"
                    rows={3}
                    maxLength={500}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Tuliskan doa dan ucapan hangat..."
                    className="mt-2 w-full resize-none border-b border-[#182334]/30 bg-transparent pb-2 text-[13px] leading-6 placeholder:text-[#4E5866]/60 focus:border-[#141D2B] focus:outline-none"
                  />
                </motion.div>

                <button
                  type="submit"
                  className="w-full bg-[#141D2B] py-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F4EFE4] transition-colors hover:bg-[#1B2638]"
                >
                  Kirim Konfirmasi
                </button>
              </form>

              {entries.length > 0 && (
                <div className="mt-14 divide-y divide-[#182334]/15 border-t border-[#182334]/15">
                  {entries.map((entry) => (
                    <div key={entry.id} className="py-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-serif text-base font-medium">
                          {entry.name}
                        </p>
                        <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#9E7D3F]">
                          {entry.attendance}
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] leading-6 text-[#4E5866]">
                        {entry.message}
                      </p>
                      <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#4E5866]/70">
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
            id="np-gift"
            className="relative overflow-hidden bg-[#141D2B] px-7 py-20 text-center text-[#F4EFE4]"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
              style={indigoTexture}
            />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <MelatiDivider dark viewport={viewport} />
              <motion.h2
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.75, ease: EASE_KRATON }}
                className="mt-6 font-serif text-[2rem] italic leading-tight"
              >
                Tanda Kasih &amp; Kehadiran Anda
              </motion.h2>
              <p className="mt-4 text-[12px] leading-6 text-[#B8C1CE]">
                Doa restu Anda adalah anugerah terindah bagi kami. Apabila
                berkenan memberikan tanda kasih, dapat disalurkan melalui
                rekening berikut.
              </p>

              {giftAccounts.length > 0 && (
                <div className="mt-10 border-t border-[#F4EFE4]/15 text-left">
                  {giftAccounts.map((acc, idx) => {
                    const key = `acc-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <motion.div
                        key={key}
                        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={viewport}
                        transition={{
                          duration: 0.6,
                          delay: idx * 0.06,
                          ease: EASE_KRATON,
                        }}
                        className="flex items-center justify-between gap-4 border-b border-[#F4EFE4]/15 py-5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#C5A059]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1 font-serif text-xl tabular-nums">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#B8C1CE]">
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
                          className="inline-flex shrink-0 items-center gap-1.5 border-b border-[#C5A059]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C5A059]"
                        >
                          {isCopied ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{isCopied ? "Tersalin" : "Salin"}</span>
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {giftShipping && (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.6, delay: 0.12, ease: EASE_KRATON }}
                  className="border-b border-[#F4EFE4]/15 py-5 text-left"
                >
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#C5A059]">
                    Alamat Pengiriman Kado
                  </p>
                  <p className="mt-1.5 font-serif text-base">
                    {giftShipping.recipientName}
                  </p>
                  {giftShipping.phone && (
                    <p className="font-mono text-[10px] text-[#B8C1CE]">
                      {giftShipping.phone}
                    </p>
                  )}
                  <p className="mt-1 text-[12px] leading-6 text-[#B8C1CE]">
                    {giftShipping.address}
                  </p>
                </motion.div>
              )}

              {giftConfirmWaUrl && (
                <div className="mt-8">
                  <a
                    href={giftConfirmWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border-b border-[#F4EFE4]/45 pb-1 font-mono text-[9px] uppercase tracking-[0.24em]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Scene 10 — Numbered Gallery */}
          {galleryPhotos.length > 0 && (
            <section
              id="np-gallery"
              className="relative overflow-hidden bg-[#F4EFE4] px-6 py-20"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-60"
                style={ivoryTexture}
              />
              <div className="relative z-10">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={viewport}
                  transition={{ duration: 0.75, ease: EASE_KRATON }}
                  className="mb-12 text-center"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9E7D3F]">
                    The Gallery
                  </p>
                  <h2 className="mt-2 font-serif text-[2rem] italic">
                    Sebuah Perayaan Cinta
                  </h2>
                  <p className="mx-auto mt-2 max-w-[260px] text-[12px] leading-6 text-[#4E5866]">
                    Potret tenang sebelum dua perjalanan menyatu di pendopo.
                  </p>
                </motion.div>

                <div className="grid grid-cols-2 gap-x-3.5 gap-y-6">
                  {galleryPhotos.map((src, idx) => {
                    const isWide = idx % 3 === 0;
                    return (
                      <motion.button
                        key={`${src}-${idx}`}
                        type="button"
                        initial={
                          prefersReduced
                            ? false
                            : { opacity: 0, y: 16, scale: 0.98 }
                        }
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={viewport}
                        transition={{
                          duration: 0.7,
                          delay: (idx % 3) * 0.06,
                          ease: EASE_KRATON,
                        }}
                        onClick={() => setLightboxIdx(idx)}
                        className={`group text-left ${isWide ? "col-span-2" : "col-span-1"}`}
                      >
                        <div className="overflow-hidden bg-[#EBE4D5]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Galeri ${coupleTitle} ${idx + 1}`}
                            className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${
                              isWide ? "aspect-[4/3]" : "aspect-[3/4]"
                            }`}
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between border-b border-[#182334]/15 pb-1.5 font-mono text-[9px] tabular-nums tracking-[0.2em] text-[#9E7D3F]">
                          <span>{String(idx + 1).padStart(2, "0")} /</span>
                          <ArrowUpRight className="h-3 w-3 stroke-[1.5]" />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Scene 11 — Closing */}
          <section className="relative overflow-hidden bg-[#141D2B] px-7 pb-28 pt-24 text-center text-[#F4EFE4]">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
              style={indigoTexture}
            />
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 0.25, y: 0 }}
              viewport={viewport}
              transition={{ duration: 1.0, ease: EASE_KRATON }}
              className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={NILA_PENDOPO_ASSETS.jogloPendopo}
                alt=""
                aria-hidden="true"
                className="h-auto w-full max-w-[420px] select-none object-contain object-bottom brightness-0 invert"
              />
            </motion.div>
            <PayungPair
              tone="dark"
              viewport={viewport}
              targetOpacity={0.85}
              delay={0.2}
            />

            <div className="relative z-10 mx-auto max-w-[310px]">
              <motion.div
                initial={
                  prefersReduced ? false : { opacity: 0, y: 14, scale: 0.9 }
                }
                whileInView={{ opacity: 0.85, y: 0, scale: 1 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_KRATON }}
              >
                <GununganMark className="h-16" dark opacity="opacity-100" />
              </motion.div>
              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.75, delay: 0.1, ease: EASE_KRATON }}
                className="mt-8 text-[12.5px] leading-7 text-[#B8C1CE]"
              >
                {data.closingQuote?.trim() ||
                  NILA_PENDOPO_DEMO_DEFAULTS.closingQuote}
              </motion.p>
              <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em] text-[#C5A059]">
                {data.closingQuoteSource?.trim() ||
                  NILA_PENDOPO_DEMO_DEFAULTS.closingQuoteSource}
              </p>
              <h2 className="mt-3 font-cinzel text-3xl tracking-[0.06em]">
                {coupleTitle}
              </h2>
              {hashtag && (
                <p className="mt-3 font-mono text-[9.5px] tracking-[0.18em] text-[#B8C1CE]/80">
                  #{hashtag.replace(/^#/, "")}
                </p>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-10 inline-flex items-center gap-2 border-b border-[#C5A059]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#C5A059]"
              >
                <ArrowUp className="h-3 w-3 stroke-[1.5]" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={coupleTitle}
            theme={{
              bg: "#0E1520",
              text: "#F4EFE4",
              muted: "#B8C1CE",
              accent: "#C5A059",
              border: "rgba(197, 160, 89, 0.25)",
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
              aria-label={
                autoScroll ? "Hentikan gulir otomatis" : "Gulir otomatis"
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C5A059]/45 bg-[#141D2B]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F4EFE4] shadow-lg backdrop-blur-md"
            >
              {autoScroll ? (
                <Pause className="h-3 w-3 text-[#C5A059]" />
              ) : (
                <Play className="h-3 w-3 text-[#C5A059]" />
              )}
              <span>AUTO</span>
            </button>
            <button
              type="button"
              onClick={audio.toggle}
              aria-label={audio.playing ? "Matikan musik" : "Nyalakan musik"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A059]/45 bg-[#141D2B]/90 shadow-lg backdrop-blur-md"
            >
              <AudioEqualizerBars playing={audio.playing} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C5A059]/45 bg-[#141D2B]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F4EFE4] shadow-lg backdrop-blur-md"
            >
              <Menu className="h-3.5 w-3.5 text-[#C5A059]" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="np-menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#141D2B]/96 px-8 py-10 text-[#F4EFE4] backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-[#C5A059]/25 pb-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#C5A059]">
                    Nila Pendopo
                  </p>
                  <p className="font-serif text-xl italic">{coupleTitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A059]/40"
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
                    className="flex items-baseline gap-4 border-b border-[#F4EFE4]/10 pb-2 text-left transition-colors hover:text-[#C5A059]"
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#C5A059]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl italic">
                      {item.label}
                    </span>
                  </button>
                ))}
              </nav>
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#B8C1CE]/70">
                {eventDateLabel}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lightbox */}
        <AnimatePresence>
          {lightboxIdx !== null && galleryPhotos[lightboxIdx] && (
            <motion.div
              key="np-lightbox"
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
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1520]/95 p-5 backdrop-blur-sm"
            >
              <button
                type="button"
                aria-label="Tutup galeri"
                onClick={() => setLightboxIdx(null)}
                className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A059]/45 text-[#F4EFE4]"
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
                    className="absolute left-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#C5A059]/35 bg-[#141D2B]/70 text-[#F4EFE4]"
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
                    className="absolute right-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#C5A059]/35 bg-[#141D2B]/70 text-[#F4EFE4]"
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
                <p className="font-mono text-[10px] tabular-nums tracking-[0.24em] text-[#C5A059]">
                  {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
                  {String(galleryPhotos.length).padStart(2, "0")}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              key="np-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#C5A059]/50 bg-[#141D2B]/95 px-5 py-2.5 font-mono text-[10px] text-[#F4EFE4] shadow-xl backdrop-blur-md"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
