"use client";

/* eslint @next/next/no-img-element: off -- Cloudinary URLs are configured as direct invitation assets. */

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Pause,
  Play,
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
import type { InvitationData } from "./AmertaPremium-SvaraEditorial";

const EASE_BALI = [0.16, 1, 0.3, 1] as const;
const RSVP_KEY = "amerta_royal_balinese_rsvp_v1";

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

function OrnamentCorners({ root }: { root?: RefObject<HTMLDivElement | null> }) {
  const viewport = { root, once: false, amount: 0.2 };
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {(["left-0 top-0", "right-0 top-0 -scale-x-100", "bottom-0 left-0 -scale-y-100", "bottom-0 right-0 -scale-100"] as const).map((position) => (
        <motion.img
          key={position}
          src={BALI.assets.ornamenSudut}
          alt=""
          loading="lazy"
          className={`absolute h-16 w-16 object-contain opacity-60 ${position}`}
          initial={{ scale: 0.65, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 0.9 }}
          viewport={viewport}
          animate={{ scale: [1, 1.02, 1] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        />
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
      gainRef.current.gain.setTargetAtTime(0.0001, audioRef.current.currentTime, 0.2);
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
    master.gain.setTargetAtTime(0.12, context.currentTime, 0.4);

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
      noteGain.gain.exponentialRampToValueAtTime(0.3, now + 0.025);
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
    void element.play().then(() => setPlaying(true)).catch(startSynth);
  }, [audioUrl, startSynth]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    audioElementRef.current?.pause();
    if (audioRef.current) void audioRef.current.close();
  }, []);

  return { playing, play, stop, toggle: playing ? stop : play };
}

function calendarHref(event: WeddingEventItem, coupleTitle: string) {
  const start = event.calendarStartIso;
  const end = event.calendarEndIso;
  const title = encodeURIComponent(`Pawiwahan ${coupleTitle} — ${event.title}`);
  const location = encodeURIComponent(`${event.venue}, ${event.address}`);
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&location=${location}&ctz=Asia/Makassar`;
}

function formatCountdown(target: string) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now());
  return [
    Math.floor(diff / 86_400_000),
    Math.floor((diff % 86_400_000) / 3_600_000),
    Math.floor((diff % 3_600_000) / 60_000),
    Math.floor((diff % 60_000) / 1_000),
  ];
}

export function BalineseHeritageTemplate({ data }: BalineseHeritageProps) {
  const prefersReducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const lightboxTouchStart = useRef<number | null>(null);
  const { scrollYProgress } = useScroll({ container: isDesktop ? scrollRef : undefined });
  const farParallax = useTransform(scrollYProgress, [0, 0.4], [0, 35]);
  const nearParallax = useTransform(scrollYProgress, [0, 0.4], [0, 65]);
  const [opened, setOpened] = useState(false);
  const [opening, setOpening] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyToss, setStoryToss] = useState<number | null>(null);
  const [eventTab, setEventTab] = useState<"pawiwahan" | "resepsi">("pawiwahan");
  const [countdown, setCountdown] = useState([0, 0, 0, 0]);
  const [galleryGrid, setGalleryGrid] = useState(false);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeSwatch, setActiveSwatch] = useState(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [guestbook, setGuestbook] = useState<GuestEntry[]>([]);
  const originalBodyOverflow = useRef<string | null>(null);
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState("2");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [autoScroll, setAutoScroll] = useState(false);
  const { playing, play, toggle } = useRindik(BALI.music.audioUrl);
  const photos = BALI.assets.galleryPhotos;
  const heroSlides = [BALI.assets.coupleMain, BALI.assets.groomSolo, BALI.assets.brideSolo];
  const currentEvent = eventTab === "pawiwahan" ? BALI.event.pawiwahan : BALI.event.resepsi;
  const title = `${BALI.couple.groomShort} & ${BALI.couple.brideShort}`;
  const viewport = { root: isDesktop ? scrollRef : undefined, once: false, amount: 0.2 };

  const storyTop = useMemo(() => {
    const count = BALI.story.length;
    return Array.from({ length: count }, (_, offset) =>
      (storyIndex + offset) % count
    );
  }, [storyIndex]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const id = window.setInterval(
      () => setCountdown(formatCountdown(BALI.event.targetDateIso)),
      1000
    );
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const id = window.setInterval(
      () => setHeroSlide((slide) => (slide + 1) % heroSlides.length),
      7200
    );
    return () => window.clearInterval(id);
  }, [heroSlides.length, prefersReducedMotion]);

  useEffect(() => {
    let mounted = true;
    try {
      const saved = window.localStorage.getItem(RSVP_KEY);
      if (saved) {
        const entries = JSON.parse(saved) as GuestEntry[];
        window.setTimeout(() => {
          if (mounted) setGuestbook(entries);
        }, 0);
      }
    } catch {
      // Invalid local storage data is ignored; the form can still accept new entries.
    }
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!autoScroll || !opened) return;
    const id = window.setInterval(() => {
      const container = scrollRef.current;
      const scrollTop = isDesktop ? container?.scrollTop ?? 0 : window.scrollY;
      const clientHeight = isDesktop ? container?.clientHeight ?? 0 : window.innerHeight;
      const scrollHeight = isDesktop ? container?.scrollHeight ?? 0 : document.documentElement.scrollHeight;
      if (scrollTop + clientHeight >= scrollHeight - 4) {
        setAutoScroll(false);
        return;
      }
      if (isDesktop) container?.scrollBy({ top: 0.65, behavior: "auto" });
      else window.scrollBy({ top: 0.65, behavior: "auto" });
    }, 32);
    return () => window.clearInterval(id);
  }, [autoScroll, isDesktop, opened]);

  useEffect(() => {
    if (originalBodyOverflow.current === null) {
      originalBodyOverflow.current = document.body.style.overflow;
    }
    document.body.style.overflow = opened ? originalBodyOverflow.current : "hidden";
    return () => {
      document.body.style.overflow = originalBodyOverflow.current ?? "";
    };
  }, [opened]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }, []);

  const openInvite = () => {
    if (opening) return;
    setOpening(true);
    play();
    window.setTimeout(() => {
      setOpened(true);
      setOpening(false);
      if (isDesktop) scrollRef.current?.scrollTo({ top: 0 });
      else window.scrollTo({ top: 0 });
    }, prefersReducedMotion ? 0 : 1250);
  };

  const submitRsvp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rsvpName.trim() || !rsvpMessage.trim()) return;
    const next = [
      {
        id: `${Date.now()}`,
        name: rsvpName.trim(),
        attendance: rsvpAttendance,
        guests: Number(rsvpGuests),
        message: rsvpMessage.trim(),
      },
      ...guestbook,
    ];
    setGuestbook(next);
    try {
      window.localStorage.setItem(RSVP_KEY, JSON.stringify(next));
    } catch {
      // Keep the new entry visible for this session when storage is unavailable.
    }
    setRsvpName("");
    setRsvpMessage("");
    showToast("Ucapan tersimpan. Terima kasih!");
  };

  const copyAccount = async (accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber.replaceAll(" ", ""));
      showToast("Nomor rekening disalin");
    } catch {
      showToast("Tidak dapat menyalin nomor rekening");
    }
  };

  const moveStory = (direction: number) => {
    if (storyToss !== null) return;
    setStoryToss(direction);
    window.setTimeout(() => {
      setStoryIndex((index) => (index + direction + BALI.story.length) % BALI.story.length);
      setStoryToss(null);
    }, prefersReducedMotion ? 0 : 450);
  };

  const motionInitial = prefersReducedMotion ? false : { opacity: 0, y: 22 };
  const reveal = prefersReducedMotion ? {} : { whileInView: { opacity: 1, y: 0 }, viewport };

  return (
    <main className="bali-theme relative min-h-[100dvh] bg-[#FAF5EC] text-[#2B2420] lg:flex lg:h-screen lg:min-h-0 lg:overflow-hidden" style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}>
      <aside className="relative hidden h-screen flex-1 overflow-hidden bg-[#2B2420] lg:block">
        <div className="absolute inset-0">
          <AnimatePresence mode="sync">
            <motion.img
              key={heroSlide}
              src={heroSlides[heroSlide]}
              alt="Arya dan Candra dalam busana adat Bali"
              loading="eager"
              fetchPriority="high"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.02 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: ["-1.5%", "1.5%", "-1.5%"], scale: [1, 1.04, 1] }}
              exit={prefersReducedMotion ? {} : { opacity: 0 }}
              transition={{ opacity: { duration: prefersReducedMotion ? 0 : 1.1 }, x: { duration: 18, repeat: Infinity, ease: "easeInOut" } }}
              style={{ y: farParallax }}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-[#201310]/20" />
          <div className="absolute inset-x-0 bottom-0 h-[56%] bg-[#201310]/75" />
          <motion.img src={BALI.assets.puraMeru} alt="Pura Meru Bali" className="absolute inset-x-0 bottom-28 h-[52%] w-full object-contain object-bottom opacity-35" animate={prefersReducedMotion ? undefined : { y: [0, 12, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
          <motion.img src={BALI.assets.bungaKamboja} alt="" className="absolute inset-x-0 bottom-0 h-32 w-full object-cover object-bottom opacity-80" initial={prefersReducedMotion ? false : { y: 35, opacity: 0 }} animate={{ y: 0, opacity: 0.8 }} transition={{ duration: 0.9, ease: EASE_BALI }} />
          <img src={BALI.assets.bgPatternTile} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.08] mix-blend-screen" />
        </div>
        <div className="absolute inset-5 border border-[#B88A44]/35" />
        {(["left-5 top-5", "right-5 top-5 -scale-x-100", "bottom-5 left-5 -scale-y-100", "bottom-5 right-5 -scale-100"] as const).map((position) => (
          <img key={position} src={BALI.assets.ornamenSudut} alt="" className={`absolute z-10 h-24 w-24 object-contain ${position}`} />
        ))}
        <div className="absolute inset-x-12 bottom-12 z-10 flex max-w-xl flex-col items-start text-[#FAF5EC]">
          <motion.img src={BALI.assets.medaliMonogram} alt="" className="mb-5 h-16 w-16 object-contain" animate={prefersReducedMotion ? undefined : { scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity }} />
          <p className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#E0BD7D]">Pawiwahan / The Wedding Of</p>
          <h1 className="mt-4 font-cinzel text-5xl leading-[1.08] tracking-[0.04em] xl:text-6xl">{title}</h1>
          <p className="mt-5 font-allura text-4xl text-[#E0BD7D]">{BALI.event.dateLabel}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.24em] text-[#FAF5EC]/70">{BALI.event.locationShort}</p>
          <motion.img src={BALI.assets.sectionDivider} alt="" className="mt-6 h-4 w-44 object-contain object-left" initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ duration: 0.8, ease: EASE_BALI }} />
        </div>
      </aside>

      <section className="relative w-full bg-[#FAF5EC] lg:h-screen lg:w-[450px] lg:max-w-[460px] lg:shrink-0 lg:shadow-2xl">
        <div ref={scrollRef} className="scrollbar-hide relative min-h-[100dvh] overscroll-contain scroll-smooth lg:h-full lg:overflow-y-auto">
          <motion.div className={`${isDesktop ? "absolute" : "fixed"} right-0 top-0 z-[60] h-full w-[2px] origin-top bg-[#B88A44]`} style={{ scaleY: scrollYProgress }} />

          <AnimatePresence>
            {!opened ? (
              <motion.div
                key="bali-cover"
                className={`${isDesktop ? "absolute" : "fixed"} inset-0 z-[100] flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#2B2420] text-[#FAF5EC]`}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
              >
                <img src={BALI.assets.bgPatternTile} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover opacity-[0.07]" />
                <motion.img src={BALI.assets.puraMeru} alt="" fetchPriority="high" className="absolute bottom-0 left-1/2 h-[32%] w-[90%] -translate-x-1/2 object-contain opacity-45" initial={prefersReducedMotion ? false : { y: 55, scale: 0.95, opacity: 0 }} animate={prefersReducedMotion ? { opacity: 0.45 } : { y: 0, scale: [1, 1.03, 1], opacity: 0.45 }} transition={{ y: { duration: 1.2, ease: EASE_BALI }, scale: { duration: 10, repeat: Infinity }, opacity: { duration: 1.2 } }} />
                <motion.img src={BALI.assets.penjor} alt="" fetchPriority="high" className="absolute bottom-0 left-0 h-[68%] w-[25%] origin-bottom object-contain" initial={prefersReducedMotion ? false : { x: -70, rotate: -10, opacity: 0 }} animate={opening && !prefersReducedMotion ? { x: "-110%", opacity: 0 } : prefersReducedMotion ? { opacity: 1 } : { x: -10, rotate: [-2.2, 2.2, -2.2], opacity: 1 }} transition={opening ? { duration: 1, ease: EASE_BALI } : { x: { duration: 1.1, ease: EASE_BALI }, rotate: { duration: 5.5, repeat: Infinity, ease: "easeInOut" } }} />
                <motion.img src={BALI.assets.penjor} alt="" fetchPriority="high" className="absolute bottom-0 right-0 h-[68%] w-[25%] origin-bottom -scale-x-100 object-contain" initial={prefersReducedMotion ? false : { x: 70, rotate: 10, opacity: 0 }} animate={opening && !prefersReducedMotion ? { x: "110%", opacity: 0 } : prefersReducedMotion ? { opacity: 1 } : { x: 10, rotate: [2.2, -2.2, 2.2], opacity: 1 }} transition={opening ? { duration: 1, ease: EASE_BALI } : { x: { duration: 1.1, ease: EASE_BALI }, rotate: { duration: 5.5, repeat: Infinity, ease: "easeInOut" } }} />
                <motion.img src={BALI.assets.bungaKamboja} alt="" fetchPriority="high" className="absolute inset-x-0 bottom-0 h-24 w-full object-cover object-bottom" initial={prefersReducedMotion ? false : { y: 65, opacity: 0 }} animate={prefersReducedMotion ? { opacity: 0.8 } : { y: [0, -5, 0], opacity: 0.8, rotate: [-0.8, 0.8, -0.8] }} transition={{ y: { duration: 6, repeat: Infinity, ease: "easeInOut" }, rotate: { duration: 6, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.9 } }} />
                <motion.div
                  className="absolute inset-y-[8%] left-1/2 z-10 w-[min(76vw,420px)] -translate-x-1/2"
                  initial={false}
                >
                  <motion.img
                    src={BALI.assets.gapura}
                    alt="Gapura Candi Bentar Bali"
                    fetchPriority="high"
                    className="absolute inset-0 h-full w-full object-contain"
                    style={{ clipPath: "inset(0 50% 0 0)" }}
                    initial={prefersReducedMotion ? false : { y: 50, scale: 0.92, opacity: 0 }}
                    animate={opening && !prefersReducedMotion ? { x: "-75%", y: 0, scale: 1.85, opacity: 0 } : { x: 0, y: 0, scale: 1, opacity: 1 }}
                    transition={{ duration: 1.25, ease: EASE_BALI }}
                  />
                  <motion.img
                    src={BALI.assets.gapura}
                    alt=""
                    className="absolute inset-0 h-full w-full object-contain"
                    style={{ clipPath: "inset(0 0 0 50%)" }}
                    initial={prefersReducedMotion ? false : { y: 50, scale: 0.92, opacity: 0 }}
                    animate={opening && !prefersReducedMotion ? { x: "75%", y: 0, scale: 1.85, opacity: 0 } : { x: 0, y: 0, scale: 1, opacity: 1 }}
                    transition={{ duration: 1.25, ease: EASE_BALI }}
                  />
                </motion.div>
                <motion.div
                  className="relative z-20 flex w-full max-w-md flex-col items-center px-8 text-center"
                  animate={opening && !prefersReducedMotion ? { opacity: 0, scale: 0.92, filter: "blur(6px)" } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 0.45, ease: EASE_BALI }}
                >
                  <img src={BALI.assets.medaliMonogram} alt="" className="mb-2 h-16 w-16 object-contain" />
                  <p className="font-allura text-3xl text-[#E0BD7D]">Om Swastyastu</p>
                  <h2 className="mt-3 font-cinzel text-3xl leading-tight">{title}</h2>
                  <p className="mt-2 text-xs uppercase tracking-[0.24em] text-[#FAF5EC]/70">{BALI.event.dateLabel}</p>
                  <p className="mt-6 rounded-sm border border-[#B88A44]/35 bg-[#201310]/65 px-5 py-3 text-xs text-[#FAF5EC]/85">
                    Kepada Yth.<br /><span className="mt-1 inline-block font-medium text-white">{data.guestName || "Bapak/Ibu/Saudara/i"}</span>
                  </p>
                  <button type="button" onClick={openInvite} className="group relative mt-5 overflow-hidden border border-[#B88A44] bg-[#9C4A33] px-8 py-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white transition hover:bg-[#813c2b] active:scale-[0.98]">
                    <span className="relative z-10">Buka Undangan</span>
                    <span className="absolute inset-y-0 left-[-45%] w-1/3 -skew-x-12 bg-white/25 transition-all duration-700 group-hover:left-[125%]" />
                  </button>
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="relative min-h-full bg-[#FAF5EC]">
            <nav className="sticky top-0 z-40 flex items-center justify-between border-b border-[#B88A44]/20 bg-[#FAF5EC]/95 px-5 py-3 backdrop-blur-sm">
              <a href="#bali-hero" className="font-cinzel text-[10px] tracking-[0.2em] text-[#3B1D1E]">A & C</a>
              <div className="flex items-center gap-3 text-[9px] uppercase tracking-[0.12em] text-[#6B5548]">
                <a href="#bali-couple" className="hover:text-[#9C4A33]">Mempelai</a>
                <a href="#bali-story" className="hover:text-[#9C4A33]">Cerita</a>
                <a href="#bali-event" className="hover:text-[#9C4A33]">Acara</a>
              </div>
            </nav>

          <div className="pointer-events-none absolute inset-0 z-0 bg-[length:160px_160px] opacity-[0.08]" style={{ backgroundImage: `url(${BALI.assets.bgPatternTile})` }} />
          <div className="pointer-events-none sticky top-0 z-30 h-0 overflow-visible" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((petal) => <motion.img key={petal} src={BALI.assets.bungaKamboja} alt="" className="absolute top-16 h-5 w-5 object-contain opacity-65" style={{ left: `${12 + petal * 17}%` }} animate={prefersReducedMotion ? undefined : { x: [0, 14, -9, 0], y: [0, 90, 190, 300], rotate: [0, 75, 160] }} transition={{ duration: 15 + petal * 1.5, delay: petal * 2.2, repeat: Infinity, ease: "linear" }} />)}
          </div>
            <div className="relative z-10">
              <section id="bali-hero" className="relative flex min-h-[690px] flex-col items-center justify-center overflow-hidden bg-[#2B2420] px-7 py-14 text-center text-[#FAF5EC]">
                <motion.img src={BALI.assets.bgPatternTile} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[0.08]" />
                <OrnamentCorners root={isDesktop ? scrollRef : undefined} />
                <motion.img src={BALI.assets.puraMeru} alt="Pura Meru Bali" loading="eager" fetchPriority="high" className="absolute inset-x-0 bottom-0 h-[52%] w-full object-contain object-bottom opacity-90" style={{ y: farParallax }} initial={prefersReducedMotion ? false : { y: 35, opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 1.3, ease: EASE_BALI }} />
                <motion.img src={BALI.assets.payungTedung} alt="" className="absolute bottom-[22%] left-0 z-10 h-40 w-28 origin-bottom -scale-x-100 object-contain" initial={prefersReducedMotion ? false : { x: -45, rotate: -10, opacity: 0 }} animate={prefersReducedMotion ? { opacity: 1 } : { x: 0, rotate: [-1.8, 1.8, -1.8], opacity: 1 }} transition={{ delay: 0.2, duration: 5, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.payungTedung} alt="" className="absolute bottom-[22%] right-0 z-10 h-40 w-28 origin-bottom object-contain" initial={prefersReducedMotion ? false : { x: 45, rotate: 10, opacity: 0 }} animate={prefersReducedMotion ? { opacity: 1 } : { x: 0, rotate: [1.8, -1.8, 1.8], opacity: 1 }} transition={{ delay: 0.2, duration: 5, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.coupleMain} alt="Arya dan Candra" className="absolute bottom-0 z-10 h-[56%] w-[80%] object-contain object-bottom" initial={prefersReducedMotion ? false : { y: 48, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 1.1, ease: EASE_BALI }} />
                <motion.img src={BALI.assets.bungaKamboja} alt="" className="absolute inset-x-0 bottom-0 z-20 h-24 w-full object-cover object-bottom" style={{ translateY: nearParallax }} initial={prefersReducedMotion ? false : { y: 70, opacity: 0 }} animate={prefersReducedMotion ? { opacity: 0.9 } : { y: [0, -5, 0], rotate: [-0.8, 0.8, -0.8], opacity: 0.9 }} transition={{ delay: 0.4, duration: 6, repeat: Infinity, ease: "easeInOut" }} />
                <motion.div className="relative z-30 mb-52" initial={prefersReducedMotion ? false : { opacity: 0, filter: "blur(8px)", letterSpacing: "0.3em" }} animate={{ opacity: 1, filter: "blur(0px)", letterSpacing: "0.08em" }} transition={{ duration: 1, ease: EASE_BALI }}>
                  <p className="font-allura text-3xl text-[#E0BD7D]">{BALI.event.greeting}</p>
                  <h2 className="mt-2 font-cinzel text-[clamp(1.8rem,8vw,2.7rem)] leading-tight">{title}</h2>
                  <p className="mt-3 text-[9px] uppercase tracking-[0.24em] text-white/70">{BALI.event.dateLabel} · {BALI.event.locationShort}</p>
                </motion.div>
                <motion.img src={BALI.assets.connectorVertical} alt="" className="absolute bottom-5 z-30 h-12 w-4 object-contain" animate={prefersReducedMotion ? undefined : { opacity: [0.35, 0.9, 0.35] }} transition={{ duration: 2, repeat: Infinity }} />
              </section>

              <section className="relative px-7 py-16 text-center">
                <motion.div initial={motionInitial} {...reveal} transition={{ duration: 0.7, ease: EASE_BALI }}>
                  <motion.img src={BALI.assets.canangSari} alt="Canang sari" loading="lazy" className="mx-auto h-24 w-24 object-contain" initial={prefersReducedMotion ? false : { y: 24, scale: 0.8, opacity: 0 }} whileInView={{ y: 0, scale: 1, opacity: 1 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }} transition={{ y: { duration: 4.2, repeat: Infinity, ease: "easeInOut" }, scale: { type: "spring", stiffness: 200, damping: 18 }, opacity: { duration: 0.5 } }} />
                  <p className="mt-4 font-allura text-3xl text-[#9C4A33]">{BALI.event.greeting}</p>
                  <p className="mt-4 text-xs leading-6 text-[#6B5548]">Dengan memohon rahmat Ida Sang Hyang Widhi Wasa, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu.</p>
                  <blockquote className="mt-7 border-l-2 border-[#B88A44] bg-[#F2E7D5] px-4 py-4 text-left text-[11px] leading-6 text-[#6B5548]">“{BALI.event.verse}”<span className="mt-2 block font-mono text-[9px] uppercase tracking-widest text-[#9C4A33]">{BALI.event.verseSource}</span></blockquote>
                  <motion.img src={BALI.assets.sectionDivider} alt="" loading="lazy" className="mx-auto mt-8 h-4 w-44 object-contain" initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }} whileInView={{ scaleX: 1, opacity: 1 }} viewport={viewport} transition={{ duration: 0.8, ease: EASE_BALI }} />
                </motion.div>
              </section>

              <section id="bali-couple" className="relative px-6 pb-16 pt-6">
                <p className="text-center font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Mempelai</p>
                <h2 className="mt-2 text-center font-cinzel text-2xl text-[#3B1D1E]">Dua Hati, Satu Tujuan</h2>
                <div className="mt-8 space-y-8">
                  {[{ short: BALI.couple.groomShort, full: BALI.couple.groomFull, parents: BALI.couple.groomParents, origin: BALI.couple.groomOrigin, instagram: BALI.couple.groomInstagram, photo: BALI.assets.groomSolo, side: -1 }, { short: BALI.couple.brideShort, full: BALI.couple.brideFull, parents: BALI.couple.brideParents, origin: BALI.couple.brideOrigin, instagram: BALI.couple.brideInstagram, photo: BALI.assets.brideSolo, side: 1 }].map((person, index) => (
                    <motion.article key={person.short} initial={prefersReducedMotion ? false : { opacity: 0, x: person.side * 48, rotate: person.side * 3 }} whileInView={{ opacity: 1, x: 0, rotate: 0 }} viewport={viewport} transition={{ duration: 0.9, ease: EASE_BALI }} whileHover={prefersReducedMotion ? undefined : { rotateY: person.side * 4, scale: 1.02 }} className="relative mx-auto max-w-[300px] text-center">
                      <div className="relative mx-auto h-[270px] w-[220px]">
                        <img src={person.photo} alt={person.full} loading="lazy" className="absolute inset-[18px] h-[calc(100%-36px)] w-[calc(100%-36px)] rounded-[48%_48%_8px_8px] object-cover object-top" />
                        <img src={BALI.assets.bingkaiPatra} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
                      </div>
                      <p className="mt-3 font-allura text-3xl text-[#9C4A33]">{index === 0 ? "Mempelai Pria" : "Mempelai Wanita"}</p>
                      <h3 className="mt-1 font-cinzel text-lg text-[#3B1D1E]">{person.full}</h3>
                      <p className="mt-2 text-[10px] leading-5 text-[#6B5548]">{person.parents}<br />{person.origin}</p>
                      <a href={person.instagram} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.18em] text-[#9C4A33] underline decoration-[#B88A44]/60 underline-offset-4">Instagram</a>
                    </motion.article>
                  ))}
                </div>
                <div className="my-7 flex flex-col items-center text-[#B88A44]">
                  <motion.img src={BALI.assets.connectorVertical} alt="" loading="lazy" className="h-14 w-4 origin-top object-contain" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={viewport} transition={{ duration: 0.7, ease: EASE_BALI }} />
                  <motion.img src={BALI.assets.dotLotus} alt="" loading="lazy" className="h-8 w-8 object-contain" animate={prefersReducedMotion ? undefined : { rotate: 360 }} transition={{ duration: 26, repeat: Infinity, ease: "linear" }} />
                  <span className="font-allura text-3xl">&amp;</span>
                </div>
              </section>

              <section id="bali-story" className="relative overflow-hidden bg-[#F2E7D5] px-6 py-16">
                <OrnamentCorners root={isDesktop ? scrollRef : undefined} />
                <div className="relative z-10 text-center">
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Our Story</p>
                  <h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">Satu Kisah, Empat Bab</h2>
                  <div className="relative mx-auto mt-8 h-[320px] max-w-[320px] touch-pan-y">
                    {storyTop.slice().reverse().map((storyIndexAtStack, reverseIndex) => {
                      const depth = storyTop.length - 1 - reverseIndex;
                      const story = BALI.story[storyIndexAtStack];
                      return (
                        <motion.div
                          key={`${story.title}-${storyIndexAtStack}`}
                          drag={depth === 0 ? "x" : false}
                          dragConstraints={{ left: 0, right: 0 }}
                          dragElastic={0.8}
                          onDragEnd={(_, info) => {
                            if (Math.abs(info.offset.x) > 55) moveStory(info.offset.x < 0 ? 1 : -1);
                          }}
                          className="absolute inset-x-5 top-0 h-[300px] cursor-grab active:cursor-grabbing"
                          style={{ zIndex: 10 - depth }}
                          initial={false}
                          animate={depth === 0 && storyToss !== null ? { x: storyToss * 230, y: 20, rotate: storyToss * 16, opacity: 0 } : { x: 0, scale: 1 - depth * 0.055, rotate: depth === 0 ? 0 : [3.5, -3, 5][depth - 1], y: depth * 8, opacity: 1 - depth * 0.08 }}
                          transition={depth === 0 && storyToss !== null ? { duration: 0.45, ease: EASE_BALI } : { type: "spring", stiffness: 260, damping: 22 }}
                        >
                          <div className="relative flex h-full flex-col items-center overflow-hidden rounded-[50%_50%_12px_12px] border border-[#B88A44]/45 bg-[#FAF5EC] p-4 shadow-lg">
                            <img src={BALI.assets.storyPhotos[storyIndexAtStack]} alt={story.title} loading="lazy" className="h-[190px] w-full rounded-[50%_50%_8px_8px] object-cover object-top" />
                            <img src={BALI.assets.bingkaiOvalStory} alt="" loading="lazy" className="pointer-events-none absolute inset-2 h-[210px] w-[calc(100%-16px)] object-fill opacity-85" />
                            <img src={BALI.assets.medaliMonogram} alt="" loading="lazy" className="absolute right-4 top-4 h-11 w-11 object-contain" />
                            {story.title.includes("Lamaran") ? <img src={BALI.assets.cincinKamboja} alt="" loading="lazy" className="absolute left-4 top-6 h-12 w-12 object-contain" /> : null}
                            <span className="mt-2 font-mono text-[9px] tracking-[0.2em] text-[#9C4A33]">{story.year}</span>
                            <h3 className="font-cinzel text-sm text-[#3B1D1E]">{story.title}</h3>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-3">
                    <button type="button" onClick={() => moveStory(-1)} aria-label="Bab sebelumnya" className="rounded-full border border-[#B88A44]/50 p-2 text-[#3B1D1E] hover:bg-white"><ChevronLeft className="h-4 w-4" /></button>
                    {BALI.story.map((story, index) => <button key={story.year} type="button" onClick={() => setStoryIndex(index)} aria-label={`Pilih bab ${story.year}`} className={`transition-transform ${index === storyIndex ? "scale-125" : "opacity-55"}`}><motion.img src={BALI.assets.dotLotus} alt="" animate={index === storyIndex && !prefersReducedMotion ? { scale: 1.35, rotate: 22, opacity: 1 } : { scale: 0.9, rotate: 0, opacity: 0.55 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="h-5 w-5" /><span className="block font-mono text-[8px] text-[#6B5548]">{story.year}</span></button>)}
                    <button type="button" onClick={() => moveStory(1)} aria-label="Bab berikutnya" className="rounded-full border border-[#B88A44]/50 p-2 text-[#3B1D1E] hover:bg-white"><ChevronRight className="h-4 w-4" /></button>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.div key={storyIndex} initial={prefersReducedMotion ? false : { opacity: 0, y: 12, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(3px)" }} transition={{ duration: 0.35 }} className="relative mt-6 border border-[#B88A44]/45 bg-[#FAF5EC] px-5 py-5 text-left">
                      <OrnamentCorners root={isDesktop ? scrollRef : undefined} />
                      <p className="relative font-mono text-[9px] text-[#9C4A33]">{BALI.story[storyIndex].year}</p>
                      <h3 className="relative mt-1 font-cinzel text-lg text-[#3B1D1E]">{BALI.story[storyIndex].title}</h3>
                      <p className="relative mt-2 text-xs leading-6 text-[#6B5548]">{BALI.story[storyIndex].description}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </section>

              <section id="bali-event" className="relative overflow-hidden bg-[#3B1D1E] px-6 py-16 text-[#FAF5EC]">
                <img src={BALI.assets.bgPatternTile} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-[0.06]" />
                <motion.img src={BALI.assets.baleBengong} alt="Bale Bengong Bali" loading="lazy" className="absolute inset-x-0 top-0 h-48 w-full object-contain object-top opacity-90" initial={prefersReducedMotion ? false : { y: 55, scale: 0.92, opacity: 0 }} whileInView={{ y: 0, scale: 1, opacity: 0.9 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { y: [15, -15] }} transition={{ y: { duration: 18, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 1 }, scale: { duration: 1 } }} />
                <motion.img src={BALI.assets.payungTedung} alt="" loading="lazy" className="absolute left-0 top-28 h-36 w-20 -scale-x-100 object-contain opacity-60" initial={prefersReducedMotion ? false : { x: -45, rotate: -10, opacity: 0 }} whileInView={{ x: 0, rotate: 0, opacity: 0.6 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { rotate: [-1.8, 1.8, -1.8] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.payungTedung} alt="" loading="lazy" className="absolute right-0 top-28 h-36 w-20 object-contain opacity-60" initial={prefersReducedMotion ? false : { x: 45, rotate: 10, opacity: 0 }} whileInView={{ x: 0, rotate: 0, opacity: 0.6 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { rotate: [1.8, -1.8, 1.8] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }} />
                <div className="relative z-10 text-center">
                  <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#E0BD7D]">Hari Bahagia</p>
                  <h2 className="mt-2 font-cinzel text-2xl">Menuju Pawiwahan</h2>
                  <p className="mt-2 text-[10px] tracking-[0.16em] text-white/70">{BALI.event.dateLabel}</p>
                  <div className="mt-6 grid grid-cols-4 gap-2">
                    {["Hari", "Jam", "Menit", "Detik"].map((label, index) => <div key={label} className="border border-[#B88A44]/45 bg-[#2B2420]/55 py-3"><AnimatePresence mode="popLayout"><motion.span key={countdown[index]} initial={prefersReducedMotion ? false : { y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }} className="block font-cinzel text-xl tabular-nums">{String(countdown[index]).padStart(2, "0")}</motion.span></AnimatePresence><span className="mt-1 block font-mono text-[8px] uppercase tracking-widest text-[#E0BD7D]">{label}</span></div>)}
                  </div>
                  <div className="mt-8 flex border border-[#B88A44]/45 p-1">
                    {(["pawiwahan", "resepsi"] as const).map((tab) => <button key={tab} type="button" onClick={() => setEventTab(tab)} className={`relative flex flex-1 items-center justify-center gap-2 py-3 text-[9px] uppercase tracking-[0.1em] ${eventTab === tab ? "text-[#2B2420]" : "text-[#FAF5EC]/70"}`}><AnimatePresence>{eventTab === tab ? <motion.span layoutId="baliEventTab" className="absolute inset-0 bg-[#B88A44]" transition={{ type: "spring", stiffness: 300, damping: 28 }} /> : null}</AnimatePresence><img src={tab === "pawiwahan" ? BALI.assets.canangSari : BALI.assets.cincinKamboja} alt="" className="relative z-10 h-5 w-5 object-contain" /><span className="relative z-10">{tab === "pawiwahan" ? "Upacara Pawiwahan" : "Resepsi"}</span></button>)}
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.article key={currentEvent.id} initial={prefersReducedMotion ? false : { opacity: 0, rotateY: -8, y: 8 }} animate={{ opacity: 1, rotateY: 0, y: 0 }} exit={{ opacity: 0, rotateY: 8, y: -8 }} transition={{ duration: 0.3 }} className="mt-4 border border-[#B88A44]/40 bg-[#2B2420]/55 p-5 text-left">
                      <h3 className="font-cinzel text-lg text-[#E0BD7D]">{currentEvent.title}</h3>
                      <p className="mt-4 flex gap-2 text-xs leading-5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#B88A44]" />{currentEvent.dayDate}<br />{currentEvent.time}</p>
                      <p className="mt-3 flex gap-2 text-xs leading-5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B88A44]" /><span><strong>{currentEvent.venue}</strong><br />{currentEvent.address}</span></p>
                      <div className="mt-5 flex flex-wrap gap-2"><a href={currentEvent.mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-[#B88A44] px-3 py-2 text-[9px] uppercase tracking-wider text-[#E0BD7D] hover:bg-[#B88A44]/10"><MapPin className="h-3.5 w-3.5" />Petunjuk Arah</a><a href={calendarHref(currentEvent, title)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-2 text-[9px] uppercase tracking-wider text-white/85 hover:border-white/50"><CalendarDays className="h-3.5 w-3.5" />Simpan ke Kalender</a></div>
                    </motion.article>
                  </AnimatePresence>
                </div>
              </section>

              <section id="bali-gallery" className="overflow-hidden px-0 py-16">
                <div className="px-7 text-center"><img src={BALI.assets.sectionDivider} alt="" loading="lazy" className="mx-auto h-4 w-44 object-contain" /><p className="mt-5 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Galeri Momen</p><h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">Jejak Kebersamaan</h2><button type="button" onClick={() => setGalleryGrid((value) => !value)} className="mt-4 border border-[#B88A44]/50 px-4 py-2 text-[9px] uppercase tracking-widest text-[#6B5548]">{galleryGrid ? "Mode Marquee" : "Mode Grid"}</button></div>
                {galleryGrid ? <div className="mt-6 grid grid-cols-2 gap-2 px-4">{photos.map((photo, index) => <button key={photo.id} type="button" onClick={() => setLightboxIndex(index)} className="overflow-hidden"><img src={photo.url} alt={photo.alt} loading="lazy" className="h-40 w-full object-cover transition-transform duration-500 hover:scale-[1.03]" /></button>)}</div> : <div className="mt-7 space-y-3 overflow-hidden">{[1, -1].map((direction) => <motion.div key={direction} className="flex w-max gap-3" animate={prefersReducedMotion || galleryPaused ? undefined : { x: direction > 0 ? [0, -900] : [-900, 0] }} transition={{ duration: 32, repeat: Infinity, ease: "linear" }} onHoverStart={() => setGalleryPaused(true)} onHoverEnd={() => setGalleryPaused(false)} onTouchStart={() => setGalleryPaused(true)} onTouchEnd={() => setGalleryPaused(false)}>{[...photos, ...photos].map((photo, index) => <button key={`${direction}-${photo.id}-${index}`} type="button" onClick={() => setLightboxIndex(index % photos.length)} className="h-36 w-28 shrink-0 overflow-hidden"><img src={photo.url} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" /></button>)}</motion.div>)}</div>}
              </section>

              <section id="bali-dress" className="bg-[#F2E7D5] px-6 py-16 text-center">
                <p className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Dress Code</p><h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">Warna Kehangatan Bali</h2>
                <div className="mt-9 flex h-44 items-end justify-center">
                  {BALI.dressCode.swatches.map((swatch, index) => <motion.button key={swatch.name} type="button" onClick={() => setActiveSwatch(index)} initial={prefersReducedMotion ? false : { rotate: 0, y: 45, opacity: 0 }} whileInView={{ rotate: [-24, -8, 8, 24][index], y: activeSwatch === index ? -16 : 0, opacity: 1 }} viewport={viewport} transition={{ duration: 0.55, delay: index * 0.08, ease: EASE_BALI }} className="relative -ml-3 h-36 w-[72px] origin-bottom rounded-t-[45px] border border-[#FAF5EC] shadow-md first:ml-0" style={{ backgroundColor: swatch.hex }} aria-label={swatch.name}><span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-semibold text-white drop-shadow">{swatch.name}</span></motion.button>)}
                </div>
                <div className="mt-6 flex items-center justify-center gap-2"><img src={BALI.assets.dotLotus} alt="" className="h-5 w-5" /><p className="max-w-[280px] text-xs leading-5 text-[#6B5548]">{BALI.dressCode.description}</p><img src={BALI.assets.dotLotus} alt="" className="h-5 w-5" /></div>
              </section>

              <section id="bali-gift" className="px-6 py-16 text-center">
                <img src={BALI.assets.cincinKamboja} alt="" loading="lazy" className="mx-auto h-14 w-14 object-contain" /><p className="mt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Tanda Kasih</p><h2 className="mt-2 font-cinzel text-2xl text-[#3B1D1E]">Wedding Gift</h2>
                <div className="relative mx-auto mt-7 max-w-[290px] overflow-hidden border border-[#B88A44]/55 bg-[#3B1D1E] px-5 pb-5 pt-8 text-[#FAF5EC]">
                  <motion.div className="absolute inset-x-0 top-0 z-20 h-12 origin-top border-b border-[#B88A44]/40 bg-[#9C4A33]" animate={{ rotateX: giftOpen ? -180 : 0 }} transition={{ duration: 0.65, ease: EASE_BALI }} style={{ transformStyle: "preserve-3d", transformOrigin: "top center", backfaceVisibility: "hidden" }} />
                  <img src={BALI.assets.medaliMonogram} alt="Segel monogram Arya dan Candra" className="absolute left-1/2 top-1 z-30 h-11 w-11 -translate-x-1/2 object-contain" />
                  <button type="button" onClick={() => setGiftOpen((value) => !value)} className="mt-4 border border-[#B88A44] px-4 py-2 text-[9px] uppercase tracking-widest text-[#E0BD7D]">{giftOpen ? "Tutup Amplop" : "Buka Amplop Tanda Kasih"}</button>
                  <AnimatePresence>{giftOpen ? <motion.div initial={{ y: 45, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ duration: 0.45 }} className="mt-5 space-y-3 text-left">{BALI.gift.accounts.map((account) => <div key={account.bank} className="border border-white/20 p-3"><p className="font-cinzel text-sm text-[#E0BD7D]">{account.bank}</p><p className="mt-2 font-mono text-sm tracking-wider">{account.accountNumber}</p><p className="text-[10px] text-white/70">a.n. {account.accountHolder}</p><button type="button" onClick={() => void copyAccount(account.accountNumber)} className="mt-3 inline-flex items-center gap-1 text-[9px] uppercase tracking-wider text-[#E0BD7D]"><Copy className="h-3 w-3" />Salin Nomor Rekening</button></div>)}<p className="text-[10px] leading-5 text-white/65">Kirim hadiah: {BALI.gift.shippingRecipient}, {BALI.gift.shippingAddress}</p></motion.div> : null}</AnimatePresence>
                </div>
              </section>

              <section id="bali-rsvp" className="relative bg-[#F2E7D5] px-6 py-16">
                <OrnamentCorners root={isDesktop ? scrollRef : undefined} />
                <div className="relative z-10"><p className="text-center font-mono text-[9px] uppercase tracking-[0.28em] text-[#9C4A33]">Konfirmasi Kehadiran</p><h2 className="mt-2 text-center font-cinzel text-2xl text-[#3B1D1E]">RSVP &amp; Buku Tamu</h2>
                  <form onSubmit={submitRsvp} className="mt-7 space-y-3">
                    <input required value={rsvpName} onChange={(event) => setRsvpName(event.target.value)} placeholder="Nama" className="min-h-11 w-full border border-[#B88A44]/45 bg-[#FAF5EC] px-3 text-xs outline-none focus:border-[#9C4A33]" />
                    <div className="grid grid-cols-2 gap-3"><select value={rsvpAttendance} onChange={(event) => setRsvpAttendance(event.target.value)} className="min-h-11 border border-[#B88A44]/45 bg-[#FAF5EC] px-3 text-xs"><option>Hadir</option><option>Ragu</option><option>Berhalangan</option></select><select value={rsvpGuests} onChange={(event) => setRsvpGuests(event.target.value)} className="min-h-11 border border-[#B88A44]/45 bg-[#FAF5EC] px-3 text-xs"><option value="1">1 tamu</option><option value="2">2 tamu</option><option value="3">3 tamu</option><option value="4">4 tamu</option></select></div>
                    <textarea required rows={3} value={rsvpMessage} onChange={(event) => setRsvpMessage(event.target.value)} placeholder="Tuliskan ucapan dan doa" className="w-full border border-[#B88A44]/45 bg-[#FAF5EC] px-3 py-3 text-xs outline-none focus:border-[#9C4A33]" />
                    <button type="submit" className="flex min-h-11 w-full items-center justify-center gap-2 bg-[#9C4A33] text-[10px] font-semibold uppercase tracking-[0.18em] text-white hover:bg-[#813c2b]">Kirim Ucapan</button>
                  </form>
                  <div className="mt-7 space-y-3">{guestbook.map((entry) => <motion.article key={entry.id} initial={prefersReducedMotion ? false : { opacity: 0, y: -10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex gap-3 border border-[#B88A44]/35 bg-[#FAF5EC] p-3"><img src={BALI.assets.dotLotus} alt="" className="mt-1 h-5 w-5 shrink-0" /><div><div className="flex flex-wrap items-baseline gap-x-2"><h3 className="font-cinzel text-xs text-[#3B1D1E]">{entry.name}</h3><span className="text-[9px] text-[#9C4A33]">{entry.attendance} · {entry.guests} tamu</span></div><p className="mt-1 text-[10px] leading-5 text-[#6B5548]">{entry.message}</p></div></motion.article>)}{guestbook.length === 0 ? <p className="text-center text-[10px] text-[#6B5548]">Jadilah yang pertama menyampaikan doa.</p> : null}</div>
                </div>
              </section>

              <footer className="relative overflow-hidden bg-[#2B2420] px-7 py-16 text-center text-[#FAF5EC]">
                <motion.img src={BALI.assets.puraMeru} alt="" loading="lazy" className="absolute inset-x-0 bottom-0 h-1/2 w-full object-contain object-bottom opacity-90" initial={prefersReducedMotion ? false : { y: 55, scale: 0.95, opacity: 0 }} whileInView={{ y: 0, scale: 1, opacity: 0.9 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { y: [0, 12, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.penjor} alt="" loading="lazy" className="absolute bottom-0 left-0 h-[68%] w-20 origin-bottom object-contain" initial={prefersReducedMotion ? false : { x: -70, rotate: -10, opacity: 0 }} whileInView={{ x: -10, rotate: 0, opacity: 1 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { rotate: [-2.2, 2.2, -2.2] }} transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.penjor} alt="" loading="lazy" className="absolute bottom-0 right-0 h-[68%] w-20 origin-bottom -scale-x-100 object-contain" initial={prefersReducedMotion ? false : { x: 70, rotate: 10, opacity: 0 }} whileInView={{ x: 10, rotate: 0, opacity: 1 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { rotate: [2.2, -2.2, 2.2] }} transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }} />
                <motion.img src={BALI.assets.bungaKamboja} alt="" loading="lazy" className="absolute inset-x-0 bottom-0 z-10 h-24 w-full object-cover object-bottom" initial={prefersReducedMotion ? false : { y: 65, opacity: 0 }} whileInView={{ y: 0, opacity: 0.9 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { y: [0, -5, 0], rotate: [-0.8, 0.8, -0.8] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} />
                <div className="relative z-10">{BALI.closing.paragraphs.map((paragraph, index) => <motion.p key={paragraph} initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewport} transition={{ delay: index * 0.2 }} className="mx-auto mt-3 max-w-sm text-xs leading-6 text-white/75">{paragraph}</motion.p>)}
                  <p className="mt-8 font-allura text-2xl text-[#E0BD7D]">{BALI.closing.signOff}</p>
                  <motion.div initial={prefersReducedMotion ? false : { scale: 0.75, rotate: -15, opacity: 0 }} whileInView={{ scale: 1, rotate: 0, opacity: 1 }} viewport={viewport} animate={prefersReducedMotion ? undefined : { scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="relative mx-auto mt-4 w-fit"><div className="absolute inset-0 animate-pulse rounded-full ring-2 ring-[#B88A44]/55" /><img src={BALI.assets.medaliMonogram} alt="Monogram Arya dan Candra" loading="lazy" className="relative h-24 w-24 object-contain" /></motion.div>
                  <p className="mt-4 font-allura text-2xl text-[#E0BD7D]">Om Shanti Shanti Shanti Om</p><h2 className="mt-2 font-cinzel text-xl">{title}</h2><p className="mt-2 text-[10px] tracking-widest text-[#E0BD7D]">#{BALI.couple.hashtag}</p>
                  <button type="button" onClick={() => { if (isDesktop) scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" }); else window.scrollTo({ top: 0, behavior: "smooth" }); setOpened(false); }} className="mt-8 border border-[#B88A44] px-5 py-3 text-[9px] uppercase tracking-[0.2em] text-[#E0BD7D] hover:bg-[#B88A44]/10">Kembali ke Pembuka</button>
                </div>
              </footer>
            </div>
          </div>

          {opened ? <div className="pointer-events-none sticky bottom-4 z-50 mt-[-120px] flex justify-end gap-2 px-4 pb-4">
            <button type="button" onClick={() => setAutoScroll((value) => !value)} aria-label={autoScroll ? "Matikan auto-scroll" : "Nyalakan auto-scroll"} className={`pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#B88A44] bg-[#3B1D1E] font-mono text-[8px] tracking-wider text-[#E0BD7D] shadow-lg ${autoScroll ? "animate-pulse" : ""}`}>AUTO</button>
            <button type="button" onClick={toggle} aria-label={playing ? "Matikan musik" : "Nyalakan musik"} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#B88A44] bg-[#3B1D1E] text-[#E0BD7D] shadow-lg">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
          </div> : null}

          <AnimatePresence>{lightboxIndex !== null ? <motion.div className={`${isDesktop ? "absolute" : "fixed"} inset-0 z-[120] flex items-center justify-center bg-[#201310]/95 p-5`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightboxIndex(null)}><OrnamentCorners root={isDesktop ? scrollRef : undefined} /><button type="button" onClick={() => setLightboxIndex(null)} className="absolute right-4 top-4 z-20 border border-white/30 px-4 py-2 text-xs text-white">Tutup</button><button type="button" onClick={(event) => { event.stopPropagation(); setLightboxIndex((lightboxIndex! - 1 + photos.length) % photos.length); }} className="absolute left-3 z-20 text-white"><ChevronLeft className="h-7 w-7" /></button><motion.img key={lightboxIndex} src={photos[lightboxIndex].url} alt={photos[lightboxIndex].alt} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="relative z-10 max-h-[80vh] max-w-full object-contain" onTouchStart={(event) => { lightboxTouchStart.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={(event) => { const start = lightboxTouchStart.current; const end = event.changedTouches[0]?.clientX; if (start === null || end === undefined || Math.abs(end - start) < 45) return; setLightboxIndex((index) => ((index ?? 0) + (end < start ? 1 : -1) + photos.length) % photos.length); lightboxTouchStart.current = null; }} onClick={(event) => event.stopPropagation()} /><button type="button" onClick={(event) => { event.stopPropagation(); setLightboxIndex((lightboxIndex! + 1) % photos.length); }} className="absolute right-3 z-20 text-white"><ChevronRight className="h-7 w-7" /></button></motion.div> : null}</AnimatePresence>

          <AnimatePresence>{toast ? <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute bottom-20 left-1/2 z-[130] -translate-x-1/2 border border-[#B88A44] bg-[#3B1D1E] px-4 py-3 text-xs text-white">{toast}</motion.div> : null}</AnimatePresence>
        </div>
      </section>
    </main>
  );
}
