"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarPlus,
  Check,
  Copy,
  Menu,
  MessageCircle,
  Pause,
  Play,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  CASA_BELLINI_ASSETS,
  CASA_BELLINI_DEFAULT_GIFT_ACCOUNTS,
  CASA_BELLINI_DEFAULT_STORIES,
  CASA_BELLINI_DEMO_DEFAULTS,
  CASA_BELLINI_DRESS_CODE_COLORS,
  INITIAL_CASA_BELLINI_GUESTBOOK,
  type CasaBelliniDressCodeColor,
  type CasaBelliniGuestbookEntry,
} from "./casa-bellini-data";

const EASE_PRESS = [0.22, 1, 0.36, 1] as const;

/* ---- Palette ---- */
const INK = "#181311";
const INK_ELEV = "#221B18";
const IVORY = "#F6F1E7";
const TRAVERTINE = "#EAE0D0";
const CARD = "#FBF8F2";
const BRONZE = "#B8955E";
const BRONZE_DEEP = "#967442";
const TERRACOTTA = "#8C4736";

const STAGGER_CONTAINER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09 } },
};

const FADE_UP_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.75, ease: EASE_PRESS },
  },
};

const REVEAL_VIEWPORT = { once: true, amount: 0.18 } as const;

const NAV_ITEMS = [
  { id: "cb-hero", label: "Pembuka" },
  { id: "cb-quote", label: "Prologue" },
  { id: "cb-couple", label: "Mempelai" },
  { id: "cb-story", label: "Kisah" },
  { id: "cb-countdown", label: "Waktu" },
  { id: "cb-events", label: "Acara" },
  { id: "cb-dresscode", label: "Busana" },
  { id: "cb-rsvp", label: "RSVP" },
  { id: "cb-gift", label: "Tanda Kasih" },
  { id: "cb-closing", label: "Penutup" },
] as const;

const CHAPTERS = [
  { label: "01 / PROLOGUE", ids: ["cb-hero", "cb-quote"] },
  { label: "02 / THE COUPLE", ids: ["cb-couple"] },
  { label: "03 / CHRONICLE", ids: ["cb-story"] },
  { label: "04 / PROGRAMME", ids: ["cb-countdown", "cb-events", "cb-dresscode"] },
  { label: "05 / RSVP", ids: ["cb-rsvp", "cb-gift"] },
  { label: "06 / CLOSING", ids: ["cb-closing"] },
] as const;

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

function toRoman(num: number): string {
  const map: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let n = num;
  let out = "";
  for (const [value, sym] of map) {
    while (n >= value) {
      out += sym;
      n -= value;
    }
  }
  return out;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/* ============================================================
   Inline SVG engravings & paper helpers (zero image assets)
   ============================================================ */

function PaperGrainOverlay({
  glow = false,
  paper = false,
}: {
  glow?: boolean;
  paper?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const filterId = `cb-grain-${uid}`;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {paper && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-50 mix-blend-multiply"
          style={{
            backgroundImage: `url(${CASA_BELLINI_ASSETS.bgLimestonePaper})`,
          }}
        />
      )}
      {glow && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 25%, rgba(184,149,94,0.10), transparent 65%)",
          }}
        />
      )}
      <svg className="absolute inset-0 h-full w-full opacity-[0.04]">
        <filter id={filterId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.85"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
    </div>
  );
}

function CornerNotches({
  bg,
  tone = "rgba(184,149,94,0.45)",
}: {
  bg: string;
  tone?: string;
}) {
  const base = "absolute h-3.5 w-3.5 rotate-45 border";
  const style = { backgroundColor: bg, borderColor: tone };
  return (
    <>
      <span aria-hidden="true" className={`${base} -left-[7px] -top-[7px]`} style={style} />
      <span aria-hidden="true" className={`${base} -right-[7px] -top-[7px]`} style={style} />
      <span aria-hidden="true" className={`${base} -bottom-[7px] -left-[7px]`} style={style} />
      <span aria-hidden="true" className={`${base} -bottom-[7px] -right-[7px]`} style={style} />
    </>
  );
}

/** Printer's mark: tiny engraved Venetian arch with botanical sprigs */
function PrinterMark({
  className = "",
  color = BRONZE,
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 72"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ color }}
    >
      <path
        d="M14 66V34C14 20 22 10 32 10C42 10 50 20 50 34V66"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M20 66V35C20 24 25 16 32 16C39 16 44 24 44 35V66"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeOpacity="0.7"
        strokeDasharray="2 2.5"
      />
      <path d="M29 10L32 5L35 10Z" fill="currentColor" fillOpacity="0.85" />
      <line x1="8" y1="66" x2="56" y2="66" stroke="currentColor" strokeWidth="1" />
      <line x1="11" y1="69" x2="53" y2="69" stroke="currentColor" strokeWidth="0.5" strokeOpacity="0.6" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <path
            d={`M32 ${60 - i * 9}C27 ${57 - i * 9} 25 ${52 - i * 9} 26 ${49 - i * 9}C30 ${51 - i * 9} 32 ${55 - i * 9} 32 ${60 - i * 9}Z`}
            fill="currentColor"
            fillOpacity="0.55"
          />
          <path
            d={`M32 ${60 - i * 9}C37 ${57 - i * 9} 39 ${52 - i * 9} 38 ${49 - i * 9}C34 ${51 - i * 9} 32 ${55 - i * 9} 32 ${60 - i * 9}Z`}
            fill="currentColor"
            fillOpacity="0.55"
          />
        </g>
      ))}
      <line x1="32" y1="62" x2="32" y2="34" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.7" />
    </svg>
  );
}

function EngravedStar({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="0.9" />
      <circle
        cx="32"
        cy="32"
        r="17"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 3"
      />
      {[0, 45, 90, 135].map((deg) => (
        <line
          key={deg}
          x1="32"
          y1="6"
          x2="32"
          y2="58"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeOpacity="0.8"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="2.5" fill="currentColor" />
    </svg>
  );
}

function SprigDivider({ dark = false }: { dark?: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={REVEAL_VIEWPORT}
      transition={{ duration: 0.9, ease: EASE_PRESS }}
      className="mx-auto flex origin-center items-center justify-center"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={CASA_BELLINI_ASSETS.oliveDivider}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none h-6 w-auto max-w-[180px] select-none object-contain ${
          dark ? "invert opacity-45" : "opacity-75 mix-blend-multiply"
        }`}
      />
    </motion.div>
  );
}

function WaxSeal({
  monogram,
  onClick,
  size = 92,
  interactive = false,
}: {
  monogram: string;
  onClick?: () => void;
  size?: number;
  interactive?: boolean;
}) {
  const content = (
    <span
      className="relative flex items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 30%, ${TERRACOTTA}, #633024 78%)`,
        boxShadow:
          "inset 0 2px 3px rgba(255,220,190,0.22), inset 0 -3px 6px rgba(0,0,0,0.35), 0 10px 24px rgba(0,0,0,0.45)",
      }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-[5px] rounded-full border"
        style={{ borderColor: `${BRONZE}cc` }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-[10px] rounded-full border border-dashed"
        style={{ borderColor: `${BRONZE}77` }}
      />
      <span className="relative font-cinzel text-[15px] uppercase tracking-[0.12em] text-[#E8CFA0]">
        {monogram}
      </span>
    </span>
  );
  if (!interactive) return content;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Buka undangan"
      className="rounded-full transition-transform duration-300 hover:scale-[1.04] active:scale-[0.97]"
    >
      {content}
    </button>
  );
}

function AudioEqualizerBars({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          className="w-[1.5px] rounded-full"
          style={{ backgroundColor: BRONZE }}
          animate={
            playing
              ? {
                  height:
                    bar === 0
                      ? ["35%", "95%", "40%", "35%"]
                      : bar === 1
                      ? ["85%", "30%", "100%", "85%"]
                      : ["45%", "100%", "35%", "45%"],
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

function usePressAudio(audioUrl?: string) {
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
      const notes = [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0];
      let step = 0;
      const chime = () => {
        if (!playingRef.current || !ctxRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.032, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.95);
        step += 1;
      };
      chime();
      timerRef.current = window.setInterval(chime, 1550);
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

/* ============================================================
   Template
   ============================================================ */

export function CasaBelliniTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const [phase, setPhase] = useState<"closed" | "opening" | "opened">("closed");
  const opened = phase === "opened";
  const heroOn = phase !== "closed";
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [nearBottom, setNearBottom] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeDressIdx, setActiveDressIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [storyDir, setStoryDir] = useState(1);

  const audio = usePressAudio(data.audioUrl);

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

  // Lock mobile scroll until the envelope is fully opened
  useEffect(() => {
    if (!isDesktop && !opened) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDesktop, opened]);

  // Smooth auto-scroll
  useEffect(() => {
    if (!autoScroll || !opened) return;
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
  }, [autoScroll, opened, isDesktop]);

  // Floating controls auto-hide near the footer
  useEffect(() => {
    if (!opened) return;
    const el = isDesktop ? scrollContainerRef.current : null;
    const check = () => {
      const remaining = el
        ? el.scrollHeight - el.scrollTop - el.clientHeight
        : document.documentElement.scrollHeight -
          window.scrollY -
          window.innerHeight;
      setNearBottom(remaining < 420);
    };
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener("scroll", check, { passive: true });
    return () => target.removeEventListener("scroll", check);
  }, [opened, isDesktop]);

  // Live chapter tracker (desktop plinth) via IntersectionObserver
  useEffect(() => {
    if (!opened || !isDesktop) return;
    const root = scrollContainerRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = CHAPTERS.findIndex((c) =>
            (c.ids as readonly string[]).includes(entry.target.id)
          );
          if (idx >= 0) setActiveChapter(idx);
        }
      },
      { root, rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    CHAPTERS.forEach((c) =>
      c.ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      })
    );
    return () => observer.disconnect();
  }, [opened, isDesktop]);

  const { scrollYProgress } = useScroll(
    isDesktop ? { container: scrollContainerRef } : undefined
  );
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  /* ---- Content resolution ---- */
  const emptyBlank = Boolean(data.emptyWhenBlank);
  const coupleTitle =
    data.coupleTitle?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.coupleTitle);
  const monogram =
    data.monogram?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.monogram);
  const guestLabel = queryGuest || data.guestName?.trim() || "Tamu Undangan";
  const eventDateLabel =
    data.eventDateLabel?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.eventDateLabel);
  const eventLocationLabel =
    data.eventLocationLabel?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.eventLocationLabel);

  const fallbackTargetIso = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString();
  }, []);
  const targetDateIso = data.targetDateIso?.trim() || fallbackTargetIso;
  const countdown = useCountdown(targetDateIso);

  const eventYearNum = useMemo(() => {
    const d = new Date(targetDateIso);
    return Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  }, [targetDateIso]);
  const yearStr = String(eventYearNum).padStart(4, "0");
  const yearParts = { left: yearStr.slice(0, 2), right: yearStr.slice(2, 4) };

  const [nameOne, nameTwo] = useMemo(() => {
    const parts = coupleTitle.split(/\s*&\s*/).filter(Boolean);
    return [parts[0] ?? coupleTitle, parts[1] ?? ""];
  }, [coupleTitle]);

  const cityLabel = (eventLocationLabel.split(",").pop() ?? "").trim().toUpperCase();
  const ticketDate = eventDateLabel.replace(/,\s*/, " · ").toUpperCase();

  const groomName =
    data.groomName?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.groomName);
  const groomParents =
    data.groomParents?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.groomParents);
  const brideName =
    data.brideName?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.brideName);
  const brideParents =
    data.brideParents?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.brideParents);
  const groomFirst = getFirstName(groomName) || "Mempelai Pria";
  const brideFirst = getFirstName(brideName) || "Mempelai Wanita";

  const quoteText =
    data.quote3Lines?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.quote);
  const quoteSource =
    data.quoteSource?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.quoteSource);

  const loveStories = useMemo(() => {
    const incoming = (data.loveStories ?? []).filter(
      (s) => s.title.trim() || s.body.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((s, idx) => ({
        index: `Bab ${ROMAN[idx] ?? idx + 1}`,
        year: s.year.trim(),
        title: s.title.trim(),
        epigraph: "",
        body: s.body.trim(),
      }));
    }
    return emptyBlank ? [] : [...CASA_BELLINI_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);
  const safeStoryIdx = Math.min(storyIdx, Math.max(0, loveStories.length - 1));
  const activeStory = loveStories[safeStoryIdx];

  const goStory = (delta: number) => {
    const next = safeStoryIdx + delta;
    if (next < 0 || next >= loveStories.length) return;
    setStoryDir(delta);
    setStoryIdx(next);
  };

  const showEvent1 = data.event1Enabled !== false;
  const showEvent2 = data.event2Enabled !== false;

  const event1 = useMemo(() => {
    const parsed = parseEventParts(
      data.akadInfo,
      eventDateLabel,
      CASA_BELLINI_DEMO_DEFAULTS.event1Time,
      CASA_BELLINI_DEMO_DEFAULTS.event1Venue,
      CASA_BELLINI_DEMO_DEFAULTS.event1Address
    );
    return {
      title: data.akadTitle?.trim() || CASA_BELLINI_DEMO_DEFAULTS.event1Title,
      time: data.event1Time?.trim() || parsed.time,
      venue: data.event1Venue?.trim() || parsed.venue,
      address: data.event1Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const event2 = useMemo(() => {
    const parsed = parseEventParts(
      data.resepsiInfo,
      eventDateLabel,
      CASA_BELLINI_DEMO_DEFAULTS.event2Time,
      CASA_BELLINI_DEMO_DEFAULTS.event2Venue,
      CASA_BELLINI_DEMO_DEFAULTS.event2Address
    );
    return {
      title: data.resepsiTitle?.trim() || CASA_BELLINI_DEMO_DEFAULTS.event2Title,
      time: data.event2Time?.trim() || parsed.time,
      venue: data.event2Venue?.trim() || parsed.venue,
      address: data.event2Address?.trim() || parsed.address,
    };
  }, [data, eventDateLabel]);

  const dressColors: CasaBelliniDressCodeColor[] = useMemo(() => {
    const incoming = (data.dressCodeColors ?? []).filter(
      (c) => c.hex?.trim() && c.name?.trim()
    );
    if (incoming.length > 0) {
      return incoming.map((c, idx) => ({
        hex: c.hex.trim(),
        name: c.name.trim(),
        note:
          CASA_BELLINI_DRESS_CODE_COLORS[idx]?.note ||
          "Padukan siluet formal yang bersih dan selaras dengan nuansa hangat.",
        forHim: CASA_BELLINI_DRESS_CODE_COLORS[idx]?.forHim,
        forHer: CASA_BELLINI_DRESS_CODE_COLORS[idx]?.forHer,
      }));
    }
    return [...CASA_BELLINI_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);
  const activeDress =
    dressColors[activeDressIdx] ?? dressColors[0] ?? CASA_BELLINI_DRESS_CODE_COLORS[0];

  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        data,
        emptyBlank ? [] : [...CASA_BELLINI_DEFAULT_GIFT_ACCOUNTS],
        coupleTitle || "Mempelai"
      ),
    [data, emptyBlank, coupleTitle]
  );
  const giftShipping = useMemo(() => resolveGiftShipping(data), [data]);
  const giftConfirmWaUrl = useMemo(
    () =>
      buildGiftConfirmWaUrl(data.giftConfirmWaNumber, coupleTitle || "Mempelai"),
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

  /* ---- RSVP ---- */
  const storageKey = `casa-bellini-rsvp-${coupleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
  const { entries: rawWishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoStorageKey: storageKey,
    demoFallbackEntries: emptyBlank
      ? []
      : INITIAL_CASA_BELLINI_GUESTBOOK.map((g) => ({
          ...g,
          eventChoice: g.eventChoice ?? "",
        })),
  });
  const entries: CasaBelliniGuestbookEntry[] = useMemo(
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
    window.setTimeout(() => setPhase("opened"), 1420);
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

  const renderQuote = () => {
    const highlight = CASA_BELLINI_DEMO_DEFAULTS.quoteHighlight;
    if (!quoteText.includes(highlight)) return quoteText;
    const [before, after] = quoteText.split(highlight);
    return (
      <>
        {before}
        <span className="font-semibold text-[#1E1815]">{highlight}</span>
        {after}
      </>
    );
  };

  const mapsHref = data.mapsUrl?.trim() || "https://maps.google.com";
  const hashtag =
    data.closingHashtag?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.hashtag);

  const eventCards = [
    showEvent1 ? { ...event1, tag: "SESI I" } : null,
    showEvent2 ? { ...event2, tag: showEvent1 ? "SESI II" : "SESI I" } : null,
  ].filter((e): e is NonNullable<typeof e> => e !== null);

  const heroVariants = {
    hide: {},
    show: { transition: { staggerChildren: 0.1, delayChildren: 0.45 } },
  };
  const maskLine = {
    hide: { y: "110%" },
    show: { y: 0, transition: { duration: 0.85, ease: EASE_PRESS } },
  };
  const fadeLine = {
    hide: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE_PRESS } },
  };

  return (
    <div
      className="min-h-screen w-full font-dm-sans lg:flex lg:h-screen lg:overflow-hidden"
      style={{ backgroundColor: INK, color: "#1E1815" }}
    >
      {/* ============ LEFT: LIVE EDITORIAL PLINTH (desktop) ============ */}
      <aside
        className="relative hidden overflow-hidden text-[#F6F1E7] lg:flex lg:flex-1 lg:flex-col lg:items-center lg:justify-center"
        style={{ backgroundColor: INK }}
      >
        <PaperGrainOverlay glow />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(184,149,94,0.12), transparent 60%)",
          }}
        />

        {/* Oversized watermark monogram */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute select-none whitespace-nowrap font-serif text-[22vw] italic leading-none opacity-[0.035]"
        >
          {monogram}
        </span>

        {/* Double notched frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border"
          style={{ borderColor: `${BRONZE}4d` }}
        >
          <CornerNotches bg={INK} />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-8 border"
          style={{ borderColor: `${BRONZE}26` }}
        />

        {/* Press masthead */}
        <div
          className="absolute inset-x-14 top-12 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.3em]"
          style={{ color: `${BRONZE}cc` }}
        >
          <span>Casa Bellini</span>
          <span>Press Edition</span>
          <span>{toRoman(eventYearNum)}</span>
        </div>

        {/* Subtle architectural engraving grounded at bottom of plinth */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={CASA_BELLINI_ASSETS.conservatoryArch}
            alt=""
            aria-hidden="true"
            className="h-[46vh] w-auto select-none object-contain object-bottom opacity-[0.14] brightness-125"
          />
        </div>

        {/* Sculptural lockup */}
        <div className="relative z-10 flex max-w-2xl flex-col items-center px-14 text-center">
          <div className="relative flex h-24 w-24 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={CASA_BELLINI_ASSETS.oliveCrest}
              alt=""
              aria-hidden="true"
              className="pointer-events-none h-full w-full select-none object-contain opacity-80 brightness-125"
            />
            <span className="absolute inset-0 flex items-center justify-center font-cinzel text-sm uppercase tracking-[0.16em] text-[#E5C790]">
              {monogram}
            </span>
          </div>
          <h2
            className="mt-8 font-serif leading-[0.98] tracking-[-0.02em]"
            style={{ fontSize: "clamp(3rem, 4.5vw, 4.8rem)" }}
          >
            <span className="italic">{nameOne}</span>
            {nameTwo && (
              <>
                <span className="mx-3 inline-block italic" style={{ color: BRONZE }}>
                  &amp;
                </span>
                <span>{nameTwo}</span>
              </>
            )}
          </h2>
          <div className="mt-7 flex items-center gap-4">
            <span className="h-px w-12" style={{ backgroundColor: `${BRONZE}80` }} />
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#C5B9AB]">
              {eventDateLabel}
            </p>
            <span className="h-px w-12" style={{ backgroundColor: `${BRONZE}80` }} />
          </div>
          <p className="mt-3 font-serif text-base italic" style={{ color: BRONZE }}>
            {eventLocationLabel}
          </p>
        </div>

        {/* Live chapter tracker */}
        <div
          className="absolute inset-x-14 bottom-12 flex items-end justify-between font-mono text-[9px] uppercase tracking-[0.3em]"
          style={{ color: `${BRONZE}cc` }}
        >
          <span className="text-[#C5B9AB]/60">Reading</span>
          <AnimatePresence mode="wait">
            <motion.span
              key={activeChapter}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: EASE_PRESS }}
              className="tabular-nums"
            >
              {CHAPTERS[activeChapter].label}
            </motion.span>
          </AnimatePresence>
        </div>
      </aside>

      {/* ============ RIGHT: INVITATION COLUMN ============ */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full lg:h-screen lg:w-[440px] lg:shrink-0 lg:border-l ${
          opened ? "lg:overflow-y-auto" : "lg:overflow-hidden"
        }`}
        style={{ backgroundColor: IVORY, borderColor: `${BRONZE}40` }}
      >
        {opened && (
          <motion.div
            style={{
              scaleY: smoothProgress,
              transformOrigin: "top",
              backgroundColor: BRONZE,
            }}
            className="pointer-events-none fixed right-0 top-0 z-40 h-full w-[2px]"
          />
        )}

        {/* ---------- Scene 0 — Realistic 3D Wax-Sealed Envelope ---------- */}
        {phase !== "opened" && (
          <div
            className={`fixed inset-0 z-50 overflow-hidden lg:absolute ${
              phase === "opening" ? "pointer-events-none" : ""
            }`}
            style={{ perspective: "1200px" }}
          >
            {/* Inner Ivory Stationery Card rising out of the pocket as flap opens */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-x-6 bottom-10 top-14 z-[15] flex flex-col items-center justify-center border border-[#1E1815]/15 px-6 text-center shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
              style={{ backgroundColor: IVORY }}
              initial={{ y: "28%", opacity: 0 }}
              animate={
                phase === "opening"
                  ? { y: ["-6%", "-18%"], opacity: [1, 0] }
                  : { y: "28%", opacity: 0 }
              }
              transition={{
                duration: 0.95,
                delay: 0.42,
                ease: EASE_PRESS,
              }}
            >
              <PaperGrainOverlay paper />
              <div className="relative z-10 border border-[#1E1815]/15 px-6 py-8">
                <p
                  className="font-mono text-[8.5px] uppercase tracking-[0.28em]"
                  style={{ color: BRONZE_DEEP }}
                >
                  The Wedding Edition
                </p>
                <p className="mt-3 font-serif text-3xl italic text-[#1E1815]">
                  {coupleTitle}
                </p>
                <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.22em] text-[#5D524A]">
                  {eventDateLabel}
                </p>
              </div>
            </motion.div>

            {/* Bottom Espresso Pocket (drops away smoothly after card slides out) */}
            <motion.div
              className="absolute inset-0 z-20"
              style={{ backgroundColor: INK }}
              animate={
                phase === "opening"
                  ? { y: "105%", opacity: 0.92 }
                  : { y: 0, opacity: 1 }
              }
              transition={{
                duration: 0.85,
                delay: 0.52,
                ease: EASE_PRESS,
              }}
            >
              <PaperGrainOverlay glow />
              {/* Diagonal side & bottom envelope folds */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <polygon
                  points="0,0 50,47 0,100"
                  fill="#1C1614"
                  fillOpacity="0.65"
                />
                <polygon
                  points="100,0 50,47 100,100"
                  fill="#1C1614"
                  fillOpacity="0.65"
                />
                <polygon
                  points="0,100 50,47 100,100"
                  fill="#16110F"
                  fillOpacity="0.85"
                />
                <polyline
                  points="0,100 50,47 100,100"
                  fill="none"
                  stroke={BRONZE}
                  strokeOpacity="0.32"
                  strokeWidth="0.35"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </motion.div>

            {/* Top Triangular Flap — hinges upward in true 3D rotateX */}
            <motion.div
              className="absolute inset-x-0 top-0 z-30 h-[48%]"
              style={{
                transformOrigin: "top center",
                transformStyle: "preserve-3d",
              }}
              animate={
                phase === "opening"
                  ? { rotateX: -175, opacity: 0.25 }
                  : { rotateX: 0, opacity: 1 }
              }
              transition={{
                duration: 0.78,
                delay: 0.14,
                ease: EASE_PRESS,
              }}
            >
              {/* Outer flap face */}
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  background:
                    "linear-gradient(180deg, #271F1B 0%, #1D1714 100%)",
                  backfaceVisibility: "hidden",
                }}
              >
                <PaperGrainOverlay />
              </div>
              <svg
                aria-hidden="true"
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                style={{ backfaceVisibility: "hidden" }}
              >
                <polyline
                  points="0,0 50,100 100,0"
                  fill="none"
                  stroke={BRONZE}
                  strokeOpacity="0.58"
                  strokeWidth="0.4"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {/* Inner flap liner (visible as it flips open) */}
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  backgroundColor: "#2C221D",
                  transform: "rotateX(180deg)",
                  backfaceVisibility: "hidden",
                }}
              />
              {/* Soft crease drop shadow below flap */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-10 translate-y-full"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  background:
                    "linear-gradient(to bottom, rgba(0,0,0,0.45), transparent)",
                  backfaceVisibility: "hidden",
                }}
              />
            </motion.div>

            {/* Overlay: Wax Seal (pops & rotates off) + Cover Text */}
            <motion.div
              className="absolute inset-0 z-40 flex flex-col text-center text-[#F6F1E7]"
              animate={{
                opacity: phase === "opening" ? 0 : 1,
                y: phase === "opening" ? 10 : 0,
              }}
              transition={{ duration: 0.28, ease: EASE_PRESS }}
            >
              <div className="flex h-[48%] flex-col items-center justify-start pt-10">
                <p
                  className="font-mono text-[9px] uppercase tracking-[0.3em]"
                  style={{ color: BRONZE }}
                >
                  Casa Bellini · An Invitation
                </p>
                <PrinterMark className="mt-3 h-10 w-auto opacity-85" />
              </div>

              <motion.div
                className="pointer-events-auto absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2"
                animate={
                  phase === "opening"
                    ? { scale: 1.15, rotate: -16, opacity: 0 }
                    : { scale: 1, rotate: 0, opacity: 1 }
                }
                transition={{ duration: 0.26, ease: EASE_PRESS }}
              >
                <WaxSeal monogram={monogram} interactive onClick={handleOpenInvitation} />
              </motion.div>

              <div className="flex h-[52%] flex-col items-center justify-end px-8 pb-10 pt-14">
                <p
                  className="font-mono text-[9px] uppercase tracking-[0.3em]"
                  style={{ color: BRONZE }}
                >
                  Press Line Edition
                </p>
                <h1 className="mt-2 font-serif text-[2.2rem] italic leading-[1.02] tracking-[-0.02em]">
                  {coupleTitle}
                </h1>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#C5B9AB]">
                  {eventDateLabel}
                </p>
                <div
                  className="mt-4 w-full max-w-[270px] border-y py-3"
                  style={{ borderColor: `${BRONZE}55` }}
                >
                  <p
                    className="font-mono text-[9px] uppercase tracking-[0.26em]"
                    style={{ color: BRONZE }}
                  >
                    Kepada Yth.
                  </p>
                  <p className="mt-1 font-serif text-lg">{guestLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className="pointer-events-auto mt-4 inline-flex items-center gap-2.5 rounded-full border px-6 py-2.5 font-mono text-[10px] uppercase tracking-[0.24em] text-[#F6F1E7] transition-colors hover:bg-[#F6F1E7]/10"
                  style={{ borderColor: `${BRONZE}99` }}
                >
                  <span>Buka Undangan</span>
                  <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                </button>
              </div>
            </motion.div>
          </div>
        )}

        <main className="relative w-full">
          {/* ---------- Scene 1 — Hero Masthead (Ivory) ---------- */}
          <section
            id="cb-hero"
            className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden px-7 py-10 text-center"
            style={{ backgroundColor: IVORY }}
          >
            <PaperGrainOverlay paper />
            {/* Subtle grounded architectural arch engraving behind hero */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CASA_BELLINI_ASSETS.conservatoryArch}
                alt=""
                aria-hidden="true"
                className="h-[44vh] w-auto select-none object-contain object-bottom opacity-[0.12] mix-blend-multiply"
              />
            </div>
            <motion.div
              variants={heroVariants}
              initial={prefersReduced ? false : "hide"}
              animate={heroOn || prefersReduced ? "show" : "hide"}
              className="relative z-10 flex flex-1 flex-col justify-between"
            >
              {/* Masthead bar */}
              <motion.div
                variants={fadeLine}
                className="flex items-center justify-between border-y border-[#1E1815]/15 py-2.5 font-mono text-[8.5px] uppercase tracking-[0.24em] text-[#5D524A]"
              >
                <span>No. 01</span>
                <span>The Wedding Edition</span>
                <span>{cityLabel || "—"}</span>
              </motion.div>

              {/* Sculptural lockup */}
              <div className="py-8">
                <motion.div variants={fadeLine} className="flex justify-center">
                  <PrinterMark className="h-16 w-auto" color={BRONZE_DEEP} />
                </motion.div>
                <h1 className="mt-8 font-serif leading-[0.98] tracking-[-0.02em] text-[#1E1815]">
                  <span className="block overflow-hidden pb-1">
                    <motion.span
                      variants={maskLine}
                      className="block text-5xl italic"
                    >
                      {nameOne}
                    </motion.span>
                  </span>
                  {nameTwo && (
                    <>
                      <motion.span
                        variants={fadeLine}
                        className="my-2 flex items-center justify-center gap-4"
                        style={{ color: BRONZE_DEEP }}
                      >
                        <span className="h-px w-14 bg-current opacity-50" />
                        <span className="font-serif text-3xl italic">&amp;</span>
                        <span className="h-px w-14 bg-current opacity-50" />
                      </motion.span>
                      <span className="block overflow-hidden pb-1">
                        <motion.span variants={maskLine} className="block text-5xl">
                          {nameTwo}
                        </motion.span>
                      </span>
                    </>
                  )}
                </h1>
              </div>

              {/* Ticket + scroll */}
              <div>
                <motion.div
                  variants={fadeLine}
                  className="mx-auto max-w-[300px] border border-[#1E1815]/20 p-1"
                >
                  <div className="border border-[#1E1815]/15 px-4 py-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#1E1815]">
                      {ticketDate}
                    </p>
                    <p className="mt-2 font-serif text-base italic text-[#5D524A]">
                      {eventLocationLabel}
                    </p>
                  </div>
                </motion.div>
                <motion.p
                  variants={fadeLine}
                  className="mt-6 font-mono text-[8.5px] uppercase tracking-[0.3em] text-[#5D524A]/80"
                >
                  Scroll ↓
                </motion.p>
              </div>
            </motion.div>
          </section>

          {/* ---------- Scene 2 — Prologue (Travertine) ---------- */}
          {quoteText && (
            <section
              id="cb-quote"
              className="relative overflow-hidden px-7 py-20 text-center"
              style={{ backgroundColor: TRAVERTINE }}
            >
              <PaperGrainOverlay paper />
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                whileInView="visible"
                viewport={REVEAL_VIEWPORT}
                className="relative z-10 mx-auto max-w-[330px]"
              >
                <motion.div variants={FADE_UP_ITEM} className="mb-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={CASA_BELLINI_ASSETS.swansEtching}
                    alt="Ukiran sepasang angsa klasik"
                    className="mx-auto h-24 w-auto select-none object-contain opacity-85 mix-blend-multiply"
                  />
                </motion.div>
                <motion.blockquote
                  variants={FADE_UP_ITEM}
                  className="font-serif text-lg leading-relaxed text-[#5D524A]"
                >
                  “{renderQuote()}”
                </motion.blockquote>
                {quoteSource && (
                  <motion.p
                    variants={FADE_UP_ITEM}
                    className="mt-6 font-mono text-[9.5px] uppercase tracking-[0.26em]"
                    style={{ color: BRONZE_DEEP }}
                  >
                    — {quoteSource}
                  </motion.p>
                )}
                <div className="mt-10">
                  <SprigDivider />
                </div>
              </motion.div>
            </section>
          )}

          {/* ---------- Scene 3 — The Couple (Espresso) ---------- */}
          <section
            id="cb-couple"
            className="relative overflow-hidden px-7 py-20 text-[#F6F1E7]"
            style={{ backgroundColor: INK }}
          >
            <PaperGrainOverlay glow />
            <div className="relative z-10 space-y-9">
              {[
                {
                  side: "left" as const,
                  tag: "I · THE GROOM",
                  name: groomName,
                  parents: groomParents,
                  ig: data.groomInstagram,
                },
                null,
                {
                  side: "right" as const,
                  tag: "II · THE BRIDE",
                  name: brideName,
                  parents: brideParents,
                  ig: data.brideInstagram,
                },
              ].map((person, idx) =>
                person ? (
                  <motion.div
                    key={person.tag}
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: 0, x: person.side === "left" ? -18 : 18 }
                    }
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={REVEAL_VIEWPORT}
                    transition={{ duration: 0.85, ease: EASE_PRESS }}
                    className="relative border px-6 py-10 text-center"
                    style={{
                      borderColor: `${BRONZE}4d`,
                      backgroundColor: INK_ELEV,
                      boxShadow: "inset 0 1px 0 rgba(246,241,231,0.06)",
                    }}
                  >
                    <CornerNotches bg={INK} />
                    <p
                      className="relative font-mono text-[9px] uppercase tracking-[0.28em]"
                      style={{ color: BRONZE }}
                    >
                      {person.tag}
                    </p>
                    <h2 className="relative mt-4 font-serif text-[1.85rem] leading-[1.05] tracking-[-0.02em]">
                      {person.name}
                    </h2>
                    <span
                      className="relative mx-auto my-4 block h-px w-10"
                      style={{ backgroundColor: `${BRONZE}99` }}
                    />
                    <p className="relative mx-auto max-w-[260px] text-[12px] leading-6 text-[#C5B9AB]">
                      {person.parents}
                    </p>
                    {person.ig?.trim() && (
                      <a
                        href={person.ig}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative mt-5 inline-block rounded-full border px-4 py-1.5 font-mono text-[9px] uppercase tracking-[0.22em] transition-colors hover:bg-[#F6F1E7]/10"
                        style={{ borderColor: `${BRONZE}80`, color: BRONZE }}
                      >
                        Instagram
                      </a>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={`amp-${idx}`}
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={REVEAL_VIEWPORT}
                    transition={{ duration: 0.8, ease: EASE_PRESS }}
                    className="flex justify-center"
                  >
                    <span
                      className="relative flex h-20 w-20 items-center justify-center rounded-full border"
                      style={{ borderColor: `${BRONZE}80` }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-1.5 rounded-full border"
                        style={{ borderColor: `${BRONZE}40` }}
                      />
                      <span
                        className="font-serif text-4xl italic"
                        style={{ color: "#E5C790" }}
                      >
                        &amp;
                      </span>
                    </span>
                  </motion.div>
                )
              )}
            </div>
          </section>

          {/* ---------- Scene 4 — Chronicle (Ivory) ---------- */}
          {loveStories.length > 0 && activeStory && (
            <section
              id="cb-story"
              className="relative overflow-hidden px-7 py-20"
              style={{ backgroundColor: IVORY }}
            >
              <PaperGrainOverlay paper />
              <div className="relative z-10 mx-auto max-w-[340px]">
                <div className="mb-8 text-center">
                  <p
                    className="font-mono text-[9px] uppercase tracking-[0.28em]"
                    style={{ color: BRONZE_DEEP }}
                  >
                    The Chronicle
                  </p>
                  <h2 className="mt-2 font-serif text-[2rem] italic leading-[1.1] tracking-[-0.02em] text-[#5D524A]">
                    Bab demi bab perjalanan kami
                  </h2>
                </div>

                {/* Tabs */}
                <div className="mb-5 flex items-center justify-between border-b border-[#1E1815]/12">
                  {loveStories.map((s, idx) => {
                    const active = idx === safeStoryIdx;
                    return (
                      <button
                        key={`${s.index}-${idx}`}
                        type="button"
                        onClick={() => {
                          setStoryDir(idx > safeStoryIdx ? 1 : -1);
                          setStoryIdx(idx);
                        }}
                        className={`relative flex-1 pb-3 font-mono text-[9px] uppercase tracking-[0.2em] transition-colors ${
                          active ? "text-[#1E1815]" : "text-[#5D524A]/60"
                        }`}
                      >
                        {ROMAN[idx] ?? idx + 1}
                        {s.year ? ` · ${s.year}` : ""}
                        {active && (
                          <motion.span
                            layoutId="cb-story-underline"
                            className="absolute inset-x-2 -bottom-px h-[2px]"
                            style={{ backgroundColor: BRONZE }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Reader card */}
                <motion.div
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.18}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -60) goStory(1);
                    else if (info.offset.x > 60) goStory(-1);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <AnimatePresence mode="wait" custom={storyDir}>
                    <motion.article
                      key={safeStoryIdx}
                      custom={storyDir}
                      variants={{
                        enter: (d: number) => ({ opacity: 0, x: d * 24 }),
                        center: { opacity: 1, x: 0 },
                        exit: (d: number) => ({ opacity: 0, x: -d * 24 }),
                      }}
                      initial={prefersReduced ? false : "enter"}
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.45, ease: EASE_PRESS }}
                      className="relative min-h-[300px] border border-[#1E1815]/12 p-7 shadow-[0_12px_32px_rgba(24,19,17,0.06)]"
                      style={{ backgroundColor: CARD }}
                    >
                      <div className="pointer-events-none absolute inset-[5px] border border-[#1E1815]/8" />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-5 top-2 select-none font-cinzel text-[5.5rem] leading-none text-[#1E1815]/[0.06]"
                      >
                        {ROMAN[safeStoryIdx] ?? safeStoryIdx + 1}
                      </span>
                      <p
                        className="relative font-mono text-[9px] uppercase tracking-[0.26em]"
                        style={{ color: BRONZE_DEEP }}
                      >
                        {activeStory.index}
                        {activeStory.year ? ` · ${activeStory.year}` : ""}
                      </p>
                      <h3 className="relative mt-3 font-serif text-[1.7rem] italic leading-[1.1] tracking-[-0.02em] text-[#1E1815]">
                        {activeStory.title}
                      </h3>
                      {activeStory.epigraph && (
                        <p
                          className="relative mt-3 font-serif text-sm italic"
                          style={{ color: TERRACOTTA }}
                        >
                          {activeStory.epigraph}
                        </p>
                      )}
                      <p className="relative mt-4 text-[12.5px] leading-7 text-[#5D524A]">
                        {activeStory.body}
                      </p>
                    </motion.article>
                  </AnimatePresence>
                </motion.div>

                {/* Prev / Next */}
                <div className="mt-5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em]">
                  <button
                    type="button"
                    onClick={() => goStory(-1)}
                    disabled={safeStoryIdx === 0}
                    className="inline-flex items-center gap-1.5 text-[#1E1815] transition-opacity disabled:opacity-30"
                  >
                    <ArrowLeft className="h-3 w-3 stroke-[1.5]" />
                    <span>Bab Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goStory(1)}
                    disabled={safeStoryIdx === loveStories.length - 1}
                    className="inline-flex items-center gap-1.5 text-[#1E1815] transition-opacity disabled:opacity-30"
                  >
                    <span>Bab Berikutnya</span>
                    <ArrowRight className="h-3 w-3 stroke-[1.5]" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ---------- Scene 5 — Countdown (Espresso) ---------- */}
          <section
            id="cb-countdown"
            className="relative overflow-hidden px-7 py-24 text-center text-[#F6F1E7]"
            style={{ backgroundColor: INK }}
          >
            <PaperGrainOverlay glow />
            <div
              aria-hidden="true"
              className="absolute inset-x-7 top-8 h-px"
              style={{ backgroundColor: `${BRONZE}4d` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-7 bottom-8 h-px"
              style={{ backgroundColor: `${BRONZE}4d` }}
            />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={REVEAL_VIEWPORT}
              className="relative z-10 mx-auto max-w-[340px]"
            >
              <motion.p
                variants={FADE_UP_ITEM}
                className="font-mono text-[9px] uppercase tracking-[0.28em]"
                style={{ color: BRONZE }}
              >
                Save The Date
              </motion.p>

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
                        className="h-8 w-px"
                        style={{ backgroundColor: `${BRONZE}4d` }}
                      />
                    )}
                    <div className="flex flex-col items-center">
                      <span className="font-serif text-4xl font-light tabular-nums leading-none">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.24em] text-[#C5B9AB]">
                        {unit.label}
                      </span>
                    </div>
                  </div>
                ))}
              </motion.div>

              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-9 text-[12px] leading-6 text-[#C5B9AB]"
              >
                Kami menanti kehadiran Anda untuk merayakan hari penuh
                kehangatan dan doa restu ini.
              </motion.p>

              <motion.div variants={FADE_UP_ITEM} className="mt-7">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 font-mono text-[9px] uppercase tracking-[0.24em] transition-colors hover:bg-[#F6F1E7]/10"
                  style={{ borderColor: `${BRONZE}80`, color: "#E5C790" }}
                >
                  <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>Simpan ke Kalender</span>
                </a>
              </motion.div>
            </motion.div>
          </section>

          {/* ---------- Scene 6 — The Programme (Ivory) ---------- */}
          <section
            id="cb-events"
            className="relative overflow-hidden px-7 py-20 text-center"
            style={{ backgroundColor: IVORY }}
          >
            <PaperGrainOverlay paper />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <div
                className="flex items-center justify-center gap-5"
                style={{ color: BRONZE_DEEP }}
              >
                <span className="font-serif text-lg tabular-nums">
                  ({yearParts.left})
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={CASA_BELLINI_ASSETS.pocketWatch}
                  alt="Sketsa jam saku antik"
                  className="h-20 w-auto select-none object-contain opacity-85 mix-blend-multiply"
                />
                <span className="font-serif text-lg tabular-nums">
                  ({yearParts.right})
                </span>
              </div>
              <h2 className="mt-6 font-serif text-[2rem] italic tracking-[-0.02em] text-[#1E1815]">
                Rangkaian Acara
              </h2>
              <p
                className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.24em]"
                style={{ color: BRONZE_DEEP }}
              >
                {eventDateLabel}
              </p>

              <div className="mt-10 space-y-5 text-left">
                {eventCards.map((card, idx) => (
                  <motion.article
                    key={`${card.title}-${idx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={REVEAL_VIEWPORT}
                    transition={{ duration: 0.8, ease: EASE_PRESS }}
                    className="border border-[#1E1815]/12"
                    style={{ backgroundColor: CARD }}
                  >
                    <div className="flex items-center justify-between border-b border-[#1E1815]/12 px-5 py-2.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#5D524A]">
                      <span>{card.tag}</span>
                      <span className="tabular-nums">{card.time}</span>
                    </div>
                    <div className="px-5 py-5">
                      <h3 className="font-serif text-[1.5rem] italic leading-[1.1] tracking-[-0.02em] text-[#1E1815]">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-[13px] font-semibold text-[#1E1815]">
                        {card.venue}
                      </p>
                      <p className="mt-1 text-[12px] leading-6 text-[#5D524A]">
                        {card.address}
                      </p>
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative mt-4 inline-block font-mono text-[9px] uppercase tracking-[0.24em] text-[#1E1815]"
                      >
                        Petunjuk Arah ↗
                        <span
                          className="absolute inset-x-0 -bottom-1 h-px origin-left scale-x-100 transition-transform duration-500 group-hover:scale-x-50"
                          style={{ backgroundColor: BRONZE_DEEP }}
                        />
                      </a>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          {/* ---------- Scene 7 — Atelier Swatches (Travertine) ---------- */}
          <section
            id="cb-dresscode"
            className="relative overflow-hidden px-7 py-20 text-center"
            style={{ backgroundColor: TRAVERTINE }}
          >
            <PaperGrainOverlay paper />
            <div className="relative z-10 mx-auto max-w-[340px]">
              <div
                className="flex items-center justify-between gap-3 border-y py-3"
                style={{ borderColor: `${BRONZE}66` }}
              >
                <span className="flex-1 text-left font-cinzel text-[11px] uppercase tracking-[0.14em] text-[#1E1815]">
                  {groomFirst}
                </span>
                <PrinterMark className="h-8 w-auto" color={BRONZE_DEEP} />
                <span className="flex-1 text-right font-cinzel text-[11px] uppercase tracking-[0.14em] text-[#1E1815]">
                  {brideFirst}
                </span>
              </div>

              <p
                className="mt-10 font-mono text-[9px] uppercase tracking-[0.28em]"
                style={{ color: BRONZE_DEEP }}
              >
                Atelier Swatches
              </p>
              <h2 className="mt-2 font-serif text-[2rem] italic tracking-[-0.02em] text-[#1E1815]">
                {data.dressCodeTitle?.trim() || "Panduan Busana"}
              </h2>
              <p className="mt-4 text-[12.5px] leading-6 text-[#5D524A]">
                {data.dressCodeDescription?.trim() ||
                  "Kami merekomendasikan palet hangat dan netral bergaya minimalis Eropa. Sentuh setiap swatch untuk melihat padanan busana."}
              </p>

              <div
                className="mt-10 flex items-end justify-center gap-2.5"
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
                      onClick={() => setActiveDressIdx(idx)}
                      onMouseEnter={() => setActiveDressIdx(idx)}
                      animate={{ y: isActive ? -8 : 0 }}
                      transition={{ duration: 0.35, ease: EASE_PRESS }}
                      className="relative h-[108px] w-[54px] overflow-hidden rounded-t-full"
                      style={{
                        backgroundColor: swatch.hex,
                        boxShadow: isActive
                          ? `0 0 0 2px ${BRONZE}, 0 12px 20px rgba(24,19,17,0.18)`
                          : "0 4px 10px rgba(24,19,17,0.12)",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            "linear-gradient(115deg, rgba(255,255,255,0.22) 0%, transparent 38%, rgba(0,0,0,0.14) 100%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 3px)",
                        }}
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
                  transition={{ duration: 0.28, ease: EASE_PRESS }}
                  className="mt-8 border-t border-[#1E1815]/12 pt-6"
                >
                  <p className="font-cinzel text-xs uppercase tracking-[0.14em] text-[#1E1815]">
                    {activeDress.name}
                    <span
                      className="ml-2 font-mono text-[9px]"
                      style={{ color: BRONZE_DEEP }}
                    >
                      {activeDress.hex}
                    </span>
                  </p>
                  <p className="mt-2 text-[12px] leading-6 text-[#5D524A]">
                    {activeDress.note}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-left">
                    <div className="border-t border-[#1E1815]/12 pt-3">
                      <p
                        className="font-mono text-[8.5px] uppercase tracking-[0.24em]"
                        style={{ color: BRONZE_DEEP }}
                      >
                        Pria
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-5 text-[#5D524A]">
                        {activeDress.forHim ||
                          "Setelan formal bersih dengan potongan tailored."}
                      </p>
                    </div>
                    <div className="border-t border-[#1E1815]/12 pt-3">
                      <p
                        className="font-mono text-[8.5px] uppercase tracking-[0.24em]"
                        style={{ color: BRONZE_DEEP }}
                      >
                        Wanita
                      </p>
                      <p className="mt-1.5 text-[11.5px] leading-5 text-[#5D524A]">
                        {activeDress.forHer ||
                          "Gaun atau kebaya modern dengan siluet sederhana."}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* ---------- Scene 8 — RSVP (Ivory) ---------- */}
          <section
            id="cb-rsvp"
            className="relative overflow-hidden px-7 py-20"
            style={{ backgroundColor: IVORY }}
          >
            <PaperGrainOverlay paper />
            <div className="relative z-10 mx-auto max-w-[330px]">
              <div className="text-center">
                <p
                  className="font-mono text-[9px] uppercase tracking-[0.28em]"
                  style={{ color: BRONZE_DEEP }}
                >
                  RSVP &amp; Wishes
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic tracking-[-0.02em] text-[#1E1815]">
                  Konfirmasi Kehadiran
                </h2>
              </div>

              <form onSubmit={handleSubmitRsvp} className="mt-10 space-y-7">
                <div>
                  <label
                    htmlFor="cb-name"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em]"
                    style={{ color: BRONZE_DEEP }}
                  >
                    01 / Nama Lengkap
                  </label>
                  <input
                    id="cb-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-2 w-full border-b border-[#1E1815]/30 bg-transparent pb-2 text-[13px] text-[#1E1815] placeholder:text-[#5D524A]/60 focus:border-[#1E1815] focus:outline-none"
                  />
                </div>

                <div>
                  <span
                    className="block font-mono text-[9px] uppercase tracking-[0.24em]"
                    style={{ color: BRONZE_DEEP }}
                  >
                    02 / Status Kehadiran
                  </span>
                  <div className="mt-3 inline-flex rounded-full border border-[#1E1815]/25 p-0.5">
                    {(["Hadir", "Berhalangan"] as const).map((status) => {
                      const active = formAttendance === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFormAttendance(status)}
                          className={`rounded-full px-5 py-2 font-mono text-[9.5px] uppercase tracking-[0.2em] transition-colors ${
                            active
                              ? "bg-[#181311] text-[#F6F1E7]"
                              : "text-[#5D524A]"
                          }`}
                        >
                          {status}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cb-event"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em]"
                    style={{ color: BRONZE_DEEP }}
                  >
                    03 / Pilih Acara
                  </label>
                  <select
                    id="cb-event"
                    value={formEventChoice}
                    onChange={(e) => setFormEventChoice(e.target.value)}
                    className="mt-2 w-full border-b border-[#1E1815]/30 bg-transparent pb-2 text-[13px] text-[#1E1815] focus:border-[#1E1815] focus:outline-none"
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
                      htmlFor="cb-guests"
                      className="block font-mono text-[9px] uppercase tracking-[0.24em]"
                      style={{ color: BRONZE_DEEP }}
                    >
                      04 / Jumlah Tamu
                    </label>
                    <select
                      id="cb-guests"
                      value={formGuests}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-2 w-full border-b border-[#1E1815]/30 bg-transparent pb-2 text-[13px] text-[#1E1815] focus:border-[#1E1815] focus:outline-none"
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
                      htmlFor="cb-message"
                      className="font-mono text-[9px] uppercase tracking-[0.24em]"
                      style={{ color: BRONZE_DEEP }}
                    >
                      05 / Ucapan &amp; Doa
                    </label>
                    <span className="font-mono text-[9px] tabular-nums text-[#5D524A]/75">
                      {formMessage.length}/500
                    </span>
                  </div>
                  <textarea
                    id="cb-message"
                    rows={3}
                    maxLength={500}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Tuliskan doa dan ucapan hangat..."
                    className="mt-2 w-full resize-none border-b border-[#1E1815]/30 bg-transparent pb-2 text-[13px] leading-6 text-[#1E1815] placeholder:text-[#5D524A]/60 focus:border-[#1E1815] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#181311] py-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F6F1E7] transition-colors hover:bg-[#2B231E]"
                >
                  Kirim Konfirmasi
                </button>
              </form>

              {entries.length > 0 && (
                <div className="mt-14 max-h-[380px] divide-y divide-[#1E1815]/15 overflow-y-auto border-t border-[#1E1815]/15 pr-1">
                  {entries.map((entry) => (
                    <div key={entry.id} className="flex gap-3 py-5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-cinzel text-[11px] text-[#1E1815]"
                        style={{ borderColor: `${BRONZE}99` }}
                      >
                        {getInitials(entry.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="truncate font-serif text-base font-medium text-[#1E1815]">
                            {entry.name}
                          </p>
                          <span
                            className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em]"
                            style={{
                              borderColor:
                                entry.attendance === "Hadir"
                                  ? `${BRONZE}99`
                                  : "rgba(30,24,21,0.25)",
                              color:
                                entry.attendance === "Hadir"
                                  ? BRONZE_DEEP
                                  : "#5D524A",
                            }}
                          >
                            {entry.attendance}
                          </span>
                        </div>
                        <p className="mt-2 text-[12px] leading-6 text-[#5D524A]">
                          {entry.message}
                        </p>
                        <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#5D524A]/70">
                          {entry.createdAt}
                          {entry.attendance === "Hadir" && entry.guests > 0
                            ? ` · ${entry.guests} Tamu`
                            : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ---------- Scene 9 — Wedding Gift (Travertine) ---------- */}
          <section
            id="cb-gift"
            className="relative overflow-hidden px-7 py-20 text-center"
            style={{ backgroundColor: TRAVERTINE }}
          >
            <PaperGrainOverlay paper />
            <div className="relative z-10 mx-auto max-w-[330px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={CASA_BELLINI_ASSETS.waxEnvelope}
                alt="Sketsa amplop berpita dan segel lilin"
                className="mx-auto mb-5 h-20 w-auto select-none object-contain opacity-85 mix-blend-multiply"
              />
              <p
                className="font-mono text-[9px] uppercase tracking-[0.28em]"
                style={{ color: BRONZE_DEEP }}
              >
                Wedding Gift
              </p>
              <h2 className="mt-2 font-serif text-[2rem] italic leading-tight tracking-[-0.02em] text-[#1E1815]">
                Tanda Kasih &amp; Doa Restu
              </h2>
              <p className="mt-4 text-[12px] leading-6 text-[#5D524A]">
                Kehadiran Anda sudah menjadi hadiah paling berharga. Apabila
                berkenan mengirimkan tanda kasih, dapat disalurkan melalui
                rekening berikut.
              </p>

              <div className="mt-9 space-y-4 text-left">
                {giftAccounts.map((acc, idx) => {
                  const key = `acc-${idx}`;
                  const isCopied = copiedKey === key;
                  return (
                    <div
                      key={key}
                      className="relative border border-[#1E1815]/12 p-5"
                      style={{ backgroundColor: CARD }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p
                          className="font-mono text-[9.5px] uppercase tracking-[0.24em]"
                          style={{ color: BRONZE_DEEP }}
                        >
                          {acc.bankName}
                        </p>
                        <EngravedStar className="h-6 w-6 text-[#B8955E]/70" />
                      </div>
                      <p className="mt-3 font-serif text-[1.45rem] tabular-nums tracking-[0.02em] text-[#1E1815]">
                        {acc.accountNumber}
                      </p>
                      <div className="mt-3 flex items-end justify-between gap-3">
                        <p className="text-[11.5px] text-[#5D524A]">
                          a.n. {acc.accountHolder}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              acc.accountNumber,
                              key,
                              `No. Rekening ${acc.bankName}`
                            )
                          }
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1E1815]/25 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#1E1815] transition-colors hover:bg-[#1E1815]/5"
                        >
                          {isCopied ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{isCopied ? "✓ Tersalin" : "Salin"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {giftShipping && (
                  <div
                    className="border border-[#1E1815]/12 p-5"
                    style={{ backgroundColor: CARD }}
                  >
                    <p
                      className="font-mono text-[9.5px] uppercase tracking-[0.24em]"
                      style={{ color: BRONZE_DEEP }}
                    >
                      Alamat Pengiriman Kado
                    </p>
                    <p className="mt-2 font-serif text-base text-[#1E1815]">
                      {giftShipping.recipientName}
                    </p>
                    {giftShipping.phone && (
                      <p className="font-mono text-[10px] text-[#5D524A]">
                        {giftShipping.phone}
                      </p>
                    )}
                    <p className="mt-1 text-[12px] leading-6 text-[#5D524A]">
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
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#1E1815]/25 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-[#1E1815]"
                    >
                      {copiedKey === "shipping" ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>
                        {copiedKey === "shipping" ? "✓ Tersalin" : "Salin Alamat"}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {giftConfirmWaUrl && (
                <div className="mt-8">
                  <a
                    href={giftConfirmWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#1E1815]/30 px-5 py-2.5 font-mono text-[9px] uppercase tracking-[0.24em] text-[#1E1815] transition-colors hover:bg-[#1E1815]/5"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* ---------- Scene 10 — Closing (Espresso) ---------- */}
          <section
            id="cb-closing"
            className="relative overflow-hidden px-7 pb-24 pt-24 text-center text-[#F6F1E7]"
            style={{ backgroundColor: INK }}
          >
            <PaperGrainOverlay glow />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-5 border"
              style={{ borderColor: `${BRONZE}40` }}
            >
              <CornerNotches bg={INK} />
            </div>
            <div className="relative z-10 mx-auto max-w-[310px]">
              <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={CASA_BELLINI_ASSETS.oliveCrest}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none h-full w-full select-none object-contain opacity-85 brightness-125"
                />
                <span
                  className="absolute inset-0 flex items-center justify-center font-cinzel text-base uppercase tracking-[0.14em]"
                  style={{ color: "#E5C790" }}
                >
                  {monogram}
                </span>
              </div>
              <p className="mt-8 text-[12.5px] leading-7 text-[#C5B9AB]">
                {data.closingQuote?.trim() ||
                  CASA_BELLINI_DEMO_DEFAULTS.closingQuote}
              </p>
              <p
                className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em]"
                style={{ color: BRONZE }}
              >
                {data.closingQuoteSource?.trim() ||
                  CASA_BELLINI_DEMO_DEFAULTS.closingQuoteSource}
              </p>
              <h2 className="mt-3 font-serif text-4xl italic tracking-[-0.02em]">
                {coupleTitle}
              </h2>
              {hashtag && (
                <p className="mt-3 font-mono text-[9.5px] tracking-[0.18em] text-[#C5B9AB]/80">
                  #{hashtag.replace(/^#/, "")}
                </p>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-10 inline-flex items-center gap-2 border-b pb-1 font-mono text-[9px] uppercase tracking-[0.24em]"
                style={{ borderColor: `${BRONZE}a6`, color: BRONZE }}
              >
                <ArrowUp className="h-3 w-3 stroke-[1.5]" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={coupleTitle}
            theme={{
              bg: "#110D0B",
              text: "#F6F1E7",
              muted: "#C5B9AB",
              accent: BRONZE,
              border: "rgba(184, 149, 94, 0.25)",
              isDark: true,
            }}
          />
          <div aria-hidden="true" className="h-16" style={{ backgroundColor: "#110D0B" }} />
        </main>

        {/* ---------- Floating Controls (auto-hide near footer) ---------- */}
        {opened && (
          <div
            className={`fixed bottom-5 right-5 z-40 flex items-center gap-2 transition-all duration-500 ${
              nearBottom
                ? "pointer-events-none translate-y-3 opacity-0"
                : "opacity-100"
            }`}
          >
            <button
              type="button"
              onClick={() => setAutoScroll((p) => !p)}
              aria-label={autoScroll ? "Hentikan gulir otomatis" : "Gulir otomatis"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-[#181311]/85 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F6F1E7] shadow-lg backdrop-blur-md"
              style={{ borderColor: `${BRONZE}66` }}
            >
              {autoScroll ? (
                <Pause className="h-3 w-3" style={{ color: BRONZE }} />
              ) : (
                <Play className="h-3 w-3" style={{ color: BRONZE }} />
              )}
              <span>AUTO</span>
            </button>
            <button
              type="button"
              onClick={audio.toggle}
              aria-label={audio.playing ? "Matikan musik" : "Nyalakan musik"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-[#181311]/85 shadow-lg backdrop-blur-md"
              style={{ borderColor: `${BRONZE}66` }}
            >
              <AudioEqualizerBars playing={audio.playing} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border bg-[#181311]/85 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F6F1E7] shadow-lg backdrop-blur-md"
              style={{ borderColor: `${BRONZE}66` }}
            >
              <Menu className="h-3.5 w-3.5" style={{ color: BRONZE }} />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* ---------- Drawer ---------- */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="cb-menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#181311]/96 px-8 py-10 text-[#F6F1E7] backdrop-blur-md"
            >
              <div
                className="flex items-center justify-between border-b pb-5"
                style={{ borderColor: `${BRONZE}40` }}
              >
                <div>
                  <p
                    className="font-mono text-[9px] uppercase tracking-[0.26em]"
                    style={{ color: BRONZE }}
                  >
                    Casa Bellini
                  </p>
                  <p className="font-serif text-xl italic">{coupleTitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
                  style={{ borderColor: `${BRONZE}66` }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="my-auto flex flex-col gap-3">
                {NAV_ITEMS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="flex items-baseline gap-4 border-b border-[#F6F1E7]/10 pb-2 text-left transition-colors hover:text-[#B8955E]"
                  >
                    <span
                      className="font-mono text-[10px] tabular-nums"
                      style={{ color: BRONZE }}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl italic">{item.label}</span>
                  </button>
                ))}
              </nav>
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#C5B9AB]/70">
                {eventDateLabel}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              key="cb-toast"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border bg-[#181311]/95 px-5 py-2.5 font-mono text-[10px] text-[#F6F1E7] shadow-xl backdrop-blur-md"
              style={{ borderColor: `${BRONZE}80` }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
