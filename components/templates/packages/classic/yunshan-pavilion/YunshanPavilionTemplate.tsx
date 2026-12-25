"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowUp,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  MapPin,
  Menu,
  MessageCircle,
  Pause,
  Play,
  Send,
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
  CHINESE_SKETCH_ASSETS,
  INITIAL_CHINESE_GUESTBOOK,
  chineseClassicData,
  type ChineseClassicGuestbookEntry,
} from "../shared/yunshan-data";

const EASE_INK = [0.22, 1, 0.36, 1] as const;

const STAGGER_CONTAINER = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

const FADE_UP_ITEM = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: EASE_INK },
  },
};

const NAV_ITEMS = [
  { id: "hero", label: "Pembuka" },
  { id: "couple", label: "Mempelai" },
  { id: "event", label: "Jadwal" },
  { id: "story", label: "Kisah" },
  { id: "gallery", label: "Galeri" },
  { id: "gift", label: "Angpao" },
  { id: "rsvp", label: "RSVP" },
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

function useGuzheng(audioUrl?: string) {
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

      const notes = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 440.0, 392.0];
      let step = 0;

      const pluck = () => {
        if (!playingRef.current || !ctxRef.current) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.7);
        step += 1;
      };

      pluck();
      timerRef.current = window.setInterval(pluck, 1350);
    } catch {
      // Ignore Web Audio blocks silently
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
        el.volume = 0.45;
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
    audioRef.current?.pause();
    stopSynth();
  }, [stopSynth]);

  const toggle = useCallback(() => {
    if (playingRef.current) pause();
    else play();
  }, [play, pause]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      audioRef.current?.pause();
      stopSynth();
    };
  }, [stopSynth]);

  return { playing, play, pause, toggle };
}

function formatInstagramLink(raw?: string): { href: string; label: string } | null {
  const val = raw?.trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) {
    try {
      const parsed = new URL(val);
      const handle = parsed.pathname.replace(/^\/+|\/+$/g, "").split("/")[0];
      return {
        href: val,
        label: handle ? `@${handle}` : "Instagram",
      };
    } catch {
      return { href: val, label: "Instagram" };
    }
  }
  const clean = val.replace(/^@/, "");
  return {
    href: `https://instagram.com/${clean}`,
    label: `@${clean}`,
  };
}

function useCountdown(targetIso: string) {
  const fallbackTargetRef = useRef<number | null>(null);
  const [remaining, setRemaining] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const parsed = new Date(targetIso).getTime();
    if (!Number.isNaN(parsed) && parsed > Date.now()) {
      fallbackTargetRef.current = parsed;
    } else if (fallbackTargetRef.current === null) {
      const d = new Date();
      d.setMonth(d.getMonth() + 6);
      fallbackTargetRef.current = d.getTime();
    }
    const target = fallbackTargetRef.current;

    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      setRemaining({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  return remaining;
}

function buildCalendarUrl(title: string, dateIso: string, location: string) {
  const start = new Date(dateIso);
  if (Number.isNaN(start.getTime())) return "#";
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(start)}/${fmt(end)}`,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function FlyingCranesFlock({
  reduced,
  subtle = false,
}: {
  reduced: boolean;
  subtle?: boolean;
}) {
  const baseOpacity = subtle ? 0.38 : 0.78;
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        initial={reduced ? undefined : { opacity: 0, x: -24, y: 12 }}
        animate={{ opacity: baseOpacity, x: 0, y: 0 }}
        transition={{ duration: 1.0, delay: 0.25, ease: EASE_INK }}
        className="absolute top-[18%] right-5"
      >
        <img
          src={CHINESE_SKETCH_ASSETS.flyingCranes}
          alt=""
          className={`w-24 object-contain sm:w-28 ${reduced ? "" : "cs-crane-glide"}`}
        />
      </motion.div>
    </div>
  );
}

function CornerFrames({ subtle = false }: { subtle?: boolean }) {
  const opacity = subtle ? "opacity-35" : "opacity-55";
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <img
        src={CHINESE_SKETCH_ASSETS.cornerFrame}
        alt=""
        className={`absolute top-2.5 left-2.5 h-10 w-10 object-contain sm:h-12 sm:w-12 ${opacity}`}
      />
      <img
        src={CHINESE_SKETCH_ASSETS.cornerFrame}
        alt=""
        className={`absolute top-2.5 right-2.5 h-10 w-10 -scale-x-100 object-contain sm:h-12 sm:w-12 ${opacity}`}
      />
      <img
        src={CHINESE_SKETCH_ASSETS.cornerFrame}
        alt=""
        className={`absolute bottom-2.5 left-2.5 h-10 w-10 -scale-y-100 object-contain sm:h-12 sm:w-12 ${opacity}`}
      />
      <img
        src={CHINESE_SKETCH_ASSETS.cornerFrame}
        alt=""
        className={`absolute right-2.5 bottom-2.5 h-10 w-10 -scale-x-100 -scale-y-100 object-contain sm:h-12 sm:w-12 ${opacity}`}
      />
    </div>
  );
}

function HangingLanterns({ reduced }: { reduced: boolean }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between border-t border-[#D4AF37]/40 px-4 sm:px-6"
      aria-hidden="true"
    >
      {[0, 1].map((idx) => (
        <motion.div
          key={idx}
          className="flex origin-top flex-col items-center"
          animate={
            reduced
              ? undefined
              : {
                  rotate: idx === 0 ? [-1.1, 1.1, -1.1] : [1.1, -1.1, 1.1],
                }
          }
          transition={{
            duration: 7.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <span className="h-3 w-[1.5px] bg-[#D4AF37]/65" />
          <img
            src={CHINESE_SKETCH_ASSETS.hangingLantern}
            alt=""
            className="h-16 w-auto object-contain opacity-90 sm:h-20"
          />
        </motion.div>
      ))}
    </div>
  );
}

function PlumDivider({
  reduced,
  className = "",
}: {
  reduced: boolean;
  className?: string;
}) {
  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, scaleX: 0 }}
      whileInView={reduced ? undefined : { opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.85, ease: EASE_INK }}
      className={`mx-auto flex w-full max-w-[240px] origin-center items-center justify-center ${className}`}
      aria-hidden="true"
    >
      <img
        src={CHINESE_SKETCH_ASSETS.dividerPlumKnot}
        alt=""
        className="h-7 w-full object-contain opacity-80"
      />
    </motion.div>
  );
}

function getInitial(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first.charAt(0).toUpperCase() || "囍";
}

export function YunshanPavilionTemplate({ data }: { data: InvitationData }) {
  const prefersReduced = Boolean(useReducedMotion());
  const base = chineseClassicData.invitation;

  const inv = useMemo(
    () => ({
      ...base,
      ...data,
      loveStories:
        data.loveStories && data.loveStories.length > 0
          ? data.loveStories
          : base.loveStories,
      dressCodeColors:
        data.dressCodeColors && data.dressCodeColors.length > 0
          ? data.dressCodeColors
          : base.dressCodeColors,
    }),
    [base, data]
  );

  // Strictly enforce Max 9 Photos (1 Cover + 1 Groom + 1 Bride + max 6 Gallery) & ZERO videos
  const coverPhoto = useMemo(
    () => sanitizePhotoUrl(inv.coverPhoto),
    [inv.coverPhoto]
  );
  const groomPhoto = useMemo(
    () => sanitizePhotoUrl(inv.groomPhoto),
    [inv.groomPhoto]
  );
  const bridePhoto = useMemo(
    () => sanitizePhotoUrl(inv.bridePhoto),
    [inv.bridePhoto]
  );
  const galleryPhotos = useMemo(() => {
    const uniquePool: string[] = [];
    const pushUnique = (raw?: string | null) => {
      const clean = sanitizePhotoUrl(raw);
      if (clean && !uniquePool.includes(clean)) uniquePool.push(clean);
    };
    if (Array.isArray(inv.galleryPhotos)) {
      for (const item of inv.galleryPhotos) pushUnique(item);
    }
    if (Array.isArray(inv.loveStories)) {
      for (const story of inv.loveStories) pushUnique(story.photo);
    }
    if (uniquePool.length < 6) {
      pushUnique(coverPhoto);
      pushUnique(groomPhoto);
      pushUnique(bridePhoto);
    }
    if (uniquePool.length === 0) return [];
    return Array.from({ length: 6 }, (_, i) => uniquePool[i % uniquePool.length]);
  }, [inv.galleryPhotos, inv.loveStories, coverPhoto, groomPhoto, bridePhoto]);

  const [opened, setOpened] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [stageSplit, setStageSplit] = useState(prefersReduced);
  const [activeEventTab, setActiveEventTab] = useState<"event1" | "event2">(
    "event1"
  );
  const [openBankIdx, setOpenBankIdx] = useState<number | null>(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const storageKey = useMemo(
    () =>
      `amerta_csp_guestbook_${(inv.coupleTitle || "kevin-mei")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`,
    [inv.coupleTitle]
  );

  const { entries: rawWishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoStorageKey: storageKey,
    demoFallbackEntries: data.emptyWhenBlank
      ? []
      : INITIAL_CHINESE_GUESTBOOK.map((g) => ({
          ...g,
          eventChoice: "",
        })),
  });
  const entries: ChineseClassicGuestbookEntry[] = useMemo(
    () =>
      rawWishEntries.map((w) => ({
        id: w.id,
        name: w.name,
        attendance:
          w.attendance === "Berhalangan" || w.attendance === "Tidak Dapat Hadir"
            ? "Berhalangan"
            : w.attendance === "Masih Ragu"
            ? "Masih Ragu"
            : "Hadir",
        guests: w.guests,
        message: w.message,
        createdAt: w.createdAt,
      })),
    [rawWishEntries]
  );
  const [formName, setFormName] = useState(
    inv.guestName && inv.guestName !== "Bapak/Ibu/Saudara/i"
      ? inv.guestName
      : ""
  );
  const [formAttendance, setFormAttendance] = useState<
    "Hadir" | "Masih Ragu" | "Berhalangan"
  >("Hadir");
  const [formGuests, setFormGuests] = useState(1);
  const [formMessage, setFormMessage] = useState("");

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const mountainsY = useTransform(heroProgress, [0, 1], [0, 32]);
  const cloudsX = useTransform(heroProgress, [0, 1], [-10, 14]);

  const guzheng = useGuzheng(inv.audioUrl);
  const countdown = useCountdown(inv.targetDateIso);
  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        inv,
        [...base.giftAccounts],
        inv.coupleTitle || "Mempelai"
      ),
    [base.giftAccounts, inv]
  );
  const giftShipping = useMemo(
    () => resolveGiftShipping(inv, base.giftShipping),
    [base.giftShipping, inv]
  );
  const guestNameDisplay = inv.guestName?.trim() || "Bapak/Ibu/Saudara/i";

  // Desktop intro curtain: starts full-screen, then splits into 2 wings revealing center column
  useEffect(() => {
    if (prefersReduced) {
      queueMicrotask(() => setStageSplit(true));
      return;
    }
    const id = window.setTimeout(() => {
      setStageSplit(true);
    }, 1650);
    return () => window.clearTimeout(id);
  }, [prefersReduced]);

  useEffect(() => {
    if (!opened || lightboxIdx !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [opened, lightboxIdx]);

  useEffect(() => {
    if (!autoScroll || !opened || lightboxIdx !== null) return;
    let rafId = 0;
    const step = () => {
      window.scrollBy({ top: 0.7, behavior: "instant" as ScrollBehavior });
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) {
        setAutoScroll(false);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoScroll, opened, lightboxIdx]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  const handleOpenInvitation = () => {
    if (exiting || opened) return;
    guzheng.play();
    if (prefersReduced) {
      setOpened(true);
      return;
    }
    setExiting(true);
    window.setTimeout(() => {
      setOpened(true);
      setExiting(false);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }, 1050);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} berhasil disalin.`);
    } catch {
      showToast("Gagal menyalin teks.");
    }
  };

  const handleSubmitWish = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanMessage = formMessage.trim();
    if (!cleanName || !cleanMessage) {
      showToast("Mohon lengkapi nama dan ucapan Anda.");
      return;
    }
    void submitWish({
      name: cleanName,
      attendance: formAttendance,
      guests: formAttendance === "Berhalangan" ? 0 : formGuests,
      message: cleanMessage,
    }).then((res) => {
      if (!res.ok && res.error) showToast(res.error);
    });
    setFormMessage("");
    showToast("Terima kasih — ucapan Anda telah tersimpan.");
  };

  const scrollToSection = (id: string) => {
    setMenuOpen(false);
    setAutoScroll(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const stepLightbox = (dir: -1 | 1) => {
    if (galleryPhotos.length === 0 || lightboxIdx === null) return;
    setLightboxIdx(
      (lightboxIdx + dir + galleryPhotos.length) % galleryPhotos.length
    );
  };

  const event1Calendar = buildCalendarUrl(
    `${inv.coupleTitle} — ${inv.akadTitle}`,
    inv.targetDateIso,
    `${inv.event1Venue}, ${inv.event1Address}`
  );
  const event2Calendar = buildCalendarUrl(
    `${inv.coupleTitle} — ${inv.resepsiTitle}`,
    inv.targetDateIso,
    `${inv.event2Venue}, ${inv.event2Address}`
  );

  const giftWaUrl = buildGiftConfirmWaUrl(
    inv.giftConfirmWaNumber,
    inv.coupleTitle,
    guestNameDisplay !== "Bapak/Ibu/Saudara/i" ? guestNameDisplay : undefined
  );

  const renderCover = () => (
    <motion.div
      key="cover-center"
      className="relative z-40 flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#141413] px-6 py-10 text-center"
      style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
        style={{
          backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(122,27,30,0.22),transparent_62%)]"
        aria-hidden="true"
      />

      {/* Layer 1: Shanshui Mountains with silky CSS breathing motion */}
      <motion.div
        initial={prefersReduced ? undefined : { opacity: 0, y: 26 }}
        animate={exiting ? { opacity: 0, y: 26 } : { opacity: 0.42, y: 0 }}
        transition={{
          duration: exiting ? 0.85 : 1.15,
          delay: exiting ? 0.12 : 0,
          ease: EASE_INK,
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] w-full"
        aria-hidden="true"
      >
        <img
          src={CHINESE_SKETCH_ASSETS.mountains}
          alt=""
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 38%, black 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 38%, black 100%)",
          }}
          className={`h-full w-full object-cover object-bottom ${
            prefersReduced || exiting ? "" : "cs-mountain-breathe"
          }`}
        />
      </motion.div>

      {/* Layer 2: Auspicious Clouds with silky CSS drift */}
      <div
        className="pointer-events-none absolute top-[14%] left-1/2 w-[132%] max-w-[620px] -translate-x-1/2"
        aria-hidden="true"
      >
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, x: -20 }}
          animate={exiting ? { opacity: 0, x: 70 } : { opacity: 0.45, x: 0 }}
          transition={{
            duration: exiting ? 0.8 : 0.95,
            delay: exiting ? 0 : 0.15,
            ease: EASE_INK,
          }}
        >
          <img
            src={CHINESE_SKETCH_ASSETS.clouds}
            alt=""
            className={`w-full object-contain ${
              prefersReduced || exiting ? "" : "cs-cloud-drift"
            }`}
          />
        </motion.div>
      </div>

      {/* Layer 3: Pavilion House grounded flush at bottom */}
      <motion.img
        src={CHINESE_SKETCH_ASSETS.pavilionHouse}
        alt=""
        initial={prefersReduced ? undefined : { opacity: 0, y: 28 }}
        animate={exiting ? { opacity: 0, y: 26 } : { opacity: 0.9, y: 0 }}
        transition={{
          duration: exiting ? 0.8 : 1.1,
          delay: exiting ? 0.08 : 0.25,
          ease: EASE_INK,
        }}
        className="pointer-events-none absolute -bottom-8 left-1/2 max-h-[42%] w-[118%] max-w-none -translate-x-1/2 object-contain object-bottom"
        aria-hidden="true"
      />

      {/* Layer 4: Flying Crane (silky CSS glide decoupled from entrance/exit) */}
      <motion.div
        initial={prefersReduced ? undefined : { opacity: 0, x: -30, y: 16 }}
        animate={
          exiting
            ? { opacity: 0, x: 90, y: -45 }
            : { opacity: 0.82, x: 0, y: 0 }
        }
        transition={{
          duration: exiting ? 0.85 : 1.1,
          delay: exiting ? 0 : 0.35,
          ease: EASE_INK,
        }}
        className="pointer-events-none absolute top-[16%] right-5"
        aria-hidden="true"
      >
        <img
          src={CHINESE_SKETCH_ASSETS.flyingCranes}
          alt=""
          className={`w-28 object-contain sm:w-32 ${
            prefersReduced || exiting ? "" : "cs-crane-glide"
          }`}
        />
      </motion.div>

      {/* Cover Typography */}
      <motion.div
        animate={exiting ? { opacity: 0, y: -14 } : { opacity: 1, y: 0 }}
        transition={{ duration: exiting ? 0.45 : 0.6, ease: EASE_INK }}
        className="relative z-10 flex w-full max-w-[330px] flex-col items-center pb-16"
      >
        <motion.img
          src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
          alt="Shuang Xi"
          initial={prefersReduced ? undefined : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4, ease: EASE_INK }}
          className="h-20 w-20 object-contain sm:h-24 sm:w-24"
        />

        <motion.p
          initial={prefersReduced ? undefined : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.51, ease: EASE_INK }}
          className="mt-4 font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]"
        >
          The Wedding Of
        </motion.p>

        <motion.h1
          initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.62, ease: EASE_INK }}
          className="mt-2 font-cinzel text-3xl font-semibold tracking-[0.06em] text-[#F5ECD7] sm:text-[2.15rem]"
        >
          {inv.coupleTitle}
        </motion.h1>

        <motion.p
          initial={prefersReduced ? undefined : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.73, ease: EASE_INK }}
          className="mt-1.5 font-serif text-lg italic text-[#C7B9A3]"
        >
          {inv.eventDateLabel}
        </motion.p>

        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.84, ease: EASE_INK }}
          className="mt-6 w-full rounded-xl border border-[#D4AF37]/30 bg-[#1A1515]/80 px-5 py-3.5 backdrop-blur-[2px]"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E6CA82]/80">
            Kepada Yth.
          </p>
          <p className="mt-1 text-sm font-medium text-[#F5ECD7]">
            {guestNameDisplay}
          </p>
        </motion.div>

        <motion.button
          type="button"
          onClick={handleOpenInvitation}
          initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.95, ease: EASE_INK }}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-[#7A1B1E] px-7 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-[#F5ECD7] transition-colors hover:bg-[#912226]"
        >
          <span>Buka Undangan</span>
        </motion.button>
      </motion.div>
    </motion.div>
  );

  return (
    <div
      className="relative min-h-screen w-full bg-[#100E0E] text-[#F5ECD7]"
      style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}
    >
      {/* Calm Desktop Background Wings (No house on sides!) */}
      <div
        className="pointer-events-none fixed inset-0 hidden overflow-hidden bg-[#100E0E] lg:block"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 bg-cover bg-center opacity-15"
          style={{
            backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(122,27,30,0.14),transparent_68%)]" />
        <CornerFrames subtle />
        <img
          src={CHINESE_SKETCH_ASSETS.clouds}
          alt=""
          className="absolute top-[18%] left-6 w-80 object-contain opacity-15"
        />
        <img
          src={CHINESE_SKETCH_ASSETS.clouds}
          alt=""
          className="absolute right-6 bottom-[18%] w-80 -scale-x-100 object-contain opacity-15"
        />
      </div>

      {/* Desktop Intro Split Curtain (Starts Full, Splits into 2 revealing Center) */}
      <AnimatePresence>
        {!stageSplit ? (
          <motion.div
            key="split-curtain-intro"
            onClick={() => setStageSplit(true)}
            className="fixed inset-0 z-[60] hidden cursor-pointer overflow-hidden lg:flex"
            aria-label="Buka tampilan undangan"
          >
            <motion.div
              initial={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 1.05, ease: EASE_INK }}
              className="relative h-full w-1/2 overflow-hidden border-r border-[#D4AF37]/25 bg-[#141413]"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                style={{
                  backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
                }}
              />
              <img
                src={CHINESE_SKETCH_ASSETS.cornerFrame}
                alt=""
                className="pointer-events-none absolute top-4 left-4 h-12 w-12 object-contain opacity-45"
              />
              <img
                src={CHINESE_SKETCH_ASSETS.cornerFrame}
                alt=""
                className="pointer-events-none absolute bottom-4 left-4 h-12 w-12 -scale-y-100 object-contain opacity-45"
              />
            </motion.div>

            <motion.div
              initial={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 1.05, ease: EASE_INK }}
              className="relative h-full w-1/2 overflow-hidden border-l border-[#D4AF37]/25 bg-[#141413]"
            >
              <div
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
                style={{
                  backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
                }}
              />
              <img
                src={CHINESE_SKETCH_ASSETS.cornerFrame}
                alt=""
                className="pointer-events-none absolute top-4 right-4 h-12 w-12 -scale-x-100 object-contain opacity-45"
              />
              <img
                src={CHINESE_SKETCH_ASSETS.cornerFrame}
                alt=""
                className="pointer-events-none absolute right-4 bottom-4 h-12 w-12 -scale-x-100 -scale-y-100 object-contain opacity-45"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.55, ease: EASE_INK }}
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
            >
              <img
                src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                alt="Shuang Xi"
                className="h-24 w-24 object-contain opacity-95"
              />
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.28em] text-[#E6CA82]">
                {chineseClassicData.chineseBlessing.pinyin}
              </p>
              <h2 className="mt-3 font-cinzel text-5xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                {inv.coupleTitle}
              </h2>
              <p className="mt-3 font-serif text-xl italic text-[#C7B9A3]">
                {inv.eventDateLabel}
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Center Scrollable Panel (440px centered on Desktop, Full on Mobile) */}
      <div className="relative mx-auto min-h-screen w-full overflow-x-clip bg-[#141413] lg:w-[440px] lg:border-x lg:border-[#D4AF37]/20 lg:shadow-[0_0_80px_rgba(0,0,0,0.65)]">
        {!opened ? (
          renderCover()
        ) : (
        <main className="relative w-full">
          {/* HERO — Slot 1 Cover Photo */}
          <section
            id="hero"
            ref={heroRef}
            className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#141413] px-6 pt-28 pb-44 text-center"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_26%,rgba(122,27,30,0.28),rgba(212,175,55,0.08)_38%,transparent_66%)] ${
                prefersReduced ? "" : "amerta-glow-pulse"
              }`}
              aria-hidden="true"
            />

            <HangingLanterns reduced={prefersReduced} />
            <FlyingCranesFlock reduced={prefersReduced} />

            <motion.img
              src={CHINESE_SKETCH_ASSETS.clouds}
              alt=""
              style={prefersReduced ? undefined : { x: cloudsX }}
              className={`pointer-events-none absolute top-[16%] -left-[6%] w-[112%] max-w-none object-contain opacity-35 ${
                prefersReduced ? "" : "cs-cloud-drift"
              }`}
              aria-hidden="true"
            />
            <motion.img
              src={CHINESE_SKETCH_ASSETS.mountains}
              alt=""
              style={
                prefersReduced
                  ? {
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, black 28%, black 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, black 28%, black 100%)",
                    }
                  : {
                      y: mountainsY,
                      maskImage:
                        "linear-gradient(to bottom, transparent 0%, black 28%, black 100%)",
                      WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0%, black 28%, black 100%)",
                    }
              }
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] w-full object-cover object-bottom opacity-38"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-48 bg-gradient-to-t from-[#141413]/92 via-[#141413]/45 to-transparent"
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.pavilionHouse}
              alt=""
              className="pointer-events-none absolute -bottom-8 left-1/2 z-[1] max-h-[34%] w-[114%] max-w-none -translate-x-1/2 object-contain object-bottom opacity-72"
              aria-hidden="true"
            />

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate={opened ? "visible" : "hidden"}
              className="relative z-10 flex w-full max-w-[340px] flex-col items-center"
            >
              {coverPhoto ? (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className="relative mb-6 w-full max-w-[244px]"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-2 rounded-t-full border border-[#D4AF37]/30 ${
                      prefersReduced ? "" : "amerta-glow-pulse"
                    }`}
                  />
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-full border border-[#D4AF37]/50 bg-[#1A1515] p-1.5 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.85)]">
                    <div className="h-full w-full overflow-hidden rounded-t-full">
                      <img
                        src={coverPhoto}
                        alt={inv.coupleTitle}
                        className={`h-full w-full rounded-t-full object-cover ${
                          prefersReduced ? "" : "amerta-ken-burns"
                        }`}
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.img
                  variants={FADE_UP_ITEM}
                  src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                  alt="Shuang Xi"
                  className={`mb-4 h-20 w-20 object-contain ${
                    prefersReduced ? "" : "amerta-breathe"
                  }`}
                />
              )}

              <motion.p
                variants={FADE_UP_ITEM}
                className="font-serif text-lg tracking-[0.22em] text-[#E6CA82]"
              >
                {chineseClassicData.chineseBlessing.hanzi}
              </motion.p>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-2 font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]"
              >
                Undangan Pernikahan
              </motion.p>
              <motion.h1
                variants={FADE_UP_ITEM}
                className="mt-2 font-cinzel text-4xl font-semibold tracking-[0.05em] text-[#F5ECD7]"
              >
                {inv.coupleTitle}
              </motion.h1>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-2 font-serif text-lg italic text-[#C7B9A3]"
              >
                {inv.eventDateLabel}
              </motion.p>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-4 whitespace-pre-line rounded-2xl border border-[#D4AF37]/20 bg-[#141413]/60 px-4 py-3 text-xs leading-relaxed text-[#E4D9C6] backdrop-blur-[2px]"
              >
                {inv.quote3Lines}
              </motion.p>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-2 font-serif text-xs italic text-[#E6CA82]/90"
              >
                {inv.quoteSource}
              </motion.p>
              <motion.button
                variants={FADE_UP_ITEM}
                type="button"
                onClick={() => scrollToSection("couple")}
                className="mt-6 inline-flex flex-col items-center gap-1.5 text-[#E6CA82]/85 transition-colors hover:text-[#F5ECD7]"
                aria-label="Gulir ke profil mempelai"
              >
                <span className="font-mono text-[9px] uppercase tracking-[0.28em]">
                  Gulir
                </span>
                <ChevronDown
                  className={`h-4 w-4 ${prefersReduced ? "" : "amerta-float-slow"}`}
                  aria-hidden="true"
                />
              </motion.button>
            </motion.div>
          </section>

          {/* COUPLE SECTION — Asymmetric Editorial, Slots 2 & 3 inside Moongate */}
          <section
            id="couple"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#100E0E] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_28%,rgba(122,27,30,0.22),transparent_55%),radial-gradient(circle_at_82%_72%,rgba(212,175,55,0.12),transparent_55%)]"
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.clouds}
              alt=""
              className={`pointer-events-none absolute top-14 -right-12 w-72 object-contain opacity-28 ${
                prefersReduced ? "" : "cs-cloud-drift"
              }`}
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.clouds}
              alt=""
              className={`pointer-events-none absolute bottom-24 -left-14 w-72 object-contain opacity-25 ${
                prefersReduced ? "-scale-x-100" : "cs-cloud-drift-rev"
              }`}
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.mountains}
              alt=""
              className={`pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-auto w-full object-contain object-bottom opacity-24 ${
                prefersReduced ? "" : "cs-mountain-breathe"
              }`}
              aria-hidden="true"
            />
            <FlyingCranesFlock reduced={prefersReduced} subtle />
            <CornerFrames subtle />

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="relative z-10 mx-auto max-w-[380px]"
            >
              <motion.div variants={FADE_UP_ITEM} className="text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]">
                  {chineseClassicData.chineseBlessing.pinyin}
                </p>
                <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                  Kedua Mempelai
                </h2>
                <p className="mt-3 text-xs leading-relaxed text-[#C7B9A3]">
                  {chineseClassicData.sangjitNote}
                </p>
              </motion.div>

              {/* Groom — Slot 2 */}
              <motion.div
                initial={prefersReduced ? undefined : { opacity: 0, x: -24 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.85, ease: EASE_INK }}
                className="group relative mt-10 flex flex-col items-start overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#1B1414]/88 to-[#120E0E]/92 p-6 text-left shadow-[0_18px_40px_-18px_rgba(0,0,0,0.75)] backdrop-blur-sm"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#D4AF37]/12"
                />
                <div className="relative flex h-44 w-44 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.2),transparent_70%)] ${
                      prefersReduced ? "" : "amerta-breathe"
                    }`}
                  />
                  {groomPhoto ? (
                    <div className="relative h-32 w-32 overflow-hidden rounded-full ring-1 ring-[#D4AF37]/45">
                      <img
                        src={groomPhoto}
                        alt={inv.groomName}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <span className="relative font-cinzel text-5xl font-medium text-[#E6CA82]/85">
                      {getInitial(inv.groomName)}
                    </span>
                  )}
                  <img
                    src={CHINESE_SKETCH_ASSETS.moongateFrame}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-95"
                    aria-hidden="true"
                  />
                </div>
                <p className="relative mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[#E6CA82]">
                  Mempelai Pria
                </p>
                <h3 className="relative mt-1 font-cinzel text-2xl font-semibold text-[#F5ECD7]">
                  {inv.groomName}
                </h3>
                <p className="relative mt-2 max-w-[290px] text-xs leading-relaxed text-[#C7B9A3]">
                  {inv.groomParents}
                </p>
                {(() => {
                  const ig = formatInstagramLink(inv.groomInstagram);
                  if (!ig) return null;
                  return (
                    <a
                      href={ig.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#1A1515]/85 px-3 py-1 text-[11px] font-medium text-[#E6CA82] transition-colors hover:border-[#D4AF37] hover:bg-[#291011]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      >
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                      <span>{ig.label}</span>
                    </a>
                  );
                })()}
              </motion.div>

              {/* Center Folding Fan Divider */}
              <div className="my-8 flex items-center justify-center gap-4">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]/35" />
                <div className="flex flex-col items-center gap-1">
                  <img
                    src={CHINESE_SKETCH_ASSETS.foldingFan}
                    alt=""
                    className={`h-11 w-11 object-contain opacity-90 ${
                      prefersReduced ? "" : "amerta-float-sway"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-serif text-xl italic text-[#E6CA82]">
                    &amp;
                  </span>
                </div>
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]/35" />
              </div>

              {/* Bride — Slot 3, mirrored moongate */}
              <motion.div
                initial={prefersReduced ? undefined : { opacity: 0, x: 24 }}
                whileInView={prefersReduced ? undefined : { opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.85, ease: EASE_INK }}
                className="group relative flex flex-col items-end overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-b from-[#1B1414]/88 to-[#120E0E]/92 p-6 text-right shadow-[0_18px_40px_-18px_rgba(0,0,0,0.75)] backdrop-blur-sm"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#D4AF37]/12"
                />
                <div className="relative flex h-44 w-44 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.2),transparent_70%)] ${
                      prefersReduced ? "" : "amerta-breathe"
                    }`}
                  />
                  {bridePhoto ? (
                    <div className="relative h-32 w-32 overflow-hidden rounded-full ring-1 ring-[#D4AF37]/45">
                      <img
                        src={bridePhoto}
                        alt={inv.brideName}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <span className="relative font-cinzel text-5xl font-medium text-[#E6CA82]/85">
                      {getInitial(inv.brideName)}
                    </span>
                  )}
                  <img
                    src={CHINESE_SKETCH_ASSETS.moongateFrame}
                    alt=""
                    className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-contain opacity-95"
                    aria-hidden="true"
                  />
                </div>
                <p className="relative mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[#E6CA82]">
                  Mempelai Wanita
                </p>
                <h3 className="relative mt-1 font-cinzel text-2xl font-semibold text-[#F5ECD7]">
                  {inv.brideName}
                </h3>
                <p className="relative mt-2 max-w-[290px] text-xs leading-relaxed text-[#C7B9A3]">
                  {inv.brideParents}
                </p>
                {(() => {
                  const ig = formatInstagramLink(inv.brideInstagram);
                  if (!ig) return null;
                  return (
                    <a
                      href={ig.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#1A1515]/85 px-3 py-1 text-[11px] font-medium text-[#E6CA82] transition-colors hover:border-[#D4AF37] hover:bg-[#291011]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      >
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                      <span>{ig.label}</span>
                    </a>
                  );
                })()}
              </motion.div>
            </motion.div>
          </section>

          {/* COUNTDOWN & EVENT SCHEDULE — Frameless Countdown, No Teapot */}
          <section
            id="event"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#141413] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(122,27,30,0.22),transparent_58%),radial-gradient(circle_at_50%_86%,rgba(212,175,55,0.09),transparent_60%)]"
              aria-hidden="true"
            />
            <CornerFrames subtle />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="relative z-10 mx-auto max-w-[380px] text-center"
            >
              <motion.p
                variants={FADE_UP_ITEM}
                className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]"
              >
                Save The Date
              </motion.p>
              <motion.h2
                variants={FADE_UP_ITEM}
                className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]"
              >
                Menuju Hari Bahagia
              </motion.h2>

              {/* Dark-Gold Lacquer Countdown Pills */}
              <motion.div
                variants={FADE_UP_ITEM}
                className="mt-8 grid grid-cols-4 gap-2.5"
              >
                {[
                  { label: "Hari", value: countdown.days },
                  { label: "Jam", value: countdown.hours },
                  { label: "Menit", value: countdown.minutes },
                  { label: "Detik", value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="relative flex flex-col items-center overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-gradient-to-b from-[#231919] to-[#141010] py-3.5 shadow-[0_12px_24px_-14px_rgba(0,0,0,0.8)]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-[#E6CA82]/60 to-transparent"
                    />
                    <span className="font-cinzel text-2xl font-semibold tabular-nums text-[#F5ECD7] sm:text-3xl">
                      {String(unit.value).padStart(2, "0")}
                    </span>
                    <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#E6CA82]/85">
                      {unit.label}
                    </span>
                  </div>
                ))}
              </motion.div>

              <PlumDivider reduced={prefersReduced} className="my-8" />

              <div className="relative inline-flex rounded-full border border-[#D4AF37]/35 bg-[#1A1515] p-1 shadow-inner">
                {(
                  [
                    { key: "event1", label: "Tea Pai & Pemberkatan" },
                    { key: "event2", label: "Jamuan Resepsi" },
                  ] as const
                ).map((tab) => {
                  const isActive = activeEventTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveEventTab(tab.key)}
                      className={`relative rounded-full px-4 py-2 text-[11px] font-medium transition-colors ${
                        isActive
                          ? "text-[#F5ECD7]"
                          : "text-[#C7B9A3] hover:text-[#F5ECD7]"
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="cspEventTab"
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 28,
                          }}
                          className="absolute inset-0 rounded-full border border-[#E6CA82]/35 bg-gradient-to-r from-[#7A1B1E] to-[#912226] shadow-sm"
                        />
                      ) : null}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeEventTab}
                  initial={prefersReduced ? undefined : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: EASE_INK }}
                  className="relative mt-6 overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-b from-[#1D1616] to-[#130F0F] px-6 py-7 text-left shadow-[0_20px_42px_-20px_rgba(0,0,0,0.85)]"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E6CA82]/10 to-transparent ${
                      prefersReduced ? "" : "amerta-shimmer-sweep"
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#D4AF37]/12"
                  />
                  {activeEventTab === "event1" ? (
                    <>
                      <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E6CA82]">
                        Rangkaian Acara I
                      </p>
                      <h3 className="mt-2 font-cinzel text-xl font-semibold text-[#F5ECD7]">
                        {inv.akadTitle}
                      </h3>
                      <p className="mt-3 font-serif text-lg italic text-[#E6CA82]">
                        {inv.event1Date}
                      </p>
                      <p className="mt-1 text-sm text-[#F5ECD7]">
                        {inv.event1Time}
                      </p>
                      <div className="mt-5 flex items-start gap-3 border-t border-[#D4AF37]/20 pt-4">
                        <img
                          src={CHINESE_SKETCH_ASSETS.mapsPin}
                          alt=""
                          className="mt-0.5 h-9 w-9 shrink-0 object-contain opacity-90"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#F5ECD7]">
                            {inv.event1Venue}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#C7B9A3]">
                            {inv.event1Address}
                          </p>
                        </div>
                      </div>
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <a
                          href={inv.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#7A1B1E] px-4 py-2.5 text-xs font-medium text-[#F5ECD7] transition-colors hover:bg-[#912226]"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Buka Google Maps</span>
                        </a>
                        <a
                          href={event1Calendar}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-transparent px-4 py-2.5 text-xs font-medium text-[#E6CA82] transition-colors hover:bg-[#291011]"
                        >
                          <CalendarPlus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Simpan Kalender</span>
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#E6CA82]">
                        Rangkaian Acara II
                      </p>
                      <h3 className="mt-2 font-cinzel text-xl font-semibold text-[#F5ECD7]">
                        {inv.resepsiTitle}
                      </h3>
                      <p className="mt-3 font-serif text-lg italic text-[#E6CA82]">
                        {inv.event2Date}
                      </p>
                      <p className="mt-1 text-sm text-[#F5ECD7]">
                        {inv.event2Time}
                      </p>
                      <div className="mt-5 flex items-start gap-3 border-t border-[#D4AF37]/20 pt-4">
                        <img
                          src={CHINESE_SKETCH_ASSETS.mapsPin}
                          alt=""
                          className="mt-0.5 h-9 w-9 shrink-0 object-contain opacity-90"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#F5ECD7]">
                            {inv.event2Venue}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#C7B9A3]">
                            {inv.event2Address}
                          </p>
                        </div>
                      </div>
                      <div className="mt-6 flex flex-wrap gap-2.5">
                        <a
                          href={inv.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#7A1B1E] px-4 py-2.5 text-xs font-medium text-[#F5ECD7] transition-colors hover:bg-[#912226]"
                        >
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Buka Google Maps</span>
                        </a>
                        <a
                          href={event2Calendar}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-transparent px-4 py-2.5 text-xs font-medium text-[#E6CA82] transition-colors hover:bg-[#291011]"
                        >
                          <CalendarPlus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Simpan Kalender</span>
                        </a>
                      </div>
                    </>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </section>

          {/* LOVE STORY — Asymmetric Imperial Keepsake Cards */}
          <section
            id="story"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#100E0E] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-18"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(212,175,55,0.11),transparent_52%),radial-gradient(circle_at_50%_80%,rgba(122,27,30,0.2),transparent_60%)] ${
                prefersReduced ? "" : "amerta-glow-pulse"
              }`}
              aria-hidden="true"
            />
            <CornerFrames subtle />
            <div className="relative z-10 mx-auto max-w-[390px]">
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                className="text-center"
              >
                <motion.p
                  variants={FADE_UP_ITEM}
                  className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]"
                >
                  Our Journey · 緣起
                </motion.p>
                <motion.h2
                  variants={FADE_UP_ITEM}
                  className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]"
                >
                  Kisah Kami
                </motion.h2>
                <motion.img
                  variants={FADE_UP_ITEM}
                  src={CHINESE_SKETCH_ASSETS.loveStoryBridge}
                  alt="Ilustrasi jembatan kisah cinta"
                  className={`mx-auto mt-5 w-full max-w-[300px] object-contain opacity-90 ${
                    prefersReduced ? "" : "amerta-float-slow"
                  }`}
                />
              </motion.div>

              <div className="mt-9 space-y-5">
                {inv.loveStories.slice(0, 4).map((story, idx) => {
                  const isEven = idx % 2 === 1;
                  const storyPhoto = story.photo?.trim()
                    ? sanitizePhotoUrl(story.photo)
                    : "";
                  return (
                    <motion.article
                      key={`${story.year}-${idx}`}
                      initial={
                        prefersReduced
                          ? undefined
                          : { opacity: 0, y: 20, scale: 0.97 }
                      }
                      whileInView={
                        prefersReduced
                          ? undefined
                          : { opacity: 1, y: 0, scale: 1 }
                      }
                      viewport={{ once: true, amount: 0.28 }}
                      transition={{
                        duration: 0.72,
                        delay: idx * 0.06,
                        ease: EASE_INK,
                      }}
                      className={`group relative overflow-hidden rounded-2xl border border-[#D4AF37]/32 bg-gradient-to-b from-[#1D1616]/95 to-[#130F0F]/95 p-5 shadow-[0_18px_36px_-20px_rgba(0,0,0,0.85)] transition-colors hover:border-[#E6CA82]/55 ${
                        isEven ? "ml-4" : "mr-4"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#E6CA82]/55 to-transparent"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-1.5 rounded-xl border border-[#D4AF37]/10"
                      />

                      {/* Non-overlapping Keepsake Header Bar */}
                      <div className="relative flex items-center gap-2.5 border-b border-[#D4AF37]/18 pb-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E6CA82]/45 bg-[#7A1B1E] font-mono text-[10px] font-semibold text-[#F5ECD7]">
                          0{idx + 1}
                        </span>
                        <span className="h-px flex-1 bg-gradient-to-r from-[#D4AF37]/40 to-transparent" />
                        <span className="rounded-full border border-[#D4AF37]/35 bg-[#291011] px-2.5 py-0.5 font-serif text-xs italic text-[#E6CA82]">
                          {story.year}
                        </span>
                      </div>

                      <div className="relative mt-3.5 flex items-start gap-3.5">
                        {storyPhoto ? (
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-[#1A1515]">
                            <img
                              src={storyPhoto}
                              alt={story.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        ) : (
                          <img
                            src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                            alt=""
                            aria-hidden="true"
                            className="mt-0.5 h-10 w-10 shrink-0 object-contain opacity-65"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-cinzel text-base font-semibold leading-snug text-[#F5ECD7]">
                            {story.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#D8CCB8]">
                            {story.body}
                          </p>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* GALLERY — Imperial Pavilion 12-Col Bento Collage (Slots 4–9, No Video) */}
          <section
            id="gallery"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#141413] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(212,175,55,0.09),transparent_55%)]"
              aria-hidden="true"
            />
            <div className="relative z-10 mx-auto max-w-[392px]">
              <motion.div
                variants={STAGGER_CONTAINER}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="text-center"
              >
                <motion.p
                  variants={FADE_UP_ITEM}
                  className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]"
                >
                  Captured Moments
                </motion.p>
                <motion.h2
                  variants={FADE_UP_ITEM}
                  className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]"
                >
                  Galeri Foto
                </motion.h2>
                <motion.p
                  variants={FADE_UP_ITEM}
                  className="mt-1.5 text-[11px] text-[#C7B9A3]"
                >
                  Ketuk foto untuk melihat dalam layar penuh
                </motion.p>
              </motion.div>

              {galleryPhotos.length > 0 ? (
                <div className="mt-8 grid grid-cols-12 gap-3">
                  {galleryPhotos.map((src, idx) => {
                    const slotClasses = [
                      "col-span-12 aspect-[16/10] rounded-t-[28px] rounded-b-2xl",
                      "col-span-7 aspect-[4/5] rounded-2xl",
                      "col-span-5 aspect-[3/4] self-end rounded-2xl",
                      "col-span-5 aspect-[3/4] rounded-2xl",
                      "col-span-7 aspect-[4/3] rounded-2xl",
                      "col-span-12 aspect-[21/10] rounded-2xl",
                    ];
                    const tileClass =
                      slotClasses[idx % slotClasses.length] ??
                      "col-span-6 aspect-[4/5] rounded-2xl";
                    return (
                      <motion.button
                        key={`gallery-slot-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        initial={
                          prefersReduced
                            ? undefined
                            : { opacity: 0, y: 18, scale: 0.97 }
                        }
                        whileInView={
                          prefersReduced
                            ? undefined
                            : { opacity: 1, y: 0, scale: 1 }
                        }
                        viewport={{ once: true, amount: 0.18 }}
                        transition={{
                          duration: 0.65,
                          delay: (idx % 6) * 0.06,
                          ease: EASE_INK,
                        }}
                        className={`group relative overflow-hidden border border-[#D4AF37]/38 bg-[#1A1515] p-1 shadow-[0_14px_30px_-18px_rgba(0,0,0,0.85)] transition-colors hover:border-[#E6CA82]/75 ${tileClass}`}
                      >
                        <div className="relative h-full w-full overflow-hidden rounded-[inherit]">
                          <img
                            src={src}
                            alt={`Galeri ${inv.coupleTitle} ${idx + 1}`}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#100E0E]/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                          <span className="pointer-events-none absolute bottom-2 left-2.5 rounded-full border border-[#D4AF37]/40 bg-[#100E0E]/75 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-[#E6CA82] opacity-0 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100">
                            0{idx + 1} · Momen
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <motion.div
                  initial={prefersReduced ? undefined : { opacity: 0, y: 14 }}
                  whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  className="mt-8 rounded-2xl border border-[#D4AF37]/25 bg-[#1A1515]/70 px-6 py-10 text-center"
                >
                  <img
                    src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                    alt=""
                    className={`mx-auto h-14 w-14 object-contain opacity-65 ${
                      prefersReduced ? "" : "amerta-breathe"
                    }`}
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-xs text-[#C7B9A3]">
                    Momen foto pilihan akan tampil di sini (maks. 6 foto galeri).
                  </p>
                </motion.div>
              )}
            </div>
          </section>

          {/* ANGPAO DIGITAL — Clean, NO Peony / Flower */}
          <section
            id="gift"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#100E0E] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(122,27,30,0.28),transparent_55%),radial-gradient(circle_at_50%_80%,rgba(212,175,55,0.12),transparent_60%)]"
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.clouds}
              alt=""
              className={`pointer-events-none absolute top-10 left-1/2 w-[132%] max-w-none object-contain opacity-25 ${
                prefersReduced ? "-translate-x-1/2" : "cs-cloud-drift-centered"
              }`}
              aria-hidden="true"
            />
            <CornerFrames subtle />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="relative z-10 mx-auto max-w-[380px]"
            >
              <motion.div variants={FADE_UP_ITEM} className="text-center">
                <img
                  src={CHINESE_SKETCH_ASSETS.angpaoEnvelope}
                  alt="Angpao digital"
                  className={`mx-auto h-20 w-20 object-contain opacity-95 ${
                    prefersReduced ? "" : "amerta-float-slow"
                  }`}
                />
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]">
                  Tanda Kasih
                </p>
                <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                  Angpao Digital
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#C7B9A3]">
                  Doa restu dan kehadiran Anda merupakan hadiah terindah bagi kami.
                  Apabila berkenan memberikan tanda kasih, dapat melalui rekening
                  berikut.
                </p>
              </motion.div>

              <motion.div variants={FADE_UP_ITEM} className="mt-8 space-y-3">
                {giftAccounts.map((acc, idx) => {
                  const isOpen = openBankIdx === idx;
                  return (
                    <div
                      key={`${acc.bankName}-${acc.accountNumber}`}
                      className="relative overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-gradient-to-b from-[#211919] to-[#151111] shadow-[0_14px_28px_-18px_rgba(0,0,0,0.85)] transition-colors hover:border-[#E6CA82]/55"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[#E6CA82]/60 to-transparent"
                      />
                      <button
                        type="button"
                        onClick={() => setOpenBankIdx(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between px-4 py-3.5 text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Gift
                            className="h-4 w-4 text-[#E6CA82]"
                            aria-hidden="true"
                          />
                          <span className="font-cinzel text-sm font-semibold tracking-wider text-[#F5ECD7]">
                            {acc.bankName}
                          </span>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 text-[#E6CA82] transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen ? (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: EASE_INK }}
                            className="overflow-hidden"
                          >
                            <div className="border-t border-[#D4AF37]/20 px-4 py-4">
                              <p className="font-mono text-base font-semibold tracking-wider text-[#F5ECD7] tabular-nums">
                                {acc.accountNumber}
                              </p>
                              <p className="mt-1 text-xs text-[#C7B9A3]">
                                a.n. {acc.accountHolder}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopy(
                                    acc.accountNumber,
                                    `Nomor rekening ${acc.bankName}`
                                  )
                                }
                                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#291011] px-3.5 py-1.5 text-[11px] font-medium text-[#E6CA82] transition-colors hover:bg-[#7A1B1E] hover:text-[#F5ECD7]"
                              >
                                <Copy className="h-3 w-3" aria-hidden="true" />
                                <span>Salin Nomor Rekening</span>
                              </button>
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </motion.div>

              {giftShipping ? (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className="mt-4 rounded-xl border border-[#D4AF37]/30 bg-[#1A1515] px-4 py-4"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#E6CA82]">
                    Alamat Kirim Kado
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[#F5ECD7]">
                    {giftShipping.recipientName}
                    {giftShipping.phone ? ` · ${giftShipping.phone}` : ""}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#C7B9A3]">
                    {giftShipping.address}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        `${giftShipping.recipientName}\n${giftShipping.phone ?? ""}\n${giftShipping.address}`.trim(),
                        "Alamat kirim kado"
                      )
                    }
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#291011] px-3.5 py-1.5 text-[11px] font-medium text-[#E6CA82] transition-colors hover:bg-[#7A1B1E] hover:text-[#F5ECD7]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Salin Alamat</span>
                  </button>
                </motion.div>
              ) : null}

              {giftWaUrl ? (
                <motion.div
                  variants={FADE_UP_ITEM}
                  className="mt-5 text-center"
                >
                  <a
                    href={giftWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#7A1B1E] px-6 py-2.5 text-xs font-medium text-[#F5ECD7] transition-colors hover:bg-[#912226]"
                  >
                    <MessageCircle
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                    <span>Konfirmasi via WhatsApp</span>
                  </a>
                </motion.div>
              ) : null}
            </motion.div>
          </section>

          {/* RSVP & GUESTBOOK */}
          <section
            id="rsvp"
            className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#141413] px-6 py-20"
          >
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="relative z-10 mx-auto max-w-[380px]"
            >
              <motion.div variants={FADE_UP_ITEM} className="text-center">
                <img
                  src={CHINESE_SKETCH_ASSETS.rsvpScroll}
                  alt="Gulungan RSVP"
                  className="mx-auto h-16 w-16 object-contain opacity-90"
                />
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-[#E6CA82]">
                  Konfirmasi &amp; Doa
                </p>
                <h2 className="mt-2 font-cinzel text-2xl font-semibold tracking-[0.06em] text-[#F5ECD7]">
                  RSVP &amp; Buku Tamu
                </h2>
              </motion.div>

              <motion.form
                variants={FADE_UP_ITEM}
                onSubmit={handleSubmitWish}
                className="mt-8 space-y-4 rounded-2xl border border-[#D4AF37]/30 bg-[#1A1515] p-5"
              >
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6CA82]">
                    Nama Tamu
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Contoh: Keluarga Besar Wijaya"
                    className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/30 bg-[#141413] px-3.5 py-2.5 text-sm text-[#F5ECD7] placeholder:text-[#C7B9A3]/50 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6CA82]">
                      Kehadiran
                    </label>
                    <select
                      value={formAttendance}
                      onChange={(e) =>
                        setFormAttendance(
                          e.target.value as
                            | "Hadir"
                            | "Masih Ragu"
                            | "Berhalangan"
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/30 bg-[#141413] px-3 py-2.5 text-sm text-[#F5ECD7] focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option value="Hadir">Hadir</option>
                      <option value="Masih Ragu">Masih Ragu</option>
                      <option value="Berhalangan">Berhalangan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6CA82]">
                      Jumlah Tamu
                    </label>
                    <select
                      value={formGuests}
                      disabled={formAttendance === "Berhalangan"}
                      onChange={(e) => setFormGuests(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/30 bg-[#141413] px-3 py-2.5 text-sm text-[#F5ECD7] focus:border-[#D4AF37] focus:outline-none disabled:opacity-45"
                    >
                      {[1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#E6CA82]">
                    Ucapan &amp; Doa Restu
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Tuliskan doa dan harapan terbaik Anda untuk kedua mempelai..."
                    className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/30 bg-[#141413] px-3.5 py-2.5 text-sm text-[#F5ECD7] placeholder:text-[#C7B9A3]/50 focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#7A1B1E] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#F5ECD7] transition-colors hover:bg-[#912226]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kirim Ucapan</span>
                </button>
              </motion.form>

              <motion.div
                variants={FADE_UP_ITEM}
                className="mt-6 max-h-[360px] space-y-3 overflow-y-auto pr-1"
              >
                {entries.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-xl border border-[#D4AF37]/25 bg-[#1A1515]/85 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F5ECD7]">
                        {entry.name}
                      </p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          entry.attendance === "Hadir"
                            ? "border-[#D4AF37]/40 bg-[#291011] text-[#E6CA82]"
                            : "border-[#C7B9A3]/30 text-[#C7B9A3]"
                        }`}
                      >
                        {entry.attendance}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#C7B9A3]">
                      {entry.message}
                    </p>
                    <p className="mt-2 text-[10px] text-[#C7B9A3]/60">
                      {entry.createdAt}
                    </p>
                  </article>
                ))}
              </motion.div>
            </motion.div>
          </section>

          {/* CLOSING */}
          <section className="relative overflow-hidden border-t border-[#D4AF37]/20 bg-[#100E0E] px-6 pt-28 pb-24 text-center">
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
              style={{
                backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(122,27,30,0.26),transparent_62%)]"
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.mountains}
              alt=""
              className={`pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-auto w-full object-contain object-bottom opacity-28 ${
                prefersReduced ? "" : "cs-mountain-breathe"
              }`}
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.clouds}
              alt=""
              className={`pointer-events-none absolute top-14 left-1/2 z-[2] w-[132%] max-w-none object-contain opacity-26 ${
                prefersReduced ? "-translate-x-1/2" : "cs-cloud-drift-centered"
              }`}
              aria-hidden="true"
            />
            <HangingLanterns reduced={prefersReduced} />

            {/* Grounded corner peonies flush to bottom-left & bottom-right corners */}
            <img
              src={CHINESE_SKETCH_ASSETS.peonyCorner}
              alt=""
              className="pointer-events-none absolute -bottom-2 -left-2 w-36 -scale-y-100 object-contain opacity-80 sm:w-40"
              aria-hidden="true"
            />
            <img
              src={CHINESE_SKETCH_ASSETS.peonyCorner}
              alt=""
              className="pointer-events-none absolute -right-2 -bottom-2 w-36 -scale-x-100 -scale-y-100 object-contain opacity-80 sm:w-40"
              aria-hidden="true"
            />

            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="relative z-10 mx-auto max-w-[340px]"
            >
              <motion.img
                variants={FADE_UP_ITEM}
                src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                alt="Shuang Xi"
                className="mx-auto h-20 w-20 object-contain"
              />
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-5 text-xs leading-relaxed text-[#C7B9A3]"
              >
                {inv.closingQuote}
              </motion.p>
              <motion.p
                variants={FADE_UP_ITEM}
                className="mt-4 font-serif text-base italic text-[#E6CA82]"
              >
                {inv.closingGreeting}
              </motion.p>
              <motion.h3
                variants={FADE_UP_ITEM}
                className="mt-2 font-cinzel text-3xl font-semibold text-[#F5ECD7]"
              >
                {inv.coupleTitle}
              </motion.h3>
              {inv.closingHashtag ? (
                <motion.p
                  variants={FADE_UP_ITEM}
                  className="mt-2 font-mono text-[10px] tracking-[0.22em] text-[#E6CA82]/80"
                >
                  {inv.closingHashtag}
                </motion.p>
              ) : null}

              <motion.div variants={FADE_UP_ITEM} className="mt-8">
                <button
                  type="button"
                  onClick={() => scrollToSection("hero")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#1A1515] px-5 py-2 text-[11px] font-medium text-[#E6CA82] transition-colors hover:bg-[#291011]"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kembali ke Atas</span>
                </button>
              </motion.div>
            </motion.div>
          </section>

          <AmertaWatermarkFooter
            coupleTitle={inv.coupleTitle}
            theme={{
              bg: "#100E0E",
              text: "#F5ECD7",
              muted: "#C7B9A3",
              accent: "#E6CA82",
              border: "rgba(212, 175, 55, 0.25)",
              isDark: true,
            }}
          />
        </main>
        )}

        {/* Floating Controls */}
        {opened ? (
          <div className="fixed right-4 bottom-5 z-40 flex items-center gap-2 lg:right-6">
            <button
              type="button"
              onClick={() => setAutoScroll((v) => !v)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] backdrop-blur-md transition-colors ${
                autoScroll
                  ? "border-[#D4AF37] bg-[#7A1B1E] text-[#F5ECD7]"
                  : "border-[#D4AF37]/35 bg-[#1A1515]/85 text-[#E6CA82]"
              }`}
              aria-label="Toggle auto scroll"
            >
              {autoScroll ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Auto</span>
            </button>

            <button
              type="button"
              onClick={guzheng.toggle}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#1A1515]/90 backdrop-blur-md transition-colors hover:bg-[#291011]"
              aria-label={guzheng.playing ? "Matikan musik" : "Putar musik"}
            >
              <img
                src={CHINESE_SKETCH_ASSETS.musicGuzheng}
                alt=""
                className={`h-6 w-6 object-contain ${
                  guzheng.playing && !prefersReduced
                    ? "animate-pulse"
                    : "opacity-60"
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#1A1515]/90 px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#E6CA82] backdrop-blur-md"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>
        ) : null}

        {/* Lightbox */}
        <AnimatePresence>
          {lightboxIdx !== null && galleryPhotos[lightboxIdx] ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0909]/92 px-4 backdrop-blur-sm"
              onClick={() => setLightboxIdx(null)}
              onTouchStart={(e) => {
                touchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = touchStartXRef.current;
                const endX = e.changedTouches[0]?.clientX ?? null;
                touchStartXRef.current = null;
                if (startX === null || endX === null) return;
                const delta = endX - startX;
                if (Math.abs(delta) > 45) {
                  stepLightbox(delta > 0 ? -1 : 1);
                }
              }}
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Tutup lightbox"
                className="absolute top-5 right-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#1A1515] text-[#E6CA82]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>

              {galleryPhotos.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepLightbox(-1);
                    }}
                    aria-label="Foto sebelumnya"
                    className="absolute left-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#1A1515] text-[#E6CA82]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stepLightbox(1);
                    }}
                    aria-label="Foto berikutnya"
                    className="absolute right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#1A1515] text-[#E6CA82]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}

              <motion.img
                key={galleryPhotos[lightboxIdx]}
                src={galleryPhotos[lightboxIdx]}
                alt={`Foto ${lightboxIdx + 1}`}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25, ease: EASE_INK }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[82vh] max-w-[90vw] rounded-xl border border-[#D4AF37]/30 object-contain"
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Menu Drawer */}
        <AnimatePresence>
          {menuOpen ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0909]/80 px-6 backdrop-blur-sm"
              onClick={() => setMenuOpen(false)}
            >
              <motion.nav
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 10 }}
                transition={{ duration: 0.28, ease: EASE_INK }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[320px] overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#141413] px-7 py-8 text-center shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)]"
              >
                <div
                  className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25"
                  style={{
                    backgroundImage: `url(${CHINESE_SKETCH_ASSETS.bgObsidianTexture})`,
                  }}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(122,27,30,0.34),transparent_62%)]"
                  aria-hidden="true"
                />
                <CornerFrames subtle />

                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="absolute top-3.5 right-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/35 bg-[#1A1515]/80 text-[#E6CA82] transition-colors hover:bg-[#7A1B1E] hover:text-[#F5ECD7]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="relative z-10">
                  <img
                    src={CHINESE_SKETCH_ASSETS.shuangxiWreath}
                    alt="Shuang Xi"
                    className="mx-auto h-12 w-12 object-contain opacity-95"
                  />
                  <p className="mt-2 font-cinzel text-base font-semibold tracking-[0.08em] text-[#F5ECD7]">
                    {inv.coupleTitle}
                  </p>
                  <p className="mt-0.5 font-serif text-xs italic text-[#C7B9A3]">
                    {inv.eventDateLabel}
                  </p>

                  <img
                    src={CHINESE_SKETCH_ASSETS.dividerPlumKnot}
                    alt=""
                    className="mx-auto my-4 h-5 w-40 object-contain opacity-75"
                    aria-hidden="true"
                  />

                  <div className="flex flex-col divide-y divide-[#D4AF37]/15">
                    {NAV_ITEMS.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scrollToSection(item.id)}
                        className="group flex items-center justify-between px-3 py-2.5 text-left transition-colors hover:bg-[#291011]/70"
                      >
                        <span className="font-mono text-[10px] tracking-[0.2em] text-[#E6CA82]/60 group-hover:text-[#E6CA82]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 text-center text-xs font-medium uppercase tracking-[0.24em] text-[#F5ECD7]/85 transition-colors group-hover:text-[#E6CA82]">
                          {item.label}
                        </span>
                        <span className="w-4 text-right text-[10px] text-[#E6CA82]/0 transition-colors group-hover:text-[#E6CA82]/80">
                          ✦
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.nav>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Toast */}
        <AnimatePresence>
          {toast ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#D4AF37]/45 bg-[#1A1515] px-4 py-2 text-xs text-[#F5ECD7] shadow-lg"
            >
              <Check
                className="h-3.5 w-3.5 text-[#E6CA82]"
                aria-hidden="true"
              />
              <span>{toast}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
