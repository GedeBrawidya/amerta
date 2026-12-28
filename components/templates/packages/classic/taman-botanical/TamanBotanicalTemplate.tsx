"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowUp,
  CalendarPlus,
  Check,
  ChevronDown,
  Copy,
  MapPin,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import type {
  InvitationData,
  InvitationServerWish,
} from "@/components/templates/core/invitation-types";

gsap.registerPlugin(ScrollTrigger);

const ASSETS = {
  skyBackdrop:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437209/01-sky-backdrop.webp",
  farBg:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/02-far-bg.webp",
  mainLandmark:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/03-main-landmark.webp",
  midgroundLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/04-midground-left.webp",
  midgroundRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437210/05-midground-right.webp",
  topFraming:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/06-top-framing.webp",
  bottomFlorals:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/07-bottom-florals.webp",
  gateLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/08-gate-left.webp",
  gateRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/09-gate-right.webp",
  ambientElement:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437211/10-ambient-element.webp",
  textCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798437212/11-text-crest.webp",
} as const;

const ATTIRE_SWATCHES = [
  { hex: "#E7DCCC", name: "Warm Cream" },
  { hex: "#768772", name: "Muted Sage" },
  { hex: "#1C4D3C", name: "Deep Forest" },
  { hex: "#092119", name: "Dark Pine" },
  { hex: "#A27A41", name: "Antique Gold" },
] as const;

const DEFAULT_STORIES = [
  {
    year: "2021",
    title: "Pertemuan Pertama",
    body: "Di bawah teduhnya pepohonan dan udara pagi yang tenang, perkenalan sederhana kami dimulai dan tumbuh hangat seiring waktu.",
  },
  {
    year: "2023",
    title: "Langkah Bersama",
    body: "Melewati musim dan cerita yang berbeda, kami belajar menjaga, mendengar, dan memilih satu sama lain setiap hari.",
  },
  {
    year: "2026",
    title: "Janji Seumur Hidup",
    body: "Dengan penuh syukur dan restu kedua keluarga, kami mengundang Anda hadir dalam babak baru kehidupan kami.",
  },
];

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

function buildIcsDownload(title: string, dateIso: string, location: string) {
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
    "PRODID:-//Elve//Taman Botanical//ID",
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

export function TamanBotanicalTemplate({ data }: { data: InvitationData }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const coverCardRef = useRef<HTMLDivElement | null>(null);
  const gateLeftWrapRef = useRef<HTMLDivElement | null>(null);
  const gateRightWrapRef = useRef<HTMLDivElement | null>(null);
  const farBgRef = useRef<HTMLImageElement | null>(null);
  const landmarkRef = useRef<HTMLImageElement | null>(null);
  const midLeftRef = useRef<HTMLImageElement | null>(null);
  const midRightRef = useRef<HTMLImageElement | null>(null);
  const topFloralRef = useRef<HTMLImageElement | null>(null);
  const bottomFloralRef = useRef<HTMLImageElement | null>(null);
  const ambientRef = useRef<HTMLImageElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);

  const [isOpened, setIsOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  // RSVP & Wishes
  const [wishes, setWishes] = useState<InvitationServerWish[]>(
    data.initialWishes ?? []
  );
  const [rsvpName, setRsvpName] = useState(
    data.guestName && data.guestName !== "Tamu Undangan" ? data.guestName : ""
  );
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [submittingWish, setSubmittingWish] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<string | null>(null);

  const countdown = useCountdown(
    data.targetDateIso || "2026-12-28T09:00:00+07:00"
  );

  const stories = useMemo(() => {
    if (data.loveStories && data.loveStories.length > 0) {
      return data.loveStories;
    }
    return DEFAULT_STORIES;
  }, [data.loveStories]);

  const gallery = useMemo(() => {
    const base = (data.galleryPhotos ?? []).filter(Boolean);
    if (base.length > 0) return base;
    return [
      data.groomPhoto,
      data.bridePhoto,
      data.coverPhoto,
      ASSETS.mainLandmark,
    ].filter(Boolean);
  }, [data.galleryPhotos, data.groomPhoto, data.bridePhoto, data.coverPhoto]);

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

  const dressColors =
    data.dressCodeColors && data.dressCodeColors.length >= 5
      ? data.dressCodeColors.slice(0, 5)
      : ATTIRE_SWATCHES;

  const venueLocation =
    data.event2Venue ||
    data.event1Venue ||
    data.eventLocationLabel ||
    "Taman Botanical";
  const mapsHref = data.mapsUrl || "https://maps.google.com";

  // Initialize Lenis smooth scroll (paused until cover opens)
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    lenisRef.current = lenis;
    lenis.stop();

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock body scroll while cover is active
  useEffect(() => {
    document.body.style.overflow = isOpened ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpened]);

  // Set initial GSAP cinematic hero states
  useEffect(() => {
    if (!rootRef.current) return;
    gsap.set([landmarkRef.current, farBgRef.current], { scale: 1.12 });
    gsap.set(midLeftRef.current, { x: -36, opacity: 0 });
    gsap.set(midRightRef.current, { x: 36, opacity: 0 });
    gsap.set(topFloralRef.current, { y: -25, opacity: 0 });
    gsap.set(bottomFloralRef.current, { y: 45, opacity: 0 });
    gsap.set(".tb-hero-typo", { y: 12, opacity: 0 });
    gsap.set(scrollHintRef.current, { opacity: 0 });
  }, []);

  // ScrollTrigger animations for subsequent sections after opening
  useEffect(() => {
    if (!isOpened || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".tb-reveal-text").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 82%", once: true },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".tb-reveal-media").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, scale: 0.96 },
          {
            opacity: 1,
            scale: 1,
            duration: 1.0,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 82%", once: true },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>(".tb-reveal-divider").forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "center",
            duration: 0.9,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 82%", once: true },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, [isOpened]);

  const handleOpenInvitation = () => {
    if (audioRef.current && data.audioUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    }

    const tl = gsap.timeline();

    // t=0.0s: Cover UI Card fade-out
    tl.to(
      coverCardRef.current,
      {
        opacity: 0,
        y: 20,
        duration: 0.5,
        ease: "power2.in",
        onComplete: () => {
          if (coverCardRef.current) coverCardRef.current.style.display = "none";
        },
      },
      0
    );

    // t=0.3s: 3D Swing-Open Double Door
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
      0.3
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
      0.3
    );
    tl.to(
      [gateLeftWrapRef.current, gateRightWrapRef.current],
      { opacity: 0, duration: 0.45, ease: "power2.in" },
      1.35
    );

    // t=0.8s: Camera pull-back
    tl.to(
      [landmarkRef.current, farBgRef.current],
      { scale: 1.0, duration: 2.2, ease: "power2.out" },
      0.8
    );

    // t=1.8s: Midground left & right enter
    tl.to(
      [midLeftRef.current, midRightRef.current],
      { x: 0, opacity: 1, duration: 1.2, ease: "power2.out" },
      1.8
    );

    // t=2.0s: Top & bottom florals enter
    tl.to(
      [topFloralRef.current, bottomFloralRef.current],
      { y: 0, opacity: 1, duration: 1.2, ease: "power2.out" },
      2.0
    );

    // t=2.5s: Infinite ambient drift & floral sway
    tl.add(() => {
      if (ambientRef.current) {
        gsap.fromTo(
          ambientRef.current,
          { x: -35, y: -8 },
          {
            x: 35,
            y: 8,
            duration: 9,
            yoyo: true,
            repeat: -1,
            ease: "sine.inOut",
          }
        );
      }
      gsap.to([topFloralRef.current, bottomFloralRef.current], {
        rotation: 1.2,
        duration: 4,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }, 2.5);

    // t=3.0s: Staggered Typography Reveal
    tl.to(
      ".tb-hero-typo",
      { opacity: 1, y: 0, stagger: 0.25, duration: 0.8, ease: "power2.out" },
      3.0
    );

    // t=4.2s: Unlock scroll + start Lenis + fade-in scroll indicator
    tl.add(() => {
      setIsOpened(true);
      document.body.style.overflow = "";
      lenisRef.current?.start();
    }, 4.2);

    tl.to(scrollHintRef.current, { opacity: 1, duration: 0.6 }, 4.2);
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

  const handleCopy = (val: string) => {
    navigator.clipboard
      ?.writeText(val.replace(/\s+/g, ""))
      .then(() => {
        setCopiedValue(val);
        window.setTimeout(() => setCopiedValue(null), 2200);
      })
      .catch(() => {});
  };

  const handleScrollTop = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
            guests: rsvpGuests,
            message: rsvpMessage.trim(),
          }),
        });
        const json = (await res.json()) as {
          wish?: InvitationServerWish;
          error?: string;
        };
        if (!res.ok || !json.wish) {
          throw new Error(json.error || "Gagal mengirim ucapan.");
        }
        setWishes((prev) => [json.wish as InvitationServerWish, ...prev]);
      } else {
        setWishes((prev) => [
          {
            id: `local-${Date.now()}`,
            name: rsvpName.trim(),
            attendance: rsvpAttendance,
            guests: rsvpGuests,
            message: rsvpMessage.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      setRsvpMessage("");
      setWishFeedback("Terima kasih atas konfirmasi & doa restu Anda.");
    } catch (err) {
      setWishFeedback(
        err instanceof Error ? err.message : "Gagal mengirim ucapan."
      );
    } finally {
      setSubmittingWish(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="flex min-h-screen w-full bg-[#092119] text-[#092119]"
    >
      {data.audioUrl ? (
        <audio ref={audioRef} src={data.audioUrl} loop preload="none" />
      ) : null}

      {/* Copy Toast */}
      {copiedValue ? (
        <div className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 border border-[#A27A41] bg-[#092119] px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#E7DCCC]">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-[#A27A41]" />
            Berhasil disalin
          </span>
        </div>
      ) : null}

      {/* Floating Audio Toggle */}
      {isOpened && data.audioUrl ? (
        <button
          type="button"
          onClick={handleToggleMusic}
          aria-label={musicOn ? "Jeda musik" : "Putar musik"}
          className="fixed right-4 bottom-5 z-50 flex h-10 w-10 items-center justify-center rounded-full border border-[#A27A41]/50 bg-[#092119]/80 text-[#E7DCCC] transition-colors hover:bg-[#A27A41] hover:text-[#092119] sm:right-6"
        >
          {musicOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>
      ) : null}

      {/* Lightbox Modal */}
      {lightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#092119]/92 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Tutup foto"
            className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center border border-[#A27A41]/60 bg-[#092119] text-[#E7DCCC]"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Pratinjau galeri"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-full border border-[#A27A41]/40 object-contain"
          />
        </div>
      ) : null}

      {/* ============================================================
          DESKTOP LEFT STATIC SPLIT PANEL
      ============================================================ */}
      <aside className="sticky top-0 hidden h-[100dvh] flex-1 flex-col items-center justify-center overflow-hidden bg-[#092119] px-10 text-center lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ASSETS.mainLandmark}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 w-[85%] max-w-[680px] -translate-x-1/2 select-none opacity-10 grayscale"
        />
        <div className="relative z-10 flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.textCrest}
            alt=""
            aria-hidden="true"
            className="pointer-events-none mb-5 w-28 select-none opacity-90"
          />
          <p className="font-sans text-[11px] uppercase tracking-[0.28em] text-[#768772]">
            The Wedding Of
          </p>
          <p className="mt-3 font-serif text-5xl font-medium tracking-tight text-[#E7DCCC]">
            {data.monogram || data.coupleTitle}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-normal tracking-wide text-[#E7DCCC]">
            {data.coupleTitle}
          </h2>
          <div className="my-5 h-px w-20 bg-[#A27A41]/50" />
          <p className="font-sans text-xs uppercase tracking-[0.2em] text-[#A27A41]">
            {data.eventDateLabel}
          </p>
        </div>
      </aside>

      {/* ============================================================
          RIGHT INTERACTIVE INVITATION CONTAINER (max-w-440px)
      ============================================================ */}
      <main className="relative mx-auto min-h-screen w-full max-w-[440px] overflow-x-clip border-l border-[#A27A41]/25 bg-[#E7DCCC] lg:mx-0">
        {/* ------------------------------------------------------------
            4. COVER & 8-LAYER CINEMATIC HERO (h-[100dvh])
        ------------------------------------------------------------ */}
        <section className="relative h-[100dvh] w-full overflow-hidden bg-[#E7DCCC]">
          {/* z-10: Sky backdrop */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.skyBackdrop}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full select-none object-cover"
          />

          {/* z-20: Far mountains */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={farBgRef}
            src={ASSETS.farBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-[26%] left-0 z-20 w-full select-none object-contain"
          />

          {/* z-30: Main landmark (gazebo + river + bridge) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={landmarkRef}
            src={ASSETS.mainLandmark}
            alt="Gazebo Taman Botanical"
            className="pointer-events-none absolute bottom-0 left-0 z-30 max-h-[65%] w-full select-none object-contain object-bottom"
          />

          {/* z-40: Midground trees left & right */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={midLeftRef}
            src={ASSETS.midgroundLeft}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 z-40 h-[85%] select-none object-contain object-left-bottom"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={midRightRef}
            src={ASSETS.midgroundRight}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 z-40 h-[85%] select-none object-contain object-right-bottom"
          />

          {/* z-50: Top hanging florals & bottom florals */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={topFloralRef}
            src={ASSETS.topFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-50 w-full select-none object-contain object-top"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={bottomFloralRef}
            src={ASSETS.bottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 z-50 w-full select-none object-contain object-bottom"
          />

          {/* z-60: Ambient birds & floating leaves (raised to top-[5%] clear of crest) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={ambientRef}
            src={ASSETS.ambientElement}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-[5%] left-[25%] z-60 w-[45%] select-none opacity-85"
          />

          {/* z-70: Hero Typography in Top Safe Zone */}
          <div className="pointer-events-none absolute top-[15%] left-1/2 z-70 flex w-[72%] -translate-x-1/2 flex-col items-center gap-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.textCrest}
              alt=""
              aria-hidden="true"
              className="tb-hero-typo w-[120px] select-none"
            />
            <p className="tb-hero-typo font-sans text-[11px] uppercase tracking-[0.25em] text-[#1C4D3C]">
              The Wedding Of
            </p>
            <h1 className="tb-hero-typo font-serif text-4xl font-medium leading-tight text-[#092119]">
              {data.coupleTitle}
            </h1>
            <p className="tb-hero-typo font-sans text-xs tracking-widest text-[#1C4D3C]">
              {data.eventDateLabel}
            </p>
          </div>

          {/* Scroll indicator */}
          <div
            ref={scrollHintRef}
            className="pointer-events-none absolute bottom-4 left-1/2 z-70 flex -translate-x-1/2 flex-col items-center gap-1 text-[#092119]"
          >
            <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.2em]">
              Gulir ke bawah
            </span>
            <ChevronDown className="h-4 w-4 animate-bounce text-[#A27A41]" />
          </div>

          {/* z-80: 3D Swing-Open Gate Panels */}
          <div
            className="pointer-events-none absolute inset-0 z-80"
            style={{ perspective: "1400px", transformStyle: "preserve-3d" }}
          >
            <div
              ref={gateLeftWrapRef}
              className="pointer-events-auto absolute top-0 left-0 h-full w-1/2 overflow-hidden bg-[#092119]/85"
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
                className="pointer-events-none h-full w-full select-none object-cover object-right"
              />
            </div>
            <div
              ref={gateRightWrapRef}
              className="pointer-events-auto absolute top-0 right-0 h-full w-1/2 overflow-hidden bg-[#092119]/85"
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
                className="pointer-events-none h-full w-full select-none object-cover object-left"
              />
            </div>
          </div>

          {/* z-90: Cardless Floating Cover Typography */}
          <div
            ref={coverCardRef}
            className="absolute inset-0 z-90 flex items-center justify-center px-6"
          >
            <div className="flex w-full max-w-[90%] flex-col items-center rounded-full bg-[radial-gradient(ellipse_at_center,rgba(9,33,25,0.82)_0%,rgba(9,33,25,0.45)_45%,transparent_75%)] px-6 py-14 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.textCrest}
                alt=""
                aria-hidden="true"
                className="mx-auto mb-3 w-20 select-none"
              />
              <p className="font-sans text-[10px] uppercase tracking-[0.3em] text-[#A27A41]">
                The Wedding Of
              </p>
              <h2 className="mt-2 font-serif text-4xl font-medium tracking-tight text-[#E7DCCC]">
                {data.coupleTitle}
              </h2>
              <div className="mx-auto my-5 h-px w-14 bg-[#A27A41]/55" />
              <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#E7DCCC]/75">
                Kepada Yth.
              </p>
              <p className="mt-1 font-serif text-xl font-medium text-[#E7DCCC]">
                {data.guestName || "Bapak/Ibu/Saudara/i"}
              </p>
              <button
                type="button"
                onClick={handleOpenInvitation}
                className="mt-7 cursor-pointer border border-[#A27A41] bg-[#092119]/60 px-7 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.25em] text-[#E7DCCC] backdrop-blur-[2px] transition hover:bg-[#A27A41] hover:text-[#092119]"
              >
                Buka Undangan
              </button>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------
            1. QUOTE / OPENING VERSE (Light Surface #E7DCCC)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#E7DCCC] px-8 py-28 text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#092119 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.topFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-full select-none object-contain object-top opacity-25"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.farBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-full select-none object-contain object-bottom opacity-15"
          />
          <div className="tb-reveal-text relative z-10 flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.textCrest}
              alt=""
              aria-hidden="true"
              className="mb-6 w-[110px] select-none"
            />
            <p className="font-serif text-lg italic leading-relaxed text-[#092119]">
              {data.quote3Lines ||
                "Dan di antara tanda-tanda kekuasaan-Nya ialah diciptakan-Nya pasangan untukmu agar kamu merasa tenteram di sampingnya."}
            </p>
            <div className="tb-reveal-divider my-5 h-px w-16 bg-[#A27A41]/60" />
            <p className="font-sans text-[10px] font-medium uppercase tracking-[0.22em] text-[#1C4D3C]">
              {data.quoteSource || "QS. Ar-Rum : 21"}
            </p>
          </div>
        </section>

        {/* ------------------------------------------------------------
            2. COUPLE SECTION — Asymmetric Botanical Split (Dark #092119)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#092119] px-7 py-24 text-[#E7DCCC]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#E7DCCC 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          <div className="tb-reveal-text relative z-10 text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#A27A41]">
              Mempelai
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium text-[#E7DCCC]">
              Dua Hati, Satu Perjalanan
            </h2>
          </div>

          <div className="relative z-10 mt-14 space-y-16">
            {/* Groom — staggered top-left with opposite monogram & right foliage */}
            <div className="tb-reveal-media relative flex flex-col items-start pr-10">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-0 select-none font-serif text-[130px] leading-none text-[#A27A41]/[0.07]"
              >
                {(data.groomName || "R").trim().charAt(0).toUpperCase()}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.midgroundRight}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute top-6 -right-4 w-[52%] select-none opacity-[0.14]"
              />
              <div className="relative z-10 aspect-[3/4] w-[78%] overflow-hidden rounded-t-full border border-[#A27A41]/50 bg-[#1C4D3C]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.groomPhoto || ASSETS.mainLandmark}
                  alt={data.groomName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative z-10 mt-5">
                <h3 className="font-serif text-2xl font-medium text-[#E7DCCC]">
                  {data.groomName}
                </h3>
                <p className="mt-1 font-sans text-xs leading-relaxed text-[#768772]">
                  {data.groomParents}
                </p>
                {data.groomInstagram ? (
                  <p className="mt-2 font-sans text-[11px] tracking-wider text-[#A27A41]">
                    @{data.groomInstagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/\/$/, "")}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Bride — staggered bottom-right with opposite monogram & left foliage */}
            <div className="tb-reveal-media relative flex flex-col items-end pl-10 text-right">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-10 left-0 select-none font-serif text-[130px] leading-none text-[#A27A41]/[0.07]"
              >
                {(data.brideName || "C").trim().charAt(0).toUpperCase()}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ASSETS.midgroundLeft}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute bottom-4 -left-4 w-[52%] select-none opacity-[0.14]"
              />
              <div className="relative z-10 aspect-[3/4] w-[78%] overflow-hidden rounded-t-full border border-[#A27A41]/50 bg-[#1C4D3C]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.bridePhoto || ASSETS.mainLandmark}
                  alt={data.brideName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="relative z-10 mt-5">
                <h3 className="font-serif text-2xl font-medium text-[#E7DCCC]">
                  {data.brideName}
                </h3>
                <p className="mt-1 font-sans text-xs leading-relaxed text-[#768772]">
                  {data.brideParents}
                </p>
                {data.brideInstagram ? (
                  <p className="mt-2 font-sans text-[11px] tracking-wider text-[#A27A41]">
                    @{data.brideInstagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/\/$/, "")}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------
            3. COUNTDOWN & ATTIRE GUIDE (Light #E7DCCC)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#E7DCCC] px-7 py-24 text-center text-[#092119]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#092119 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.mainLandmark}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/2 w-[90%] max-w-[380px] -translate-x-1/2 select-none opacity-[0.08] grayscale"
          />
          <div className="tb-reveal-text relative z-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.textCrest}
              alt=""
              aria-hidden="true"
              className="mx-auto mb-4 w-24 select-none"
            />
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#1C4D3C]">
              Menuju Hari Bahagia
            </p>

            {/* Unboxed Countdown separated by vertical hairline */}
            <div className="mt-8 flex items-center justify-center gap-4 tabular-nums">
              {[
                { label: "Hari", value: countdown.days },
                { label: "Jam", value: countdown.hours },
                { label: "Menit", value: countdown.minutes },
                { label: "Detik", value: countdown.seconds },
              ].map((item, idx) => (
                <div key={item.label} className="flex items-center gap-4">
                  {idx > 0 ? (
                    <span className="h-9 w-px bg-[#A27A41]/40" aria-hidden="true" />
                  ) : null}
                  <div>
                    <p className="font-serif text-4xl font-medium leading-none text-[#092119]">
                      {String(item.value).padStart(2, "0")}
                    </p>
                    <p className="mt-1.5 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-[#1C4D3C]">
                      {item.label}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                buildIcsDownload(
                  `Pernikahan ${data.coupleTitle}`,
                  data.targetDateIso,
                  venueLocation
                )
              }
              className="mt-8 inline-flex items-center gap-2 border border-[#A27A41] px-6 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#092119] transition-colors hover:bg-[#1C4D3C] hover:text-[#E7DCCC]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Simpan Tanggal</span>
            </button>
          </div>

          <div className="tb-reveal-divider relative z-10 mx-auto my-14 h-px w-full max-w-[260px] bg-[#A27A41]/30" />

          {/* Attire Guide — 5 Solid Swatches */}
          <div className="tb-reveal-text relative z-10">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#1C4D3C]">
              {data.dressCodeTitle || "Attire Guide"}
            </p>
            <p className="mt-2 font-serif text-lg italic text-[#092119]">
              Nuansa warna busana yang kami sarankan
            </p>

            <div className="mt-7 flex items-start justify-center gap-4">
              {dressColors.map((sw) => (
                <div key={sw.hex} className="flex flex-col items-center gap-2">
                  <span
                    className="h-9 w-9 rounded-full border border-[#092119]/25"
                    style={{ backgroundColor: sw.hex }}
                    aria-hidden="true"
                  />
                  <span className="max-w-[54px] font-sans text-[9px] leading-tight text-[#1C4D3C]">
                    {sw.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------
            4. EVENT DETAILS — Side-by-Side Columns (Dark #092119)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#092119] px-7 py-24 text-[#E7DCCC]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#E7DCCC 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.topFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 w-full select-none object-contain object-top opacity-[0.14]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.farBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-full select-none object-contain object-bottom opacity-[0.10]"
          />
          <div className="tb-reveal-text relative z-10 text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#A27A41]">
              Rangkaian Acara
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium">
              Jadwal &amp; Lokasi
            </h2>
          </div>

          <div className="relative z-10 mt-12 grid grid-cols-1 divide-y divide-[#A27A41]/30 border-y border-[#A27A41]/30 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="tb-reveal-text py-8 text-center sm:px-4">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A27A41]">
                01 / {data.akadTitle || "Akad Nikah"}
              </p>
              <p className="mt-3 font-serif text-xl font-medium text-[#E7DCCC]">
                {data.event1Date || data.eventDateLabel}
              </p>
              <p className="mt-1 font-sans text-xs text-[#768772]">
                {data.event1Time || data.akadInfo}
              </p>
              <p className="mt-3 font-sans text-xs leading-relaxed text-[#E7DCCC]/80">
                {data.event1Venue || venueLocation}
              </p>
            </div>

            <div className="tb-reveal-text py-8 text-center sm:px-4">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A27A41]">
                02 / {data.resepsiTitle || "Resepsi"}
              </p>
              <p className="mt-3 font-serif text-xl font-medium text-[#E7DCCC]">
                {data.event2Date || data.eventDateLabel}
              </p>
              <p className="mt-1 font-sans text-xs text-[#768772]">
                {data.event2Time || data.resepsiInfo}
              </p>
              <p className="mt-3 font-sans text-xs leading-relaxed text-[#E7DCCC]/80">
                {data.event2Venue || venueLocation}
              </p>
            </div>
          </div>

          <div className="mt-10 text-center">
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border border-[#A27A41]/60 px-6 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#E7DCCC] transition-colors hover:bg-[#A27A41] hover:text-[#092119]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Lihat Lokasi</span>
            </a>
          </div>
        </section>

        {/* ------------------------------------------------------------
            5. LOVE STORY — Organic Center-Line Timeline (Light #E7DCCC)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#E7DCCC] px-7 py-24 text-[#092119]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#092119 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.midgroundLeft}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-[48%] select-none opacity-[0.12]"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.midgroundRight}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-[48%] select-none opacity-[0.12]"
          />
          <div className="tb-reveal-text relative z-10 text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#1C4D3C]">
              Kisah Kami
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium">
              Perjalanan Cinta
            </h2>
          </div>

          <div className="relative z-10 mx-auto mt-14 max-w-[340px]">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-1/2 w-px -translate-x-1/2 bg-[#A27A41]/40"
            />
            <div className="space-y-12">
              {stories.map((st, idx) => (
                <div
                  key={`${st.year}-${idx}`}
                  className="tb-reveal-text relative bg-[#E7DCCC] py-2 text-center"
                >
                  <span
                    aria-hidden="true"
                    className="mx-auto mb-3 block h-2.5 w-2.5 rounded-full border border-[#A27A41] bg-[#092119]"
                  />
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A27A41]">
                    {st.year}
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-[#092119]">
                    {st.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[290px] font-sans text-xs leading-relaxed text-[#1C4D3C]">
                    {st.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------
            6. PHOTO GALLERY — Botanical Masonry (Dark #092119)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#092119] px-7 py-24 text-[#E7DCCC]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#E7DCCC 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          <div className="tb-reveal-text relative z-10 text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#A27A41]">
              Galeri
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium">
              Momen Kami
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-2 items-start gap-4">
            {gallery.slice(0, 8).map((url, idx) => {
              const isArch = idx % 3 === 0;
              const offsetClass = idx % 2 === 1 ? "mt-6" : "";
              return (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setLightboxUrl(url)}
                  className={`tb-reveal-media group overflow-hidden border border-[#A27A41]/30 bg-[#1C4D3C] ${
                    isArch ? "rounded-t-full aspect-[3/4]" : "aspect-[4/5]"
                  } ${offsetClass}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Galeri ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* ------------------------------------------------------------
            7. RSVP & WISHES — Editorial Underline (Light #E7DCCC)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#E7DCCC] px-7 py-24 pb-28 text-[#092119]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#092119 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.bottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 w-full select-none object-contain object-bottom opacity-[0.18]"
          />
          <div className="tb-reveal-text relative z-10 text-center">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#1C4D3C]">
              Konfirmasi Kehadiran
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium">
              RSVP &amp; Ucapan
            </h2>
          </div>

          <form onSubmit={handleSubmitWish} className="relative z-10 mt-10 space-y-6">
            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1C4D3C]">
                01 / Nama
              </label>
              <input
                type="text"
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="mt-1 w-full border-b border-[#092119]/30 bg-transparent py-2 font-serif text-lg text-[#092119] outline-none placeholder:text-[#768772] focus:border-[#A27A41]"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1C4D3C]">
                02 / Kehadiran
              </label>
              <div className="mt-2 flex gap-5">
                {["Hadir", "Berhalangan"].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRsvpAttendance(opt)}
                    className={`border-b-2 pb-1 font-serif text-base transition-colors ${
                      rsvpAttendance === opt
                        ? "border-[#A27A41] font-medium text-[#092119]"
                        : "border-transparent text-[#768772]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1C4D3C]">
                03 / Jumlah Tamu
              </label>
              <select
                value={rsvpGuests}
                onChange={(e) => setRsvpGuests(Number(e.target.value))}
                className="mt-1 w-full border-b border-[#092119]/30 bg-transparent py-2 font-sans text-sm text-[#092119] outline-none focus:border-[#A27A41]"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} Tamu
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#1C4D3C]">
                04 / Ucapan &amp; Doa
              </label>
              <textarea
                rows={3}
                value={rsvpMessage}
                onChange={(e) => setRsvpMessage(e.target.value)}
                placeholder="Tuliskan doa restu untuk kedua mempelai..."
                className="mt-1 w-full resize-none border-b border-[#092119]/30 bg-transparent py-2 font-serif text-base text-[#092119] outline-none placeholder:text-[#768772] focus:border-[#A27A41]"
              />
            </div>

            {wishFeedback ? (
              <p className="text-xs font-medium text-[#1C4D3C]">
                {wishFeedback}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submittingWish}
              className="w-full border border-[#A27A41] bg-[#1C4D3C] py-3 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[#E7DCCC] transition-colors hover:bg-[#092119] disabled:opacity-60"
            >
              {submittingWish ? "Mengirim..." : "Kirim Konfirmasi"}
            </button>
          </form>

          {wishes.length > 0 ? (
            <div className="mt-12 divide-y divide-[#A27A41]/30 border-t border-[#A27A41]/30">
              {wishes.slice(0, 12).map((w) => (
                <article key={w.id} className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-lg font-medium text-[#092119]">
                      {w.name}
                    </h3>
                    <span className="border border-[#A27A41]/40 px-2 py-0.5 font-sans text-[9px] font-semibold uppercase tracking-[0.12em] text-[#1C4D3C]">
                      {w.attendance}
                    </span>
                  </div>
                  <p className="mt-1.5 font-sans text-xs leading-relaxed text-[#1C4D3C]">
                    {w.message}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </section>

        {/* ------------------------------------------------------------
            8. WEDDING GIFT & CLOSING (Dark Surface #092119)
        ------------------------------------------------------------ */}
        <section className="relative overflow-hidden bg-[#092119] px-7 pt-24 pb-20 text-center text-[#E7DCCC]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[#A27A41]/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "radial-gradient(#E7DCCC 0.75px, transparent 0.75px)",
              backgroundSize: "14px 14px",
            }}
          />
          <div className="tb-reveal-text relative z-10">
            <p className="font-sans text-[10px] uppercase tracking-[0.24em] text-[#A27A41]">
              Wedding Gift
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium">
              Tanda Kasih
            </h2>
            <p className="mx-auto mt-3 max-w-[290px] font-sans text-xs leading-relaxed text-[#768772]">
              Doa restu Anda merupakan karunia terindah. Apabila berkenan
              memberikan tanda kasih, dapat melalui rekening berikut.
            </p>

            <div className="mt-8 divide-y divide-[#A27A41]/30 border-y border-[#A27A41]/30">
              {giftAccounts.map((acc) => (
                <div
                  key={`${acc.bankName}-${acc.accountNumber}`}
                  className="py-6"
                >
                  <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A27A41]">
                    {acc.bankName}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-medium text-[#E7DCCC] tabular-nums">
                    {acc.accountNumber}
                  </p>
                  <p className="mt-0.5 font-sans text-xs text-[#768772]">
                    a.n. {acc.accountHolder}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(acc.accountNumber)}
                    className="mt-4 inline-flex items-center gap-1.5 border border-[#A27A41]/60 px-5 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#E7DCCC] transition-colors hover:bg-[#A27A41] hover:text-[#092119]"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Salin</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Closing */}
          <div className="tb-reveal-text relative z-10 mt-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ASSETS.textCrest}
              alt=""
              aria-hidden="true"
              className="mx-auto w-28 select-none"
            />
            <p className="mx-auto mt-5 max-w-[300px] font-serif text-sm italic leading-relaxed text-[#E7DCCC]/85">
              {data.closingQuote ||
                "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu."}
            </p>
            <h2 className="mt-5 font-serif text-3xl font-medium text-[#E7DCCC]">
              {data.coupleTitle}
            </h2>
            <button
              type="button"
              onClick={handleScrollTop}
              className="mt-8 inline-flex items-center gap-2 border border-[#A27A41]/60 px-5 py-2 font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-[#E7DCCC] transition-colors hover:bg-[#A27A41] hover:text-[#092119]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Kembali ke Atas</span>
            </button>
          </div>

          {/* Bottom Landmark Watermark */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ASSETS.mainLandmark}
            alt=""
            aria-hidden="true"
            className="pointer-events-none mx-auto mt-10 w-full max-w-[340px] select-none opacity-10 grayscale"
          />
        </section>

        <AmertaWatermarkFooter
          coupleTitle={data.coupleTitle}
          theme={{
            bg: "#092119",
            text: "#E7DCCC",
            muted: "#768772",
            accent: "#A27A41",
            border: "rgba(162,122,65,0.28)",
            isDark: true,
          }}
        />
      </main>
    </div>
  );
}
