"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUp,
  CalendarPlus,
  Check,
  Copy,
  MapPin,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import type {
  InvitationData,
  InvitationServerWish,
} from "@/components/templates/core/invitation-types";
import { ScratchWindow } from "./ScratchWindow";

gsap.registerPlugin(ScrollTrigger);

const ASSETS = {
  gateLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435461/00b-gate-left.webp",
  gateRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435462/00c-gate-right.webp",
  heroVenue:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435462/01-hero-venue.webp",
  hedgeDivider:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435475/02-hedge-divider.webp",
  countdownWreath:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435476/03-countdown-wreath.webp",
  archWindowFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435476/05-arch-window-frame.webp",
  storyStaircase:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435478/06-story-staircase-arch.webp",
  venueMedallionFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435483/08-venue-medallion-frame.webp",
  signpost:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435483/10-signpost.webp",
  pavilionTower:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435483/13-accommodation-building.webp",
  closingCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798435488/14-closing-crest.webp",
  // Borrowed cohesive watercolor botanical accents from Taman Botanical
  botanicalHills:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/02-far-bg.webp",
  botanicalTreesLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/04-midground-left.webp",
  botanicalTreesRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/05-midground-right.webp",
  botanicalTopFraming:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/06-top-framing.webp",
  botanicalBottomFlorals:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/07-bottom-florals.webp",
  botanicalBirds:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/10-ambient-element.webp",
  botanicalCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437212/11-text-crest.webp",
} as const;

const PAPER_GRAIN_BG =
  "radial-gradient(rgba(35,27,24,0.032) 0.75px, transparent 0.75px), radial-gradient(rgba(194,147,75,0.025) 0.75px, transparent 0.75px)";

interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function useCountdown(targetIso: string): CountdownState {
  const [state, setState] = useState<CountdownState>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const target = new Date(targetIso).getTime();
    if (!Number.isFinite(target)) return;

    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      setState({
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

  return state;
}

function buildIcsDownload(
  title: string,
  dateIso: string,
  location: string
): void {
  const start = new Date(dateIso);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Elve//Dayak Modern//ID",
    "BEGIN:VEVENT",
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "save-the-date.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const DEFAULT_DAYAK_STORIES = [
  {
    year: "2021",
    title: "Awal Perjumpaan",
    body: "Di tepian Sungai Kahayan, dua langkah bertemu dalam percakapan sederhana yang menumbuhkan hangatnya rasa saling mengenal.",
  },
  {
    year: "2023",
    title: "Merajut Komitmen",
    body: "Melewati jarak, musim hujan, dan rencana kecil bersama, kami sepakat menjaga satu sama lain dengan restu kedua keluarga.",
  },
  {
    year: "2026",
    title: "Rumah Betang Bersama",
    body: "Kini kami memohon doa restu untuk melangkah ke babak sakral pernikahan — memadukan tradisi leluhur Dayak dan janji seumur hidup.",
  },
];

const SIGNPOST_ROUTES = [
  {
    num: "01",
    label: "BANDARA",
    detail: "Bandara Tjilik Riwut (PKY) — ±20 menit perjalanan menuju lokasi acara.",
  },
  {
    num: "02",
    label: "SHUTTLE TAMU",
    detail: "Layanan antar-jemput tersedia dari area hotel utama pukul 09.00 & 11.30 WIB.",
  },
  {
    num: "03",
    label: "KENDARAAN PRIBADI",
    detail: "Akses parkir luas tersedia di sisi timur gedung utama dengan panduan petugas.",
  },
];

const DEFAULT_ACCOMMODATIONS = [
  {
    name: "Hotel Kahayan Heritage",
    distance: "5 menit dari venue",
    note: "Tersedia kode tarif khusus untuk tamu undangan.",
  },
  {
    name: "Rumah Tamu Ulin",
    distance: "8 menit dari venue",
    note: "Suasana tenang, nyaman untuk menginap bersama keluarga.",
  },
];

export function DayakModernTemplate({ data }: { data: InvitationData }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const gateLeftWrapRef = useRef<HTMLDivElement | null>(null);
  const gateRightWrapRef = useRef<HTMLDivElement | null>(null);
  const gateLeftShadeRef = useRef<HTMLDivElement | null>(null);
  const gateRightShadeRef = useRef<HTMLDivElement | null>(null);
  const coverTextRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const storyPanelRef = useRef<HTMLDivElement | null>(null);
  const wreathBgRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isOpened, setIsOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [towerTab, setTowerTab] = useState<"gift" | "stay">("gift");
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("dm-hero");

  // Wishes & RSVP state
  const [wishes, setWishes] = useState<InvitationServerWish[]>(
    data.initialWishes ?? []
  );
  const [rsvpName, setRsvpName] = useState(
    data.guestName && data.guestName !== "Tamu Undangan" ? data.guestName : ""
  );
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [submittingWish, setSubmittingWish] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<string | null>(null);

  const stories = useMemo(() => {
    if (data.loveStories && data.loveStories.length >= 3) {
      return data.loveStories.slice(0, 3);
    }
    return DEFAULT_DAYAK_STORIES;
  }, [data.loveStories]);

  const countdown = useCountdown(
    data.targetDateIso || "2026-12-28T09:00:00+07:00"
  );

  const giftAccounts = useMemo(() => {
    if (data.giftAccounts && data.giftAccounts.length > 0) {
      return data.giftAccounts;
    }
    return [
      {
        bankName: "BCA",
        accountNumber: "1234 5678 90",
        accountHolder: data.coupleTitle || "Mempelai",
      },
    ];
  }, [data.giftAccounts, data.coupleTitle]);

  const scratchPhoto =
    data.galleryPhotos?.[0] || data.coverPhoto || ASSETS.heroVenue;

  const venueName =
    data.event2Venue ||
    data.event1Venue ||
    data.eventLocationLabel ||
    "Palangka Raya, Kalimantan Tengah";
  const mapsHref = data.mapsUrl || "https://maps.google.com";

  // Lock body scroll while 3D double door is closed
  useEffect(() => {
    document.body.style.overflow = isOpened ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpened]);

  // Slowly rotating desktop background wreath
  useEffect(() => {
    if (!wreathBgRef.current) return;
    const tween = gsap.to(wreathBgRef.current, {
      rotation: 360,
      duration: 90,
      repeat: -1,
      ease: "none",
    });
    return () => {
      tween.kill();
    };
  }, []);

  // Track active section for desktop right-side jump navigation
  useEffect(() => {
    const ids = [
      "dm-hero",
      "dm-countdown",
      "dm-couple",
      "dm-story",
      "dm-venue",
      "dm-gift",
      "dm-rsvp",
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [isOpened]);

  // ScrollTrigger reveals after gate opens
  useEffect(() => {
    if (!isOpened || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".dm-wreath-anim", {
        scale: 0.94,
        opacity: 0,
        duration: 0.9,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".dm-countdown-section",
          start: "top 82%",
          once: true,
        },
      });

      gsap.from(".dm-medallion-badge", {
        scale: 0.85,
        opacity: 0,
        duration: 0.65,
        stagger: 0.15,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".dm-countdown-section",
          start: "top 82%",
          once: true,
        },
      });

      gsap.from(".dm-venue-bloom", {
        scale: 0.92,
        opacity: 0,
        duration: 1.0,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".dm-venue-section",
          start: "top 82%",
          once: true,
        },
      });

      gsap.from(".dm-signpost-rise", {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".dm-signpost-section",
          start: "top 82%",
          once: true,
        },
      });

      gsap.to(".dm-bird-float", {
        y: -7,
        x: 5,
        rotation: 1.5,
        duration: 5.5,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }, rootRef);

    return () => ctx.revert();
  }, [isOpened]);

  // 3D Swing-Open Double Door Timeline
  const handleOpenGate = () => {
    if (isOpened) return;

    if (audioRef.current && data.audioUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    }

    const tl = gsap.timeline();

    // t=0.0s: Cover text fade-out
    tl.to(
      coverTextRef.current,
      { opacity: 0, duration: 0.35, ease: "power2.out" },
      0
    );

    // t=0.25s: 3D Swing-Open Double Door (rotateY from hinges)
    tl.to(
      gateLeftWrapRef.current,
      {
        rotateY: -108,
        duration: 1.5,
        ease: "power3.inOut",
        onComplete: () => {
          if (gateLeftWrapRef.current)
            gateLeftWrapRef.current.style.display = "none";
        },
      },
      0.25
    );
    tl.to(
      gateRightWrapRef.current,
      {
        rotateY: 108,
        duration: 1.5,
        ease: "power3.inOut",
        onComplete: () => {
          if (gateRightWrapRef.current)
            gateRightWrapRef.current.style.display = "none";
        },
      },
      0.25
    );

    // Dynamic subtle darkening shadow across rotating door surfaces
    tl.to(
      [gateLeftShadeRef.current, gateRightShadeRef.current],
      { opacity: 0.42, duration: 1.1, ease: "power2.inOut" },
      0.25
    );

    // Fade out doors during final 30% of swing duration (1.5 * 0.7 = 1.05s offset -> 1.3s)
    tl.to(
      [gateLeftWrapRef.current, gateRightWrapRef.current],
      { opacity: 0, duration: 0.45, ease: "power2.in" },
      1.3
    );

    // Hero venue subtle zoom-out
    tl.fromTo(
      heroBgRef.current,
      { scale: 1.08 },
      { scale: 1.0, duration: 1.8, ease: "power2.out" },
      0.45
    );

    // Hero typography reveal + unlock scroll
    tl.fromTo(
      ".dm-hero-text",
      { y: 16, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.18,
        ease: "power2.out",
        onStart: () => {
          setIsOpened(true);
        },
      },
      1.45
    );
  };

  const handleToggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
    } else {
      audio
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    }
  };

  const handleStorySelect = (index: number) => {
    if (index === activeStoryIndex) return;
    const panel = storyPanelRef.current;
    if (!panel) {
      setActiveStoryIndex(index);
      return;
    }
    gsap.to(panel, {
      opacity: 0,
      y: 8,
      duration: 0.22,
      ease: "power2.in",
      onComplete: () => {
        setActiveStoryIndex(index);
        gsap.fromTo(
          panel,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
        );
      },
    });
  };

  const handleCopy = (value: string) => {
    navigator.clipboard
      ?.writeText(value.replace(/\s+/g, ""))
      .then(() => {
        setCopiedText(value);
        window.setTimeout(() => setCopiedText(null), 2200);
      })
      .catch(() => {});
  };

  const handleSubmitWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim() || !rsvpMessage.trim()) {
      setWishFeedback("Mohon isi nama dan ucapan terlebih dahulu.");
      return;
    }
    setSubmittingWish(true);
    setWishFeedback(null);

    try {
      if (data.invitationSlug) {
        const res = await fetch("/api/invitation/wishes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: data.invitationSlug,
            name: rsvpName.trim(),
            attendance: rsvpAttendance,
            guests: 1,
            message: rsvpMessage.trim(),
          }),
        });
        const json = (await res.json()) as {
          wish?: InvitationServerWish;
          error?: string;
        };
        if (!res.ok || !json.wish) {
          throw new Error(json.error || "Gagal menyimpan ucapan.");
        }
        setWishes((prev) => [json.wish as InvitationServerWish, ...prev]);
      } else {
        setWishes((prev) => [
          {
            id: `local-${Date.now()}`,
            name: rsvpName.trim(),
            attendance: rsvpAttendance,
            guests: 1,
            message: rsvpMessage.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setRsvpMessage("");
      setWishFeedback("Terima kasih atas doa & konfirmasi kehadiran Anda.");
    } catch (err) {
      setWishFeedback(
        err instanceof Error ? err.message : "Gagal mengirim ucapan."
      );
    } finally {
      setSubmittingWish(false);
    }
  };

  const activeStory = stories[activeStoryIndex] ?? stories[0];

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full bg-[#1A1310] text-[#231B18]"
    >
      {/* DESKTOP AMBIENT ATMOSPHERIC BACKDROP (lg+ only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden bg-[#1A1310] lg:block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ASSETS.heroVenue}
          alt=""
          className="h-full w-full scale-105 select-none object-cover opacity-[0.16] blur-[8px]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(26,19,16,0.55)_0%,rgba(20,14,12,0.92)_100%)]" />
      </div>

      {/* Outer Desktop Architectural Hairline Frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-5 z-0 hidden border border-[#C2934B]/15 lg:block"
      />

      {/* DESKTOP LEFT PANEL — FIXED EDITORIAL ANCHOR (lg+ only) */}
      <aside className="pointer-events-none fixed top-5 bottom-5 left-5 z-10 hidden w-[calc(50%-235px)] flex-col justify-between overflow-hidden px-8 py-10 lg:flex">
        <p className="font-sans text-[10px] uppercase tracking-[0.32em] text-[#C2934B]/80">
          Adat Dayak Modern · Kalimantan
        </p>

        <div className="relative z-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.closingCrest}
            alt=""
            aria-hidden="true"
            className="mb-4 w-24 select-none opacity-85"
          />
          <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-[#C2934B]">
            The Wedding Of
          </p>
          <h2 className="mt-2 font-serif text-4xl leading-tight text-[#F4EDE1] xl:text-5xl">
            {data.coupleTitle}
          </h2>
          <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#E6D9C7]/80">
            {data.eventDateLabel}
          </p>
          <div className="my-4 h-[1px] w-12 bg-[#C2934B]/50" />
          <p className="max-w-[240px] font-serif text-sm italic leading-relaxed text-[#F4EDE1]/65">
            {data.quote3Lines
              ? data.quote3Lines.slice(0, 110)
              : "Dua langkah yang dipersatukan restu leluhur menuju rumah betang bersama."}
          </p>
        </div>

        <div className="h-10" />
      </aside>

      {/* DESKTOP RIGHT PANEL — AMBIENT NAV & ROTATING MEDALLION */}
      <aside className="fixed top-5 right-5 bottom-5 z-10 hidden w-[calc(50%-235px)] flex-col items-end justify-between overflow-hidden px-8 py-10 lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={wreathBgRef}
          src={ASSETS.countdownWreath}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -right-24 w-[280px] -translate-y-1/2 select-none opacity-[0.05]"
        />

        <div className="h-10" />

        <nav
          aria-label="Navigasi bagian undangan"
          className="pointer-events-auto relative z-10 flex flex-col items-end gap-2.5"
        >
          {(
            [
              { id: "dm-hero", label: "Pembuka" },
              { id: "dm-countdown", label: "Countdown" },
              { id: "dm-couple", label: "Mempelai" },
              { id: "dm-story", label: "Kisah" },
              { id: "dm-venue", label: "Lokasi" },
              { id: "dm-gift", label: "Hadiah" },
              { id: "dm-rsvp", label: "RSVP" },
            ] as const
          ).map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const target = document.getElementById(item.id);
                  if (target) {
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="group flex cursor-pointer items-center gap-3"
              >
                <span
                  className={`font-sans text-[10px] uppercase tracking-[0.24em] transition-colors ${
                    active
                      ? "font-semibold text-[#C2934B]"
                      : "text-[#F4EDE1]/40 group-hover:text-[#F4EDE1]/80"
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className={`h-[1px] transition-all duration-300 ${
                    active
                      ? "w-6 bg-[#C2934B]"
                      : "w-2 bg-[#F4EDE1]/30 group-hover:w-4 group-hover:bg-[#C2934B]/60"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="pointer-events-none relative z-10 flex flex-col items-end gap-2">
          <span className="font-sans text-[9px] uppercase tracking-[0.26em] text-[#C2934B]/70">
            Scroll to explore
          </span>
          <span className="h-7 w-[1px] bg-[#C2934B]/40" />
        </div>
      </aside>

      {data.audioUrl ? (
        <audio ref={audioRef} src={data.audioUrl} loop preload="none" />
      ) : null}

      {/* Floating Audio Toggle */}
      {isOpened && data.audioUrl ? (
        <button
          type="button"
          onClick={handleToggleMusic}
          aria-label={musicOn ? "Matikan musik" : "Putar musik"}
          className="fixed right-4 bottom-5 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#C2934B]/70 bg-[#231B18]/90 text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18] sm:right-6"
        >
          {musicOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>
      ) : null}

      {/* Copy Toast */}
      {copiedText ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 border border-[#C2934B] bg-[#231B18] px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#F4EDE1]">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-[#C2934B]" />
            Berhasil disalin
          </span>
        </div>
      ) : null}

      {/* Mobile-First Centered Frame Elevated on Desktop Stage */}
      <div className="relative z-20 mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip bg-[#F4EDE1] lg:border-x lg:border-[#C2934B]/30 lg:shadow-[0_0_90px_rgba(0,0,0,0.75)]">
        {/* ============================================================
            HERO — 3D SWING-OPEN DOUBLE DOOR
        ============================================================ */}
        <section
          id="dm-hero"
          className="relative h-[100dvh] w-full overflow-hidden bg-[#F4EDE1]"
          style={{ perspective: "1400px" }}
        >
          {/* Hero venue artwork (z-10) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={heroBgRef}
            src={ASSETS.heroVenue}
            alt="Latar pernikahan Adat Dayak Modern"
            className="absolute inset-0 z-10 h-full w-full object-cover"
          />

          {/* Subtle cream bottom legibility scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-15 h-[34%] bg-[#F4EDE1]/92"
            style={{
              maskImage:
                "linear-gradient(to top, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
              WebkitMaskImage:
                "linear-gradient(to top, rgba(0,0,0,1) 58%, rgba(0,0,0,0) 100%)",
            }}
          />

          {/* Hero Typography (z-20) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[5%] z-20 flex flex-col items-center px-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.closingCrest}
              alt=""
              aria-hidden="true"
              className="dm-hero-text mb-2 w-[110px] opacity-0"
            />
            <p className="dm-hero-text font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9B2C2C] opacity-0">
              The Wedding Of
            </p>
            <h1 className="dm-hero-text mt-1 font-serif text-[2.15rem] font-medium leading-tight tracking-tight text-[#231B18] opacity-0">
              {data.coupleTitle}
            </h1>
            <p className="dm-hero-text mt-1 font-sans text-[11px] font-medium tracking-[0.14em] text-[#2F4A3C] opacity-0">
              {data.eventDateLabel}
            </p>
          </div>

          {/* 3D Gate Stage Wrapper (z-50) */}
          <div
            className="pointer-events-none absolute inset-0 z-50"
            style={{
              perspective: "1400px",
              transformStyle: "preserve-3d",
            }}
          >
            {/* Left Door (hinge on left edge) */}
            <div
              ref={gateLeftWrapRef}
              className="pointer-events-auto absolute top-0 left-0 h-full w-1/2 overflow-hidden"
              style={{
                transformOrigin: "left center",
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.gateLeft}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-right"
              />
              <div
                ref={gateLeftShadeRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#120d0b] opacity-0"
              />
            </div>

            {/* Right Door (hinge on right edge) */}
            <div
              ref={gateRightWrapRef}
              className="pointer-events-auto absolute top-0 right-0 h-full w-1/2 overflow-hidden"
              style={{
                transformOrigin: "right center",
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.gateRight}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-left"
              />
              <div
                ref={gateRightShadeRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#120d0b] opacity-0"
              />
            </div>
          </div>

          {/* Cover Text & TAP TO OPEN (z-60) — dark ink + soft cream wash over light carved gate */}
          <div
            ref={coverTextRef}
            className="absolute inset-x-0 bottom-[6%] z-60 flex flex-col items-center px-6 text-center"
          >
            <div className="flex flex-col items-center rounded-full bg-[radial-gradient(ellipse_at_center,rgba(244,237,225,0.94)_0%,rgba(244,237,225,0.78)_52%,transparent_80%)] px-8 py-6">
              <p className="font-serif text-sm italic tracking-wide text-[#9B2C2C]">
                You are invited
              </p>
              <h2 className="mt-0.5 font-serif text-[2rem] font-semibold leading-tight tracking-tight text-[#231B18]">
                {data.coupleTitle}
              </h2>
              <div className="mt-2.5 border-t border-[#C2934B]/60 pt-2">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2F4A3C]">
                  Kepada Yth.
                </p>
                <p className="mt-0.5 font-serif text-lg font-medium text-[#231B18]">
                  {data.guestName || "Tamu Undangan"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenGate}
                className="mt-4 cursor-pointer border border-[#C2934B] bg-[#231B18] px-7 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18]"
              >
                Tap to Open
              </button>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 1 — COUNTDOWN (DARK SOLID #231B18)
        ============================================================ */}
        <section
          id="dm-countdown"
          className="dm-countdown-section relative overflow-hidden bg-[#231B18] pt-20 text-center text-[#F4EDE1]"
        >
          {/* Hanging botanical top framing */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTopFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-full select-none object-contain object-top opacity-[0.18]"
          />

          <div className="relative z-10 px-6 pb-8">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C2934B]">
              Menuju Hari Bahagia
            </p>

            {/* Wreath */}
            <div className="relative mx-auto mt-8 flex max-w-[290px] items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.countdownWreath}
                alt="Bingkai daun Dayak"
                className="dm-wreath-anim block w-full object-contain"
              />

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <div className="max-w-[160px] px-1">
                  <p className="font-serif text-sm italic text-[#C2934B]">
                    Save the Date
                  </p>
                  <p className="mt-1 font-serif text-lg font-medium leading-tight text-[#F4EDE1]">
                    {data.eventDateLabel}
                  </p>
                  <p className="mt-1.5 font-sans text-[9.5px] leading-snug text-[#E6D9C7]/75">
                    Dengan restu keluarga tercinta
                  </p>
                </div>
              </div>
            </div>

            {/* 4 Minimalist Solid Medallions */}
            <div className="mx-auto mt-8 grid max-w-[300px] grid-cols-4 gap-3">
              {(
                [
                  { label: "Hari", value: countdown.days },
                  { label: "Jam", value: countdown.hours },
                  { label: "Menit", value: countdown.minutes },
                  { label: "Detik", value: countdown.seconds },
                ] as const
              ).map((item) => (
                <div
                  key={item.label}
                  className="dm-medallion-badge flex aspect-square flex-col items-center justify-center rounded-full border border-[#C2934B] bg-[#231B18] text-[#F4EDE1]"
                >
                  <span className="font-serif text-xl font-medium leading-none tabular-nums">
                    {String(item.value).padStart(2, "0")}
                  </span>
                  <span className="mt-1 font-sans text-[8px] font-semibold uppercase tracking-[0.12em] text-[#C2934B]">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                buildIcsDownload(
                  `Pernikahan ${data.coupleTitle}`,
                  data.targetDateIso,
                  venueName
                )
              }
              className="mt-9 inline-flex items-center gap-2 border border-[#C2934B] px-6 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Simpan Tanggal</span>
            </button>
          </div>

          {/* Hedge divider anchored flush at the bottom of Countdown section */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.hedgeDivider}
            alt=""
            aria-hidden="true"
            className="pointer-events-none mt-4 block w-full select-none object-cover object-bottom"
          />
        </section>

        {/* ============================================================
            SECTION 2 — SCRATCH WINDOW & COUPLE (LIGHT SOLID #F4EDE1)
        ============================================================ */}
        <section
          id="dm-couple"
          className="relative overflow-hidden bg-[#F4EDE1] px-6 pt-20 pb-24 text-center text-[#231B18]"
          style={{
            backgroundImage: PAPER_GRAIN_BG,
            backgroundSize: "18px 18px, 23px 23px",
          }}
        >
          {/* Grounded botanical trees flanking bottom edges */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTreesLeft}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[220px] w-auto select-none object-contain object-left-bottom opacity-[0.18]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTreesRight}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-[220px] w-auto select-none object-contain object-right-bottom opacity-[0.18]"
          />
          {/* Subtle drifting birds in upper corner */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalBirds}
            alt=""
            aria-hidden="true"
            className="dm-bird-float pointer-events-none absolute top-14 right-3 w-20 select-none opacity-35"
          />

          <div className="relative z-10">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2F4A3C]">
              Jendela Kenangan
            </p>
            <h2 className="mt-2 font-serif text-2xl italic font-medium text-[#231B18]">
              Gosok jendela untuk melihat kami
            </h2>

            <div className="mt-7">
              <ScratchWindow
                photoUrl={scratchPhoto}
                photoAlt={`Potret ${data.coupleTitle}`}
                frameUrl={ASSETS.archWindowFrame}
              />
            </div>

            <div className="mx-auto my-10 flex items-center justify-center gap-3">
              <span className="h-[1px] w-10 bg-[#C2934B]/45" aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.botanicalCrest}
                alt=""
                aria-hidden="true"
                className="w-14 select-none opacity-75"
              />
              <span className="h-[1px] w-10 bg-[#C2934B]/45" aria-hidden="true" />
            </div>

            {/* Editorial Couple Section */}
            <div className="space-y-6">
              <div>
                <h3 className="font-serif text-3xl font-medium tracking-tight text-[#231B18]">
                  {data.groomName}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[300px] font-sans text-xs leading-relaxed text-[#2F4A3C]">
                  {data.groomParents}
                </p>
              </div>

              <div className="flex items-center justify-center gap-4">
                <span className="h-px w-8 bg-[#C2934B]/40" aria-hidden="true" />
                <span className="font-serif text-2xl italic text-[#C2934B]">
                  &amp;
                </span>
                <span className="h-px w-8 bg-[#C2934B]/40" aria-hidden="true" />
              </div>

              <div>
                <h3 className="font-serif text-3xl font-medium tracking-tight text-[#231B18]">
                  {data.brideName}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[300px] font-sans text-xs leading-relaxed text-[#2F4A3C]">
                  {data.brideParents}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3 — OUR STORY STAIRCASE (DARK SOLID #2F4A3C)
        ============================================================ */}
        <section
          id="dm-story"
          className="relative overflow-hidden bg-[#2F4A3C] px-6 pt-20 pb-24 text-center text-[#F4EDE1]"
        >
          {/* Hanging botanical top framing */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTopFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-full select-none object-contain object-top opacity-[0.16]"
          />
          {/* Subtle birds drifting near top-left */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalBirds}
            alt=""
            aria-hidden="true"
            className="dm-bird-float pointer-events-none absolute top-14 left-3 w-20 -scale-x-100 select-none opacity-30"
          />
          {/* Misty Borneo hills cropped flush at bottom */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[145px] overflow-hidden opacity-[0.18]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.botanicalHills}
              alt=""
              className="h-full w-full select-none object-cover object-top"
            />
          </div>

          <div className="relative z-10">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C2934B]">
              Kisah Kami
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#F4EDE1]">
              Langkah demi Langkah
            </h2>

            <div className="mx-auto mt-8 max-w-[330px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.storyStaircase}
                alt="Tangga arsitektur kisah cinta Dayak"
                className="block w-full"
              />
            </div>

            {/* Bold Interactive Year Tabs */}
            <div className="mx-auto mt-7 flex w-fit items-center gap-6 border-b border-[#F4EDE1]/20">
              {stories.map((st, idx) => {
                const active = idx === activeStoryIndex;
                return (
                  <button
                    key={st.year}
                    type="button"
                    onClick={() => handleStorySelect(idx)}
                    className={`cursor-pointer border-b-2 px-3 pb-2.5 font-serif text-xl font-medium transition-colors ${
                      active
                        ? "border-[#C2934B] text-[#F4EDE1]"
                        : "border-transparent text-[#F4EDE1]/55 hover:text-[#F4EDE1]"
                    }`}
                  >
                    {st.year}
                  </button>
                );
              })}
            </div>

            <div
              ref={storyPanelRef}
              className="mx-auto mt-7 max-w-[320px] py-2"
            >
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C2934B]">
                Bab {String(activeStoryIndex + 1).padStart(2, "0")} ·{" "}
                {activeStory.year}
              </p>
              <h3 className="mt-2 font-serif text-2xl font-medium text-[#F4EDE1]">
                {activeStory.title}
              </h3>
              <p className="mt-3 font-serif text-base italic leading-relaxed text-[#E6D9C7]">
                {activeStory.body}
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4 — THE VENUE (LIGHT SOLID #F4EDE1)
        ============================================================ */}
        <section
          id="dm-venue"
          className="dm-venue-section relative overflow-hidden bg-[#F4EDE1] px-6 pt-20 pb-28 text-center text-[#231B18]"
          style={{
            backgroundImage: PAPER_GRAIN_BG,
            backgroundSize: "18px 18px, 23px 23px",
          }}
        >
          {/* Grounded cream roses & ferns along bottom edge */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalBottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full select-none object-contain object-bottom opacity-[0.24]"
          />

          <div className="relative z-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.closingCrest}
              alt=""
              aria-hidden="true"
              className="mx-auto mb-6 w-40"
            />

            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#2F4A3C]">
              Rangkaian Acara
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#231B18]">
              Lokasi &amp; Waktu
            </h2>

            {/* Cameo Medallion */}
            <div className="dm-venue-bloom relative mx-auto mt-8 aspect-square w-full max-w-[270px]">
              <div className="absolute inset-[16%] overflow-hidden rounded-full bg-[#231B18]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ASSETS.heroVenue}
                  alt="Lokasi acara pernikahan"
                  className="h-full w-full object-cover"
                />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.venueMedallionFrame}
                alt=""
                aria-hidden="true"
                className="pointer-events-none relative z-10 h-full w-full object-contain"
              />
            </div>

            {/* Structured 01 / 02 Event Blocks */}
            <div className="mx-auto mt-10 max-w-[330px] divide-y divide-[#C2934B]/40 border-y border-[#C2934B]/40">
              {data.event1Enabled !== false ? (
                <div className="py-7">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B2C2C]">
                    01 / {data.akadTitle || "Akad Nikah"}
                  </p>
                  <p className="mt-2 font-serif text-2xl font-medium text-[#231B18]">
                    {data.event1Date || data.eventDateLabel}
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#2F4A3C]">
                    {data.event1Time || data.akadInfo}
                  </p>
                  {data.event1Venue ? (
                    <p className="mt-1.5 font-sans text-xs text-[#231B18]/80">
                      {data.event1Venue}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {data.event2Enabled !== false ? (
                <div className="py-7">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B2C2C]">
                    02 / {data.resepsiTitle || "Resepsi"}
                  </p>
                  <p className="mt-2 font-serif text-2xl font-medium text-[#231B18]">
                    {data.event2Date || data.eventDateLabel}
                  </p>
                  <p className="mt-1 font-sans text-xs text-[#2F4A3C]">
                    {data.event2Time || data.resepsiInfo}
                  </p>
                  <p className="mt-1.5 font-sans text-xs text-[#231B18]/80">
                    {data.event2Venue || venueName}
                  </p>
                </div>
              ) : null}
            </div>

            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 border border-[#C2934B] px-6 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#231B18] transition-colors hover:bg-[#C2934B] hover:text-[#F4EDE1]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Lihat Lokasi</span>
            </a>
          </div>
        </section>

        {/* ============================================================
            SECTION 5 — GETTING THERE (DARK SOLID #231B18)
        ============================================================ */}
        <section className="dm-signpost-section relative overflow-hidden bg-[#231B18] px-6 pt-20 pb-24 text-center text-[#F4EDE1]">
          {/* Grounded subtle foliage framing lower corners */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTreesLeft}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[180px] w-auto select-none object-contain object-left-bottom opacity-[0.15]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTreesRight}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 h-[180px] w-auto select-none object-contain object-right-bottom opacity-[0.15]"
          />

          <div className="relative z-10">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C2934B]">
              Panduan Rute
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#F4EDE1]">
              Menuju Lokasi
            </h2>

            <div className="dm-signpost-rise relative mx-auto mt-8 max-w-[270px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.signpost}
                alt="Penunjuk arah menuju lokasi"
                className="relative z-10 block w-full object-contain"
              />
              {/* Exact labels centered on each wooden arrow board */}
              <span className="pointer-events-none absolute top-[27.5%] left-[34%] z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-sans text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#231B18]">
                Bandara
              </span>
              <span className="pointer-events-none absolute top-[38.5%] left-[67%] z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-sans text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#231B18]">
                Shuttle
              </span>
              <span className="pointer-events-none absolute top-[51%] left-[34%] z-20 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-sans text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#231B18]">
                Parkir
              </span>
            </div>

            <div className="mx-auto mt-8 max-w-[340px] divide-y divide-[#F4EDE1]/15 border-y border-[#F4EDE1]/15 text-left">
              {SIGNPOST_ROUTES.map((route) => (
                <div key={route.num} className="py-4">
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C2934B]">
                    {route.num} / {route.label}
                  </p>
                  <p className="mt-1.5 font-sans text-xs leading-relaxed text-[#E6D9C7]/85">
                    {route.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 6 — WEDDING GIFT & AKOMODASI (LIGHT SOLID #F4EDE1)
        ============================================================ */}
        <section
          id="dm-gift"
          className="relative overflow-hidden bg-[#F4EDE1] px-6 pt-20 pb-28 text-center text-[#231B18]"
          style={{
            backgroundImage: PAPER_GRAIN_BG,
            backgroundSize: "18px 18px, 23px 23px",
          }}
        >
          {/* Grounded cream roses & ferns along bottom edge */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalBottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full select-none object-contain object-bottom opacity-[0.2]"
          />

          <div className="relative z-10">
            {/* Pavilion Tower flanked by soft grounded foliage so it doesn't float */}
            <div className="relative mx-auto mb-8 flex max-w-[300px] items-end justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.botanicalTreesLeft}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[125px] w-auto select-none object-contain object-left-bottom opacity-35"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.botanicalTreesRight}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-[125px] w-auto select-none object-contain object-right-bottom opacity-35"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.pavilionTower}
                alt="Ilustrasi Paviliun Dayak"
                className="relative z-10 block max-w-[230px]"
              />
            </div>

            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9B2C2C]">
              Tanda Kasih &amp; Menginap
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#231B18]">
              Wedding Gift &amp; Akomodasi
            </h2>

          {/* Minimalist Tab Switch */}
          <div className="mx-auto mt-7 flex w-fit items-center gap-8 border-b border-[#C2934B]/40">
            <button
              type="button"
              onClick={() => setTowerTab("gift")}
              className={`cursor-pointer border-b-2 pb-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                towerTab === "gift"
                  ? "border-[#231B18] text-[#231B18]"
                  : "border-transparent text-[#231B18]/50 hover:text-[#231B18]"
              }`}
            >
              Wedding Gift
            </button>
            <button
              type="button"
              onClick={() => setTowerTab("stay")}
              className={`cursor-pointer border-b-2 pb-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                towerTab === "stay"
                  ? "border-[#231B18] text-[#231B18]"
                  : "border-transparent text-[#231B18]/50 hover:text-[#231B18]"
              }`}
            >
              Akomodasi
            </button>
          </div>

          {/* Spacious Full-Width Content Below */}
          <div className="mx-auto mt-6 max-w-[340px]">
            {towerTab === "gift" ? (
              <div className="divide-y divide-[#C2934B]/35 border-b border-[#C2934B]/35">
                {giftAccounts.map((acc) => (
                  <div
                    key={`${acc.bankName}-${acc.accountNumber}`}
                    className="py-6"
                  >
                    <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9B2C2C]">
                      {acc.bankName}
                    </p>
                    <p className="mt-1.5 font-serif text-2xl font-medium tracking-wide text-[#231B18] tabular-nums">
                      {acc.accountNumber}
                    </p>
                    <p className="mt-1 font-sans text-xs text-[#2F4A3C]">
                      a.n. {acc.accountHolder}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.accountNumber)}
                      className="mt-4 inline-flex items-center gap-1.5 border border-[#231B18] px-5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#231B18] transition-colors hover:bg-[#231B18] hover:text-[#F4EDE1]"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Salin</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[#C2934B]/35 border-b border-[#C2934B]/35 text-left">
                {DEFAULT_ACCOMMODATIONS.map((stay) => (
                  <div key={stay.name} className="py-6">
                    <p className="font-serif text-xl font-medium text-[#231B18]">
                      {stay.name}
                    </p>
                    <p className="mt-1 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C2934B]">
                      {stay.distance}
                    </p>
                    <p className="mt-1.5 font-sans text-xs leading-relaxed text-[#2F4A3C]">
                      {stay.note}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 7 — RSVP, WISHES & CLOSING (DARK SOLID #231B18)
        ============================================================ */}
        <section
          id="dm-rsvp"
          className="relative overflow-hidden bg-[#231B18] px-6 pt-20 pb-28 text-[#F4EDE1]"
        >
          {/* Subtle top hanging botanicals */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalTopFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-full select-none object-contain object-top opacity-[0.14]"
          />
          {/* Grounded florals framing the closing edge */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.botanicalBottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full select-none object-contain object-bottom opacity-[0.22]"
          />

          <div className="relative z-10">
          <div className="text-center">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#C2934B]">
              Konfirmasi &amp; Doa
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-[#F4EDE1]">
              RSVP &amp; Ucapan
            </h2>
          </div>

          <form onSubmit={handleSubmitWish} className="mt-10 space-y-6">
            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C2934B]">
                01 / Nama
              </label>
              <input
                type="text"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="mt-1 w-full border-b border-[#F4EDE1]/30 bg-transparent py-2 font-serif text-lg text-[#F4EDE1] outline-none placeholder:text-[#F4EDE1]/40 focus:border-[#C2934B]"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C2934B]">
                02 / Kehadiran
              </label>
              <div className="mt-2 flex gap-5">
                {["Hadir", "Berhalangan"].map((opt) => {
                  const active = rsvpAttendance === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setRsvpAttendance(opt)}
                      className={`border-b-2 pb-1 font-serif text-base transition-colors ${
                        active
                          ? "border-[#C2934B] font-medium text-[#F4EDE1]"
                          : "border-transparent text-[#F4EDE1]/45 hover:text-[#F4EDE1]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C2934B]">
                03 / Ucapan
              </label>
              <textarea
                rows={3}
                value={rsvpMessage}
                onChange={(e) => setRsvpMessage(e.target.value)}
                placeholder="Tuliskan doa restu untuk kedua mempelai..."
                className="mt-1 w-full resize-none border-b border-[#F4EDE1]/30 bg-transparent py-2 font-serif text-base text-[#F4EDE1] outline-none placeholder:text-[#F4EDE1]/40 focus:border-[#C2934B]"
              />
            </div>

            {wishFeedback ? (
              <p className="text-xs font-medium text-[#C2934B]">
                {wishFeedback}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submittingWish}
              className="w-full cursor-pointer bg-[#C2934B] py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#231B18] transition-colors hover:bg-[#F4EDE1] disabled:opacity-60"
            >
              {submittingWish ? "Mengirim..." : "Kirim Konfirmasi & Ucapan"}
            </button>
          </form>

          {/* Clean Hairline Wishes List */}
          {wishes.length > 0 ? (
            <div className="mt-12 divide-y divide-[#F4EDE1]/15 border-t border-[#F4EDE1]/15">
              {wishes.slice(0, 12).map((w) => (
                <article key={w.id} className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-lg font-medium text-[#F4EDE1]">
                      {w.name}
                    </h3>
                    <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.14em] text-[#C2934B]">
                      {w.attendance}
                    </span>
                  </div>
                  <p className="mt-1.5 font-sans text-xs leading-relaxed text-[#E6D9C7]/85">
                    {w.message}
                  </p>
                </article>
              ))}
            </div>
          ) : null}

          {/* Closing */}
          <div className="mt-16 border-t border-[#F4EDE1]/15 pt-12 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.closingCrest}
              alt=""
              aria-hidden="true"
              className="mx-auto w-[140px]"
            />
            <p className="mx-auto mt-5 max-w-[300px] font-serif text-sm italic leading-relaxed text-[#E6D9C7]/85">
              {data.closingQuote ||
                "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."}
            </p>
            <h2 className="mt-4 font-serif text-3xl font-medium text-[#F4EDE1]">
              {data.coupleTitle}
            </h2>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="mt-8 inline-flex items-center gap-1.5 border border-[#C2934B] px-5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Kembali ke Atas</span>
            </button>
          </div>
          </div>
        </section>

        <AmertaWatermarkFooter
          coupleTitle={data.coupleTitle}
          theme={{
            bg: "#231B18",
            text: "#F4EDE1",
            muted: "#E6D9C7",
            accent: "#C2934B",
            border: "rgba(194,147,75,0.28)",
            isDark: true,
          }}
        />
      </div>
    </div>
  );
}
