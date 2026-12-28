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
} as const;

const PAPER_GRAIN_BG =
  "radial-gradient(rgba(35,27,24,0.035) 0.75px, transparent 0.75px), radial-gradient(rgba(194,147,75,0.03) 0.75px, transparent 0.75px)";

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
    label: "BANDARA",
    detail: "Bandara Tjilik Riwut (PKY) — ±20 menit perjalanan menuju lokasi acara.",
  },
  {
    label: "SHUTTLE TAMU",
    detail: "Layanan antar-jemput tersedia dari area hotel utama pukul 09.00 & 11.30 WIB.",
  },
  {
    label: "KENDARAAN PRIBADI",
    detail: "Akses parkir luas tersedia di sisi timur gedung utama dengan panduan petugas.",
  },
];

const DEFAULT_ACCOMMODATIONS = [
  {
    name: "Hotel Kahayan Heritage",
    note: "5 menit dari venue · Kode promo tamu tersedia.",
  },
  {
    name: "Rumah Tamu Ulin",
    note: "8 menit dari venue · Nuansa tenang & keluarga.",
  },
];

export function DayakModernTemplate({ data }: { data: InvitationData }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const gateLeftRef = useRef<HTMLImageElement | null>(null);
  const gateRightRef = useRef<HTMLImageElement | null>(null);
  const coverTextRef = useRef<HTMLDivElement | null>(null);
  const heroBgRef = useRef<HTMLImageElement | null>(null);
  const storyPanelRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [isOpened, setIsOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [towerTab, setTowerTab] = useState<"gift" | "stay">("gift");
  const [copiedText, setCopiedText] = useState<string | null>(null);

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

  const countdown = useCountdown(data.targetDateIso || "2026-12-28T09:00:00+07:00");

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
    data.event2Venue || data.event1Venue || data.eventLocationLabel || "Palangka Raya, Kalimantan Tengah";
  const mapsHref = data.mapsUrl || "https://maps.google.com";

  // Lock body scroll while peephole gate is closed
  useEffect(() => {
    if (!isOpened) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpened]);

  // ScrollTrigger animations after opening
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
    }, rootRef);

    return () => ctx.revert();
  }, [isOpened]);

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
      { opacity: 0, duration: 0.4, ease: "power2.out" },
      0
    );

    // t=0.25s: Gates slide apart
    tl.to(
      gateLeftRef.current,
      {
        xPercent: -100,
        duration: 1.4,
        ease: "power3.inOut",
        onComplete: () => {
          if (gateLeftRef.current) gateLeftRef.current.style.display = "none";
        },
      },
      0.25
    );
    tl.to(
      gateRightRef.current,
      {
        xPercent: 100,
        duration: 1.4,
        ease: "power3.inOut",
        onComplete: () => {
          if (gateRightRef.current) gateRightRef.current.style.display = "none";
        },
      },
      0.25
    );

    // t=0.5s: Hero venue subtle zoom-out
    tl.fromTo(
      heroBgRef.current,
      { scale: 1.08 },
      { scale: 1.0, duration: 1.8, ease: "power2.out" },
      0.5
    );

    // t=1.6s: Hero typography fade-in + unlock scroll
    tl.fromTo(
      ".dm-hero-text",
      { y: 16, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.2,
        ease: "power2.out",
        onStart: () => {
          setIsOpened(true);
        },
      },
      1.6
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
        const localWish: InvitationServerWish = {
          id: `local-${Date.now()}`,
          name: rsvpName.trim(),
          attendance: rsvpAttendance,
          guests: 1,
          message: rsvpMessage.trim(),
          createdAt: new Date().toISOString(),
        };
        setWishes((prev) => [localWish, ...prev]);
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
      className="min-h-screen w-full bg-[#231B18] text-[#231B18]"
    >
      {data.audioUrl ? (
        <audio ref={audioRef} src={data.audioUrl} loop preload="none" />
      ) : null}

      {/* Floating Audio Toggle (only after gate opens) */}
      {isOpened && data.audioUrl ? (
        <button
          type="button"
          onClick={handleToggleMusic}
          aria-label={musicOn ? "Matikan musik" : "Putar musik"}
          className="fixed right-4 bottom-5 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#C2934B]/70 bg-[#F4EDE1]/95 text-[#231B18] transition-colors hover:bg-[#C2934B] hover:text-white sm:right-6"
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
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#C2934B] bg-[#231B18] px-4 py-2 font-sans text-[11px] font-medium tracking-wider text-[#F4EDE1]">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-[#C2934B]" />
            Nomor rekening disalin
          </span>
        </div>
      ) : null}

      {/* Mobile-First Centered Frame on Desktop */}
      <div
        className="relative mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip border-x border-[#C2934B]/25 bg-[#F4EDE1]"
        style={{
          backgroundImage: PAPER_GRAIN_BG,
          backgroundSize: "18px 18px, 23px 23px",
          backgroundPosition: "0 0, 9px 11px",
        }}
      >
        {/* ============================================================
            A. COVER PEEPHOLE GATE & HERO
        ============================================================ */}
        <section className="relative h-[100dvh] w-full overflow-hidden bg-[#F4EDE1]">
          {/* Hero venue artwork (z-10) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={heroBgRef}
            src={ASSETS.heroVenue}
            alt="Latar pernikahan Adat Dayak Modern"
            className="absolute inset-0 z-10 h-full w-full object-cover"
          />

          {/* Subtle cream bottom legibility wash for hero typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-15 h-[36%] bg-gradient-to-t from-[#F4EDE1] via-[#F4EDE1]/90 to-transparent"
          />

          {/* Hero Typography (z-20, revealed after gate opens) */}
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

          {/* Left Peephole Gate (z-50) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={gateLeftRef}
            src={ASSETS.gateLeft}
            alt=""
            aria-hidden="true"
            className="absolute top-0 left-0 z-50 h-full w-1/2 object-cover object-right"
          />

          {/* Right Peephole Gate (z-50) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={gateRightRef}
            src={ASSETS.gateRight}
            alt=""
            aria-hidden="true"
            className="absolute top-0 right-0 z-50 h-full w-1/2 object-cover object-left"
          />

          {/* Cover Text & TAP TO OPEN (z-60) */}
          <div
            ref={coverTextRef}
            className="absolute inset-x-0 bottom-[7%] z-60 flex flex-col items-center px-6 text-center"
          >
            <p className="font-serif text-sm italic tracking-wide text-[#C2934B]">
              You are invited
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-[#F4EDE1]">
              {data.coupleTitle}
            </h2>
            <div className="mt-3 border-t border-[#C2934B]/40 pt-2.5">
              <p className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#E6D9C7]/85">
                Kepada Yth.
              </p>
              <p className="mt-0.5 font-serif text-lg font-medium text-[#F4EDE1]">
                {data.guestName || "Tamu Undangan"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenGate}
              className="mt-5 cursor-pointer border border-[#C2934B] bg-[#231B18]/75 px-7 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18]"
            >
              Tap to Open
            </button>
          </div>
        </section>

        {/* ============================================================
            B. COUNTDOWN WREATH SECTION
        ============================================================ */}
        <section className="dm-countdown-section relative pb-14 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.hedgeDivider}
            alt=""
            aria-hidden="true"
            className="block w-full object-cover"
          />

          <div className="px-6 pt-8">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9B2C2C]">
              Menuju Hari Bahagia
            </p>

            {/* Wreath + 4 Corner Medallion Countdown Badges */}
            <div className="relative mx-auto mt-6 flex max-w-[300px] items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.countdownWreath}
                alt="Bingkai daun Dayak"
                className="dm-wreath-anim block w-full"
              />

              {/* Inside Wreath Text */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center">
                <p className="font-serif text-base italic text-[#2F4A3C]">
                  Save the Date
                </p>
                <p className="mt-1 font-serif text-xl font-medium leading-snug text-[#231B18]">
                  {data.eventDateLabel}
                </p>
                <p className="mt-1.5 font-sans text-[10px] leading-relaxed text-[#231B18]/75">
                  Dengan restu leluhur &amp; keluarga tercinta
                </p>
              </div>

              {/* 4 Corner Medallions */}
              {(
                [
                  { label: "Hari", value: countdown.days, pos: "top-1 left-1" },
                  { label: "Jam", value: countdown.hours, pos: "top-1 right-1" },
                  {
                    label: "Menit",
                    value: countdown.minutes,
                    pos: "bottom-1 left-1",
                  },
                  {
                    label: "Detik",
                    value: countdown.seconds,
                    pos: "bottom-1 right-1",
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.label}
                  className={`dm-medallion-badge absolute ${item.pos} flex h-14 w-14 flex-col items-center justify-center rounded-full border border-[#C2934B] bg-[#F4EDE1] text-[#231B18]`}
                >
                  <span className="font-serif text-lg font-semibold leading-none tabular-nums">
                    {String(item.value).padStart(2, "0")}
                  </span>
                  <span className="mt-0.5 font-sans text-[8px] font-semibold uppercase tracking-[0.12em] text-[#2F4A3C]">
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
              className="mt-8 inline-flex items-center gap-2 border border-[#C2934B] px-6 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#231B18] transition-colors hover:bg-[#C2934B] hover:text-[#F4EDE1]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Simpan Tanggal</span>
            </button>
          </div>
        </section>

        {/* ============================================================
            C. INTERACTIVE SCRATCH WINDOW
        ============================================================ */}
        <section className="px-6 py-12 text-center">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#2F4A3C]">
            Jendela Kenangan
          </p>
          <h2 className="mt-2 font-serif text-2xl italic font-medium text-[#231B18]">
            Gosok jendela untuk melihat kami
          </h2>

          <div className="mt-6">
            <ScratchWindow
              photoUrl={scratchPhoto}
              photoAlt={`Potret ${data.coupleTitle}`}
              frameUrl={ASSETS.archWindowFrame}
            />
          </div>

          {/* Bride & Groom Minimal Editorial Names */}
          <div className="mt-8 space-y-6 border-t border-[#C2934B]/40 pt-7">
            <div>
              <h3 className="font-serif text-2xl font-medium text-[#231B18]">
                {data.groomName}
              </h3>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#2F4A3C]">
                {data.groomParents}
              </p>
            </div>
            <p className="font-serif text-xl italic text-[#9B2C2C]">&amp;</p>
            <div>
              <h3 className="font-serif text-2xl font-medium text-[#231B18]">
                {data.brideName}
              </h3>
              <p className="mt-1 font-sans text-xs leading-relaxed text-[#2F4A3C]">
                {data.brideParents}
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            D. OUR STORY — ARCHITECTURAL STAIRCASE
        ============================================================ */}
        <section className="px-6 py-12 text-center">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9B2C2C]">
            Kisah Kami
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#231B18]">
            Langkah demi Langkah
          </h2>

          <div className="relative mx-auto mt-6 max-w-[340px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.storyStaircase}
              alt="Tangga arsitektur kisah cinta Dayak"
              className="block w-full"
            />

            {/* 3 Interactive Year Buttons Positioned Along Stair Steps */}
            <div className="mt-4 flex items-center justify-center gap-3">
              {stories.map((st, idx) => {
                const active = idx === activeStoryIndex;
                return (
                  <button
                    key={st.year}
                    type="button"
                    onClick={() => handleStorySelect(idx)}
                    className={`border-b-2 px-3 py-1.5 font-serif text-lg font-medium transition-colors ${
                      active
                        ? "border-[#9B2C2C] text-[#9B2C2C]"
                        : "border-transparent text-[#231B18]/65 hover:border-[#C2934B] hover:text-[#231B18]"
                    }`}
                  >
                    {st.year}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={storyPanelRef}
            className="mx-auto mt-5 max-w-[320px] border-t border-[#C2934B]/40 pt-5"
          >
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C2934B]">
              Bab {String(activeStoryIndex + 1).padStart(2, "0")} ·{" "}
              {activeStory.year}
            </p>
            <h3 className="mt-1 font-serif text-2xl font-medium text-[#231B18]">
              {activeStory.title}
            </h3>
            <p className="mt-2 font-sans text-xs leading-relaxed text-[#231B18]/80">
              {activeStory.body}
            </p>
          </div>
        </section>

        {/* ============================================================
            E. THE VENUE — CAMEO MEDALLION
        ============================================================ */}
        <section className="dm-venue-section px-6 py-12 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.closingCrest}
            alt=""
            aria-hidden="true"
            className="mx-auto mb-6 w-[180px]"
          />

          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#2F4A3C]">
            Rangkaian Acara
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#231B18]">
            Lokasi &amp; Waktu
          </h2>

          {/* Cameo Medallion Frame wrapping circular venue image */}
          <div className="dm-venue-bloom relative mx-auto mt-7 aspect-square w-full max-w-[290px]">
            <div className="absolute inset-[13%] overflow-hidden rounded-full">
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

          <div className="mx-auto mt-8 max-w-[320px] space-y-6">
            {data.event1Enabled !== false ? (
              <div>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B2C2C]">
                  {data.akadTitle || "Pemberkatan / Akad"}
                </p>
                <p className="mt-1 font-serif text-xl font-medium text-[#231B18]">
                  {data.event1Date || data.eventDateLabel}
                </p>
                <p className="mt-0.5 font-sans text-xs text-[#2F4A3C]">
                  {data.event1Time || data.akadInfo}
                </p>
                {data.event1Venue ? (
                  <p className="mt-1 font-sans text-xs text-[#231B18]/80">
                    {data.event1Venue}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="mx-auto h-px w-24 bg-[#C2934B]/40" />

            {data.event2Enabled !== false ? (
              <div>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B2C2C]">
                  {data.resepsiTitle || "Resepsi"}
                </p>
                <p className="mt-1 font-serif text-xl font-medium text-[#231B18]">
                  {data.event2Date || data.eventDateLabel}
                </p>
                <p className="mt-0.5 font-sans text-xs text-[#2F4A3C]">
                  {data.event2Time || data.resepsiInfo}
                </p>
                <p className="mt-1 font-sans text-xs text-[#231B18]/80">
                  {data.event2Venue || venueName}
                </p>
              </div>
            ) : null}

            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-2 border border-[#C2934B] px-6 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] text-[#231B18] transition-colors hover:bg-[#C2934B] hover:text-[#F4EDE1]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Lihat Lokasi</span>
            </a>
          </div>
        </section>

        {/* ============================================================
            F. GETTING THERE — BOTANICAL SIGNPOST
        ============================================================ */}
        <section className="dm-signpost-section px-6 py-12 text-center">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#2F4A3C]">
            Panduan Rute
          </p>
          <h2 className="mt-1 font-serif text-3xl font-medium text-[#231B18]">
            Menuju Lokasi
          </h2>

          <div className="dm-signpost-rise relative mx-auto mt-7 max-w-[300px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.signpost}
              alt="Penunjuk arah menuju lokasi"
              className="block w-full"
            />
            {/* Clean label overlays over the 3 arrow boards */}
            <span className="pointer-events-none absolute top-[18%] left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#231B18]">
              Bandara
            </span>
            <span className="pointer-events-none absolute top-[35%] left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#231B18]">
              Shuttle Tamu
            </span>
            <span className="pointer-events-none absolute top-[52%] left-1/2 -translate-x-1/2 whitespace-nowrap font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#231B18]">
              Kendaraan Pribadi
            </span>
          </div>

          <div className="mx-auto mt-6 max-w-[320px] divide-y divide-[#C2934B]/30 text-left">
            {SIGNPOST_ROUTES.map((route) => (
              <div key={route.label} className="py-3.5">
                <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2C2C]">
                  {route.label}
                </p>
                <p className="mt-1 font-sans text-xs leading-relaxed text-[#231B18]/80">
                  {route.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================
            G. WEDDING GIFT / WHERE TO STAY — PAVILION TOWER
        ============================================================ */}
        <section className="pb-12 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.hedgeDivider}
            alt=""
            aria-hidden="true"
            className="block w-full object-cover"
          />

          <div className="px-6 pt-10">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9B2C2C]">
              Tanda Kasih &amp; Menginap
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium text-[#231B18]">
              Wedding Gift &amp; Akomodasi
            </h2>

            {/* Light tab switch */}
            <div className="mx-auto mt-5 flex w-fit items-center gap-6 border-b border-[#C2934B]/35">
              <button
                type="button"
                onClick={() => setTowerTab("gift")}
                className={`border-b-2 pb-2 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                  towerTab === "gift"
                    ? "border-[#9B2C2C] text-[#9B2C2C]"
                    : "border-transparent text-[#231B18]/60 hover:text-[#231B18]"
                }`}
              >
                Wedding Gift
              </button>
              <button
                type="button"
                onClick={() => setTowerTab("stay")}
                className={`border-b-2 pb-2 font-sans text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                  towerTab === "stay"
                    ? "border-[#9B2C2C] text-[#9B2C2C]"
                    : "border-transparent text-[#231B18]/60 hover:text-[#231B18]"
                }`}
              >
                Akomodasi
              </button>
            </div>

            {/* Pavilion Tower Illustration + Centered Facade Panel */}
            <div className="relative mx-auto mt-6 max-w-[360px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.pavilionTower}
                alt="Paviliun Dayak"
                className="block w-full"
              />

              {/* Centered panel inside cream facade */}
              <div className="absolute top-[43%] left-[29%] flex h-[34%] w-[42%] flex-col items-center justify-center overflow-y-auto px-2 py-2 text-center">
                {towerTab === "gift" ? (
                  <div className="space-y-2.5">
                    {giftAccounts.slice(0, 2).map((acc) => (
                      <div key={`${acc.bankName}-${acc.accountNumber}`}>
                        <p className="font-sans text-[9px] font-bold uppercase tracking-[0.14em] text-[#9B2C2C]">
                          {acc.bankName}
                        </p>
                        <p className="mt-0.5 font-serif text-sm font-semibold text-[#231B18] tabular-nums">
                          {acc.accountNumber}
                        </p>
                        <p className="font-sans text-[9px] text-[#2F4A3C]">
                          a.n. {acc.accountHolder}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopy(acc.accountNumber)}
                          className="mt-1 inline-flex items-center gap-1 border border-[#C2934B] bg-[#F4EDE1] px-2.5 py-0.5 font-sans text-[8px] font-semibold uppercase tracking-[0.14em] text-[#231B18] hover:bg-[#C2934B] hover:text-white"
                        >
                          <Copy className="h-2.5 w-2.5" />
                          Salin
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {DEFAULT_ACCOMMODATIONS.map((stay) => (
                      <div key={stay.name}>
                        <p className="font-serif text-xs font-semibold leading-tight text-[#231B18]">
                          {stay.name}
                        </p>
                        <p className="mt-0.5 font-sans text-[9px] leading-snug text-[#2F4A3C]">
                          {stay.note}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            H. RSVP, WISHES & CLOSING
        ============================================================ */}
        <section className="px-6 py-12">
          <div className="text-center">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#2F4A3C]">
              Konfirmasi &amp; Doa
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium text-[#231B18]">
              RSVP &amp; Ucapan
            </h2>
          </div>

          <form onSubmit={handleSubmitWish} className="mt-8 space-y-6">
            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2C2C]">
                01 / Nama
              </label>
              <input
                type="text"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="mt-1 w-full border-b border-[#231B18]/30 bg-transparent py-2 font-serif text-lg text-[#231B18] outline-none placeholder:text-[#231B18]/40 focus:border-[#C2934B]"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2C2C]">
                02 / Kehadiran
              </label>
              <div className="mt-2 flex gap-4">
                {["Hadir", "Berhalangan"].map((opt) => {
                  const active = rsvpAttendance === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setRsvpAttendance(opt)}
                      className={`border-b-2 pb-1 font-serif text-base transition-colors ${
                        active
                          ? "border-[#9B2C2C] font-medium text-[#231B18]"
                          : "border-transparent text-[#231B18]/50 hover:text-[#231B18]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9B2C2C]">
                03 / Ucapan
              </label>
              <textarea
                rows={3}
                value={rsvpMessage}
                onChange={(e) => setRsvpMessage(e.target.value)}
                placeholder="Tuliskan doa restu untuk kedua mempelai..."
                className="mt-1 w-full resize-none border-b border-[#231B18]/30 bg-transparent py-2 font-serif text-base text-[#231B18] outline-none placeholder:text-[#231B18]/40 focus:border-[#C2934B]"
              />
            </div>

            {wishFeedback ? (
              <p className="text-xs font-medium text-[#2F4A3C]">
                {wishFeedback}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submittingWish}
              className="w-full border border-[#C2934B] bg-[#231B18] py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4EDE1] transition-colors hover:bg-[#C2934B] hover:text-[#231B18] disabled:opacity-60"
            >
              {submittingWish ? "Mengirim..." : "Kirim Konfirmasi & Ucapan"}
            </button>
          </form>

          {/* Editorial Hairline Wishes List (NO chat bubbles) */}
          {wishes.length > 0 ? (
            <div className="mt-10 divide-y divide-[#C2934B]/30 border-t border-[#C2934B]/30">
              {wishes.slice(0, 12).map((w) => (
                <article key={w.id} className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-lg font-medium text-[#231B18]">
                      {w.name}
                    </h3>
                    <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.14em] text-[#2F4A3C]">
                      {w.attendance}
                    </span>
                  </div>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-[#231B18]/80">
                    {w.message}
                  </p>
                </article>
              ))}
            </div>
          ) : null}

          {/* Closing */}
          <div className="mt-14 border-t border-[#C2934B]/40 pt-10 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.closingCrest}
              alt=""
              aria-hidden="true"
              className="mx-auto w-[140px]"
            />
            <p className="mt-4 font-serif text-sm italic leading-relaxed text-[#2F4A3C]">
              {data.closingQuote ||
                "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."}
            </p>
            <h2 className="mt-4 font-serif text-3xl font-medium text-[#231B18]">
              {data.coupleTitle}
            </h2>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="mt-7 inline-flex items-center gap-1.5 border border-[#C2934B] px-5 py-2 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#231B18] transition-colors hover:bg-[#C2934B] hover:text-[#F4EDE1]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Kembali ke Atas</span>
            </button>
          </div>
        </section>

        <AmertaWatermarkFooter
          coupleTitle={data.coupleTitle}
          theme={{
            bg: "#F4EDE1",
            text: "#231B18",
            muted: "#2F4A3C",
            accent: "#C2934B",
            border: "rgba(194,147,75,0.35)",
            isDark: false,
          }}
        />
      </div>
    </div>
  );
}
