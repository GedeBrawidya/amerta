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
  CalendarPlus,
  Check,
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
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  CASA_BELLINI_DEFAULT_GIFT_ACCOUNTS,
  CASA_BELLINI_DEFAULT_STORIES,
  CASA_BELLINI_DEMO_DEFAULTS,
  CASA_BELLINI_DRESS_CODE_COLORS,
  INITIAL_CASA_BELLINI_GUESTBOOK,
  type CasaBelliniDressCodeColor,
  type CasaBelliniGuestbookEntry,
} from "./casa-bellini-data";

const EASE_PRESS = [0.22, 1, 0.36, 1] as const;

const STAGGER_CONTAINER = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const FADE_UP_ITEM = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_PRESS },
  },
};

const NAV_ITEMS = [
  { id: "cb-hero", label: "Pembuka" },
  { id: "cb-quote", label: "Kutipan" },
  { id: "cb-couple", label: "Mempelai" },
  { id: "cb-story", label: "Kisah" },
  { id: "cb-countdown", label: "Waktu" },
  { id: "cb-events", label: "Acara" },
  { id: "cb-dresscode", label: "Busana" },
  { id: "cb-rsvp", label: "RSVP" },
  { id: "cb-gift", label: "Tanda Kasih" },
] as const;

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

/* Bespoke inline SVG European letterpress ornaments (zero external assets) */
function MilaneseArchSvg({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 260"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M22 252V112C22 61.2 61.4 20 110 20C158.6 20 198 61.2 198 112V252"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.6"
      />
      <path
        d="M34 252V116C34 72 68 36 110 36C152 36 186 72 186 116V252"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeOpacity="0.38"
        strokeDasharray="3 4"
      />
      <line
        x1="10"
        y1="252"
        x2="210"
        y2="252"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <circle cx="110" cy="20" r="2.5" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

function BotanicalSprigDivider({ dark = false }: { dark?: boolean }) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.85, ease: EASE_PRESS }}
      className={`mx-auto flex items-center justify-center gap-3 origin-center ${
        dark ? "text-[#B56B45]" : "text-[#8E4D2D]"
      }`}
    >
      <span className="h-px w-12 bg-current opacity-40" />
      <svg
        viewBox="0 0 36 16"
        fill="none"
        aria-hidden="true"
        className="h-4 w-9 opacity-80"
      >
        <path
          d="M2 8H34"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeOpacity="0.7"
        />
        <path
          d="M18 8C16 4 13 3 11 4C12.5 6.5 15 8 18 8Z"
          fill="currentColor"
          fillOpacity="0.65"
        />
        <path
          d="M18 8C20 4 23 3 25 4C23.5 6.5 21 8 18 8Z"
          fill="currentColor"
          fillOpacity="0.65"
        />
        <circle cx="18" cy="8" r="1.6" fill="currentColor" />
      </svg>
      <span className="h-px w-12 bg-current opacity-40" />
    </motion.div>
  );
}

function PostalStampSeal({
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
      ? "text-[9px] tracking-[0.14em]"
      : size === "lg"
      ? "text-2xl tracking-[0.16em]"
      : "text-lg tracking-[0.16em]";

  return (
    <div
      className={`relative mx-auto flex items-center justify-center rounded-full border ${dim} ${
        dark
          ? "border-[#B56B45]/60 text-[#F7F2EB]"
          : "border-[#8E4D2D]/50 text-[#1F1916]"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-1.5 rounded-full border border-dashed ${
          dark ? "border-[#B56B45]/40" : "border-[#8E4D2D]/35"
        }`}
      />
      <span className={`font-cinzel uppercase ${textSize}`}>{monogram}</span>
    </div>
  );
}

function ClockSunburstIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="32" cy="32" r="22" stroke="currentColor" strokeWidth="1" />
      <circle
        cx="32"
        cy="32"
        r="17"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeDasharray="2 3"
      />
      <line x1="32" y1="32" x2="32" y2="19" stroke="currentColor" strokeWidth="1.2" />
      <line x1="32" y1="32" x2="42" y2="36" stroke="currentColor" strokeWidth="1" />
      <circle cx="32" cy="32" r="2" fill="currentColor" />
      <path d="M28 8H36M32 6V10" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function EnvelopeSealSvg({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="8"
        y="12"
        width="80"
        height="46"
        rx="2"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M8 14L48 40L88 14"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.85"
      />
      <circle
        cx="48"
        cy="38"
        r="8"
        fill="#B56B45"
        stroke="#F7F2EB"
        strokeWidth="0.8"
      />
      <circle cx="48" cy="38" r="5" stroke="#F7F2EB" strokeWidth="0.5" strokeOpacity="0.7" />
    </svg>
  );
}

function AudioEqualizerBars({ playing }: { playing: boolean }) {
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          className="w-[1.5px] rounded-full bg-[#B56B45]"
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
      // Soft Rhodes/kalimba chime in F major 7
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

export function CasaBelliniTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [issueStep, setIssueStep] = useState(1);
  const [opened, setOpened] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeDressIdx, setActiveDressIdx] = useState(0);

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

  // Distinct Opening Animation: Letterpress Issue Stamp Counter (01 -> 04)
  useEffect(() => {
    if (prefersReduced) {
      queueMicrotask(() => setPreloaderDone(true));
      return;
    }
    let step = 1;
    const intervalId = window.setInterval(() => {
      step += 1;
      if (step <= 4) {
        setIssueStep(step);
      } else {
        window.clearInterval(intervalId);
      }
    }, 340);
    const doneId = window.setTimeout(() => setPreloaderDone(true), 1800);
    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(doneId);
    };
  }, [prefersReduced]);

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
  const archY = useTransform(heroProgress, [0, 1], [0, prefersReduced ? 0 : 28]);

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

  const eventYear = useMemo(() => {
    const d = new Date(targetDateIso);
    const y = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
    const s = String(y).padStart(4, "0");
    return { left: s.slice(0, 2), right: s.slice(2, 4) };
  }, [targetDateIso]);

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
        index: `Bab ${["I", "II", "III", "IV", "V", "VI"][idx] ?? idx + 1}`,
        year: s.year.trim(),
        title: s.title.trim(),
        epigraph: "",
        body: s.body.trim(),
      }));
    }
    return emptyBlank ? [] : [...CASA_BELLINI_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);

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
      CASA_BELLINI_DEMO_DEFAULTS.event2Time,
      CASA_BELLINI_DEMO_DEFAULTS.event2Venue,
      CASA_BELLINI_DEMO_DEFAULTS.event2Address
    );
    return {
      title:
        data.resepsiTitle?.trim() || CASA_BELLINI_DEMO_DEFAULTS.event2Title,
      date: data.event2Date?.trim() || parsed.date,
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
      }));
    }
    return [...CASA_BELLINI_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);

  const activeDress =
    dressColors[activeDressIdx] ??
    dressColors[0] ??
    CASA_BELLINI_DRESS_CODE_COLORS[0];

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

  const storageKey = `casa-bellini-rsvp-${coupleTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  const [entries, setEntries] = useState<CasaBelliniGuestbookEntry[]>(
    emptyBlank ? [] : [...INITIAL_CASA_BELLINI_GUESTBOOK]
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
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CasaBelliniGuestbookEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          queueMicrotask(() => setEntries(parsed));
        }
      }
    } catch {
      // Ignore
    }
  }, [storageKey]);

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
    const nextEntry: CasaBelliniGuestbookEntry = {
      id: `cb-${Date.now()}`,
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
    const highlight = CASA_BELLINI_DEMO_DEFAULTS.quoteHighlight;
    if (!quoteText.includes(highlight)) return quoteText;
    const [before, after] = quoteText.split(highlight);
    return (
      <>
        {before}
        <span className="font-semibold text-[#1F1916]">{highlight}</span>
        {after}
      </>
    );
  };

  const mapsHref = data.mapsUrl?.trim() || "https://maps.google.com";
  const hashtag =
    data.closingHashtag?.trim() ||
    (emptyBlank ? "" : CASA_BELLINI_DEMO_DEFAULTS.hashtag);

  return (
    <div className="min-h-screen w-full bg-[#1F1916] text-[#1F1916] font-dm-sans lg:flex lg:h-screen lg:overflow-hidden">
      {/* Desktop Left Editorial Poster Panel */}
      <aside className="relative hidden lg:flex lg:flex-1 lg:flex-col lg:items-center lg:justify-center overflow-hidden bg-[#1F1916] text-[#F7F2EB]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(#F7F2EB 0.6px, transparent 0.6px)",
            backgroundSize: "14px 14px",
          }}
        />
        <MilaneseArchSvg className="pointer-events-none absolute bottom-0 h-[72vh] w-auto text-[#B56B45]/45" />
        <div className="relative z-10 max-w-lg px-12 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#B56B45]">
            Casa Bellini · Print Zine Edition
          </p>
          <div className="my-8">
            <PostalStampSeal monogram={monogram} dark size="lg" />
          </div>
          <h2 className="font-serif text-5xl italic tracking-[-0.01em] text-[#F7F2EB] xl:text-6xl">
            {coupleTitle}
          </h2>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#CFC5BA]">
            {eventDateLabel}
          </p>
          <p className="mt-2 font-serif text-base italic text-[#B56B45]">
            {eventLocationLabel}
          </p>
        </div>
        <div className="pointer-events-none absolute inset-7 border border-[#B56B45]/25" />
      </aside>

      {/* Right Scrollable Column */}
      <div
        ref={scrollContainerRef}
        className={`relative w-full bg-[#F6F1EA] lg:h-screen lg:w-[440px] lg:shrink-0 lg:border-l lg:border-[#B56B45]/25 ${
          opened ? "lg:overflow-y-auto" : "lg:overflow-hidden"
        }`}
      >
        {opened && (
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: "top" }}
            className="pointer-events-none fixed right-0 top-0 z-40 h-full w-[2px] bg-[#B56B45]"
          />
        )}

        {/* Scene 0 — Distinct Opening: Letterpress Stamp & Kinetic Typographic Reveal */}
        <AnimatePresence>
          {!opened && (
            <motion.div
              key="cb-cover"
              initial={{ opacity: 1 }}
              exit={{
                opacity: 0,
                y: prefersReduced ? 0 : -28,
                transition: { duration: 0.72, ease: EASE_PRESS },
              }}
              className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#1F1916] text-[#F7F2EB] lg:absolute"
            >
              <AnimatePresence>
                {!preloaderDone && (
                  <motion.div
                    key="cb-preloader"
                    initial={{ opacity: 1 }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.5, ease: EASE_PRESS },
                    }}
                    className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#F6F1EA] px-8 text-center text-[#1F1916]"
                  >
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.85, ease: EASE_PRESS }}
                      className="h-px w-48 origin-center bg-[#B56B45]/60"
                    />
                    <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.3em] text-[#8E4D2D]">
                      Issue 0{issueStep} · Press Edition
                    </p>
                    <div className="my-7">
                      <PostalStampSeal monogram={monogram} dark={false} size="lg" />
                    </div>
                    <p className="font-serif text-xl italic text-[#5A4E47]">
                      An Editorial Invitation
                    </p>
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: 0.85,
                        delay: 0.15,
                        ease: EASE_PRESS,
                      }}
                      className="mt-6 h-px w-48 origin-center bg-[#B56B45]/60"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <MilaneseArchSvg className="pointer-events-none absolute bottom-0 h-[56vh] w-auto text-[#B56B45]/35" />

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{
                  opacity: preloaderDone ? 1 : 0,
                  y: preloaderDone ? 0 : 14,
                }}
                transition={{ duration: 0.75, ease: EASE_PRESS }}
                className="relative z-10 flex h-full w-full flex-col items-center justify-between px-8 py-14 text-center"
              >
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-[#B56B45]">
                    Printed with Love
                  </p>
                  <div className="mt-5">
                    <PostalStampSeal monogram={monogram} dark size="md" />
                  </div>
                </div>

                <div>
                  <h1 className="font-serif text-[2.75rem] italic leading-[1.06] text-[#F7F2EB]">
                    {coupleTitle}
                  </h1>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-[#CFC5BA]">
                    {eventDateLabel}
                  </p>
                </div>

                <div className="w-full max-w-[290px]">
                  <div className="border-y border-[#B56B45]/40 py-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#B56B45]">
                      Kepada Yth.
                    </p>
                    <p className="mt-1.5 font-serif text-lg text-[#F7F2EB]">
                      {guestLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenInvitation}
                    className="mt-6 inline-flex items-center justify-center gap-2.5 rounded-full border border-[#B56B45]/75 bg-[#F7F2EB] px-7 py-3 font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-[#1F1916] transition-all hover:bg-[#EFE7DC]"
                  >
                    <span>Buka Undangan</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" />
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content (Text-First Editorial Zine — No Photos Needed) */}
        <main className="relative w-full">
          {/* Scene 1 — Hero */}
          <section
            id="cb-hero"
            ref={heroSectionRef}
            className="relative flex h-[100dvh] flex-col items-center justify-between overflow-hidden bg-[#1F1916] px-7 py-14 text-center text-[#F7F2EB]"
          >
            <motion.div
              style={{ y: archY }}
              className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center"
            >
              <MilaneseArchSvg className="h-[58vh] w-auto text-[#B56B45]/40" />
            </motion.div>

            <p className="relative z-10 font-mono text-[9px] uppercase tracking-[0.3em] text-[#B56B45]">
              Casa Bellini · Issue 01
            </p>

            <div className="relative z-10">
              <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#CFC5BA]">
                The Wedding Of
              </p>
              <h1 className="mt-3 font-serif text-[3.1rem] italic leading-[1.04] text-[#F7F2EB]">
                {coupleTitle}
              </h1>
              <div className="mx-auto my-5 h-px w-12 bg-[#B56B45]/75" />
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F7F2EB]/90">
                {eventDateLabel}
              </p>
              <p className="mt-2 font-serif text-base italic text-[#CFC5BA]">
                {eventLocationLabel}
              </p>
            </div>

            <div className="relative z-10 flex flex-col items-center gap-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.28em] text-[#CFC5BA]/80">
                Scroll
              </span>
              <motion.span
                className="h-10 w-px bg-[#B56B45]/80 origin-top"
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
              id="cb-quote"
              className="bg-[#F6F1EA] px-7 py-20 text-center text-[#1F1916]"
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
                  className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E4D2D]"
                >
                  Prologue
                </motion.p>
                <motion.blockquote
                  variants={FADE_UP_ITEM}
                  className="mt-6 font-serif text-[19px] leading-[1.7] text-[#5A4E47]"
                >
                  “{renderQuoteWithHighlight()}”
                </motion.blockquote>
                {quoteSource && (
                  <motion.p
                    variants={FADE_UP_ITEM}
                    className="mt-6 font-serif text-sm italic text-[#8E4D2D]"
                  >
                    — {quoteSource}
                  </motion.p>
                )}
                <div className="mt-10">
                  <BotanicalSprigDivider />
                </div>
              </motion.div>
            </section>
          )}

          {/* Scene 3 — Couple & Families */}
          <section
            id="cb-couple"
            className="bg-[#1F1916] px-7 py-20 text-center text-[#F7F2EB]"
          >
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="space-y-12"
            >
              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B56B45]">
                  The Groom
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em] text-[#F7F2EB]">
                  {groomName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#CFC5BA]">
                  {groomParents}
                </p>
                {data.groomInstagram?.trim() && (
                  <a
                    href={data.groomInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#B56B45]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B56B45]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>

              <motion.div variants={FADE_UP_ITEM}>
                <PostalStampSeal monogram={monogram} dark size="lg" />
              </motion.div>

              <motion.div variants={FADE_UP_ITEM} className="space-y-3">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B56B45]">
                  The Bride
                </p>
                <h2 className="font-cinzel text-2xl tracking-[0.06em] text-[#F7F2EB]">
                  {brideName}
                </h2>
                <p className="mx-auto max-w-[290px] text-[12px] leading-6 text-[#CFC5BA]">
                  {brideParents}
                </p>
                {data.brideInstagram?.trim() && (
                  <a
                    href={data.brideInstagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block border-b border-[#B56B45]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B56B45]"
                  >
                    Instagram
                  </a>
                )}
              </motion.div>
            </motion.div>
          </section>

          {/* Scene 4 — Love Story Essay */}
          {loveStories.length > 0 && (
            <section
              id="cb-story"
              className="bg-[#F6F1EA] px-7 py-20 text-[#1F1916]"
            >
              <div className="mb-12 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E4D2D]">
                  Our Chapters
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic leading-[1.18] text-[#5A4E47]">
                  Empat bab perjalanan bersama
                </h2>
              </div>

              <div className="space-y-12">
                {loveStories.map((chapter, idx) => (
                  <motion.article
                    key={`${chapter.title}-${idx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.72, ease: EASE_PRESS }}
                    className={
                      idx > 0 ? "border-t border-[#B56B45]/30 pt-10" : ""
                    }
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E4D2D]">
                        {chapter.index}
                      </span>
                      {chapter.year && (
                        <span className="font-mono text-[9px] tabular-nums tracking-[0.22em] text-[#8E4D2D]">
                          {chapter.year}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-2xl italic text-[#1F1916]">
                      {chapter.title}
                    </h3>
                    {chapter.epigraph && (
                      <p className="mt-2 font-serif text-sm italic text-[#8E4D2D]">
                        {chapter.epigraph}
                      </p>
                    )}
                    <p className="mt-3 text-[12.5px] leading-7 text-[#5A4E47]">
                      {chapter.body}
                    </p>
                  </motion.article>
                ))}
              </div>
            </section>
          )}

          {/* Scene 5 — Boxless Countdown */}
          <section
            id="cb-countdown"
            className="bg-[#1F1916] px-7 py-24 text-center text-[#F7F2EB]"
          >
            <div className="mx-auto max-w-[340px]">
              <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#B56B45]">
                Save The Date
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
                        className="h-7 w-px bg-[#B56B45]/40"
                      />
                    )}
                    <div className="flex flex-col items-center">
                      <span className="font-serif text-4xl font-normal tabular-nums leading-none text-[#F7F2EB]">
                        {String(unit.value).padStart(2, "0")}
                      </span>
                      <span className="mt-2 font-mono text-[8px] uppercase tracking-[0.24em] text-[#CFC5BA]">
                        {unit.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-9 text-[12px] leading-6 text-[#CFC5BA]">
                Kami menanti kehadiran Anda untuk merayakan hari penuh kehangatan
                dan doa restu ini.
              </p>

              <div className="mt-6">
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-b border-[#B56B45]/70 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#B56B45]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>(Simpan Tanggal)</span>
                </a>
              </div>
            </div>
          </section>

          {/* Scene 6 — Events & Maps */}
          <section
            id="cb-events"
            className="bg-[#F6F1EA] px-7 py-20 text-center text-[#1F1916]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="flex items-center justify-center gap-6 text-[#8E4D2D]">
                <span className="font-serif text-lg tabular-nums">
                  ({eventYear.left})
                </span>
                <ClockSunburstIcon className="h-16 w-16" />
                <span className="font-serif text-lg tabular-nums">
                  ({eventYear.right})
                </span>
              </div>

              <h2 className="mt-7 font-serif text-[2rem] italic text-[#1F1916]">
                Rangkaian Acara
              </h2>
              <p className="mt-2 font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#8E4D2D]">
                {eventDateLabel}
              </p>

              {showEvent1 && (
                <div className="mt-12 space-y-2">
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E4D2D]">
                    01 / Sesi Pertama
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event1.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#5A4E47]">
                    {event1.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event1.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#5A4E47]">
                    {event1.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1F1916]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </div>
              )}

              {showEvent1 && showEvent2 && (
                <div className="my-10">
                  <BotanicalSprigDivider />
                </div>
              )}

              {showEvent2 && (
                <div className={showEvent1 ? "space-y-2" : "mt-12 space-y-2"}>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#8E4D2D]">
                    {showEvent1 ? "02 / Sesi Kedua" : "01 / Acara Utama"}
                  </p>
                  <h3 className="font-cinzel text-lg tracking-[0.05em]">
                    {event2.title}
                  </h3>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-[#5A4E47]">
                    {event2.time}
                  </p>
                  <p className="pt-1 font-serif text-base italic">
                    {event2.venue}
                  </p>
                  <p className="mx-auto max-w-[260px] text-[12px] leading-6 text-[#5A4E47]">
                    {event2.address}
                  </p>
                  <div className="pt-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-b border-[#1F1916]/45 pb-0.5 font-mono text-[9px] uppercase tracking-[0.24em]"
                    >
                      <MapPin className="h-3 w-3 stroke-[1.5]" />
                      <span>Lihat Lokasi</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Scene 7 — Dress Code (Interactive Color Bullets) */}
          <section
            id="cb-dresscode"
            className="bg-[#EFE7DC] px-7 py-20 text-center text-[#1F1916]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="flex items-center justify-between gap-3 border-y border-[#B56B45]/45 py-3">
                <span className="flex-1 text-left font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {groomFirst}
                </span>
                <PostalStampSeal monogram={monogram} dark={false} size="sm" />
                <span className="flex-1 text-right font-cinzel text-[11px] uppercase tracking-[0.14em]">
                  {brideFirst}
                </span>
              </div>

              <p className="mt-10 font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E4D2D]">
                Attire Guide
              </p>
              <h2 className="mt-2 font-serif text-[2rem] italic">
                {data.dressCodeTitle?.trim() || "Panduan Busana"}
              </h2>
              <p className="mt-4 text-[12.5px] leading-6 text-[#5A4E47]">
                {data.dressCodeDescription?.trim() ||
                  "Kami merekomendasikan palet warna hangat dan netral bergaya minimalis Eropa untuk menemani suasana perayaan."}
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
                          ? "border-[#8E4D2D] scale-110"
                          : "border-transparent hover:border-[#B56B45]/50"
                      }`}
                    >
                      <span
                        className="h-8 w-8 rounded-full border border-[#1F1916]/15 shadow-inner"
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
                  transition={{ duration: 0.25, ease: EASE_PRESS }}
                  className="mt-7 border-t border-[#1F1916]/12 pt-5"
                >
                  <p className="font-cinzel text-xs uppercase tracking-[0.14em]">
                    {activeDress.name}
                    <span className="ml-2 font-mono text-[9px] text-[#8E4D2D]">
                      {activeDress.hex}
                    </span>
                  </p>
                  <p className="mt-2 text-[12px] leading-6 text-[#5A4E47]">
                    {activeDress.note}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* Scene 8 — RSVP & Wishes */}
          <section
            id="cb-rsvp"
            className="bg-[#F6F1EA] px-7 py-20 text-[#1F1916]"
          >
            <div className="mx-auto max-w-[330px]">
              <div className="text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#8E4D2D]">
                  RSVP &amp; Wishes
                </p>
                <h2 className="mt-2 font-serif text-[2rem] italic">
                  Konfirmasi Kehadiran
                </h2>
              </div>

              <form onSubmit={handleSubmitRsvp} className="mt-10 space-y-7">
                <div>
                  <label
                    htmlFor="cb-name"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E4D2D]"
                  >
                    01 / Nama Lengkap
                  </label>
                  <input
                    id="cb-name"
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="mt-2 w-full border-b border-[#1F1916]/30 bg-transparent pb-2 text-[13px] placeholder:text-[#5A4E47]/60 focus:border-[#1F1916] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E4D2D]">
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
                              active ? "border-[#1F1916]" : "border-[#1F1916]/35"
                            }`}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full bg-[#1F1916]" />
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
                    htmlFor="cb-event"
                    className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E4D2D]"
                  >
                    03 / Pilih Acara
                  </label>
                  <select
                    id="cb-event"
                    value={formEventChoice}
                    onChange={(e) => setFormEventChoice(e.target.value)}
                    className="mt-2 w-full border-b border-[#1F1916]/30 bg-transparent pb-2 text-[13px] focus:border-[#1F1916] focus:outline-none"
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
                      className="block font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E4D2D]"
                    >
                      04 / Jumlah Tamu
                    </label>
                    <select
                      id="cb-guests"
                      value={formGuests}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-2 w-full border-b border-[#1F1916]/30 bg-transparent pb-2 text-[13px] focus:border-[#1F1916] focus:outline-none"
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
                      className="font-mono text-[9px] uppercase tracking-[0.24em] text-[#8E4D2D]"
                    >
                      05 / Ucapan &amp; Doa
                    </label>
                    <span className="font-mono text-[9px] tabular-nums text-[#5A4E47]/75">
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
                    className="mt-2 w-full resize-none border-b border-[#1F1916]/30 bg-transparent pb-2 text-[13px] leading-6 placeholder:text-[#5A4E47]/60 focus:border-[#1F1916] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#1F1916] py-3.5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F7F2EB] transition-colors hover:bg-[#2B231E]"
                >
                  Kirim Konfirmasi
                </button>
              </form>

              {entries.length > 0 && (
                <div className="mt-14 divide-y divide-[#1F1916]/15 border-t border-[#1F1916]/15">
                  {entries.map((entry) => (
                    <div key={entry.id} className="py-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-serif text-base font-medium">
                          {entry.name}
                        </p>
                        <span className="shrink-0 font-mono text-[8.5px] uppercase tracking-[0.2em] text-[#8E4D2D]">
                          {entry.attendance}
                        </span>
                      </div>
                      <p className="mt-2 text-[12px] leading-6 text-[#5A4E47]">
                        {entry.message}
                      </p>
                      <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#5A4E47]/70">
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
            id="cb-gift"
            className="bg-[#1F1916] px-7 py-20 text-center text-[#F7F2EB]"
          >
            <div className="mx-auto max-w-[330px]">
              <EnvelopeSealSvg className="mx-auto h-16 w-24 text-[#F7F2EB]/85" />
              <h2 className="mt-6 font-serif text-[2rem] italic leading-tight">
                Tanda Kasih &amp; Doa Restu
              </h2>
              <p className="mt-4 text-[12px] leading-6 text-[#CFC5BA]">
                Kehadiran Anda sudah menjadi hadiah paling berharga. Apabila
                ingin mengirimkan tanda kasih, dapat disalurkan melalui rekening
                berikut.
              </p>

              {giftAccounts.length > 0 && (
                <div className="mt-10 border-t border-[#F7F2EB]/15 text-left">
                  {giftAccounts.map((acc, idx) => {
                    const key = `acc-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-4 border-b border-[#F7F2EB]/15 py-5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#B56B45]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1 font-serif text-xl tabular-nums">
                            {acc.accountNumber}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#CFC5BA]">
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
                          className="inline-flex shrink-0 items-center gap-1.5 border-b border-[#B56B45]/65 pb-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#B56B45]"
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
                <div className="border-b border-[#F7F2EB]/15 py-5 text-left">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#B56B45]">
                    Alamat Pengiriman Kado
                  </p>
                  <p className="mt-1.5 font-serif text-base">
                    {giftShipping.recipientName}
                  </p>
                  {giftShipping.phone && (
                    <p className="font-mono text-[10px] text-[#CFC5BA]">
                      {giftShipping.phone}
                    </p>
                  )}
                  <p className="mt-1 text-[12px] leading-6 text-[#CFC5BA]">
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
                    className="inline-flex items-center gap-2 border-b border-[#F7F2EB]/45 pb-1 font-mono text-[9px] uppercase tracking-[0.24em]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.5]" />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Scene 10 — Closing */}
          <section className="relative overflow-hidden bg-[#2B231E] px-7 py-24 text-center text-[#F7F2EB]">
            <MilaneseArchSvg className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-64 w-auto text-[#B56B45]/25" />
            <div className="relative z-10 mx-auto max-w-[310px]">
              <PostalStampSeal monogram={monogram} dark size="md" />
              <p className="mt-8 text-[12.5px] leading-7 text-[#CFC5BA]">
                {data.closingQuote?.trim() ||
                  CASA_BELLINI_DEMO_DEFAULTS.closingQuote}
              </p>
              <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.26em] text-[#B56B45]">
                {data.closingQuoteSource?.trim() ||
                  CASA_BELLINI_DEMO_DEFAULTS.closingQuoteSource}
              </p>
              <h2 className="mt-3 font-serif text-4xl italic">{coupleTitle}</h2>
              {hashtag && (
                <p className="mt-3 font-mono text-[9.5px] tracking-[0.18em] text-[#CFC5BA]/80">
                  #{hashtag.replace(/^#/, "")}
                </p>
              )}
              <button
                type="button"
                onClick={scrollToTop}
                className="mt-10 inline-flex items-center gap-2 border-b border-[#B56B45]/65 pb-1 font-mono text-[9px] uppercase tracking-[0.24em] text-[#B56B45]"
              >
                <ArrowUp className="h-3 w-3 stroke-[1.5]" />
                <span>Kembali ke Atas</span>
              </button>
            </div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={coupleTitle}
            theme={{
              bg: "#171210",
              text: "#F7F2EB",
              muted: "#CFC5BA",
              accent: "#B56B45",
              border: "rgba(181, 107, 69, 0.25)",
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#B56B45]/45 bg-[#1F1916]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F7F2EB] shadow-lg backdrop-blur-md"
            >
              {autoScroll ? (
                <Pause className="h-3 w-3 text-[#B56B45]" />
              ) : (
                <Play className="h-3 w-3 text-[#B56B45]" />
              )}
              <span>AUTO</span>
            </button>
            <button
              type="button"
              onClick={audio.toggle}
              aria-label={audio.playing ? "Matikan musik" : "Nyalakan musik"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#B56B45]/45 bg-[#1F1916]/90 shadow-lg backdrop-blur-md"
            >
              <AudioEqualizerBars playing={audio.playing} />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#B56B45]/45 bg-[#1F1916]/90 px-3.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#F7F2EB] shadow-lg backdrop-blur-md"
            >
              <Menu className="h-3.5 w-3.5 text-[#B56B45]" />
              <span>Menu</span>
            </button>
          </div>
        )}

        {/* Drawer */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              key="cb-menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex flex-col justify-between bg-[#1F1916]/96 px-8 py-10 text-[#F7F2EB] backdrop-blur-md"
            >
              <div className="flex items-center justify-between border-b border-[#B56B45]/25 pb-5">
                <div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#B56B45]">
                    Casa Bellini
                  </p>
                  <p className="font-serif text-xl italic">{coupleTitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#B56B45]/40"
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
                    className="flex items-baseline gap-4 border-b border-[#F7F2EB]/10 pb-2 text-left hover:text-[#B56B45]"
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#B56B45]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="font-serif text-2xl italic">
                      {item.label}
                    </span>
                  </button>
                ))}
              </nav>
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#CFC5BA]/70">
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
              className="fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#B56B45]/50 bg-[#1F1916]/95 px-5 py-2.5 font-mono text-[10px] text-[#F7F2EB] shadow-xl backdrop-blur-md"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
