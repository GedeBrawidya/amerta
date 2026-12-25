"use client";

/* eslint @next/next/no-img-element: off -- Cloudinary URLs are configured as direct invitation assets. */

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
} from "motion/react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  MessageCircle,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";
import {
  BALINESE_WEDDING_DATA as BALI,
  type WeddingEventItem,
} from "@/src/data/weddingData";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  buildGiftConfirmWaUrl,
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";

const EASE_BALI = [0.16, 1, 0.3, 1] as const;
const RSVP_KEY = "amerta_royal_balinese_rsvp_v2";

interface BalineseHeritageProps {
  data: InvitationData;
}

interface GuestEntry {
  id: string;
  name: string;
  attendance: string;
  guests: number;
  message: string;
}

function OrnamentCorners({
  root,
  sizeClass = "h-12 w-12",
  insetClass = "inset-0",
}: {
  root?: RefObject<HTMLDivElement | null>;
  sizeClass?: string;
  insetClass?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const viewport = { root, once: true, amount: 0.15 };

  const corners = [
    { key: "tl", pos: "left-0 top-0", mirror: "" },
    { key: "tr", pos: "right-0 top-0", mirror: "-scale-x-100" },
    { key: "bl", pos: "bottom-0 left-0", mirror: "-scale-y-100" },
    { key: "br", pos: "bottom-0 right-0", mirror: "-scale-100" },
  ] as const;

  return (
    <div
      className={`pointer-events-none absolute ${insetClass} overflow-hidden`}
      aria-hidden="true"
    >
      {corners.map((corner) => (
        <motion.div
          key={corner.key}
          className={`absolute ${corner.pos}`}
          initial={prefersReducedMotion ? false : { scale: 0.72, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 0.85 }}
          viewport={viewport}
          transition={{ duration: 0.75, ease: EASE_BALI }}
        >
          <img
            src={BALI.assets.ornamenSudut}
            alt=""
            loading="lazy"
            decoding="async"
            className={`${sizeClass} object-contain ${corner.mirror}`}
          />
        </motion.div>
      ))}
    </div>
  );
}

function useRindik(audioUrl: string) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (audioElementRef.current) audioElementRef.current.pause();
    if (audioRef.current && gainRef.current) {
      gainRef.current.gain.setTargetAtTime(
        0.0001,
        audioRef.current.currentTime,
        0.2
      );
    }
    setPlaying(false);
  }, []);

  const startSynth = useCallback(() => {
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = audioRef.current ?? new AudioContextConstructor();
    audioRef.current = context;
    if (context.state === "suspended") void context.resume();
    const master = gainRef.current ?? context.createGain();
    if (!gainRef.current) {
      gainRef.current = master;
      master.connect(context.destination);
    }
    master.gain.setTargetAtTime(0.11, context.currentTime, 0.4);

    const notes = [392, 440, 523.25, 587.33, 523.25, 440, 349.23, 392];
    let step = 0;
    const pluck = () => {
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const noteGain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = notes[step % notes.length];
      step += 1;
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.28, now + 0.025);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      oscillator.connect(noteGain);
      noteGain.connect(master);
      oscillator.start(now);
      oscillator.stop(now + 1.3);
    };
    pluck();
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(pluck, 720);
    setPlaying(true);
  }, []);

  const play = useCallback(() => {
    if (!audioUrl) {
      startSynth();
      return;
    }
    let element = audioElementRef.current;
    if (!element) {
      element = new Audio(audioUrl);
      element.loop = true;
      audioElementRef.current = element;
    }
    void element
      .play()
      .then(() => setPlaying(true))
      .catch(startSynth);
  }, [audioUrl, startSynth]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      audioElementRef.current?.pause();
      if (audioRef.current) void audioRef.current.close();
    },
    []
  );

  return { playing, play, stop, toggle: playing ? stop : play };
}

function calendarHref(event: WeddingEventItem, coupleTitle: string) {
  const start = event.calendarStartIso;
  const end = event.calendarEndIso;
  const title = encodeURIComponent(`Pawiwahan ${coupleTitle} — ${event.title}`);
  const location = encodeURIComponent(`${event.venue}, ${event.address}`);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&location=${location}&ctz=Asia/Makassar`;
}

function contrastTextForHex(hex: string): string {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "#FAF5EC";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#2C241E" : "#FAF5EC";
}

function formatCountdown(target: string) {
  const targetMs = new Date(target).getTime();
  if (Number.isNaN(targetMs)) return [0, 0, 0, 0];
  const diff = Math.max(0, targetMs - Date.now());
  return [
    Math.floor(diff / 86_400_000),
    Math.floor((diff % 86_400_000) / 3_600_000),
    Math.floor((diff % 3_600_000) / 60_000),
    Math.floor((diff % 60_000) / 1_000),
  ];
}

const NAV_ITEMS = [
  { id: "bali-hero", label: "Pembuka" },
  { id: "bali-couple", label: "Mempelai" },
  { id: "bali-story", label: "Kisah Kami" },
  { id: "bali-event", label: "Acara" },
  { id: "bali-gallery", label: "Galeri" },
  { id: "bali-dress", label: "Dress Code" },
  { id: "bali-rsvp", label: "RSVP" },
] as const;

export function PuriUdayanaTemplate({ data }: BalineseHeritageProps) {
  const prefersReducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const lightboxTouchStart = useRef<number | null>(null);

  const { scrollYProgress } = useScroll({
    container: isDesktop ? scrollRef : undefined,
  });

  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [guestLabel, setGuestLabel] = useState(
    data.guestName || "Bapak/Ibu/Saudara/i"
  );
  const [heroSlide, setHeroSlide] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyToss, setStoryToss] = useState<number | null>(null);
  const [eventTab, setEventTab] = useState<"pawiwahan" | "resepsi">(
    "pawiwahan"
  );
  const [countdown, setCountdown] = useState([0, 0, 0, 0]);
  const [galleryGrid, setGalleryGrid] = useState(false);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeSwatch, setActiveSwatch] = useState(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [nearBottom, setNearBottom] = useState(false);
  const [toast, setToast] = useState("");
  const { entries: wishEntries, submitWish } = useInvitationWishes({
    invitationSlug: data?.invitationSlug,
    initialServerWishes: data?.initialWishes,
    demoStorageKey: RSVP_KEY,
    demoFallbackEntries: data?.emptyWhenBlank
      ? []
      : BALI.initialGuestbook.map((g) => ({
          id: g.id,
          name: g.name,
          attendance: g.attendance,
          guests: g.guests,
          eventChoice: "",
          message: g.message,
          createdAt: "Baru saja",
        })),
  });
  const guestbook: GuestEntry[] = useMemo(
    () =>
      wishEntries.map((w) => ({
        id: w.id,
        name: w.name,
        attendance: w.attendance,
        guests: w.guests,
        message: w.message,
      })),
    [wishEntries]
  );
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState("2");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [autoScroll, setAutoScroll] = useState(false);

  const { playing, play, toggle } = useRindik(
    data?.audioUrl?.trim() || BALI.music.audioUrl
  );
  const photos = data?.galleryPhotos?.length
    ? data.galleryPhotos.map((url, idx) => ({
        id: `client-bali-${idx}`,
        url,
        alt: `${data?.coupleTitle || "Pasangan"} — Momen ${idx + 1}`,
        aspect: (idx % 3 === 0 ? "landscape" : "portrait") as
          | "landscape"
          | "portrait",
        objectPosition: "50% 25%",
      }))
    : BALI.assets.galleryPhotos;
  const heroSlides = data?.coverPhoto?.trim()
    ? [
        {
          url: data.coverPhoto.trim(),
          position: "50% 20%",
          alt: `${data?.coupleTitle || "Pasangan"} — Cover`,
        },
      ]
    : [
        {
          url: BALI.assets.coupleMain,
          position: "50% 20%",
          alt: "Arya dan Candra dalam busana Payas Madya Bali",
        },
        {
          url: BALI.assets.coupleAlt,
          position: "50% 30%",
          alt: "Arya dan Candra berjalan di Taman Air Tirta Gangga",
        },
      ];
  const event1Enabled = data?.event1Enabled !== false;
  const event2Enabled = data?.event2Enabled !== false;
  const enabledEvents = useMemo(() => {
    const list: ("pawiwahan" | "resepsi")[] = [];
    if (event1Enabled) list.push("pawiwahan");
    if (event2Enabled) list.push("resepsi");
    return list;
  }, [event1Enabled, event2Enabled]);

  const effectiveEventTab: "pawiwahan" | "resepsi" = enabledEvents.includes(eventTab)
    ? eventTab
    : enabledEvents[0] ?? "pawiwahan";

  const baseEvent =
    effectiveEventTab === "pawiwahan" ? BALI.event.pawiwahan : BALI.event.resepsi;
  const activeEventInfo =
    effectiveEventTab === "pawiwahan" ? data?.akadInfo : data?.resepsiInfo;
  const activeParts = (activeEventInfo || "").split("·").map((s) => s.trim());
  const currentEvent = {
    ...baseEvent,
    title:
      effectiveEventTab === "pawiwahan"
        ? data?.akadTitle?.trim() || baseEvent.title
        : data?.resepsiTitle?.trim() || baseEvent.title,
    dayDate:
      (effectiveEventTab === "pawiwahan"
        ? data?.event1Date?.trim()
        : data?.event2Date?.trim()) ||
      activeParts[0] ||
      baseEvent.dayDate,
    time:
      (effectiveEventTab === "pawiwahan"
        ? data?.event1Time?.trim()
        : data?.event2Time?.trim()) ||
      activeParts[1] ||
      baseEvent.time,
    venue:
      (effectiveEventTab === "pawiwahan"
        ? data?.event1Venue?.trim()
        : data?.event2Venue?.trim()) ||
      activeParts[2] ||
      baseEvent.venue,
    address:
      (effectiveEventTab === "pawiwahan"
        ? data?.event1Address?.trim()
        : data?.event2Address?.trim()) ||
      activeParts.slice(3).join(", ") ||
      baseEvent.address,
    mapsUrl: data?.mapsUrl?.trim() || baseEvent.mapsUrl,
  };
  const hideDemo = Boolean(data?.emptyWhenBlank);
  const countdownTarget =
    data?.targetDateIso?.trim() || (hideDemo ? "" : BALI.event.targetDateIso);
  const rawDressColors = data?.dressCodeColors;
  const dressCodeSwatches = useMemo(() => {
    if (rawDressColors?.length) {
      return rawDressColors.map((swatch, idx) => ({
        name: swatch.name?.trim() || `Warna ${idx + 1}`,
        hex: swatch.hex?.trim() || "#C2954E",
        textColor: contrastTextForHex(swatch.hex?.trim() || "#C2954E"),
        tip:
          BALI.dressCode.swatches[idx]?.tip ||
          "Kenakan busana rapi bernuansa warna pilihan agar serasi bersama keluarga.",
      }));
    }
    return [...BALI.dressCode.swatches];
  }, [rawDressColors]);
  const dressCodeTitle =
    data?.dressCodeTitle?.trim() || (hideDemo ? "Dress Code" : "Warna Kehangatan Bali");
  const dressCodeDescription =
    data?.dressCodeDescription?.trim() ||
    (hideDemo ? "" : BALI.dressCode.description);
  const rawClosingQuote = data?.closingQuote;
  const closingParagraphs = useMemo(() => {
    const raw = rawClosingQuote?.trim();
    if (!raw) return hideDemo ? [] : [...BALI.closing.paragraphs];
    return raw
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [rawClosingQuote, hideDemo]);
  const closingSignOff =
    data?.closingQuoteSource !== undefined
      ? data.closingQuoteSource.trim()
      : hideDemo
        ? ""
        : BALI.closing.signOff;
  const closingGreeting =
    data?.closingGreeting !== undefined
      ? data.closingGreeting.trim()
      : hideDemo
        ? ""
        : "Om Shanti Shanti Shanti Om";
  const closingHashtag =
    data?.closingHashtag !== undefined
      ? data.closingHashtag.trim().replace(/^#/, "")
      : hideDemo
        ? ""
        : BALI.couple.hashtag;
  const title =
    data?.coupleTitle?.trim() ||
    (hideDemo ? "" : `${BALI.couple.groomShort} & ${BALI.couple.brideShort}`);
  const dateLabel =
    data?.eventDateLabel?.trim() || (hideDemo ? "" : BALI.event.dateLabel);
  const locationShort =
    data?.eventLocationLabel?.trim() ||
    (hideDemo ? "" : BALI.event.locationShort);
  const verse = data?.quote3Lines?.trim() || (hideDemo ? "" : BALI.event.verse);
  const verseSource =
    data?.quoteSource?.trim() || (hideDemo ? "" : BALI.event.verseSource);
  const groomFull =
    data?.groomName?.trim() || (hideDemo ? "" : BALI.couple.groomFull);
  const groomParents =
    data?.groomParents?.trim() || (hideDemo ? "" : BALI.couple.groomParents);
  const brideFull =
    data?.brideName?.trim() || (hideDemo ? "" : BALI.couple.brideFull);
  const brideParents =
    data?.brideParents?.trim() || (hideDemo ? "" : BALI.couple.brideParents);
  const viewport = {
    root: isDesktop ? scrollRef : undefined,
    once: true,
    amount: 0.18,
  };

  const rawLoveStories = data?.loveStories;
  const storyList = useMemo(() => {
    if (rawLoveStories?.length) {
      return rawLoveStories.map((s, idx) => ({
        ...BALI.story[idx % BALI.story.length],
        year: s.year,
        title: s.title,
        description: s.body,
        photo: (s as { photo?: string }).photo || BALI.story[idx % BALI.story.length].photo,
      }));
    }
    return BALI.story;
  }, [rawLoveStories]);

  const safeStoryIndex = storyIndex % storyList.length;

  const storyTop = useMemo(() => {
    const count = storyList.length;
    return Array.from(
      { length: count },
      (_, offset) => (safeStoryIndex + offset) % count
    );
  }, [safeStoryIndex, storyList.length]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!opened) return;
    const threshold = 90;
    const checkScroll = () => {
      if (isDesktop && scrollRef.current) {
        const el = scrollRef.current;
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
        setNearBottom(dist < threshold);
      } else {
        const dist =
          document.documentElement.scrollHeight -
          window.scrollY -
          window.innerHeight;
        setNearBottom(dist < threshold);
      }
    };
    const target = isDesktop ? scrollRef.current : window;
    target?.addEventListener("scroll", checkScroll, { passive: true });
    checkScroll();
    return () => target?.removeEventListener("scroll", checkScroll);
  }, [opened, isDesktop]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const toParam = params.get("to")?.trim();
    queueMicrotask(() => {
      if (toParam) {
        setGuestLabel(toParam);
        setRsvpName(toParam);
        return;
      }
      if (data.guestName) {
        setGuestLabel(data.guestName);
      }
    });
  }, [data.guestName]);

  useEffect(() => {
    const updateTimer = () =>
      setCountdown(formatCountdown(countdownTarget));
    updateTimer();
    const id = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(id);
  }, [countdownTarget]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = window.setInterval(
      () => setHeroSlide((slide) => (slide + 1) % heroSlides.length),
      7200
    );
    return () => window.clearInterval(id);
  }, [heroSlides.length, prefersReducedMotion]);

  // Kunci scroll mutlak saat !opened, lalu buka penuh di mobile & desktop setelah dibuka
  useEffect(() => {
    if (!opened) {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      window.scrollTo({ top: 0 });
    } else {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }
    return () => {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [opened]);

  useEffect(() => {
    if (!autoScroll || !opened) return;
    const id = window.setInterval(() => {
      const container = scrollRef.current;
      const scrollTop = isDesktop ? container?.scrollTop ?? 0 : window.scrollY;
      const clientHeight = isDesktop
        ? container?.clientHeight ?? 0
        : window.innerHeight;
      const scrollHeight = isDesktop
        ? container?.scrollHeight ?? 0
        : document.documentElement.scrollHeight;
      if (scrollTop + clientHeight >= scrollHeight - 4) {
        setAutoScroll(false);
        return;
      }
      if (isDesktop) container?.scrollBy({ top: 1, behavior: "instant" });
      else window.scrollBy({ top: 1, behavior: "instant" });
    }, 40);
    return () => window.clearInterval(id);
  }, [autoScroll, isDesktop, opened]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }, []);

  const openInvite = () => {
    if (opening || opened) return;
    setOpening(true);
    play();
    window.setTimeout(
      () => {
        setOpened(true);
        setOpening(false);
        if (isDesktop) scrollRef.current?.scrollTo({ top: 0 });
        else window.scrollTo({ top: 0 });
      },
      prefersReducedMotion ? 0 : 1600
    );
  };

  const scrollToSection = (sectionId: string) => {
    setNavOpen(false);
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const submitRsvp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rsvpName.trim() || !rsvpMessage.trim()) return;
    void submitWish({
      name: rsvpName.trim(),
      attendance: rsvpAttendance,
      guests: Number(rsvpGuests) || 1,
      message: rsvpMessage.trim(),
    }).then((res) => {
      if (!res.ok && res.error) {
        showToast(res.error);
      }
    });
    setRsvpMessage("");
    showToast("Ucapan tersimpan. Terima kasih!");
  };

  const copyAccount = async (accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber.replaceAll(" ", ""));
      showToast("Nomor rekening berhasil disalin!");
    } catch {
      showToast("Tidak dapat menyalin nomor rekening");
    }
  };

  const moveStory = (direction: number) => {
    if (storyToss !== null) return;
    setStoryToss(direction);
    window.setTimeout(
      () => {
        setStoryIndex(
          (index) => (index + direction + storyList.length) % storyList.length
        );
        setStoryToss(null);
      },
      prefersReducedMotion ? 0 : 420
    );
  };

  const safeSwatchIdx = Math.min(activeSwatch, Math.max(0, dressCodeSwatches.length - 1));
  const selectedSwatch = dressCodeSwatches[safeSwatchIdx] ?? BALI.dressCode.swatches[0];

  return (
    <main
      className="bali-theme relative min-h-[100dvh] w-full max-w-full overflow-x-clip bg-[#FAF5EC] text-[#3D2820] lg:flex lg:h-screen lg:min-h-0 lg:overflow-hidden"
      style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}
    >
      {/* ==================== PANEL KIRI DESKTOP (BERSIH TANPA BUNGA) ==================== */}
      <aside className="relative hidden h-screen flex-1 overflow-hidden border-r-2 border-[#C2954E]/45 bg-[#241612] lg:block">
        <div className="absolute inset-0">
          <AnimatePresence mode="sync">
            <motion.img
              key={heroSlide}
              src={heroSlides[heroSlide].url}
              alt={heroSlides[heroSlide].alt}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              style={{ objectPosition: heroSlides[heroSlide].position }}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? {} : { opacity: 0 }}
              transition={{
                opacity: { duration: prefersReducedMotion ? 0 : 1.0 },
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E110E]/88 via-[#1E110E]/25 to-[#1E110E]/12" />

          <img
            src={BALI.assets.bgPatternTile}
            alt=""
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.05] mix-blend-screen"
          />
        </div>

        <div className="pointer-events-none absolute inset-5 z-10 border border-[#C2954E]/35" />
        {(
          [
            "left-5 top-5",
            "right-5 top-5 -scale-x-100",
            "bottom-5 left-5 -scale-y-100",
            "bottom-5 right-5 -scale-100",
          ] as const
        ).map((position) => (
          <img
            key={position}
            src={BALI.assets.ornamenSudut}
            alt=""
            decoding="async"
            className={`pointer-events-none absolute z-20 h-20 w-20 object-contain opacity-90 ${position}`}
          />
        ))}

        <div className="absolute inset-x-12 bottom-12 z-30 flex max-w-xl flex-col items-start text-[#FAF5EC]">
          <motion.img
            src={BALI.assets.medaliMonogram}
            alt=""
            decoding="async"
            className="mb-4 h-16 w-16 object-contain drop-shadow-md"
          />
          <p className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#E6C586]">
            Pawiwahan / The Wedding Of
          </p>
          <h1 className="mt-3 font-cinzel text-5xl leading-[1.08] tracking-[0.04em] drop-shadow xl:text-6xl">
            {title}
          </h1>
          <p className="mt-4 font-allura text-4xl text-[#E6C586]">
            {dateLabel}
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.24em] text-[#FAF5EC]/80">
            {locationShort}
          </p>
          <motion.img
            src={BALI.assets.sectionDivider}
            alt=""
            decoding="async"
            className="mt-5 h-4 w-44 object-contain object-left"
            initial={
              prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }
            }
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: EASE_BALI }}
          />
        </div>
      </aside>

      {/* ==================== PANEL KANAN (MOBILE FULL SCROLL / DESKTOP INNER SCROLL) ==================== */}
      <section className="relative w-full min-w-0 max-w-full overflow-x-clip bg-[#FAF5EC] lg:h-screen lg:w-[440px] lg:max-w-[460px] lg:shrink-0 lg:overflow-hidden lg:shadow-2xl">
        {opened ? (
          <motion.div
            className={`${isDesktop ? "absolute" : "fixed"} right-0 top-0 z-[60] h-full w-[2.5px] origin-top bg-[#C2954E]`}
            style={{ scaleY: scrollYProgress }}
          />
        ) : null}

        {/* ==================== SCENE 0: COVER PEMBUKA ==================== */}
        <AnimatePresence>
          {!opened ? (
            <motion.div
              key="bali-cover"
              className={`${isDesktop ? "absolute" : "fixed"} inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-start overflow-hidden bg-[#F6E9D8] text-[#3D2820] touch-none lg:h-full`}
              initial={{ opacity: 1 }}
              animate={opening ? { opacity: 0 } : { opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                opening
                  ? { delay: 0.8, duration: 0.8, ease: EASE_BALI }
                  : { duration: 0.3 }
              }
            >
              <motion.img
                src={BALI.assets.backBalinese}
                alt="Pelataran Pura Bali"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
                initial={false}
                animate={
                  opening && !prefersReducedMotion
                    ? { scale: 1.0 }
                    : { scale: 1.05 }
                }
                transition={{ duration: 1.15, ease: EASE_BALI }}
              />

              <motion.img
                src={BALI.assets.jepunAtas}
                alt=""
                fetchPriority="high"
                decoding="async"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 max-h-36 w-full object-contain object-top"
                initial={prefersReducedMotion ? false : { y: -24, opacity: 0 }}
                animate={
                  opening && !prefersReducedMotion
                    ? { y: -45, opacity: 0 }
                    : { y: 0, opacity: 1 }
                }
                transition={{ duration: 0.9, ease: EASE_BALI }}
              />

              {/* Sepasang Penjor di tepi luar */}
              <motion.div
                className="pointer-events-none absolute -bottom-2 -left-16 z-[15] h-[58%] max-h-[460px] min-h-[300px] sm:-left-14"
                initial={prefersReducedMotion ? false : { x: -65, opacity: 0 }}
                animate={
                  opening && !prefersReducedMotion
                    ? { x: "-120%", opacity: 0 }
                    : { x: 0, opacity: 0.95 }
                }
                transition={{ duration: 1.05, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.penjor}
                  alt="Penjor Bali kiri"
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-auto origin-bottom object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [-0.7, 0.7, -0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.div
                className="pointer-events-none absolute -bottom-2 -right-16 z-[15] h-[58%] max-h-[460px] min-h-[300px] sm:-right-14"
                initial={prefersReducedMotion ? false : { x: 65, opacity: 0 }}
                animate={
                  opening && !prefersReducedMotion
                    ? { x: "120%", opacity: 0 }
                    : { x: 0, opacity: 0.95 }
                }
                transition={{ duration: 1.05, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.penjor}
                  alt="Penjor Bali kanan"
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-auto origin-bottom -scale-x-100 object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [0.7, -0.7, 0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              {/* Gapura Candi Bentar menapak penuh ke dasar layar */}
              <div className="pointer-events-none absolute -bottom-6 left-1/2 z-20 h-[62%] max-h-[520px] w-[122%] max-w-none -translate-x-1/2">
                <motion.img
                  src={BALI.assets.gapura}
                  alt="Gapura Candi Bentar Bali"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-md"
                  style={{ clipPath: "inset(0 50% 0 0)" }}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { y: 45, scale: 0.94, opacity: 0 }
                  }
                  animate={
                    opening && !prefersReducedMotion
                      ? { x: "-75%", y: 0, scale: 1.3, opacity: 0 }
                      : { x: 0, y: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 1.6, ease: EASE_BALI }}
                />
                <motion.img
                  src={BALI.assets.gapura}
                  alt=""
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-md"
                  style={{ clipPath: "inset(0 0 0 50%)" }}
                  initial={
                    prefersReducedMotion
                      ? false
                      : { y: 45, scale: 0.94, opacity: 0 }
                  }
                  animate={
                    opening && !prefersReducedMotion
                      ? { x: "75%", y: 0, scale: 1.3, opacity: 0 }
                      : { x: 0, y: 0, scale: 1, opacity: 1 }
                  }
                  transition={{ duration: 1.6, ease: EASE_BALI }}
                />
              </div>

              <motion.img
                src={BALI.assets.bungaKamboja}
                alt=""
                fetchPriority="high"
                decoding="async"
                className="pointer-events-none absolute -bottom-2 -left-[4%] z-[25] max-h-24 w-[108%] max-w-none object-contain object-bottom"
                initial={prefersReducedMotion ? false : { y: 40, opacity: 0 }}
                animate={
                  opening && !prefersReducedMotion
                    ? { y: 35, opacity: 0 }
                    : prefersReducedMotion
                    ? { y: 0, opacity: 0.95 }
                    : {
                        y: [0, -3, 0],
                        rotate: [-0.5, 0.5, -0.5],
                        opacity: 0.95,
                      }
                }
                transition={
                  opening
                    ? { duration: 0.6, ease: EASE_BALI }
                    : {
                        y: {
                          duration: 6,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                        rotate: {
                          duration: 6,
                          repeat: Infinity,
                          ease: "easeInOut",
                        },
                        opacity: { duration: 0.8 },
                      }
                }
              />

              {/* Area Teks Cover di 45% langit krem atas */}
              <motion.div
                className="relative z-30 flex w-full max-w-[330px] flex-col items-center px-6 pt-11 text-center sm:pt-14"
                initial={prefersReducedMotion ? false : { y: 16, opacity: 0 }}
                animate={
                  opening && !prefersReducedMotion
                    ? { opacity: 0, y: -20, scale: 0.92 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                transition={{
                  duration: opening ? 0.42 : 0.85,
                  ease: EASE_BALI,
                }}
              >
                <motion.img
                  src={BALI.assets.medaliMonogram}
                  alt=""
                  decoding="async"
                  className="mb-1.5 h-14 w-14 object-contain drop-shadow-sm"
                />
                <p className="font-allura text-3xl text-[#9C4A33]">
                  {BALI.event.greeting}
                </p>
                <h2 className="mt-1 font-cinzel text-3xl font-semibold leading-tight tracking-[0.06em] text-[#3B1D1E]">
                  {title}
                </h2>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#6B5548]">
                  {dateLabel}
                </p>

                <div className="mt-4 w-full rounded-xl border border-[#C2954E]/55 bg-[#FFFBF5]/92 px-4 py-2.5 shadow-sm backdrop-blur-sm">
                  <p className="text-[10px] tracking-wide text-[#6B5548]">
                    Kepada Yth. Bapak/Ibu/Saudara/i
                  </p>
                  <p className="mt-0.5 font-cinzel text-sm font-semibold text-[#3B1D1E]">
                    {guestLabel}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openInvite}
                  className="group relative mt-4 overflow-hidden rounded-full border border-[#C2954E] bg-[#4A1F23] px-8 py-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FAF5EC] shadow-lg transition hover:bg-[#5F282D] active:scale-[0.98]"
                >
                  <span className="relative z-10">Buka Undangan</span>
                  <span className="absolute inset-y-0 left-[-45%] w-1/3 -skew-x-12 bg-white/25 transition-all duration-700 group-hover:left-[125%]" />
                </button>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* ==================== SCROLL CONTAINER (FIX MOBILE: NATIVE WINDOW SCROLL SAAT OPENED) ==================== */}
        <div
          ref={scrollRef}
          className={`scrollbar-hide relative w-full min-w-0 max-w-full overflow-x-clip bg-[#FAF5EC] scroll-smooth ${
            opened
              ? "min-h-[100dvh] lg:h-full lg:overflow-y-auto lg:overscroll-contain"
              : "h-[100dvh] overflow-hidden touch-none lg:h-full lg:overflow-hidden"
          }`}
        >
          <div
            className="pointer-events-none absolute inset-0 z-0 bg-[length:160px_160px] opacity-[0.08]"
            style={{ backgroundImage: `url(${BALI.assets.bgPatternTile})` }}
          />

          <div className="relative z-10">
            {/* ==================== SCENE 1: HERO PEMBUKA ==================== */}
            <section
              id="bali-hero"
              className="relative flex h-[100dvh] w-full max-w-full flex-col items-center justify-between overflow-hidden bg-[#F6E9D8] px-8 pb-28 pt-16 text-center text-[#3D2820]"
            >
              <motion.img
                src={BALI.assets.backBalinese}
                alt="Pelataran Pura dan Penjor Bali"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className={`pointer-events-none absolute inset-0 h-full w-full max-w-none object-cover object-bottom ${
                  prefersReducedMotion ? "" : "amerta-ken-burns"
                }`}
              />

              <motion.div
                className="pointer-events-none absolute inset-x-0 top-0 z-10 w-full"
                initial={prefersReducedMotion ? false : { y: -25, opacity: 0 }}
                animate={
                  opened ? { y: 0, opacity: 1 } : { y: -25, opacity: 0 }
                }
                transition={{ duration: 1.0, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.jepunAtas}
                  alt=""
                  decoding="async"
                  className="max-h-36 w-full object-contain object-top"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [-0.5, 0.5, -0.5] }
                  }
                  transition={{
                    duration: 7,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.img
                src={BALI.assets.puraMeru}
                alt=""
                decoding="async"
                className={`pointer-events-none absolute bottom-14 left-1/2 z-10 h-[34%] w-[68%] -translate-x-1/2 object-contain object-bottom opacity-20 ${
                  prefersReducedMotion ? "" : "amerta-float-slow"
                }`}
                initial={false}
                animate={opened ? { y: 0, opacity: 0.2 } : { y: 20, opacity: 0 }}
                transition={{ duration: 1.1, ease: EASE_BALI }}
              />

              <motion.div
                className="pointer-events-none absolute bottom-6 -left-4 z-20 h-44"
                initial={prefersReducedMotion ? false : { x: -45, opacity: 0 }}
                animate={
                  opened ? { x: 0, opacity: 0.95 } : { x: -45, opacity: 0 }
                }
                transition={{ delay: 0.2, duration: 1.0, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.payungTedung}
                  alt=""
                  decoding="async"
                  className="h-full w-auto origin-bottom -scale-x-100 object-contain"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [-0.7, 0.7, -0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.div
                className="pointer-events-none absolute bottom-6 -right-4 z-20 h-44"
                initial={prefersReducedMotion ? false : { x: 45, opacity: 0 }}
                animate={
                  opened ? { x: 0, opacity: 0.95 } : { x: 45, opacity: 0 }
                }
                transition={{ delay: 0.2, duration: 1.0, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.payungTedung}
                  alt=""
                  decoding="async"
                  className="h-full w-auto origin-bottom object-contain"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [0.7, -0.7, 0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.div
                className="relative z-30 mt-6 flex flex-col items-center rounded-3xl bg-[#FAF5EC]/55 px-5 py-4 backdrop-blur-[2px]"
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 14 }
                }
                animate={
                  opened
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 14 }
                }
                transition={{ delay: 0.15, duration: 1.0, ease: EASE_BALI }}
              >
                <p className="font-mono text-[9px] uppercase tracking-[0.34em] text-[#9C4A33]">
                  The Wedding Of
                </p>
                <motion.h2
                  className="mt-2 font-cinzel text-[clamp(2rem,8.5vw,2.7rem)] font-semibold leading-tight text-[#3B1D1E]"
                  initial={
                    prefersReducedMotion
                      ? false
                      : { letterSpacing: "0.06em" }
                  }
                  animate={
                    opened
                      ? { letterSpacing: "0.06em" }
                      : { letterSpacing: "0.06em" }
                  }
                  transition={{ delay: 0.2, duration: 1.1, ease: EASE_BALI }}
                >
                  {title}
                </motion.h2>
                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  decoding="async"
                  className="my-3 h-4 w-44 object-contain"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={opened ? { scaleX: 1 } : { scaleX: 0 }}
                  transition={{ delay: 0.35, duration: 0.8, ease: EASE_BALI }}
                />
                <p className="font-allura text-3xl text-[#9C4A33]">
                  {dateLabel}
                </p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.22em] text-[#6B5548]">
                  {locationShort}
                </p>

                <div className="mt-5 flex flex-col items-center">
                  <motion.img
                    src={BALI.assets.connectorVertical}
                    alt=""
                    decoding="async"
                    className={`h-10 w-4 object-contain ${
                      prefersReducedMotion ? "" : "amerta-float-slow"
                    }`}
                  />
                  <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.24em] text-[#6B5548]">
                    Gulir ke bawah
                  </span>
                </div>
              </motion.div>

              <motion.img
                src={BALI.assets.bungaKamboja}
                alt=""
                decoding="async"
                className="pointer-events-none absolute -bottom-2 -left-[4%] z-30 max-h-24 w-[108%] max-w-none object-contain object-bottom"
              />
            </section>

            {/* ==================== SCENE 2: OM SWASTYASTU, WEDA & PROFIL MEMPELAI ==================== */}
            <section className="relative px-7 pb-10 pt-16 text-center">
              <motion.div
                initial={
                  prefersReducedMotion ? false : { opacity: 0, y: 24 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={viewport}
                transition={{ duration: 0.75, ease: EASE_BALI }}
              >
                <motion.div
                  initial={
                    prefersReducedMotion ? false : { scale: 0.8, opacity: 0 }
                  }
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={viewport}
                  transition={{ type: "spring", stiffness: 200, damping: 18 }}
                >
                  <motion.img
                    src={BALI.assets.canangSari}
                    alt="Canang Sari Bali"
                    loading="lazy"
                    decoding="async"
                    className={`mx-auto h-24 w-24 object-contain ${
                      prefersReducedMotion ? "" : "amerta-breathe"
                    }`}
                  />
                </motion.div>

                <p className="mt-3 font-allura text-4xl text-[#9C4A33]">
                  {BALI.event.greeting}
                </p>
                <p className="mt-3 text-xs leading-6 text-[#6B5548]">
                  Atas Asung Kertha Wara Nugraha Ida Sang Hyang Widhi Wasa /
                  Tuhan Yang Maha Esa, kami bermaksud mengundang
                  Bapak/Ibu/Saudara/i untuk menghadiri upacara Pawiwahan
                  putra-putri kami.
                </p>

                <blockquote className="mt-6 rounded-r-xl border-l-4 border-[#C2954E] bg-[#FFFBF5]/90 px-4 py-4 text-left text-[11px] leading-6 text-[#5B463B] shadow-sm">
                  “{verse}”
                  <span className="mt-2 block font-mono text-[9px] uppercase tracking-widest text-[#9C4A33]">
                    — {verseSource}
                  </span>
                </blockquote>

                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="mx-auto mt-8 h-4 w-48 object-contain"
                  initial={
                    prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }
                  }
                  whileInView={{ scaleX: 1, opacity: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.8, ease: EASE_BALI }}
                />
              </motion.div>
            </section>

            {/* Profil Mempelai */}
            <section id="bali-couple" className="relative px-6 pb-16 pt-2">
              <p className="text-center font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                Mempelai
              </p>
              <h2 className="mt-2 text-center font-cinzel text-2xl text-[#3B1D1E]">
                Dua Hati, Satu Dharma
              </h2>

              {/* Mempelai Pria */}
              <motion.article
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, x: -42, rotate: -2.5 }
                }
                whileInView={{ opacity: 1, x: 0, rotate: 0 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_BALI }}
                whileHover={
                  prefersReducedMotion ? undefined : { rotateY: -4, scale: 1.02 }
                }
                className="relative mx-auto mt-8 max-w-[330px] rounded-3xl border border-[#C2954E]/40 bg-[#FFFBF5]/85 px-5 py-7 text-center shadow-[0_14px_34px_-16px_rgba(59,29,30,0.22)] backdrop-blur-sm"
              >
                <div className="relative mx-auto h-[310px] w-[250px]">
                  <div className="absolute inset-x-[22%] bottom-[15%] top-[16.5%] overflow-hidden rounded-[14px] bg-[#E8D8C3]">
                    <img
                      src={data?.groomPhoto?.trim() || BALI.assets.groomSolo}
                      alt={groomFull}
                      loading="lazy"
                      decoding="async"
                      style={
                        data?.groomPhoto?.trim()
                          ? undefined
                          : {
                              objectPosition: "76% 22%",
                              transform: "scale(1.68)",
                              transformOrigin: "76% 24%",
                            }
                      }
                      className={`h-full w-full object-cover ${
                        data?.groomPhoto?.trim() ? "object-top" : ""
                      }`}
                    />
                  </div>
                  <img
                    src={BALI.assets.bingkaiPatra}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
                  />
                </div>
                <p className="mt-3 font-allura text-3xl text-[#9C4A33]">
                  Mempelai Pria
                </p>
                <h3 className="mt-1 font-cinzel text-lg font-semibold text-[#3B1D1E]">
                  {groomFull}
                </h3>
                <p className="mt-2 text-[11px] leading-5 text-[#6B5548]">
                  {groomParents}
                  <br />
                  {hideDemo ? null : BALI.couple.groomOrigin}
                </p>
                {(() => {
                  const ig =
                    data?.groomInstagram?.trim() ||
                    (hideDemo ? "" : BALI.couple.groomInstagram);
                  if (!ig) return null;
                  return (
                    <a
                      href={ig.startsWith("http") ? ig : `https://instagram.com/${ig.replace(/^@/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#9C4A33] underline decoration-[#C2954E]/70 underline-offset-4"
                    >
                      Instagram
                    </a>
                  );
                })()}
              </motion.article>

              {/* Penghubung di tengah antara Pria & Wanita */}
              <div className="my-7 flex flex-col items-center gap-2 text-[#C2954E]">
                <motion.img
                  src={BALI.assets.connectorVertical}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-4 origin-top object-contain"
                  initial={prefersReducedMotion ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.65, ease: EASE_BALI }}
                />
                <div className="flex items-center gap-3">
                  <motion.img
                    src={BALI.assets.dotLotus}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`h-8 w-8 object-contain ${
                      prefersReducedMotion ? "" : "amerta-float-slow"
                    }`}
                  />
                  <span className="font-allura text-4xl text-[#9C4A33]">
                    &amp;
                  </span>
                  <motion.img
                    src={BALI.assets.dotLotus}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`h-8 w-8 object-contain ${
                      prefersReducedMotion ? "" : "amerta-float-slow"
                    }`}
                  />
                </div>
                <motion.img
                  src={BALI.assets.connectorVertical}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-10 w-4 origin-top object-contain"
                  initial={prefersReducedMotion ? false : { scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.65, ease: EASE_BALI }}
                />
              </div>

              {/* Mempelai Wanita */}
              <motion.article
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, x: 42, rotate: 2.5 }
                }
                whileInView={{ opacity: 1, x: 0, rotate: 0 }}
                viewport={viewport}
                transition={{ duration: 0.85, ease: EASE_BALI }}
                whileHover={
                  prefersReducedMotion ? undefined : { rotateY: 4, scale: 1.02 }
                }
                className="relative mx-auto max-w-[330px] rounded-3xl border border-[#C2954E]/40 bg-[#FFFBF5]/85 px-5 py-7 text-center shadow-[0_14px_34px_-16px_rgba(59,29,30,0.22)] backdrop-blur-sm"
              >
                <div className="relative mx-auto h-[310px] w-[250px]">
                  <div className="absolute inset-x-[22%] bottom-[15%] top-[16.5%] overflow-hidden rounded-[14px] bg-[#E8D8C3]">
                    <img
                      src={data?.bridePhoto?.trim() || BALI.assets.brideSolo}
                      alt={brideFull}
                      loading="lazy"
                      decoding="async"
                      style={
                        data?.bridePhoto?.trim()
                          ? undefined
                          : {
                              objectPosition: "24% 22%",
                              transform: "scale(1.68)",
                              transformOrigin: "24% 24%",
                            }
                      }
                      className={`h-full w-full object-cover ${
                        data?.bridePhoto?.trim() ? "object-top" : ""
                      }`}
                    />
                  </div>
                  <img
                    src={BALI.assets.bingkaiPatra}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
                  />
                </div>
                <p className="mt-3 font-allura text-3xl text-[#9C4A33]">
                  Mempelai Wanita
                </p>
                <h3 className="mt-1 font-cinzel text-lg font-semibold text-[#3B1D1E]">
                  {brideFull}
                </h3>
                <p className="mt-2 text-[11px] leading-5 text-[#6B5548]">
                  {brideParents}
                  <br />
                  {hideDemo ? null : BALI.couple.brideOrigin}
                </p>
                {(() => {
                  const ig =
                    data?.brideInstagram?.trim() ||
                    (hideDemo ? "" : BALI.couple.brideInstagram);
                  if (!ig) return null;
                  return (
                    <a
                      href={ig.startsWith("http") ? ig : `https://instagram.com/${ig.replace(/^@/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#9C4A33] underline decoration-[#C2954E]/70 underline-offset-4"
                    >
                      Instagram
                    </a>
                  );
                })()}
              </motion.article>
            </section>

            {/* ==================== SCENE 3: OUR STORY (INTERACTIVE STACKED MEMORY DECK) ==================== */}
            <section
              id="bali-story"
              className="relative overflow-hidden bg-[#F2E7D5] px-6 py-16"
            >
              {/* Soft cover photo background with controlled opacity */}
              <img
                src={heroSlides[0]?.url || BALI.assets.coupleMain}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-[0.16]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F2E7D5]/80 via-[#F2E7D5]/55 to-[#F2E7D5]/82"
              />
              <OrnamentCorners
                root={isDesktop ? scrollRef : undefined}
                sizeClass="h-14 w-14"
              />
              <div className="relative z-10 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                  Our Story
                </p>
                <h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">
                  Satu Kisah, Empat Bab
                </h2>
                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="mx-auto mt-3 h-4 w-44 object-contain"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.8, ease: EASE_BALI }}
                />
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#C2954E]/45 bg-[#FFFBF5]/85 px-3.5 py-1 text-[10px] font-medium text-[#6B5548] shadow-xs">
                  <ChevronLeft className="h-3 w-3 text-[#9C4A33]" />
                  <span>Geser kartu atau pilih teratai</span>
                  <ChevronRight className="h-3 w-3 text-[#9C4A33]" />
                </p>

                <div className="relative mx-auto mt-7 h-[335px] max-w-[310px] touch-pan-y">
                  {storyTop
                    .slice()
                    .reverse()
                    .map((storyIndexAtStack, reverseIndex) => {
                      const depth = storyTop.length - 1 - reverseIndex;
                      const story = storyList[storyIndexAtStack] ?? storyList[0];
                      const isTopCard = depth === 0;
                      const rotations = [0, 4.5, -4, 6.5];

                      return (
                        <motion.div
                          key={`${story.year}-${storyIndexAtStack}`}
                          drag={isTopCard ? "x" : false}
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={0.8}
                          onDragEnd={(_, info) => {
                            if (Math.abs(info.offset.x) > 55) {
                              moveStory(info.offset.x < 0 ? 1 : -1);
                            }
                          }}
                          className={`absolute inset-x-4 top-0 h-[315px] ${
                            isTopCard
                              ? "cursor-grab active:cursor-grabbing"
                              : "pointer-events-none"
                          }`}
                          style={{ zIndex: 10 - depth }}
                          initial={false}
                          animate={
                            isTopCard && storyToss !== null
                              ? {
                                  x: storyToss * 230,
                                  y: 22,
                                  rotate: storyToss * 16,
                                  opacity: 0,
                                }
                              : {
                                  x: 0,
                                  scale: 1 - depth * 0.055,
                                  rotate: rotations[depth] ?? 0,
                                  y: depth * 8,
                                  opacity: 1 - depth * 0.09,
                                }
                          }
                          transition={
                            isTopCard && storyToss !== null
                              ? { duration: 0.42, ease: EASE_BALI }
                              : {
                                  type: "spring",
                                  stiffness: 260,
                                  damping: 22,
                                }
                          }
                        >
                          <div className="relative flex h-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-[#C2954E]/55 bg-[#FFFBF5] p-3.5 shadow-lg">
                            <div className="relative flex h-[228px] w-full items-center justify-center">
                              <div className="h-[72%] w-[52%] overflow-hidden rounded-[50%] bg-[#E8D8C3]">
                                <img
                                  src={story.photo}
                                  alt={story.title}
                                  loading="lazy"
                                  decoding="async"
                                  style={{ objectPosition: story.objectPosition }}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <img
                                src={BALI.assets.bingkaiOvalStory}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain"
                              />
                              <div className="absolute right-1 top-1 z-20 flex h-12 w-12 items-center justify-center">
                                <img
                                  src={BALI.assets.medaliMonogram}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className="absolute inset-0 h-full w-full object-contain drop-shadow"
                                />
                                <span className="relative z-10 rounded-full bg-[#3B1D1E]/85 px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#FAF5EC]">
                                  {story.year}
                                </span>
                              </div>
                              {story.title.includes("Lamaran") ? (
                                <motion.img
                                  src={BALI.assets.cincinKamboja}
                                  alt=""
                                  loading="lazy"
                                  decoding="async"
                                  className={`absolute bottom-0 left-1 z-20 h-14 w-14 object-contain drop-shadow ${
                                    prefersReducedMotion ? "" : "amerta-float-sway"
                                  }`}
                                />
                              ) : null}
                            </div>

                            <div
                              className={`pb-1 transition-opacity duration-200 ${
                                isTopCard ? "opacity-100" : "opacity-0"
                              }`}
                            >
                              <span className="block font-mono text-[9px] tracking-[0.2em] text-[#9C4A33]">
                                0{storyIndexAtStack + 1} / 0{storyList.length}
                              </span>
                              <h3 className="mt-0.5 font-cinzel text-sm font-semibold text-[#3B1D1E]">
                                {story.title}
                              </h3>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                </div>

                <div className="mt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => moveStory(-1)}
                    aria-label="Bab sebelumnya"
                    className="rounded-full border border-[#C2954E]/60 bg-[#FFFBF5] p-2 text-[#3B1D1E] shadow-sm transition hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {storyList.map((story, index) => (
                    <button
                      key={story.year}
                      type="button"
                      onClick={() => setStoryIndex(index)}
                      aria-label={`Pilih bab ${story.year}`}
                      className="flex flex-col items-center px-1"
                    >
                      <motion.img
                        src={BALI.assets.dotLotus}
                        alt=""
                        animate={
                          index === storyIndex && !prefersReducedMotion
                            ? { scale: 1.32, rotate: 22, opacity: 1 }
                            : { scale: 0.9, rotate: 0, opacity: 0.45 }
                        }
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 20,
                        }}
                        className="h-6 w-6 object-contain"
                      />
                      <span
                        className={`mt-1 font-mono text-[9px] ${
                          index === storyIndex
                            ? "font-semibold text-[#9C4A33]"
                            : "text-[#6B5548]"
                        }`}
                      >
                        {story.year}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => moveStory(1)}
                    aria-label="Bab berikutnya"
                    className="rounded-full border border-[#C2954E]/60 bg-[#FFFBF5] p-2 text-[#3B1D1E] shadow-sm transition hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={storyIndex}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, y: 10 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.32 }}
                    className="relative mt-5 rounded-2xl border border-[#C2954E]/50 bg-[#FFFBF5]/95 px-7 py-6 text-left shadow-sm"
                  >
                    <OrnamentCorners
                      root={isDesktop ? scrollRef : undefined}
                      sizeClass="h-9 w-9"
                    />
                    <p className="relative z-10 font-mono text-[9px] uppercase tracking-[0.2em] text-[#9C4A33]">
                      Bab 0{safeStoryIndex + 1} · {storyList[safeStoryIndex].year}
                    </p>
                    <h3 className="relative z-10 mt-1 font-cinzel text-lg font-semibold text-[#3B1D1E]">
                      {storyList[safeStoryIndex].title}
                    </h3>
                    <p className="relative z-10 mt-2 text-xs leading-6 text-[#5B463B]">
                      {storyList[safeStoryIndex].description}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </section>

            {/* ==================== SCENE 4: RANGKAIAN ACARA & COUNTDOWN (CLEAN FRONT-FACING PURA MERU) ==================== */}
            <section
              id="bali-event"
              className="relative overflow-hidden bg-[#3B1D1E] px-6 py-16 text-[#FAF5EC]"
            >
              <img
                src={BALI.assets.bgPatternTile}
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.05]"
              />

              {/* Satu aset menghadap depan (Pura Meru) dengan ukuran seimbang & opacity lembut — tidak rame */}
              <motion.img
                src={BALI.assets.puraMeru}
                alt=""
                loading="lazy"
                decoding="async"
                className={`pointer-events-none absolute left-1/2 top-8 z-0 h-56 w-56 -translate-x-1/2 object-contain opacity-20 ${
                  prefersReducedMotion ? "" : "amerta-float-slow"
                }`}
                initial={
                  prefersReducedMotion ? false : { y: 18, opacity: 0 }
                }
                whileInView={{ y: 0, opacity: 0.2 }}
                viewport={viewport}
                transition={{ duration: 0.9, ease: EASE_BALI }}
              />

              <div className="relative z-10 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#E6C586]">
                  Rangkaian Acara
                </p>
                <h2 className="mt-2 font-cinzel text-2xl">Menuju Pawiwahan</h2>
                <p className="mt-1.5 text-[10px] tracking-[0.18em] text-white/75">
                  {dateLabel}
                </p>

                {/* 4 Kotak Countdown Odometer */}
                <div className="mt-7 grid grid-cols-4 gap-2">
                  {["Hari", "Jam", "Menit", "Detik"].map((label, index) => (
                    <div
                      key={label}
                      className="overflow-hidden rounded-lg border border-[#C2954E]/50 bg-[#2A1415]/85 py-3 shadow-inner backdrop-blur-xs"
                    >
                      <AnimatePresence mode="popLayout">
                        <motion.span
                          key={countdown[index]}
                          initial={
                            prefersReducedMotion
                              ? false
                              : { y: -14, opacity: 0 }
                          }
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ y: 14, opacity: 0 }}
                          transition={{ duration: 0.28 }}
                          className="block font-cinzel text-xl tabular-nums text-[#FAF5EC]"
                        >
                          {String(countdown[index]).padStart(2, "0")}
                        </motion.span>
                      </AnimatePresence>
                      <span className="mt-1 block font-mono text-[8px] uppercase tracking-widest text-[#E6C586]">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>

                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="mx-auto my-7 h-4 w-44 object-contain opacity-85"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.8, ease: EASE_BALI }}
                />

                {/* Tab Switcher (only shown when more than 1 event is enabled) */}
                {enabledEvents.length > 1 && (
                  <div className="flex rounded-xl border border-[#C2954E]/50 bg-[#2A1415]/70 p-1">
                    {enabledEvents.map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setEventTab(tab)}
                        className={`relative flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                          effectiveEventTab === tab
                            ? "text-[#2B2420]"
                            : "text-[#FAF5EC]/75"
                        }`}
                      >
                        {effectiveEventTab === tab ? (
                          <motion.span
                            layoutId="baliEventTab"
                            className="absolute inset-0 rounded-lg bg-[#C2954E]"
                            transition={{
                              type: "spring",
                              stiffness: 300,
                              damping: 28,
                            }}
                          />
                        ) : null}
                        <img
                          src={
                            tab === "pawiwahan"
                              ? BALI.assets.canangSari
                              : BALI.assets.cincinKamboja
                          }
                          alt=""
                          className="relative z-10 h-6 w-6 object-contain"
                        />
                        <span className="relative z-10">
                          {tab === "pawiwahan"
                            ? data?.akadTitle?.trim() || "Pawiwahan"
                            : data?.resepsiTitle?.trim() || "Resepsi"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {enabledEvents.length > 0 && (
                <AnimatePresence mode="wait">
                  <motion.article
                    key={currentEvent.id}
                    initial={
                      prefersReducedMotion
                        ? false
                        : { opacity: 0, rotateY: -8, y: 10 }
                    }
                    animate={{ opacity: 1, rotateY: 0, y: 0 }}
                    exit={{ opacity: 0, rotateY: 8, y: -8 }}
                    transition={{ duration: 0.32 }}
                    className="relative mt-4 overflow-hidden rounded-2xl border border-[#C2954E]/45 bg-[#2A1415]/85 p-5 text-left shadow-lg"
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E6C586]/12 to-transparent ${
                        prefersReducedMotion ? "" : "amerta-shimmer-sweep"
                      }`}
                    />
                    <h3 className="font-cinzel text-lg text-[#E6C586]">
                      {currentEvent.title}
                    </h3>
                    <p className="mt-4 flex gap-2.5 text-xs leading-5">
                      <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#C2954E]" />
                      <span>
                        {currentEvent.dayDate}
                        <br />
                        {currentEvent.time}
                      </span>
                    </p>
                    <p className="mt-3 flex gap-2.5 text-xs leading-5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C2954E]" />
                      <span>
                        <strong>{currentEvent.venue}</strong>
                        <br />
                        <span className="text-white/80">
                          {currentEvent.address}
                        </span>
                      </span>
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <a
                        href={currentEvent.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#C2954E] bg-[#C2954E]/15 px-4 py-2 text-[9px] font-semibold uppercase tracking-wider text-[#E6C586] transition hover:bg-[#C2954E]/25"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Petunjuk Arah
                      </a>
                      <a
                        href={calendarHref(currentEvent, title)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-[9px] font-semibold uppercase tracking-wider text-white/90 transition hover:border-white/55"
                      >
                        <CalendarDays className="h-3.5 w-3.5" />
                        Simpan Kalender
                      </a>
                    </div>
                  </motion.article>
                </AnimatePresence>
                )}
              </div>
            </section>

            {/* ==================== SCENE 5: GALERI MOMEN ==================== */}
            <section id="bali-gallery" className="overflow-hidden py-16">
              <div className="px-7 text-center">
                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="mx-auto h-4 w-44 object-contain"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.8, ease: EASE_BALI }}
                />
                <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                  Galeri Momen
                </p>
                <h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">
                  Jejak Kebersamaan
                </h2>
                <button
                  type="button"
                  onClick={() => setGalleryGrid((value) => !value)}
                  className="mt-4 rounded-full border border-[#C2954E]/60 bg-[#FFFBF5] px-4 py-1.5 text-[9px] font-semibold uppercase tracking-widest text-[#6B5548] shadow-sm transition hover:bg-white"
                >
                  {galleryGrid ? "Mode Marquee" : "Lihat Semua Grid"}
                </button>
              </div>

              {galleryGrid ? (
                <div className="mt-6 grid grid-cols-12 gap-2.5 px-5">
                  {photos.map((photo, index) => {
                    const bentoClasses = [
                      "col-span-12 aspect-[16/10] rounded-t-3xl rounded-b-xl",
                      "col-span-7 aspect-[4/5] rounded-2xl",
                      "col-span-5 aspect-[3/4] self-end rounded-2xl",
                      "col-span-5 aspect-[3/4] rounded-2xl",
                      "col-span-7 aspect-[4/3] rounded-2xl",
                      "col-span-6 aspect-[4/5] rounded-2xl",
                      "col-span-6 aspect-[4/5] mt-3 rounded-2xl",
                    ];
                    const tileClass =
                      bentoClasses[index % bentoClasses.length] ??
                      "col-span-6 aspect-[4/5] rounded-2xl";
                    return (
                      <motion.button
                        key={photo.id}
                        type="button"
                        onClick={() => setLightboxIndex(index)}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { opacity: 0, y: 16, scale: 0.97 }
                        }
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={viewport}
                        transition={{
                          duration: 0.6,
                          delay: (index % 6) * 0.05,
                          ease: EASE_BALI,
                        }}
                        className={`group relative overflow-hidden border border-[#C2954E]/45 bg-[#FFFBF5] p-1 shadow-sm ${tileClass}`}
                      >
                        <div className="relative h-full w-full overflow-hidden rounded-[inherit] bg-[#E9DAC5]">
                          <img
                            src={photo.url}
                            alt={photo.alt}
                            loading="lazy"
                            decoding="async"
                            style={{
                              objectPosition: photo.objectPosition ?? "50% 25%",
                            }}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                          />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-7 space-y-3 overflow-hidden">
                  {[1, -1].map((direction) => {
                    const rowPhotos =
                      direction > 0 ? photos : [...photos].reverse();
                    return (
                      <div
                        key={direction}
                        className="amerta-marquee-row overflow-hidden py-1"
                        onMouseEnter={() => setGalleryPaused(true)}
                        onMouseLeave={() => setGalleryPaused(false)}
                        onTouchStart={() => setGalleryPaused(true)}
                        onTouchEnd={() => setGalleryPaused(false)}
                      >
                        <div
                          className={`flex w-max gap-3 px-1.5 ${
                            prefersReducedMotion
                              ? ""
                              : direction > 0
                                ? "amerta-marquee-x"
                                : "amerta-marquee-x-rev"
                          }`}
                          style={
                            galleryPaused
                              ? { animationPlayState: "paused" }
                              : undefined
                          }
                        >
                          {[...rowPhotos, ...rowPhotos].map((photo, index) => {
                            const realIndex = photos.findIndex(
                              (item) => item.id === photo.id
                            );
                            const isArch =
                              photo.aspect !== "landscape" && index % 2 === 0;
                            return (
                              <button
                                key={`${direction}-${photo.id}-${index}`}
                                type="button"
                                onClick={() => setLightboxIndex(realIndex)}
                                className={`group shrink-0 overflow-hidden border border-[#C2954E]/45 bg-[#FFFBF5] p-1 shadow-sm transition-transform duration-300 hover:-translate-y-0.5 ${
                                  photo.aspect === "landscape"
                                    ? "h-36 w-52 rounded-2xl"
                                    : isArch
                                      ? "h-40 w-28 rounded-t-full rounded-b-xl"
                                      : "mt-3 h-36 w-28 rounded-2xl"
                                }`}
                              >
                                <div className="h-full w-full overflow-hidden rounded-[inherit] bg-[#E9DAC5]">
                                  <img
                                    src={photo.url}
                                    alt={photo.alt}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                      objectPosition:
                                        photo.objectPosition ?? "50% 25%",
                                    }}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ==================== SCENE 6: DRESS CODE ==================== */}
            <section
              id="bali-dress"
              className="relative overflow-hidden bg-[#F2E7D5] px-6 py-16 text-center"
            >
              <img
                src={BALI.assets.jepunAtas}
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-x-0 top-0 max-h-36 w-full object-contain object-top opacity-65"
              />

              <div className="relative z-10">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                  Dress Code
                </p>
                <h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">
                  {dressCodeTitle}
                </h2>

                <div className="mt-8 flex h-48 items-end justify-center">
                  {dressCodeSwatches.map((swatch, index) => {
                    const isActive = safeSwatchIdx === index;
                    const total = dressCodeSwatches.length;
                    const angle =
                      total <= 1
                        ? 0
                        : -24 + (48 / Math.max(1, total - 1)) * index;
                    return (
                      <motion.button
                        key={`${swatch.name}-${swatch.hex}-${index}`}
                        type="button"
                        onClick={() => setActiveSwatch(index)}
                        initial={
                          prefersReducedMotion
                            ? false
                            : { rotate: 0, y: 40, opacity: 0 }
                        }
                        whileInView={{
                          rotate: angle,
                          y: isActive ? -18 : 0,
                          scale: isActive ? 1.06 : 1,
                          opacity: 1,
                        }}
                        viewport={viewport}
                        transition={{
                          duration: 0.55,
                          delay: index * 0.08,
                          ease: EASE_BALI,
                        }}
                        className="relative -ml-3 h-40 w-[78px] origin-bottom rounded-t-[45px] border-2 border-[#C2954E]/75 shadow-md first:ml-0"
                        style={{
                          backgroundColor: swatch.hex,
                          zIndex: isActive ? 30 : 10 + index,
                        }}
                        aria-label={swatch.name}
                      >
                        <span
                          className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-semibold tracking-wide"
                          style={{ color: swatch.textColor }}
                        >
                          {swatch.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mx-auto mt-6 max-w-[320px] rounded-xl border border-[#C2954E]/45 bg-[#FFFBF5]/90 px-4 py-3 shadow-sm">
                  <div className="flex items-center justify-center gap-2">
                    <img
                      src={BALI.assets.dotLotus}
                      alt=""
                      className="h-4 w-4 object-contain"
                    />
                    <span className="font-cinzel text-xs font-semibold text-[#3B1D1E]">
                      {selectedSwatch.name}
                    </span>
                    <img
                      src={BALI.assets.dotLotus}
                      alt=""
                      className="h-4 w-4 object-contain"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] leading-5 text-[#6B5548]">
                    {selectedSwatch.tip}
                  </p>
                </div>

                <p className="mx-auto mt-4 max-w-[290px] text-xs leading-5 text-[#6B5548]">
                  {dressCodeDescription}
                </p>

                <motion.div
                  className="mt-6"
                  initial={
                    prefersReducedMotion ? false : { scale: 0.8, opacity: 0 }
                  }
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={viewport}
                  transition={{ type: "spring", stiffness: 200, damping: 18 }}
                >
                  <motion.img
                    src={BALI.assets.canangSari}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="mx-auto h-20 w-20 object-contain"
                  />
                </motion.div>
              </div>
            </section>

            {/* ==================== SCENE 7: TANDA KASIH (AMPLOP SEGEL ROYAL BALI) ==================== */}
            <section id="bali-gift" className="px-6 py-16 text-center">
              <motion.img
                src={BALI.assets.cincinKamboja}
                alt=""
                loading="lazy"
                decoding="async"
                className="mx-auto h-16 w-16 object-contain"
              />
              <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                Tanda Kasih
              </p>
              <h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">
                Wedding Gift
              </h2>
              <p className="mx-auto mt-2 max-w-[300px] text-xs leading-5 text-[#6B5548]">
                Doa restu Anda merupakan karunia terindah. Apabila berkenan
                memberikan tanda kasih, dapat melalui amplop digital di bawah
                ini.
              </p>

              {/* AMPLOP REALISTIS: Satu badan solid, garis lipatan samping-bawah, flap V berbayangan, segel utuh di atas (z-30) */}
              <motion.div
                layout
                className="relative mx-auto mt-8 max-w-[332px] overflow-hidden rounded-2xl border border-[#C2954E]/65 bg-[#3B1D1E] text-[#FAF5EC] shadow-2xl"
              >
                {/* Tekstur patra halus di badan amplop */}
                <img
                  src={BALI.assets.bgPatternTile}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.06] mix-blend-screen"
                />

                {/* Garis lipatan diagonal kiri–kanan khas amplop (terlihat saat tertutup) */}
                {!giftOpen ? (
                  <svg
                    viewBox="0 0 332 240"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 z-0 h-full w-full"
                    aria-hidden="true"
                  >
                    {/* Lipatan samping kiri & kanan */}
                    <polygon
                      points="0,0 166,118 0,240"
                      fill="#311718"
                      fillOpacity="0.6"
                    />
                    <polygon
                      points="332,0 166,118 332,240"
                      fill="#311718"
                      fillOpacity="0.6"
                    />
                    {/* Garis lipatan bawah */}
                    <polyline
                      points="0,240 166,118 332,240"
                      fill="none"
                      stroke="#C2954E"
                      strokeOpacity="0.22"
                      strokeWidth="1"
                    />
                  </svg>
                ) : null}

                {/* Lipatan Segitiga Atas (Flap V) */}
                <motion.div
                  animate={{ height: giftOpen ? 46 : 118 }}
                  transition={{ duration: 0.55, ease: EASE_BALI }}
                  className="relative z-10 w-full overflow-hidden"
                >
                  {/* Bayangan halus di bawah tepi flap V */}
                  <motion.div
                    className="pointer-events-none absolute inset-0 bg-[#1B0B0C]/60"
                    style={{
                      clipPath: "polygon(0 4px, 100% 4px, 50% 100%)",
                    }}
                    animate={{
                      y: giftOpen ? -64 : 0,
                      opacity: giftOpen ? 0 : 1,
                    }}
                    transition={{ duration: 0.55, ease: EASE_BALI }}
                  />

                  {/* Badan Flap V solid */}
                  <motion.div
                    className="absolute inset-0 bg-[#562429]"
                    style={{
                      clipPath: "polygon(0 0, 100% 0, 50% 96%)",
                    }}
                    animate={{
                      y: giftOpen ? -64 : 0,
                      opacity: giftOpen ? 0.35 : 1,
                    }}
                    transition={{ duration: 0.55, ease: EASE_BALI }}
                  />

                  {/* Garis trim emas pada tepi lipatan V */}
                  <svg
                    viewBox="0 0 332 118"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <polyline
                      points="0,0 166,113 332,0"
                      fill="none"
                      stroke="#C2954E"
                      strokeOpacity={giftOpen ? "0.2" : "0.75"}
                      strokeWidth="1.5"
                    />
                  </svg>

                  {/* Header saat amplop sudah dibuka */}
                  <motion.div
                    animate={{
                      opacity: giftOpen ? 1 : 0,
                      y: giftOpen ? 0 : -8,
                    }}
                    transition={{ duration: 0.35 }}
                    className="relative z-10 flex h-full items-center justify-center border-b border-[#C2954E]/30 bg-[#2E1516]/90"
                  >
                    <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-[#E6C586]">
                      Amplop Digital Terbuka
                    </span>
                  </motion.div>
                </motion.div>

                {/* SEGEL MEDALI UTUH DI ATAS UJUNG V (relative z-30 — TIDAK TERPOTONG & BISA DIKLIK!) */}
                <AnimatePresence>
                  {!giftOpen ? (
                    <motion.div
                      key="wax-seal"
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.65, opacity: 0, y: -14 }}
                      transition={{ duration: 0.35, ease: EASE_BALI }}
                      className="relative z-30 -mt-9 flex justify-center"
                    >
                      <button
                        type="button"
                        onClick={() => setGiftOpen(true)}
                        aria-label="Ketuk segel untuk membuka amplop"
                        className="group relative flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#2B1214] shadow-[0_6px_18px_rgba(0,0,0,0.45)] ring-2 ring-[#C2954E]/75 transition hover:scale-105 active:scale-95"
                      >
                        <img
                          src={BALI.assets.medaliMonogram}
                          alt="Segel Monogram"
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-16 object-contain"
                        />
                        <span className="pointer-events-none absolute font-cinzel text-[11px] font-bold tracking-wider text-[#E6C586]">
                          {data?.monogram?.trim() || (hideDemo ? "" : BALI.couple.monogram)}
                        </span>
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Konten Bawah Amplop */}
                <div className="relative z-20 px-5 pb-6 pt-4">
                  <AnimatePresence initial={false}>
                    {giftOpen ? (
                      <motion.div
                        key="gift-letter"
                        initial={{ opacity: 0, y: 26, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: 16, height: 0 }}
                        transition={{ duration: 0.48, ease: EASE_BALI }}
                        className="overflow-hidden"
                      >
                        <div className="mb-5 space-y-3 rounded-xl border border-[#C2954E]/65 bg-[#FFFBF5] p-4 text-left text-[#3B1D1E] shadow-md">
                          {resolveGiftAccounts(
                            data,
                            data?.emptyWhenBlank
                              ? []
                              : BALI.gift.accounts.map((a) => ({
                                  bankName: a.bank,
                                  accountNumber: a.accountNumber,
                                  accountHolder: a.accountHolder,
                                })),
                            title
                          ).map((account, accIdx) => (
                            <div
                              key={`${account.bankName}-${account.accountNumber}-${accIdx}`}
                              className="rounded-lg border border-[#C2954E]/40 bg-[#FAF5EC] p-3.5"
                            >
                              <p className="font-cinzel text-xs font-semibold text-[#9C4A33]">
                                {account.bankName}
                              </p>
                              <p className="mt-1 font-mono text-sm font-bold tracking-wider text-[#3B1D1E]">
                                {account.accountNumber}
                              </p>
                              <p className="text-[10px] text-[#6B5548]">
                                a.n. {account.accountHolder}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  void copyAccount(account.accountNumber)
                                }
                                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#C2954E] bg-[#3B1D1E] px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-wider text-[#E6C586] transition hover:bg-[#52282A]"
                              >
                                <Copy className="h-3 w-3" />
                                Salin Nomor Rekening
                              </button>
                            </div>
                          ))}
                          {(() => {
                            const shipping = resolveGiftShipping(
                              data,
                              data?.emptyWhenBlank
                                ? undefined
                                : {
                                    recipientName: BALI.gift.shippingRecipient,
                                    address: BALI.gift.shippingAddress,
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
                              <div className="rounded-lg border border-[#C2954E]/35 bg-[#F2E7D5]/65 p-3 text-[10px] leading-5 text-[#5B463B]">
                                <p className="font-cinzel text-[10px] font-semibold text-[#9C4A33]">
                                  Kirim Kado
                                </p>
                                {shipping.recipientName ? (
                                  <p className="mt-0.5 font-semibold text-[#3B1D1E]">
                                    {shipping.recipientName}
                                    {shipping.phone ? ` (${shipping.phone})` : ""}
                                  </p>
                                ) : null}
                                <p>{shipping.address}</p>
                                <button
                                  type="button"
                                  onClick={() => void copyAccount(fullAddress)}
                                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#C2954E]/70 bg-[#FFFBF5] px-3 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#3B1D1E] transition hover:bg-[#F2E7D5]"
                                >
                                  <Copy className="h-3 w-3" />
                                  Salin Alamat
                                </button>
                              </div>
                            );
                          })()}
                          {(() => {
                            const waUrl = buildGiftConfirmWaUrl(
                              data?.giftConfirmWaNumber,
                              title
                            );
                            if (!waUrl) return null;
                            return (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#C2954E] bg-[#1C4D3C] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#FAF5EC] transition hover:bg-[#153B2E]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Konfirmasi via WhatsApp
                              </a>
                            );
                          })()}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.p
                        key="gift-hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mb-4 text-[11px] leading-5 text-[#FAF5EC]/80"
                      >
                        Ketuk segel atau tombol di bawah untuk membuka amplop
                        dan melihat detail tanda kasih.
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() => setGiftOpen((value) => !value)}
                    className="rounded-full border border-[#C2954E] bg-[#9C4A33] px-6 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white shadow transition hover:bg-[#813C2B] active:scale-[0.98]"
                  >
                    {giftOpen ? "Tutup Amplop" : "Buka Amplop Tanda Kasih"}
                  </button>
                </div>
              </motion.div>
            </section>
            
            {/* RSVP & Buku Tamu */}
            <section
              id="bali-rsvp"
              className="relative bg-[#F2E7D5] px-6 py-16"
            >
              <div className="relative z-10">
                <p className="text-center font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">
                  Konfirmasi Kehadiran
                </p>
                <h2 className="mt-2 text-center font-cinzel text-2xl text-[#3B1D1E]">
                  RSVP &amp; Buku Tamu
                </h2>
                <motion.img
                  src={BALI.assets.sectionDivider}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="mx-auto mt-3 h-4 w-44 object-contain"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.8, ease: EASE_BALI }}
                />

                <div className="relative mt-7 rounded-2xl border border-[#C2954E]/50 bg-[#FFFBF5] p-6 shadow-sm">
                  <OrnamentCorners
                    root={isDesktop ? scrollRef : undefined}
                    sizeClass="h-11 w-11"
                  />
                  <form
                    onSubmit={submitRsvp}
                    className="relative z-10 space-y-3"
                  >
                    <input
                      required
                      value={rsvpName}
                      onChange={(event) => setRsvpName(event.target.value)}
                      placeholder="Nama Lengkap Anda"
                      className="min-h-11 w-full rounded-lg border border-[#C2954E]/45 bg-[#FAF5EC] px-3.5 text-xs outline-none focus:border-[#9C4A33]"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={rsvpAttendance}
                        onChange={(event) =>
                          setRsvpAttendance(event.target.value)
                        }
                        className="min-h-11 rounded-lg border border-[#C2954E]/45 bg-[#FAF5EC] px-3 text-xs outline-none"
                      >
                        <option>Hadir</option>
                        <option>Masih Ragu</option>
                        <option>Berhalangan</option>
                      </select>
                      <select
                        value={rsvpGuests}
                        onChange={(event) => setRsvpGuests(event.target.value)}
                        className="min-h-11 rounded-lg border border-[#C2954E]/45 bg-[#FAF5EC] px-3 text-xs outline-none"
                      >
                        <option value="1">1 tamu</option>
                        <option value="2">2 tamu</option>
                        <option value="3">3 tamu</option>
                        <option value="4">4 tamu</option>
                      </select>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={rsvpMessage}
                      onChange={(event) => setRsvpMessage(event.target.value)}
                      placeholder="Tuliskan doa restu untuk kedua mempelai..."
                      className="w-full rounded-lg border border-[#C2954E]/45 bg-[#FAF5EC] px-3.5 py-3 text-xs outline-none focus:border-[#9C4A33]"
                    />
                    <button
                      type="submit"
                      className="flex min-h-11 w-full items-center justify-center rounded-full bg-[#4A1F23] text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FAF5EC] shadow transition hover:bg-[#61292E]"
                    >
                      Kirim Doa &amp; Ucapan
                    </button>
                  </form>
                </div>

                <div className="mt-6 space-y-3">
                  {guestbook.map((entry) => (
                    <motion.article
                      key={entry.id}
                      initial={
                        prefersReducedMotion
                          ? false
                          : { opacity: 0, y: -10, scale: 0.98 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="flex gap-3 rounded-xl border border-[#C2954E]/40 bg-[#FFFBF5] p-3.5 shadow-sm"
                    >
                      <img
                        src={BALI.assets.dotLotus}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="mt-0.5 h-5 w-5 shrink-0 object-contain"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="font-cinzel text-xs font-semibold text-[#3B1D1E]">
                            {entry.name}
                          </h3>
                          <span className="rounded-full bg-[#F2E7D5] px-2 py-0.5 text-[9px] font-medium text-[#9C4A33]">
                            {entry.attendance} · {entry.guests} tamu
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-5 text-[#5B463B]">
                          {entry.message}
                        </p>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </div>
            </section>

            {/* ==================== SCENE 8: PENUTUP (PENJOR & PAYUNG DI BELAKANG KARTU) ==================== */}
            <footer className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#F6E9D8] px-6 pb-28 pt-20 text-center text-[#3D2820]">
              {/* Background Watercolor Bali (z-0) */}
              <img
                src={BALI.assets.backBalinese}
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom"
              />

              {/* Ranting Jepun Sudut Atas (z-10) */}
              <img
                src={BALI.assets.jepunAtas}
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-auto w-full object-cover object-top"
              />

              {/* Sepasang Penjor DI BELAKANG KARTU (z-15) */}
              <motion.div
                className="pointer-events-none absolute -bottom-2 -left-16 z-[15] h-[58%] max-h-[460px] min-h-[300px] sm:-left-14"
                initial={prefersReducedMotion ? false : { x: -60, opacity: 0 }}
                whileInView={{ x: 0, opacity: 0.92 }}
                viewport={viewport}
                transition={{ duration: 1.1, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.penjor}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-auto origin-bottom object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [-0.7, 0.7, -0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.div
                className="pointer-events-none absolute -bottom-2 -right-16 z-[15] h-[58%] max-h-[460px] min-h-[300px] sm:-right-14"
                initial={prefersReducedMotion ? false : { x: 60, opacity: 0 }}
                whileInView={{ x: 0, opacity: 0.92 }}
                viewport={viewport}
                transition={{ duration: 1.1, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.penjor}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-auto origin-bottom -scale-x-100 object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [0.7, -0.7, 0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              {/* Sepasang Payung Tedung DI BELAKANG KARTU (z-18) */}
              <motion.div
                className="pointer-events-none absolute bottom-6 -left-4 z-[18] h-44"
                initial={prefersReducedMotion ? false : { x: -40, opacity: 0 }}
                whileInView={{ x: 0, opacity: 0.95 }}
                viewport={viewport}
                transition={{ delay: 0.15, duration: 1.0, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.payungTedung}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-auto origin-bottom -scale-x-100 object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [-0.7, 0.7, -0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              <motion.div
                className="pointer-events-none absolute bottom-6 -right-4 z-[18] h-44"
                initial={prefersReducedMotion ? false : { x: 40, opacity: 0 }}
                whileInView={{ x: 0, opacity: 0.95 }}
                viewport={viewport}
                transition={{ delay: 0.15, duration: 1.0, ease: EASE_BALI }}
              >
                <motion.img
                  src={BALI.assets.payungTedung}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-auto origin-bottom object-contain object-bottom"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { rotate: [0.7, -0.7, 0.7] }
                  }
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
              </motion.div>

              {/* KARTU PENUTUP DI LAYER DEPAN (z-25 — 100% BEBAS KETUTUPAN) */}
              <div className="relative z-[25] flex w-full max-w-[300px] flex-col items-center rounded-2xl border border-[#C2954E]/55 bg-[#FFFBF5]/92 px-5 py-6 shadow-lg backdrop-blur-sm">
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? false
                      : { scale: 0.7, rotate: -12, opacity: 0 }
                  }
                  whileInView={{ scale: 1, rotate: 0, opacity: 1 }}
                  viewport={viewport}
                  transition={{ duration: 0.85, ease: EASE_BALI }}
                  className="relative mb-3"
                >
                  <div className="absolute inset-0 rounded-full ring-2 ring-[#C2954E]/55" />
                  <motion.img
                    src={BALI.assets.medaliMonogram}
                    alt="Monogram Arya dan Candra"
                    loading="lazy"
                    decoding="async"
                    className="relative h-16 w-16 object-contain drop-shadow-sm"
                  />
                </motion.div>

                {closingParagraphs.map((paragraph, index) => (
                  <motion.p
                    key={`${index}-${paragraph.slice(0, 16)}`}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 12 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={viewport}
                    transition={{
                      delay: index * 0.14,
                      duration: 0.7,
                      ease: EASE_BALI,
                    }}
                    className="mt-2 text-[11px] leading-5 text-[#5B463B] first:mt-0"
                  >
                    {paragraph}
                  </motion.p>
                ))}

                <p className="mt-3 font-allura text-2xl text-[#9C4A33]">
                  {closingSignOff}
                </p>

                {closingGreeting && (
                  <p className="mt-2 font-allura text-2xl text-[#9C4A33]">
                    {closingGreeting}
                  </p>
                )}
                <h2 className="mt-1 font-cinzel text-xl font-semibold text-[#3B1D1E]">
                  {title}
                </h2>
                {closingHashtag && (
                  <p className="mt-1 font-mono text-[9px] tracking-widest text-[#6B5548]">
                    #{closingHashtag}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setAutoScroll(false);
                    if (isDesktop) {
                      scrollRef.current?.scrollTo({
                        top: 0,
                        behavior: "smooth",
                      });
                    } else {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className="mt-5 rounded-full border border-[#C2954E] bg-[#4A1F23] px-5 py-2.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FAF5EC] shadow transition hover:bg-[#61292E]"
                >
                  Kembali ke Atas
                </button>
              </div>

              {/* Bunga Kamboja Foreground Bawah (z-30, tipis di dasar layar) */}
              <motion.img
                src={BALI.assets.bungaKamboja}
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute -bottom-2 -left-[4%] z-30 max-h-20 w-[108%] max-w-none object-contain object-bottom"
              />
            </footer>
            <AmertaWatermarkFooter
              coupleTitle={title}
              theme={{
                bg: "#2C1517",
                text: "#FAF5EC",
                muted: "#D9C7B7",
                accent: "#E6C586",
                border: "rgba(194, 149, 78, 0.4)",
                isDark: true,
              }}
            />
          </div>
        </div>

        {/* ==================== FLOATING CONTROLS ==================== */}
        {opened ? (
          <div
            className={`${isDesktop ? "absolute" : "fixed"} bottom-4 right-4 z-[70] flex flex-col items-end gap-2 transition-all duration-300 ${
              nearBottom
                ? "pointer-events-none translate-y-3 opacity-0"
                : "translate-y-0 opacity-100"
            }`}
          >
            <AnimatePresence>
              {navOpen ? (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className="mb-1 flex flex-col gap-1 rounded-2xl border border-[#C2954E]/60 bg-[#FFFBF5]/95 p-2 shadow-xl backdrop-blur-md"
                >
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className="rounded-lg px-3.5 py-1.5 text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-[#3B1D1E] transition hover:bg-[#F2E7D5] hover:text-[#9C4A33]"
                    >
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNavOpen((value) => !value)}
                aria-label="Navigasi cepat"
                className="flex h-10 items-center justify-center rounded-full border border-[#C2954E] px-4 text-xs bg-[#FFFBF5]/95 text-[#3B1D1E] shadow-lg backdrop-blur-sm transition hover:bg-white"
              >
                {navOpen ? "×" : "Menu"}
              </button>
              <button
                type="button"
                onClick={() => setAutoScroll((value) => !value)}
                aria-label={
                  autoScroll ? "Matikan auto-scroll" : "Nyalakan auto-scroll"
                }
                className={`flex h-10 w-10 items-center justify-center rounded-full border border-[#C2954E] bg-[#3B1D1E] font-mono text-[8px] font-semibold tracking-wider text-[#E6C586] shadow-lg ${
                  autoScroll ? "ring-2 ring-[#E6C586]/60 animate-pulse" : ""
                }`}
              >
                AUTO
              </button>
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Matikan musik" : "Nyalakan musik"}
                className="flex h-10 items-center justify-center px-4 text-xs rounded-full border border-[#C2954E] bg-[#3B1D1E] text-[#E6C586] shadow-lg"
              >
                {playing ? "Jeda" : "Musik"}
              </button>
            </div>
          </div>
        ) : null}

        {/* ==================== LIGHTBOX GALERI ==================== */}
        <AnimatePresence>
          {lightboxIndex !== null ? (
            <motion.div
              className={`${isDesktop ? "absolute" : "fixed"} inset-0 z-[120] flex items-center justify-center bg-[#201310]/92 p-5 backdrop-blur-sm`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxIndex(null)}
            >
              <OrnamentCorners
                root={isDesktop ? scrollRef : undefined}
                sizeClass="h-14 w-14"
              />
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Tutup lightbox"
                className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#C2954E]/60 bg-[#3B1D1E]/90 text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setLightboxIndex(
                    (lightboxIndex - 1 + photos.length) % photos.length
                  );
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-3 z-20 rounded-full bg-black/40 p-2 text-white"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <motion.img
                key={lightboxIndex}
                src={photos[lightboxIndex].url}
                alt={photos[lightboxIndex].alt}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="relative z-10 max-h-[78vh] max-w-full rounded-xl border border-[#C2954E]/45 object-contain shadow-2xl"
                onTouchStart={(event) => {
                  lightboxTouchStart.current =
                    event.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(event) => {
                  const start = lightboxTouchStart.current;
                  const end = event.changedTouches[0]?.clientX;
                  if (
                    start === null ||
                    end === undefined ||
                    Math.abs(end - start) < 45
                  ) {
                    return;
                  }
                  setLightboxIndex(
                    (index) =>
                      ((index ?? 0) + (end < start ? 1 : -1) + photos.length) %
                      photos.length
                  );
                  lightboxTouchStart.current = null;
                }}
                onClick={(event) => event.stopPropagation()}
              />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % photos.length);
                }}
                aria-label="Foto berikutnya"
                className="absolute right-3 z-20 rounded-full bg-black/40 p-2 text-white"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* ==================== TOAST NOTIFIKASI ==================== */}
        <AnimatePresence>
          {toast ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={`${isDesktop ? "absolute" : "fixed"} bottom-20 left-1/2 z-[130] -translate-x-1/2 whitespace-nowrap rounded-full border border-[#C2954E] bg-[#3B1D1E] px-5 py-2.5 text-xs text-[#FAF5EC] shadow-xl`}
            >
              {toast}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    </main>
  );
}