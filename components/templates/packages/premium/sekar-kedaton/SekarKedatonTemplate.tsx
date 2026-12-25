"use client";

import {
  ArrowUp,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  Pause,
  Send,
  X,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WEDDING_DATA, type WeddingEventItem } from "@/src/data/weddingData";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";

const EASE_ROYAL = [0.22, 1, 0.36, 1] as const;

interface GuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Tidak Dapat Hadir";
  guests: number;
  message: string;
  createdAt: string;
}

const INITIAL_GUESTBOOK: GuestbookEntry[] = [
  {
    id: "init-1",
    name: "Keluarga Besar Hadiningrat",
    attendance: "Hadir",
    guests: 2,
    message:
      "Ndherek mangayubagya, mugi dados keluarga ingkang sakinah, mawaddah, warahmah lan langgeng salaminipun.",
    createdAt: "Baru saja",
  },
  {
    id: "init-2",
    name: "Raras & Dimas",
    attendance: "Hadir",
    guests: 2,
    message:
      "Selamat menempuh hidup baru! Semoga selalu dilimpahi keberkahan dan kebahagiaan di setiap langkah.",
    createdAt: "1 jam lalu",
  },
];

const GUESTBOOK_STORAGE_KEY = "amerta_kraton_storybook_rsvp_v1";

function useJavaneseMusic(audioUrl: string) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const stopSynth = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (masterGainRef.current && ctxRef.current) {
      const now = ctxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }, []);

  const startSynth = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    if (!masterGainRef.current) {
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.connect(ctx.destination);
      masterGainRef.current = gain;
    }

    const master = masterGainRef.current;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.09, now + 1.8);

    // Pelog-inspired gentle pentatonic frequencies (Hz)
    const pelogNotes = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33];
    const pattern = [0, 2, 3, 5, 3, 2, 1, 0, 2, 4, 3, 2];
    let step = 0;

    const playNote = () => {
      if (!ctxRef.current || !masterGainRef.current) return;
      const t = ctxRef.current.currentTime;
      const freq = pelogNotes[pattern[step % pattern.length]];
      step += 1;

      const osc = ctxRef.current.createOscillator();
      const overtone = ctxRef.current.createOscillator();
      const noteGain = ctxRef.current.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, t);

      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(0.45, t + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

      const overtoneGain = ctxRef.current.createGain();
      overtoneGain.gain.value = 0.12;

      osc.connect(noteGain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(masterGainRef.current);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 2.7);
      overtone.stop(t + 2.7);
    };

    playNote();
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    timerRef.current = window.setInterval(playNote, 1350);
  }, []);

  const play = useCallback(() => {
    if (audioUrl) {
      if (!audioElRef.current) {
        const el = new Audio(audioUrl);
        el.loop = true;
        el.volume = 0;
        audioElRef.current = el;
      }
      const el = audioElRef.current;
      el.play()
        .then(() => {
          let vol = 0;
          const fade = window.setInterval(() => {
            vol = Math.min(0.65, vol + 0.05);
            el.volume = vol;
            if (vol >= 0.65) window.clearInterval(fade);
          }, 120);
          setIsPlaying(true);
        })
        .catch(() => {
          startSynth();
          setIsPlaying(true);
        });
      return;
    }

    startSynth();
    setIsPlaying(true);
  }, [audioUrl, startSynth]);

  const pause = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    stopSynth();
    setIsPlaying(false);
  }, [stopSynth]);

  const toggle = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, pause, play]);

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      stopSynth();
      if (ctxRef.current) {
        void ctxRef.current.close();
      }
    };
  }, [stopSynth]);

  return { isPlaying, play, toggle };
}

function buildGoogleCalendarUrl(event: WeddingEventItem, coupleTitle: string) {
  const start = event.calendarStartIso;
  const end = event.calendarEndIso;
  const text = encodeURIComponent(
    `${event.title} — Pernikahan ${coupleTitle}`
  );
  const location = encodeURIComponent(`${event.venue}, ${event.address}`);
  const details = encodeURIComponent(
    `Undangan Pernikahan ${coupleTitle}. ${event.time}`
  );
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&details=${details}&location=${location}&ctz=Asia/Jakarta`;
}

function AmbientSkyBirds() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-6 z-10 h-28 overflow-hidden"
    >
      {[0, 1].map((idx) => (
        <motion.svg
          key={idx}
          viewBox="0 0 36 16"
          className="absolute h-4 w-8 text-[#7A5E4D]/35"
          style={{ top: idx === 0 ? "18%" : "48%" }}
          initial={{ x: -40, opacity: 0 }}
          animate={{
            x: ["0%", "480%"],
            y: [0, idx === 0 ? -10 : 8, 0],
            opacity: [0, 0.75, 0.75, 0],
          }}
          transition={{
            duration: idx === 0 ? 11 : 13.5,
            delay: idx === 0 ? 1.2 : 5.5,
            repeat: Infinity,
            repeatDelay: idx === 0 ? 3 : 4,
            ease: "linear",
          }}
        >
          <path
            d="M2 10 Q9 2 18 8 Q27 2 34 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </motion.svg>
      ))}
    </div>
  );
}

function AmbientButterfliesAndPetals() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-35 overflow-hidden"
    >
      {/* Butterfly 1 - Antique Gold */}
      <motion.div
        className="absolute bottom-[24%] left-[14%]"
        animate={{
          x: [0, 46, 18, -12, 0],
          y: [0, -28, -52, -20, 0],
          rotate: [8, 22, -10, 12, 8],
        }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <svg viewBox="0 0 32 32" className="h-6 w-6 drop-shadow-sm">
          <g className="jawa-wing-flap">
            <path
              d="M16 15 C9 4, 2 7, 5 15 C3 21, 10 24, 16 18 Z"
              fill="#E7C992"
              fillOpacity="0.88"
              stroke="#C59B5F"
              strokeWidth="0.9"
            />
            <path
              d="M16 15 C23 4, 30 7, 27 15 C29 21, 22 24, 16 18 Z"
              fill="#F3DFB8"
              fillOpacity="0.88"
              stroke="#C59B5F"
              strokeWidth="0.9"
            />
          </g>
          <line
            x1="16"
            y1="11"
            x2="16"
            y2="21"
            stroke="#5D4232"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      {/* Butterfly 2 - Soft Peach Cream */}
      <motion.div
        className="absolute bottom-[18%] right-[16%]"
        animate={{
          x: [0, -42, -16, 14, 0],
          y: [0, -34, -18, -44, 0],
          rotate: [-12, -26, 8, -14, -12],
        }}
        transition={{
          duration: 16,
          delay: 2.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <svg viewBox="0 0 32 32" className="h-5 w-5 drop-shadow-sm">
          <g className="jawa-wing-flap">
            <path
              d="M16 15 C9 5, 3 8, 6 15 C4 20, 10 23, 16 18 Z"
              fill="#FFF4E4"
              fillOpacity="0.9"
              stroke="#C59B5F"
              strokeWidth="0.9"
            />
            <path
              d="M16 15 C23 5, 29 8, 26 15 C28 20, 22 23, 16 18 Z"
              fill="#F7E2C6"
              fillOpacity="0.9"
              stroke="#C59B5F"
              strokeWidth="0.9"
            />
          </g>
          <line
            x1="16"
            y1="11"
            x2="16"
            y2="21"
            stroke="#5D4232"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      {/* Floating Jasmine Petals */}
      {[
        { left: "18%", delay: 0, dur: 11 },
        { left: "52%", delay: 3.5, dur: 13 },
        { left: "78%", delay: 6.8, dur: 10.5 },
      ].map((petal, idx) => (
        <motion.span
          key={idx}
          className="absolute -top-6 h-2.5 w-1.5 rounded-full bg-[#FFFDF9]/80 shadow-[0_0_6px_rgba(255,250,240,0.65)]"
          style={{ left: petal.left }}
          animate={{
            y: ["0vh", "105vh"],
            x: [0, idx % 2 === 0 ? 24 : -24, idx % 2 === 0 ? -12 : 12],
            rotate: [0, 180, 360],
            opacity: [0, 0.8, 0.7, 0],
          }}
          transition={{
            duration: petal.dur,
            delay: petal.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

export function SekarKedatonTemplate({
  data,
}: {
  data?: Partial<InvitationData>;
}) {
  const assets = WEDDING_DATA.assets;

  const hideDemo = Boolean(data?.emptyWhenBlank);
  const brideFull = data?.brideName?.trim() || (hideDemo ? "" : WEDDING_DATA.couple.brideFull);
  const groomFull = data?.groomName?.trim() || (hideDemo ? "" : WEDDING_DATA.couple.groomFull);
  const brideShort =
    brideFull.split(",")[0]?.split(" ").slice(-1)[0] ||
    (hideDemo ? "" : WEDDING_DATA.couple.brideShort);
  const groomShort =
    groomFull.split(",")[0]?.split(" ").slice(-1)[0] ||
    (hideDemo ? "" : WEDDING_DATA.couple.groomShort);
  const coupleDisplay =
    data?.coupleTitle?.trim() ||
    ([brideShort, groomShort].filter(Boolean).join(" & ") || "");
  const monogram = data?.monogram?.trim() || (hideDemo ? "" : WEDDING_DATA.couple.monogram);

  const eventDateLabel =
    data?.eventDateLabel?.trim() || (hideDemo ? "" : WEDDING_DATA.event.dateLabel);
  const locationShort =
    data?.eventLocationLabel?.trim() || (hideDemo ? "" : WEDDING_DATA.event.locationShort);
  const targetDateIso =
    data?.targetDateIso?.trim() || (hideDemo ? "" : WEDDING_DATA.event.targetDateIso);

  const bridePhoto = data?.bridePhoto?.trim() || assets.brideSolo;
  const groomPhoto = data?.groomPhoto?.trim() || assets.groomSolo;
  const coupleMainPhoto = data?.coverPhoto?.trim() || assets.coupleMain;
  const coupleStoryPhoto =
    (data?.loveStories?.[0] as { photo?: string } | undefined)?.photo?.trim() ||
    assets.coupleStory;

  const [guestName, setGuestName] = useState(
    data?.guestName || "Tamu Undangan"
  );
  const [opened, setOpened] = useState(false);
  const [coverDismissed, setCoverDismissed] = useState(false);
  const [closingGateActive, setClosingGateActive] = useState(false);
  const [closingTextVisible, setClosingTextVisible] = useState(false);
  const [giftExpanded, setGiftExpanded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState<
    "Hadir" | "Tidak Dapat Hadir"
  >("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState("2");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const { entries: wishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data?.invitationSlug,
    initialServerWishes: data?.initialWishes,
    demoStorageKey: GUESTBOOK_STORAGE_KEY,
    demoFallbackEntries: data?.emptyWhenBlank
      ? []
      : INITIAL_GUESTBOOK.map((g) => ({
          id: g.id,
          name: g.name,
          attendance: g.attendance,
          guests: g.guests,
          eventChoice: "",
          message: g.message,
          createdAt: g.createdAt,
        })),
  });
  const guestbook: GuestbookEntry[] = useMemo(
    () =>
      wishEntries.map((w) => ({
        id: w.id,
        name: w.name,
        attendance:
          w.attendance === "Tidak Dapat Hadir" || w.attendance === "Berhalangan"
            ? "Tidak Dapat Hadir"
            : "Hadir",
        guests: w.guests,
        message: w.message,
        createdAt: w.createdAt,
      })),
    [wishEntries]
  );
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<Record<string, HTMLElement | null>>({});
  const closingSentinelRef = useRef<HTMLDivElement | null>(null);

  const { isPlaying, play, toggle } = useJavaneseMusic(
    data?.audioUrl?.trim() || WEDDING_DATA.music.audioUrl
  );

  // Read ?to= query parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toParam = params.get("to")?.trim();
    const fallbackGuest = data?.guestName;
    queueMicrotask(() => {
      if (toParam) {
        setGuestName(toParam);
        setRsvpName(toParam);
      } else if (fallbackGuest && fallbackGuest !== "Tamu Undangan") {
        setGuestName(fallbackGuest);
        setRsvpName(fallbackGuest);
      }
    });
  }, [data?.guestName]);

  // Preload critical watercolor & gate assets
  useEffect(() => {
    const criticalUrls = [
      assets.bgPendopo,
      assets.gateGebyok,
      assets.fgMelati,
      assets.coupleMain,
    ];
    criticalUrls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, [
    assets.bgPendopo,
    assets.coupleMain,
    assets.fgMelati,
    assets.gateGebyok,
  ]);

  // Countdown timer
  useEffect(() => {
    const targetMs = new Date(targetDateIso).getTime();
    const update = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetDateIso]);

  // Scroll-linked ambient background crossfade & parallax inside Right Panel
  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
  });

  const pendopoOpacity = useTransform(
    scrollYProgress,
    [0, 0.14, 0.24, 0.78, 0.88, 1],
    [1, 1, 0, 0, 0.95, 1]
  );
  const pendopoY = useTransform(scrollYProgress, [0, 0.2], ["0%", "8%"]);

  const tamansariOpacity = useTransform(
    scrollYProgress,
    [0.34, 0.44, 0.58, 0.68],
    [0, 1, 1, 0]
  );
  const tamansariY = useTransform(
    scrollYProgress,
    [0.34, 0.65],
    ["-6%", "6%"]
  );

  // Trigger Scene 8 Grand Closing Gate when reaching the bottom sentinel
  const isAtClosingBottom = useInView(closingSentinelRef, {
    root: scrollContainerRef,
    amount: 0.85,
  });

  useEffect(() => {
    if (!opened) return;
    if (isAtClosingBottom && !closingGateActive) {
      queueMicrotask(() => setClosingGateActive(true));
    }
  }, [opened, isAtClosingBottom, closingGateActive]);

  useEffect(() => {
    if (!closingGateActive) {
      queueMicrotask(() => setClosingTextVisible(false));
      return;
    }
    const timer = window.setTimeout(() => {
      setClosingTextVisible(true);
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [closingGateActive]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const handleOpenInvitation = () => {
    if (opened) return;
    setOpened(true);
    play();
    window.setTimeout(() => {
      setCoverDismissed(true);
    }, 1450);
  };

  const handleCopyAccount = async (accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber.replace(/\s+/g, ""));
      showToast("Nomor rekening berhasil disalin!");
    } catch {
      showToast("Gagal menyalin nomor rekening");
    }
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = rsvpName.trim();
    const cleanMsg = rsvpMessage.trim();
    if (!cleanName || !cleanMsg) {
      showToast("Mohon lengkapi nama dan ucapan doa.");
      return;
    }
    void submitWish({
      name: cleanName,
      attendance: rsvpAttendance,
      guests: rsvpAttendance === "Hadir" ? Number(rsvpGuests) || 1 : 0,
      message: cleanMsg,
    }).then((res) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      }
    });
    setRsvpMessage("");
    showToast("Terima kasih! Konfirmasi & doa Anda telah tersimpan.");
  };

  const scrollToScene = (key: string) => {
    setNavOpen(false);
    if (closingGateActive) {
      setClosingGateActive(false);
    }
    const el = sceneRefs.current[key];
    if (el && scrollContainerRef.current) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleScrollToTop = () => {
    setClosingGateActive(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const rawGalleryPhotos = data?.galleryPhotos;
  const galleryItems = useMemo(() => {
    if (rawGalleryPhotos?.length) {
      return rawGalleryPhotos.map((url, idx) => ({
        id: `client-kraton-${idx}`,
        url,
        alt: `${coupleDisplay} — Momen ${idx + 1}`,
        aspect: (idx % 3 === 0 ? "portrait" : "square") as
          | "portrait"
          | "square"
          | "landscape",
      }));
    }
    return WEDDING_DATA.gallery;
  }, [rawGalleryPhotos, coupleDisplay]);

  const quickNavItems = [
    { key: "hero", label: "Pembuka" },
    { key: "couple", label: "Mempelai" },
    { key: "story", label: "Kisah" },
    { key: "events", label: "Acara" },
    { key: "gallery", label: "Galeri" },
    { key: "rsvp", label: "RSVP" },
    { key: "closing", label: "Penutup" },
  ];

  return (
    <div className="min-h-[100dvh] w-full bg-[#F7E8D8] text-[#4A3428] lg:flex lg:h-screen lg:overflow-hidden">
      {/* ================================================================
          LEFT PANEL (DESKTOP >= 1024px): FULL-BLEED KEN BURNS PORTRAIT
         ================================================================ */}
      <aside className="relative hidden border-r border-[#C59B5F]/40 lg:sticky lg:top-0 lg:block lg:h-screen lg:flex-1 lg:overflow-hidden">
        <img
          src={coupleMainPhoto}
          alt={`Potret Utama ${coupleDisplay}`}
          className="h-full w-full object-cover object-center"
        />

        {/* Warm Bottom Gradient Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(44, 30, 22, 0.78) 0%, rgba(44, 30, 22, 0.25) 40%, transparent 70%)",
          }}
        />

        {/* Bottom-Left Editorial Info */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-10 xl:p-14">
          <div className="max-w-xl text-[#FDF8F3]">
            <img
              src={assets.ornamentGunungan}
              alt="Ornamen Gunungan Jawa"
              className="mb-4 h-12 w-auto opacity-85 drop-shadow"
            />
            <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.32em] text-[#E8CFA1]">
              THE WEDDING OF
            </p>
            <h1 className="mt-2 font-serif text-5xl font-medium tracking-wide text-[#FDF8F3] xl:text-6xl">
              {coupleDisplay}
            </h1>
            <p className="mt-3 font-sans text-sm tracking-wide text-[#F3E5D0]/90">
              {eventDateLabel} &bull; {locationShort}
            </p>
            <p className="mt-4 max-w-md border-l-2 border-[#C59B5F]/70 pl-3.5 font-serif text-base italic leading-relaxed text-[#F7E8D8]/90">
              &ldquo;{WEDDING_DATA.event.philosophyQuote}&rdquo;
            </p>
          </div>
        </div>
      </aside>

      {/* ================================================================
          RIGHT PANEL: INTERACTIVE MOBILE STORYBOOK VIEWPORT
         ================================================================ */}
      <main
        ref={scrollContainerRef}
        data-lenis-prevent
        className={`relative h-[100dvh] w-full bg-[#F7E8D8] shadow-2xl scrollbar-hide lg:h-screen lg:w-[430px] lg:max-w-[460px] lg:shrink-0 ${
          opened ? "overflow-y-auto" : "overflow-hidden"
        }`}
      >
        {/* ----------------------------------------------------------------
            STICKY AMBIENT VIEWPORT LAYER (CONTAINED INSIDE RIGHT PANEL)
           ---------------------------------------------------------------- */}
        <div className="pointer-events-none sticky top-0 z-0 h-[100dvh] w-full overflow-hidden lg:h-screen">
          {/* Base Soft Watercolor Ivory */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#FDF8F3] via-[#F7E8D8] to-[#F3E1CC]" />

          {/* Pendopo Joglo Watercolor Background (Scene 1 & Scene 8) */}
          <motion.div
            style={{ opacity: pendopoOpacity, y: pendopoY }}
            className="absolute inset-0"
          >
            <img
              src={assets.bgPendopo}
              alt="Ilustrasi Cat Air Pendopo Joglo"
              className="h-full w-full object-cover object-bottom"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#FDF8F3]/70 via-transparent to-[#F7E8D8]/25" />
          </motion.div>

          {/* Taman Sari Watercolor Background (Scene 4) */}
          <motion.div
            style={{ opacity: tamansariOpacity, y: tamansariY }}
            className="absolute inset-0"
          >
            <img
              src={assets.bgTamansari}
              alt="Ilustrasi Cat Air Taman Sari"
              className="h-full w-full object-cover object-bottom"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#FDF8F3]/80 via-[#FDF8F3]/25 to-transparent" />
          </motion.div>

          {/* z-10: Sky Ambient Birds */}
          <AmbientSkyBirds />

          {/* z-30: Foreground Melati & Kamboja (Bottom Edge) */}
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={opened ? { y: 0, opacity: 1 } : { y: 60, opacity: 0 }}
            transition={{ duration: 1.0, ease: EASE_ROYAL, delay: 0.35 }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30"
          >
            <img
              src={assets.fgMelati}
              alt="Ornamen Bunga Melati dan Kamboja"
              className="jawa-sway w-full select-none object-cover object-bottom"
            />
          </motion.div>

          {/* z-35: Butterflies & Floating Jasmine Petals */}
          {opened && <AmbientButterfliesAndPetals />}

          {/* z-50: Floating Controls (Music + Quick Nav) */}
          {opened && (
            <div className="pointer-events-auto absolute bottom-5 right-4 z-50 flex flex-col items-end gap-2.5">
              <AnimatePresence>
                {navOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.94 }}
                    transition={{ duration: 0.25, ease: EASE_ROYAL }}
                    className="mb-1 flex flex-col gap-1 rounded-2xl border border-[#C59B5F]/45 bg-[#FFFBF5]/90 p-2 shadow-xl backdrop-blur-md"
                  >
                    {quickNavItems.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => scrollToScene(item.key)}
                        className="rounded-xl px-3 py-1.5 text-left font-sans text-xs font-medium text-[#4A3428] transition hover:bg-[#154033] hover:text-[#FDF8F3]"
                      >
                        {item.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNavOpen((v) => !v)}
                  aria-label="Navigasi cepat undangan"
                  className="flex h-10 items-center gap-1.5 rounded-full border border-[#C59B5F]/60 bg-[#FFFBF5]/85 px-3.5 font-sans text-xs font-medium text-[#4A3428] shadow-md backdrop-blur-md transition hover:border-[#C59B5F] hover:bg-[#FDF8F3]"
                >
                  <span>Menu</span>
                </button>

                <button
                  type="button"
                  onClick={toggle}
                  aria-label={isPlaying ? "Jeda musik" : "Putar musik"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C59B5F]/70 bg-[#154033] text-[#F3E5D0] shadow-lg transition hover:scale-105"
                >
                  {isPlaying ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 6,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <Music className="h-4 w-4" />
                    </motion.div>
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Toast Feedback inside Right Panel */}
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                className="pointer-events-none absolute inset-x-6 top-5 z-50 flex items-center justify-center"
              >
                <div className="flex items-center gap-2 rounded-full border border-[#C59B5F]/50 bg-[#154033]/95 px-4 py-2 text-xs font-medium text-[#FDF8F3] shadow-lg backdrop-blur-md">
                  <Check className="h-3.5 w-3.5 text-[#E8CFA1]" />
                  <span>{toastMessage}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ----------------------------------------------------------------
            SCENE 0: COVER & OPENING GEBYOK GATE (LOCKED BEFORE OPEN)
           ---------------------------------------------------------------- */}
        <AnimatePresence>
          {!coverDismissed && (
            <motion.section
              aria-label="Sampul Undangan"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="absolute inset-0 z-40 h-[100dvh] w-full overflow-hidden lg:h-screen"
              style={{ perspective: "1200px" }}
            >
              {/* Blurred Pendopo Backdrop with Depth Push-in on Open */}
              <motion.img
                src={assets.bgPendopo}
                alt="Latar Belakang Pendopo"
                className="absolute inset-0 h-full w-full object-cover object-bottom"
                initial={{ scale: 1.15, filter: "blur(4px)" }}
                animate={
                  opened
                    ? { scale: 1.0, filter: "blur(0px)" }
                    : { scale: 1.15, filter: "blur(4px)" }
                }
                transition={{ duration: 1.4, ease: EASE_ROYAL }}
              />
              <div className="absolute inset-0 bg-[#FDF8F3]/45" />

              {/* Left Gebyok Gate Leaf */}
              <motion.img
                src={assets.gateGebyok}
                alt="Gerbang Gebyok Kiri"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
                style={{
                  clipPath: "inset(0 50% 0 0)",
                  transformOrigin: "left center",
                }}
                initial={{ x: "0%", rotateY: 0 }}
                animate={
                  opened
                    ? { x: "-105%", rotateY: -18 }
                    : { x: "0%", rotateY: 0 }
                }
                transition={{ duration: 1.4, ease: EASE_ROYAL }}
              />

              {/* Right Gebyok Gate Leaf */}
              <motion.img
                src={assets.gateGebyok}
                alt="Gerbang Gebyok Kanan"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
                style={{
                  clipPath: "inset(0 0 0 50%)",
                  transformOrigin: "right center",
                }}
                initial={{ x: "0%", rotateY: 0 }}
                animate={
                  opened
                    ? { x: "105%", rotateY: 18 }
                    : { x: "0%", rotateY: 0 }
                }
                transition={{ duration: 1.4, ease: EASE_ROYAL }}
              />

              {/* Cover Text & CTA in Upper Sky Area */}
              <motion.div
                initial={{ opacity: 1, y: 0 }}
                animate={
                  opened ? { opacity: 0, y: -20 } : { opacity: 1, y: 0 }
                }
                transition={{ duration: 0.5, ease: EASE_ROYAL }}
                className="relative z-20 flex h-full flex-col items-center justify-between px-6 pb-14 pt-12 text-center"
              >
                <div className="flex flex-col items-center">
                  <motion.img
                    src={assets.ornamentGunungan}
                    alt="Gunungan Jawa"
                    className="h-14 w-auto drop-shadow-sm"
                    animate={{ y: [0, -5, 0] }}
                    transition={{
                      duration: 4.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  <p className="mt-3 font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-[#7A5E4D]">
                    Undangan Pernikahan
                  </p>
                  <h2 className="mt-2 font-serif text-4xl font-semibold tracking-wide text-[#4A3428]">
                    {coupleDisplay}
                  </h2>
                  <p className="mt-1.5 font-sans text-xs tracking-wider text-[#7A5E4D]">
                    {eventDateLabel}
                  </p>
                </div>

                <div className="w-full max-w-[300px] rounded-2xl border border-[#C59B5F]/45 bg-[#FFFBF5]/85 px-5 py-5 shadow-lg backdrop-blur-md">
                  <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-[#7A5E4D]">
                    Kepada Yth. Bapak/Ibu/Saudara/i
                  </p>
                  <p className="mt-1.5 font-serif text-xl font-semibold text-[#4A3428]">
                    {guestName}
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenInvitation}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#C59B5F] bg-[#154033] px-6 py-3 font-sans text-xs font-semibold uppercase tracking-[0.18em] text-[#FDF8F3] shadow-md transition hover:bg-[#1b5040] active:scale-[0.98]"
                  >
                    <span>Buka Undangan</span>
                  </button>
                </div>
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* ----------------------------------------------------------------
            SCROLLABLE STORYBOOK SCENES (z-20)
           ---------------------------------------------------------------- */}
        <div className="relative z-20 -mt-[100dvh] lg:-mt-screen">
          {/* ==============================================================
              SCENE 1: HERO PEMBUKA PELATARAN PENDOPO JOGLO
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.hero = el;
            }}
            className="relative flex min-h-[100dvh] flex-col items-center justify-start px-6 pt-14 pb-28 text-center"
          >
            <div className="flex flex-col items-center rounded-3xl bg-[#FDF8F3]/60 px-6 py-6 shadow-[0_18px_40px_-24px_rgba(74,52,40,0.35)] backdrop-blur-[2px]">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={
                  opened ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }
                }
                transition={{ duration: 0.9, delay: 0.45, ease: EASE_ROYAL }}
                className="flex flex-col items-center"
              >
                <img
                  src={assets.ornamentGunungan}
                  alt="Gunungan Jawa"
                  className="amerta-breathe h-14 w-auto opacity-95"
                />
                <span className="mt-2 font-serif text-sm tracking-[0.35em] text-[#7A5E4D]">
                  {monogram}
                </span>
              </motion.div>

              {/* Mask Reveal Couple Names */}
              <div className="mt-5 overflow-hidden">
                <motion.h2
                  initial={{ y: "100%", opacity: 0 }}
                  animate={
                    opened ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }
                  }
                  transition={{ duration: 0.95, delay: 0.65, ease: EASE_ROYAL }}
                  className="font-script text-5xl leading-tight text-[#4A3428]"
                >
                  {coupleDisplay}
                </motion.h2>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={opened ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={{ duration: 0.8, delay: 0.9, ease: EASE_ROYAL }}
                className="mt-2 font-sans text-xs font-medium uppercase tracking-[0.24em] text-[#7A5E4D]"
              >
                {eventDateLabel} &bull; {locationShort}
              </motion.p>

              <motion.p
                initial={{ opacity: 0 }}
                animate={opened ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.9, delay: 1.05 }}
                className="mt-3 max-w-xs font-serif text-sm italic text-[#7A5E4D]"
              >
                &ldquo;{WEDDING_DATA.event.philosophyQuote}&rdquo;
              </motion.p>

              <motion.button
                type="button"
                onClick={() => scrollToScene("couple")}
                initial={{ opacity: 0 }}
                animate={opened ? { opacity: 1, y: [0, 7, 0] } : { opacity: 0 }}
                transition={{
                  opacity: { delay: 1.25, duration: 0.6 },
                  y: { delay: 1.3, duration: 2, repeat: Infinity },
                }}
                className="mt-8 inline-flex flex-col items-center gap-1 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[#7A5E4D]"
              >
                <span>Gulir ke bawah</span>
                <ChevronDown className="h-4 w-4 text-[#C59B5F]" />
              </motion.button>
            </div>
          </section>

          {/* ==============================================================
              SCENE 2: SALAM PEMBUKA, DOA & PROFIL MEMPELAI
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.couple = el;
            }}
            className="relative px-6 pt-16 pb-20 text-center"
          >
            {/* Watermark Gunungan */}
            <img
              src={assets.ornamentGunungan}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 w-60 -translate-x-1/2 -translate-y-1/2 opacity-[0.08]"
            />

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={{
                hidden: {},
                visible: {
                  transition: { staggerChildren: 0.15 },
                },
              }}
              className="relative z-10 rounded-3xl border border-[#C59B5F]/35 bg-[#FFFBF5]/78 px-5 py-8 shadow-sm backdrop-blur-md"
            >
              <motion.p
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.75, ease: EASE_ROYAL },
                  },
                }}
                className="font-script text-3xl text-[#154033]"
              >
                {WEDDING_DATA.event.greetingJavanese}
              </motion.p>
              <motion.p
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.75, ease: EASE_ROYAL },
                  },
                }}
                className="mt-1 font-serif text-base font-semibold text-[#4A3428]"
              >
                {WEDDING_DATA.event.greetingArabic}
              </motion.p>
              <motion.p
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.75, ease: EASE_ROYAL },
                  },
                }}
                className="mt-4 font-sans text-xs leading-relaxed text-[#7A5E4D]"
              >
                &ldquo;{WEDDING_DATA.event.holyVerse}&rdquo;
              </motion.p>
              <motion.p
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.75, ease: EASE_ROYAL },
                  },
                }}
                className="mt-2 font-sans text-[11px] font-semibold tracking-wider text-[#C59B5F]"
              >
                — {WEDDING_DATA.event.holyVerseSource} —
              </motion.p>

              {/* Bride Profile Card (Arch Frame with Double Gold Halo) */}
              <div className="mt-9 flex flex-col items-center">
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-t-full border border-[#C59B5F]/35"
                  />
                  <motion.div
                    initial={{
                      clipPath: "inset(100% 0 0 0)",
                      scale: 1.08,
                      opacity: 0,
                    }}
                    whileInView={{
                      clipPath: "inset(0% 0 0 0)",
                      scale: 1,
                      opacity: 1,
                    }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.9, ease: EASE_ROYAL }}
                    className="relative w-48 overflow-hidden rounded-t-full border-2 border-[#C59B5F]/65 bg-[#FDF8F3] p-1.5 shadow-md"
                  >
                    <img
                      src={bridePhoto}
                      alt={brideFull}
                      className="h-60 w-full rounded-t-full object-cover object-top"
                    />
                  </motion.div>
                </div>
                <h3 className="mt-4 font-serif text-2xl font-semibold text-[#4A3428]">
                  {brideFull}
                </h3>
                <p className="mt-1 max-w-xs font-sans text-xs leading-relaxed text-[#7A5E4D]">
                  {data?.brideParents || WEDDING_DATA.couple.brideParents}
                </p>
                <a
                  href={
                    data?.brideInstagram || WEDDING_DATA.couple.brideInstagram
                  }
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram Mempelai Wanita"
                  className="mt-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C59B5F]/45 text-[#7A5E4D] transition hover:bg-[#154033] hover:text-[#FDF8F3]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              </div>

              {/* Calligraphy Divider */}
              <div className="my-7 flex items-center justify-center gap-3">
                <span className="h-px w-14 bg-[#C59B5F]/45" />
                <span className="amerta-float-sway font-script text-4xl text-[#C59B5F]">
                  &amp;
                </span>
                <span className="h-px w-14 bg-[#C59B5F]/45" />
              </div>

              {/* Groom Profile Card (Arch Frame with Double Gold Halo) */}
              <div className="flex flex-col items-center">
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-t-full border border-[#C59B5F]/35"
                  />
                  <motion.div
                    initial={{
                      clipPath: "inset(100% 0 0 0)",
                      scale: 1.08,
                      opacity: 0,
                    }}
                    whileInView={{
                      clipPath: "inset(0% 0 0 0)",
                      scale: 1,
                      opacity: 1,
                    }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.9, ease: EASE_ROYAL }}
                    className="relative w-48 overflow-hidden rounded-t-full border-2 border-[#C59B5F]/65 bg-[#FDF8F3] p-1.5 shadow-md"
                  >
                    <img
                      src={groomPhoto}
                      alt={groomFull}
                      className="h-60 w-full rounded-t-full object-cover object-top"
                    />
                  </motion.div>
                </div>
                <h3 className="mt-4 font-serif text-2xl font-semibold text-[#4A3428]">
                  {groomFull}
                </h3>
                <p className="mt-1 max-w-xs font-sans text-xs leading-relaxed text-[#7A5E4D]">
                  {data?.groomParents || WEDDING_DATA.couple.groomParents}
                </p>
                <a
                  href={
                    data?.groomInstagram || WEDDING_DATA.couple.groomInstagram
                  }
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram Mempelai Pria"
                  className="mt-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#C59B5F]/45 text-[#7A5E4D] transition hover:bg-[#154033] hover:text-[#FDF8F3]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              </div>
            </motion.div>
          </section>

          {/* ==============================================================
              SCENE 3: SERAT CINTA KERATON (INTERACTIVE ROYAL FOLIO)
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.story = el;
            }}
            className="relative px-6 py-16"
          >
            <div className="overflow-hidden text-center">
              <motion.h2
                initial={{ y: "100%", opacity: 0 }}
                whileInView={{ y: "0%", opacity: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.85, ease: EASE_ROYAL }}
                className="font-script text-4xl text-[#4A3428]"
              >
                Kisah Kami
              </motion.h2>
            </div>
            <p className="mt-1 text-center font-sans text-[11px] uppercase tracking-[0.24em] text-[#7A5E4D]">
              Serat Cinta Keraton
            </p>

            {/* Watercolor Story Header Photo */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.9, ease: EASE_ROYAL }}
              className="mt-6 overflow-hidden rounded-t-[36px] rounded-b-3xl border-2 border-[#C59B5F]/55 bg-[#FFFBF5]/85 p-1.5 shadow-md"
            >
              <div className="overflow-hidden rounded-t-[30px] rounded-b-[20px]">
                <img
                  src={coupleStoryPhoto}
                  alt={`Kisah ${coupleDisplay}`}
                  className="amerta-ken-burns h-52 w-full object-cover"
                />
              </div>
            </motion.div>

            {(() => {
              const stories = data?.loveStories?.length
                ? data.loveStories.map((s) => ({
                    year: s.year,
                    title: s.title,
                    description: s.body,
                  }))
                : WEDDING_DATA.story;
              const romans = ["I", "II", "III", "IV", "V", "VI"];
              const safeIdx = Math.min(
                activeStoryIdx,
                Math.max(0, stories.length - 1)
              );
              const activePhase = stories[safeIdx];
              if (!activePhase) return null;

              return (
                <div className="mt-7">
                  {/* Ornamental Chapter Medallion Bar */}
                  <div className="grid grid-cols-4 gap-2 rounded-2xl border border-[#C59B5F]/40 bg-[#FFFBF5]/85 p-1.5 shadow-xs backdrop-blur-sm">
                    {stories.slice(0, 4).map((phase, idx) => {
                      const isActive = idx === safeIdx;
                      return (
                        <button
                          key={`${phase.year}-${idx}`}
                          type="button"
                          onClick={() => setActiveStoryIdx(idx)}
                          className={`relative flex flex-col items-center rounded-xl py-2 transition-colors ${
                            isActive
                              ? "text-[#FDF8F3]"
                              : "text-[#7A5E4D] hover:text-[#4A3428]"
                          }`}
                        >
                          {isActive ? (
                            <motion.span
                              layoutId="kratonStoryHalo"
                              transition={{
                                type: "spring",
                                stiffness: 320,
                                damping: 26,
                              }}
                              className="absolute inset-0 rounded-xl border border-[#C59B5F]/70 bg-gradient-to-b from-[#154033] to-[#0E2B22] shadow-sm"
                            />
                          ) : null}
                          <span className="relative z-10 font-serif text-sm font-semibold">
                            {romans[idx] ?? idx + 1}
                          </span>
                          <span className="relative z-10 mt-0.5 font-sans text-[9px] tracking-wider opacity-90">
                            {phase.year}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Kraton Parchment Folio Card */}
                  <div className="mt-4">
                    <AnimatePresence mode="wait">
                      <motion.article
                        key={`kraton-folio-${safeIdx}`}
                        initial={{ opacity: 0, x: 18, scale: 0.98 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -18, scale: 0.98 }}
                        transition={{ duration: 0.36, ease: EASE_ROYAL }}
                        className="relative overflow-hidden rounded-3xl border border-[#C59B5F]/50 bg-[#FFFBF5]/92 p-6 text-left shadow-md backdrop-blur-md"
                      >
                        <div
                          aria-hidden="true"
                          className="amerta-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#C59B5F]/15 to-transparent"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-[20px] border border-[#C59B5F]/20"
                        />

                        {/* Dedicated non-overlapping Header Row */}
                        <div className="relative flex items-center justify-between gap-3 border-b border-[#C59B5F]/25 pb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#C59B5F] bg-[#154033] font-serif text-xs font-semibold text-[#FDF8F3]">
                              {romans[safeIdx] ?? safeIdx + 1}
                            </span>
                            <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A5E4D]">
                              Bab 0{safeIdx + 1} / 0{Math.min(4, stories.length)}
                            </span>
                          </div>
                          <span className="rounded-full border border-[#C59B5F]/45 bg-[#154033]/10 px-3 py-0.5 font-sans text-[10px] font-semibold tracking-widest text-[#154033]">
                            {activePhase.year}
                          </span>
                        </div>

                        <h3 className="relative mt-4 font-serif text-xl font-semibold text-[#4A3428]">
                          {activePhase.title}
                        </h3>
                        <p className="relative mt-2 font-sans text-xs leading-6 text-[#6B5142]">
                          {activePhase.description}
                        </p>

                        {/* Prev / Next Folio Controls */}
                        <div className="relative mt-6 flex items-center justify-between border-t border-[#C59B5F]/22 pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              const total = Math.min(4, stories.length);
                              setActiveStoryIdx((safeIdx - 1 + total) % total);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#C59B5F]/55 bg-[#FDF8F3] px-3.5 py-1.5 font-sans text-[11px] font-semibold text-[#4A3428] transition hover:bg-[#F3E5D0]"
                          >
                            <ChevronLeft className="h-3.5 w-3.5 text-[#C59B5F]" />
                            <span>Sebelumnya</span>
                          </button>
                          <div className="flex items-center gap-1.5">
                            {stories.slice(0, 4).map((_, i) => (
                              <button
                                key={`kr-dot-${i}`}
                                type="button"
                                aria-label={`Pilih bab ${i + 1}`}
                                onClick={() => setActiveStoryIdx(i)}
                                className={`h-1.5 rounded-full transition-all ${
                                  i === safeIdx
                                    ? "w-5 bg-[#154033]"
                                    : "w-1.5 bg-[#C59B5F]/40 hover:bg-[#C59B5F]"
                                }`}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const total = Math.min(4, stories.length);
                              setActiveStoryIdx((safeIdx + 1) % total);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#C59B5F] bg-[#154033] px-3.5 py-1.5 font-sans text-[11px] font-semibold text-[#FDF8F3] transition hover:bg-[#1a4e3e]"
                          >
                            <span>Berikut</span>
                            <ChevronRight className="h-3.5 w-3.5 text-[#E8CFA1]" />
                          </button>
                        </div>
                      </motion.article>
                    </AnimatePresence>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* ==============================================================
              SCENE 4: RANGKAIAN ACARA, COUNTDOWN & LOKASI (TAMAN SARI)
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.events = el;
            }}
            className="relative px-6 pb-24 pt-14 text-center"
          >
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: EASE_ROYAL }}
              className="font-script text-4xl text-[#4A3428]"
            >
              Rangkaian Acara
            </motion.h2>
            <p className="mt-1 font-sans text-xs text-[#7A5E4D]">
              Menuju Hari Bahagia Kami
            </p>

            {/* Staggered Live Countdown Timer */}
            <div className="mt-6 grid grid-cols-4 gap-2.5">
              {[
                { label: "Hari", value: countdown.days },
                { label: "Jam", value: countdown.hours },
                { label: "Menit", value: countdown.minutes },
                { label: "Detik", value: countdown.seconds },
              ].map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.1,
                    ease: EASE_ROYAL,
                  }}
                  className="rounded-2xl border border-[#C59B5F]/45 bg-[#FFFBF5]/82 py-3 shadow-sm backdrop-blur-md"
                >
                  <div className="font-serif text-2xl font-semibold tabular-nums text-[#154033]">
                    {String(item.value).padStart(2, "0")}
                  </div>
                  <div className="mt-0.5 font-sans text-[10px] uppercase tracking-wider text-[#7A5E4D]">
                    {item.label}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* 2 Glassmorphism Event Cards */}
            <div className="mt-7 space-y-5">
              {[
                ...(data?.event1Enabled !== false
                  ? [
                      {
                        ...WEDDING_DATA.event.akad,
                        title: data?.akadTitle?.trim() || WEDDING_DATA.event.akad.title,
                        dayDate:
                          data?.event1Date?.trim() ||
                          data?.akadInfo?.split("·")[0]?.trim() ||
                          WEDDING_DATA.event.akad.dayDate,
                        time:
                          data?.event1Time?.trim() ||
                          data?.akadInfo?.split("·")[1]?.trim() ||
                          WEDDING_DATA.event.akad.time,
                        venue:
                          data?.event1Venue?.trim() ||
                          data?.akadInfo?.split("·")[2]?.trim() ||
                          WEDDING_DATA.event.akad.venue,
                        address:
                          data?.event1Address?.trim() ||
                          data?.akadInfo?.split("·").slice(3).join(", ").trim() ||
                          WEDDING_DATA.event.akad.address,
                        mapsUrl: data?.mapsUrl?.trim() || WEDDING_DATA.event.akad.mapsUrl,
                      },
                    ]
                  : []),
                ...(data?.event2Enabled !== false
                  ? [
                      {
                        ...WEDDING_DATA.event.resepsi,
                        title:
                          data?.resepsiTitle?.trim() ||
                          WEDDING_DATA.event.resepsi.title,
                        dayDate:
                          data?.event2Date?.trim() ||
                          data?.resepsiInfo?.split("·")[0]?.trim() ||
                          WEDDING_DATA.event.resepsi.dayDate,
                        time:
                          data?.event2Time?.trim() ||
                          data?.resepsiInfo?.split("·")[1]?.trim() ||
                          WEDDING_DATA.event.resepsi.time,
                        venue:
                          data?.event2Venue?.trim() ||
                          data?.resepsiInfo?.split("·")[2]?.trim() ||
                          WEDDING_DATA.event.resepsi.venue,
                        address:
                          data?.event2Address?.trim() ||
                          data?.resepsiInfo?.split("·").slice(3).join(", ").trim() ||
                          WEDDING_DATA.event.resepsi.address,
                        mapsUrl: data?.mapsUrl?.trim() || WEDDING_DATA.event.resepsi.mapsUrl,
                      },
                    ]
                  : []),
              ].map(
                (evt, idx) => (
                  <motion.div
                    key={evt.id}
                    initial={{ opacity: 0, y: 35 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.8,
                      delay: idx * 0.12,
                      ease: EASE_ROYAL,
                    }}
                    className="relative overflow-hidden rounded-3xl border border-[#C59B5F]/45 bg-[#FFFBF5]/78 p-5 text-center shadow-sm backdrop-blur-md"
                  >
                    {/* Subtle Gold Shimmer */}
                    <div
                      aria-hidden="true"
                      className="jawa-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#C59B5F]/15 to-transparent"
                    />

                    <h3 className="font-serif text-2xl font-semibold text-[#154033]">
                      {evt.title}
                    </h3>
                    <p className="mt-2 font-sans text-xs font-semibold text-[#4A3428]">
                      {evt.dayDate}
                    </p>
                    <p className="mt-0.5 font-sans text-xs text-[#7A5E4D]">
                      Pukul {evt.time}
                    </p>

                    <div className="my-3 h-px w-full bg-[#C59B5F]/25" />

                    <p className="font-serif text-base font-semibold text-[#4A3428]">
                      {evt.venue}
                    </p>
                    <p className="mt-1 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                      {evt.address}
                    </p>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <a
                        href={evt.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C59B5F] bg-[#154033] px-4 py-2.5 font-sans text-[11px] font-semibold text-[#FDF8F3] transition hover:bg-[#1a4e3e]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#E8CFA1]" />
                        <span>Buka Google Maps</span>
                      </a>
                      <a
                        href={buildGoogleCalendarUrl(evt, coupleDisplay)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C59B5F]/60 bg-[#FDF8F3] px-4 py-2.5 font-sans text-[11px] font-semibold text-[#4A3428] transition hover:bg-[#F3E5D0]"
                      >
                        <CalendarPlus className="h-3.5 w-3.5 text-[#C59B5F]" />
                        <span>Simpan ke Kalender</span>
                      </a>
                    </div>
                  </motion.div>
                )
              )}
            </div>
          </section>

          {/* ==============================================================
              SCENE 5: KERATON ROYAL BENTO & ARCH GALLERY
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.gallery = el;
            }}
            className="relative px-6 py-16"
          >
            <div className="text-center">
              <h2 className="font-script text-4xl text-[#4A3428]">
                Galeri Momen
              </h2>
              <p className="mt-1 font-sans text-xs text-[#7A5E4D]">
                Potret kehangatan menuju hari bahagia
              </p>
            </div>

            <div className="mt-7 grid grid-cols-12 gap-3">
              {galleryItems.map((photo, idx) => {
                const bentoClasses = [
                  "col-span-12 aspect-[16/10] rounded-t-[36px] rounded-b-2xl",
                  "col-span-7 aspect-[4/5] rounded-2xl",
                  "col-span-5 aspect-[3/4] self-end rounded-2xl",
                  "col-span-5 aspect-[3/4] rounded-2xl",
                  "col-span-7 aspect-[4/3] rounded-2xl",
                  "col-span-12 aspect-[21/10] rounded-2xl",
                ];
                const tileClass =
                  bentoClasses[idx % bentoClasses.length] ??
                  "col-span-6 aspect-[4/5] rounded-2xl";
                return (
                  <motion.button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    initial={{ opacity: 0, y: 18, filter: "blur(4px)" }}
                    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    viewport={{ once: true, amount: 0.18 }}
                    transition={{
                      duration: 0.68,
                      delay: (idx % 6) * 0.06,
                      ease: EASE_ROYAL,
                    }}
                    className={`group relative block w-full overflow-hidden border-2 border-[#C59B5F]/45 bg-[#FFFBF5]/85 p-1 shadow-sm transition-colors hover:border-[#C59B5F] ${tileClass}`}
                  >
                    <div className="relative h-full w-full overflow-hidden rounded-[inherit]">
                      <img
                        src={photo.url}
                        alt={photo.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                      />
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#4A3428]/35 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* ==============================================================
              SCENE 6: DRESS CODE & PANDUAN TAMU
             ============================================================== */}
          <section className="relative overflow-hidden px-6 pt-14 pb-28 text-center">
            {/* Top-left & Top-right Floral Corner Accents */}
            <motion.svg
              viewBox="0 0 120 120"
              initial={{ opacity: 0, x: -24, y: -24 }}
              whileInView={{ opacity: 0.45, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.9, ease: EASE_ROYAL }}
              className="amerta-float-slow pointer-events-none absolute left-0 top-0 h-24 w-24 text-[#C59B5F]"
            >
              <path
                d="M0 10 C30 12, 48 34, 58 62 C34 52, 16 32, 0 10 Z"
                fill="currentColor"
                fillOpacity="0.3"
              />
              <circle cx="54" cy="46" r="6" fill="#FFFBF5" />
            </motion.svg>
            <motion.svg
              viewBox="0 0 120 120"
              initial={{ opacity: 0, x: 24, y: -24 }}
              whileInView={{ opacity: 0.45, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.9, ease: EASE_ROYAL }}
              className="amerta-float-slow pointer-events-none absolute right-0 top-0 h-24 w-24 text-[#C59B5F]"
            >
              <path
                d="M120 10 C90 12, 72 34, 62 62 C86 52, 104 32, 120 10 Z"
                fill="currentColor"
                fillOpacity="0.3"
              />
              <circle cx="66" cy="46" r="6" fill="#FFFBF5" />
            </motion.svg>

            <div className="relative z-10 rounded-3xl border border-[#C59B5F]/35 bg-[#FFFBF5]/78 px-5 py-8 shadow-sm backdrop-blur-md">
              <h2 className="font-script text-4xl text-[#4A3428]">
                Dress Code
              </h2>
              <p className="mt-2 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                {WEDDING_DATA.dressCode.description}
              </p>

              <div className="mt-6 flex items-center justify-center gap-4">
                {WEDDING_DATA.dressCode.swatches.map((swatch, idx) => (
                  <motion.div
                    key={swatch.hex}
                    initial={{ scale: 0, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 18,
                      delay: idx * 0.1,
                    }}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span
                      className="h-11 w-11 rounded-full border-2 border-[#C59B5F]/70 shadow-sm"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    <span className="max-w-[64px] font-sans text-[10px] leading-tight text-[#7A5E4D]">
                      {swatch.name}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Breathing Gunungan Ornament */}
              <motion.img
                src={assets.ornamentGunungan}
                alt="Ornamen Gunungan"
                animate={{ scale: [0.98, 1.02, 0.98] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="mx-auto mt-7 h-16 w-auto opacity-85"
              />
            </div>
          </section>

          {/* ==============================================================
              SCENE 7: RSVP, BUKU TAMU & TANDA KASIH
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.rsvp = el;
            }}
            className="relative px-6 py-14"
          >
            {/* Tanda Kasih / Wedding Gift Accordion */}
            <div className="rounded-3xl border border-[#C59B5F]/40 bg-[#FFFBF5]/82 p-5 text-center shadow-sm backdrop-blur-md">
              <h2 className="font-script text-4xl text-[#4A3428]">
                Tanda Kasih
              </h2>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                Doa restu Bapak/Ibu/Saudara/i merupakan karunia terindah bagi
                kami. Namun apabila berkenan memberikan tanda kasih, dapat
                melalui tautan berikut:
              </p>

              <button
                type="button"
                onClick={() => setGiftExpanded((v) => !v)}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#C59B5F] bg-[#154033] px-5 py-2.5 font-sans text-xs font-semibold text-[#FDF8F3] shadow-sm transition hover:bg-[#1a4e3e]"
              >
                <Gift className="h-3.5 w-3.5 text-[#E8CFA1]" />
                <span>
                  {giftExpanded ? "Tutup Tanda Kasih" : "Kirim Tanda Kasih"}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {giftExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.4, ease: EASE_ROYAL }}
                    className="overflow-hidden"
                  >
                    <div className="mt-5 space-y-3 text-left">
                      {resolveGiftAccounts(
                        data,
                        data?.emptyWhenBlank
                          ? []
                          : WEDDING_DATA.gift.accounts.map((a) => ({
                              bankName: a.bank,
                              accountNumber: a.accountNumber,
                              accountHolder: a.accountHolder,
                            })),
                        coupleDisplay
                      ).map((acc, accIdx) => (
                        <div
                          key={`${acc.bankName}-${acc.accountNumber}-${accIdx}`}
                          className="rounded-2xl border border-[#C59B5F]/35 bg-[#FDF8F3] p-4"
                        >
                          <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#154033]">
                            {acc.bankName}
                          </p>
                          <p className="mt-1 font-serif text-xl font-semibold tracking-wide text-[#4A3428]">
                            {acc.accountNumber}
                          </p>
                          <p className="font-sans text-xs text-[#7A5E4D]">
                            a.n. {acc.accountHolder}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyAccount(acc.accountNumber)}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#C59B5F]/60 bg-[#FFFBF5] px-3.5 py-1.5 font-sans text-[11px] font-semibold text-[#4A3428] transition hover:bg-[#F3E5D0]"
                          >
                            <Copy className="h-3 w-3 text-[#C59B5F]" />
                            <span>Salin Nomor Rekening</span>
                          </button>
                        </div>
                      ))}

                      {(() => {
                        const shipping = resolveGiftShipping(
                          data,
                          data?.emptyWhenBlank
                            ? undefined
                            : {
                                recipientName: WEDDING_DATA.gift.shippingRecipient,
                                address: WEDDING_DATA.gift.shippingAddress,
                              }
                        );
                        if (!shipping) return null;
                        const fullAddress = [
                          shipping.recipientName,
                          shipping.phone,
                          shipping.address,
                        ]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <div className="rounded-2xl border border-[#C59B5F]/35 bg-[#FDF8F3] p-4">
                            <p className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#154033]">
                              Alamat Kirim Kado
                            </p>
                            {shipping.recipientName ? (
                              <p className="mt-1 font-sans text-xs font-medium text-[#4A3428]">
                                Penerima: {shipping.recipientName}
                                {shipping.phone ? ` (${shipping.phone})` : ""}
                              </p>
                            ) : null}
                            <p className="mt-0.5 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                              {shipping.address}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleCopyAccount(fullAddress)}
                              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C59B5F]/60 bg-[#FFFBF5] px-3.5 py-1.5 font-sans text-[11px] font-semibold text-[#4A3428] transition hover:bg-[#F3E5D0]"
                            >
                              <Copy className="h-3 w-3 text-[#C59B5F]" />
                              <span>Salin Alamat</span>
                            </button>
                          </div>
                        );
                      })()}

                      {(() => {
                        const waUrl = buildGiftConfirmWaUrl(
                          data?.giftConfirmWaNumber,
                          coupleDisplay
                        );
                        if (!waUrl) return null;
                        return (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#C59B5F] bg-[#154033] px-5 py-2.5 font-sans text-xs font-semibold text-[#FDF8F3] shadow-sm transition hover:bg-[#1a4e3e]"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-[#E8CFA1]" />
                            <span>Konfirmasi via WhatsApp</span>
                          </a>
                        );
                      })()}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RSVP Form & Guestbook */}
            <div className="mt-8 rounded-3xl border border-[#C59B5F]/40 bg-[#FFFBF5]/82 p-5 shadow-sm backdrop-blur-md">
              <div className="text-center">
                <h2 className="font-script text-4xl text-[#4A3428]">
                  RSVP &amp; Ucapan
                </h2>
                <p className="mt-1 font-sans text-xs text-[#7A5E4D]">
                  Konfirmasi kehadiran serta kirimkan doa restu
                </p>
              </div>

              <form onSubmit={handleRsvpSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block font-sans text-[11px] font-medium text-[#7A5E4D]">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Contoh: Bapak Budi Santoso"
                    className="w-full rounded-xl border border-[#C59B5F]/45 bg-[#FDF8F3] px-3.5 py-2.5 font-sans text-xs text-[#4A3428] outline-none transition focus:border-[#154033]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-sans text-[11px] font-medium text-[#7A5E4D]">
                      Kehadiran
                    </label>
                    <select
                      value={rsvpAttendance}
                      onChange={(e) =>
                        setRsvpAttendance(
                          e.target.value as "Hadir" | "Tidak Dapat Hadir"
                        )
                      }
                      className="w-full rounded-xl border border-[#C59B5F]/45 bg-[#FDF8F3] px-3 py-2.5 font-sans text-xs text-[#4A3428] outline-none focus:border-[#154033]"
                    >
                      <option value="Hadir">Hadir</option>
                      <option value="Tidak Dapat Hadir">
                        Tidak Dapat Hadir
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-sans text-[11px] font-medium text-[#7A5E4D]">
                      Jumlah Tamu
                    </label>
                    <select
                      value={rsvpGuests}
                      onChange={(e) => setRsvpGuests(e.target.value)}
                      disabled={rsvpAttendance !== "Hadir"}
                      className="w-full rounded-xl border border-[#C59B5F]/45 bg-[#FDF8F3] px-3 py-2.5 font-sans text-xs text-[#4A3428] outline-none disabled:opacity-50 focus:border-[#154033]"
                    >
                      <option value="1">1 Orang</option>
                      <option value="2">2 Orang</option>
                      <option value="3">3 Orang</option>
                      <option value="4">4 Orang</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-sans text-[11px] font-medium text-[#7A5E4D]">
                    Ucapan &amp; Doa Restu
                  </label>
                  <textarea
                    rows={3}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Tuliskan doa terbaik untuk kedua mempelai..."
                    className="w-full rounded-xl border border-[#C59B5F]/45 bg-[#FDF8F3] px-3.5 py-2.5 font-sans text-xs text-[#4A3428] outline-none transition focus:border-[#154033]"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#C59B5F] bg-[#154033] px-5 py-3 font-sans text-xs font-semibold text-[#FDF8F3] shadow-sm transition hover:bg-[#1a4e3e]"
                >
                  <Send className="h-3.5 w-3.5 text-[#E8CFA1]" />
                  <span>Kirim Ucapan</span>
                </button>
              </form>

              {/* Guestbook Wishes List */}
              <div className="mt-6 max-h-72 space-y-3 overflow-y-auto pr-1 scrollbar-hide">
                <AnimatePresence initial={false}>
                  {guestbook.map((entry) => (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.4, ease: EASE_ROYAL }}
                      className="rounded-2xl border border-[#C59B5F]/30 bg-[#FDF8F3]/90 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-base font-semibold text-[#4A3428]">
                          {entry.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-sans text-[10px] font-semibold ${
                            entry.attendance === "Hadir"
                              ? "bg-[#154033]/12 text-[#154033]"
                              : "bg-[#7A5E4D]/15 text-[#7A5E4D]"
                          }`}
                        >
                          {entry.attendance}
                        </span>
                      </div>
                      <p className="mt-1.5 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                        {entry.message}
                      </p>
                      <p className="mt-1.5 font-sans text-[10px] text-[#7A5E4D]/75">
                        {entry.createdAt}
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </section>

          {/* ==============================================================
              SCENE 8: PESAN PENUTUP & GRAND CLOSING GATE (BOOKEND)
             ============================================================== */}
          <section
            ref={(el) => {
              sceneRefs.current.closing = el;
            }}
            className="relative flex min-h-[100dvh] flex-col justify-between px-6 pb-28 pt-16 text-center"
          >
            <div className="mx-auto max-w-sm rounded-3xl border border-[#C59B5F]/35 bg-[#FFFBF5]/78 px-5 py-8 shadow-sm backdrop-blur-md">
              <Heart className="mx-auto h-5 w-5 text-[#C59B5F]" />
              <h2 className="mt-2 font-script text-4xl text-[#4A3428]">
                Matur Nuwun
              </h2>
              <div className="mt-4 space-y-3 font-sans text-xs leading-relaxed text-[#7A5E4D]">
                {(data?.closingQuote?.trim()
                  ? data.closingQuote
                      .split(/\n+/)
                      .map((p) => p.trim())
                      .filter(Boolean)
                  : data?.emptyWhenBlank
                    ? []
                    : WEDDING_DATA.closing.paragraphs
                ).map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              {(() => {
                const signOff =
                  data?.closingQuoteSource !== undefined
                    ? data.closingQuoteSource.trim()
                    : data?.emptyWhenBlank
                      ? ""
                      : WEDDING_DATA.closing.signOff;
                return signOff ? (
                  <p className="mt-5 font-serif text-sm italic text-[#7A5E4D]">
                    {signOff}
                  </p>
                ) : null;
              })()}
              <p className="mt-1 font-script text-3xl text-[#154033]">
                {coupleDisplay}
              </p>

              <button
                type="button"
                onClick={() => setClosingGateActive(true)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#C59B5F]/60 bg-[#FDF8F3] px-4 py-2 font-sans text-[11px] font-semibold text-[#4A3428] transition hover:bg-[#F3E5D0]"
              >
                <span>Lihat Penutup</span>
              </button>
            </div>

            {/* Sentinel for triggering Grand Closing Gate at scroll bottom */}
            <div ref={closingSentinelRef} className="h-16 w-full" />
          </section>
          <AmertaWatermarkFooter
            coupleTitle={coupleDisplay}
            theme={{
              bg: "#154033",
              text: "#FDF8F3",
              muted: "#E8CFA1",
              accent: "#C59B5F",
              border: "rgba(197, 155, 95, 0.35)",
              isDark: true,
            }}
          />
        </div>

        {/* ----------------------------------------------------------------
            SCENE 8 STAGE 2: GRAND CLOSING GEBYOK GATE OVERLAY
           ---------------------------------------------------------------- */}
        <AnimatePresence>
          {closingGateActive && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="sticky bottom-0 left-0 right-0 z-40 -mt-[100dvh] h-[100dvh] w-full overflow-hidden lg:-mt-screen lg:h-screen"
            >
              <img
                src={assets.bgPendopo}
                alt="Latar Penutup Pendopo"
                className="absolute inset-0 h-full w-full object-cover object-bottom"
              />
              <div className="absolute inset-0 bg-[#FDF8F3]/40" />

              {/* Left Closing Gate Leaf */}
              <motion.img
                src={assets.gateGebyok}
                alt="Gerbang Penutup Kiri"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
                style={{ clipPath: "inset(0 50% 0 0)" }}
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                exit={{ x: "-100%" }}
                transition={{ duration: 1.3, ease: EASE_ROYAL }}
              />

              {/* Right Closing Gate Leaf */}
              <motion.img
                src={assets.gateGebyok}
                alt="Gerbang Penutup Kanan"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
                style={{ clipPath: "inset(0 0 0 50%)" }}
                initial={{ x: "100%" }}
                animate={{ x: "0%" }}
                exit={{ x: "100%" }}
                transition={{ duration: 1.3, ease: EASE_ROYAL }}
              />

              {/* Butterflies still gently flapping */}
              <AmbientButterfliesAndPetals />

              {/* Closing Text & Back to Top CTA */}
              <AnimatePresence>
                {closingTextVisible && (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: EASE_ROYAL }}
                    className="relative z-40 flex h-full flex-col items-center justify-between px-6 pb-16 pt-14 text-center"
                  >
                    <div className="rounded-3xl border border-[#C59B5F]/45 bg-[#FFFBF5]/85 px-6 py-5 shadow-md backdrop-blur-md">
                      <img
                        src={assets.ornamentGunungan}
                        alt="Ornamen Gunungan"
                        className="mx-auto mb-2 h-10 w-auto opacity-85"
                      />
                      <h2 className="font-serif text-xl font-semibold uppercase tracking-[0.14em] text-[#4A3428]">
                        {brideFull} &amp; {groomFull}
                      </h2>
                      {(() => {
                        const tag =
                          data?.closingHashtag !== undefined
                            ? data.closingHashtag.trim().replace(/^#/, "")
                            : data?.emptyWhenBlank
                              ? ""
                              : WEDDING_DATA.couple.hashtag;
                        return tag ? (
                          <p className="mt-2 font-sans text-xs font-semibold tracking-wider text-[#154033]">
                            #{tag}
                          </p>
                        ) : null;
                      })()}
                    </div>

                    <button
                      type="button"
                      onClick={handleScrollToTop}
                      className="inline-flex items-center gap-2 rounded-full border border-[#C59B5F] bg-[#154033] px-5 py-2.5 font-sans text-xs font-semibold text-[#FDF8F3] shadow-lg transition hover:bg-[#1a4e3e]"
                    >
                      <ArrowUp className="h-3.5 w-3.5 text-[#E8CFA1]" />
                      <span>Kembali ke Atas</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ----------------------------------------------------------------
            GALLERY LIGHTBOX MODAL (CONTAINED IN RIGHT PANEL VIEWPORT)
           ---------------------------------------------------------------- */}
        <AnimatePresence>
          {lightboxIndex !== null && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="sticky bottom-0 left-0 right-0 z-50 -mt-[100dvh] flex h-[100dvh] w-full items-center justify-center bg-[#2C1E16]/85 p-4 backdrop-blur-sm lg:-mt-screen lg:h-screen"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Tutup galeri"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#C59B5F]/50 bg-[#FFFBF5]/90 text-[#4A3428] shadow-md"
              >
                <X className="h-4 w-4" />
              </button>

              <motion.div
                key={lightboxIndex}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-[#C59B5F]/60 bg-[#FFFBF5] p-1.5 shadow-2xl"
              >
                <img
                  src={galleryItems[lightboxIndex].url}
                  alt={galleryItems[lightboxIndex].alt}
                  className="max-h-[70vh] w-full rounded-2xl object-cover"
                />
                <p className="py-2 text-center font-sans text-xs text-[#7A5E4D]">
                  {galleryItems[lightboxIndex].alt}
                </p>
              </motion.div>

              <div className="absolute inset-x-4 bottom-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null
                        ? 0
                        : (prev - 1 + galleryItems.length) % galleryItems.length
                    )
                  }
                  aria-label="Foto sebelumnya"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C59B5F]/60 bg-[#FFFBF5]/90 text-[#4A3428] shadow-md"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? 0 : (prev + 1) % galleryItems.length
                    )
                  }
                  aria-label="Foto berikutnya"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#C59B5F]/60 bg-[#FFFBF5]/90 text-[#4A3428] shadow-md"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
