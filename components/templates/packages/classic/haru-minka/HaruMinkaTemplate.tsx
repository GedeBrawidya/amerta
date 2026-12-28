"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  MapPin,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AmertaWatermarkFooter } from "@/components/templates/core/AmertaWatermarkFooter";
import {
  resolveGiftAccounts,
  resolveGiftShipping,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { useInvitationWishes } from "@/components/templates/core/use-invitation-wishes";
import {
  HARU_MINKA_ASSETS,
  HARU_MINKA_DEFAULT_GIFT_ACCOUNTS,
  HARU_MINKA_DEFAULT_SHIPPING,
  HARU_MINKA_DEFAULT_STORIES,
  HARU_MINKA_DEMO_DEFAULTS,
  HARU_MINKA_DRESS_CODE_COLORS,
  HARU_MINKA_PALETTE,
  INITIAL_HARU_MINKA_WISHES,
} from "./haru-minka-data";

gsap.registerPlugin(ScrollTrigger);

/* ---- Subtle Washi Paper Grain (inline SVG data URI, zero external request) ---- */
const WASHI_GRAIN_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='washi'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23washi)'/%3E%3C/svg%3E")`;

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

function buildGoogleCalendarUrl(
  title: string,
  targetIso: string,
  location: string,
  details: string
): string {
  const start = new Date(targetIso);
  const validStart = Number.isNaN(start.getTime())
    ? new Date(HARU_MINKA_DEMO_DEFAULTS.targetDateIso)
    : start;
  const end = new Date(validStart.getTime() + 4 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(validStart)}/${fmt(end)}`,
    location,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function parseEventBlock(
  info: string | undefined,
  explicitDate?: string,
  explicitTime?: string,
  explicitVenue?: string,
  explicitAddress?: string,
  fallbackDate?: string,
  fallbackVenue?: string,
  fallbackAddress?: string
) {
  const parts = (info ?? "")
    .split("·")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    date: explicitDate?.trim() || parts[0] || fallbackDate || "",
    time: explicitTime?.trim() || parts[1] || "",
    venue: explicitVenue?.trim() || parts[2] || fallbackVenue || "",
    address:
      explicitAddress?.trim() ||
      parts.slice(3).join(", ") ||
      fallbackAddress ||
      "",
  };
}

function formatIgHandle(raw: string | undefined, fallbackName: string) {
  const cleaned = (raw ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\/?/i, "")
    .replace(/^@+/, "")
    .replace(/\/.*$/, "")
    .replace(/\s+/g, "");
  if (cleaned) {
    return { label: `@${cleaned}`, href: `https://instagram.com/${cleaned}` };
  }
  const slug = fallbackName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);
  const safe = slug || "halo.elve";
  return { label: `@${safe}`, href: `https://instagram.com/${safe}` };
}

/**
 * Mandatory paper grain (`opacity: 0.04`) + thin inner frame (`inset-3 border-[#B8925A]/15`)
 * for every Light and Dark section.
 */
function SectionAtmosphere() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] opacity-[0.04]"
        style={{ backgroundImage: WASHI_GRAIN_SVG, backgroundRepeat: "repeat" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 z-[2] border border-[#B8925A]/20"
      />
    </>
  );
}

/**
 * Fallback painted-style ambient sakura petals & crane silhouette when
 * `08-ambient-element.webp` is not yet provided.
 */
function AmbientSakuraSvgFallback() {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      {/* Distant sumi-e crane silhouette (upper right, clear of center crest) */}
      <path
        d="M322 52c8-6 18-8 27-4-8 2-14 6-19 11 9-1 18 1 25 6-11-1-21 1-30 5-5 2-9 5-13 8 2-7 4-13 10-18-6-2-13-3-19-1 5-4 12-7 19-7Z"
        fill="#1A1D21"
        fillOpacity="0.28"
      />
      <path
        d="M358 34c5-4 12-5 18-3-5 1-9 4-12 7 6-1 12 1 16 4-7-1-14 1-20 3-3 1-6 3-8 5 1-4 3-8 6-11-4-1-8-2-12-1 3-2 8-4 12-4Z"
        fill="#1A1D21"
        fillOpacity="0.22"
      />
      {/* Drifting watercolor sakura petals positioned on flanks */}
      <ellipse
        cx="58"
        cy="72"
        rx="6"
        ry="3.2"
        transform="rotate(-24 58 72)"
        fill="#C46D5E"
        fillOpacity="0.48"
      />
      <ellipse
        cx="94"
        cy="134"
        rx="4.5"
        ry="2.4"
        transform="rotate(18 94 134)"
        fill="#C46D5E"
        fillOpacity="0.36"
      />
      <ellipse
        cx="46"
        cy="188"
        rx="5.5"
        ry="2.8"
        transform="rotate(-36 46 188)"
        fill="#EFE9DD"
        fillOpacity="0.55"
      />
      <ellipse
        cx="364"
        cy="126"
        rx="5.5"
        ry="2.8"
        transform="rotate(28 364 126)"
        fill="#C46D5E"
        fillOpacity="0.44"
      />
      <ellipse
        cx="332"
        cy="186"
        rx="4.8"
        ry="2.4"
        transform="rotate(-14 332 186)"
        fill="#EFE9DD"
        fillOpacity="0.48"
      />
      <ellipse
        cx="382"
        cy="214"
        rx="5.2"
        ry="2.6"
        transform="rotate(40 382 214)"
        fill="#C46D5E"
        fillOpacity="0.38"
      />
    </svg>
  );
}

export function HaruMinkaTemplate({ data }: { data: InvitationData }) {
  const emptyBlank = Boolean(data.emptyWhenBlank);

  // Refs for GSAP context & Cover-to-Hero choreography
  const rootRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const coverUiRef = useRef<HTMLDivElement | null>(null);
  const coverFloralsRef = useRef<HTMLImageElement | null>(null);
  const curtainLeftRef = useRef<HTMLDivElement | null>(null);
  const curtainRightRef = useRef<HTMLDivElement | null>(null);
  const farBgRef = useRef<HTMLImageElement | null>(null);
  const landmarkRef = useRef<HTMLImageElement | null>(null);
  const midLeftRef = useRef<HTMLImageElement | null>(null);
  const midRightRef = useRef<HTMLImageElement | null>(null);
  const topFramingRef = useRef<HTMLImageElement | null>(null);
  const bottomFloralsRef = useRef<HTMLImageElement | null>(null);
  const ambientRef = useRef<HTMLDivElement | null>(null);
  const heroTypoRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);

  const [isOpening, setIsOpening] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dynamic guest name (supports `?to=` URL param fallback on client)
  const [urlGuestOverride, setUrlGuestOverride] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const toParam = params.get("to")?.trim();
      if (toParam) {
        setUrlGuestOverride(toParam);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvedGuestName =
    urlGuestOverride || data.guestName?.trim() || "Bapak/Ibu/Saudara/i";

  // Derived textual content
  const coupleTitle =
    data.coupleTitle?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.coupleTitle);
  const brideName =
    data.brideName?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.brideName);
  const brideParents =
    data.brideParents?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.brideParents);
  const groomName =
    data.groomName?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.groomName);
  const groomParents =
    data.groomParents?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.groomParents);

  const brideInitial = (brideName.trim().charAt(0) || "H").toUpperCase();
  const groomInitial = (groomName.trim().charAt(0) || "K").toUpperCase();

  const targetDateIso =
    data.targetDateIso?.trim() || HARU_MINKA_DEMO_DEFAULTS.targetDateIso;
  const eventDateLabel =
    data.eventDateLabel?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.eventDateLabel);

  const targetYear = useMemo(() => {
    const parsed = new Date(targetDateIso);
    const yr = Number.isNaN(parsed.getTime()) ? 2027 : parsed.getFullYear();
    const str = String(yr);
    return { prefix: str.slice(0, 2), suffix: str.slice(2, 4) };
  }, [targetDateIso]);

  const countdown = useCountdown(targetDateIso);

  const openingQuote =
    data.quote3Lines?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.openingQuote);
  const quoteSource =
    data.quoteSource?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.quoteSource);

  const closingQuote =
    data.closingQuote?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.closingQuote);
  const closingQuoteSource =
    data.closingQuoteSource?.trim() ||
    (emptyBlank ? "" : HARU_MINKA_DEMO_DEFAULTS.closingQuoteSource);

  // Classic Photo Package — 9 Photos Mapping:
  // Foto 1: Bride, Foto 2: Groom, Foto 3 & 4: Love Story, Foto 5..9: Gallery
  const photoPool = useMemo(() => {
    const g = (data.galleryPhotos ?? []).filter(Boolean);
    const fallbackImg = HARU_MINKA_ASSETS.mainLandmark;
    const bridePhoto = data.bridePhoto?.trim() || g[0] || fallbackImg;
    const groomPhoto = data.groomPhoto?.trim() || g[1] || fallbackImg;
    const storyPhoto1 =
      data.loveStories?.[0]?.photo?.trim() ||
      data.loveStories?.[1]?.photo?.trim() ||
      g[2] ||
      g[0] ||
      bridePhoto;
    const storyPhoto2 =
      data.loveStories?.[2]?.photo?.trim() ||
      data.loveStories?.[1]?.photo?.trim() ||
      g[3] ||
      g[1] ||
      groomPhoto;

    // 5 gallery photos (Foto 5, 6, 7, 8, 9)
    const rawGallery = g.length >= 9 ? g.slice(4, 9) : g.slice(0, 5);
    const galleryFive = [...rawGallery];
    const refill = [
      ...g,
      bridePhoto,
      groomPhoto,
      data.coverPhoto?.trim(),
      HARU_MINKA_ASSETS.mainLandmark,
    ].filter(Boolean) as string[];
    while (galleryFive.length < 5) {
      galleryFive.push(refill[galleryFive.length % refill.length] || fallbackImg);
    }

    return {
      bridePhoto,
      groomPhoto,
      storyPhoto1,
      storyPhoto2,
      galleryFive,
      desktopPreviewPhoto: data.coverPhoto?.trim() || g[0] || HARU_MINKA_ASSETS.farBg,
    };
  }, [data.bridePhoto, data.coverPhoto, data.galleryPhotos, data.groomPhoto, data.loveStories]);

  // 3 Love Story chapters (Bab I, Bab II, Bab III)
  const storyChapters = useMemo(() => {
    const romans = ["Bab I", "Bab II", "Bab III"];
    if (data.loveStories && data.loveStories.length > 0) {
      return data.loveStories.slice(0, 3).map((item, idx) => ({
        chapter: romans[idx] ?? `Bab ${idx + 1}`,
        year: item.year || "",
        title: item.title || HARU_MINKA_DEFAULT_STORIES[idx]?.title || "Kisah Kami",
        body: item.body || "",
      }));
    }
    if (emptyBlank) return [];
    return [...HARU_MINKA_DEFAULT_STORIES];
  }, [data.loveStories, emptyBlank]);

  // Event details
  const event1 = useMemo(
    () =>
      parseEventBlock(
        data.akadInfo,
        data.event1Date,
        data.event1Time,
        data.event1Venue,
        data.event1Address,
        eventDateLabel,
        HARU_MINKA_DEMO_DEFAULTS.event1Venue,
        HARU_MINKA_DEMO_DEFAULTS.event1Address
      ),
    [
      data.akadInfo,
      data.event1Address,
      data.event1Date,
      data.event1Time,
      data.event1Venue,
      eventDateLabel,
    ]
  );

  const event2 = useMemo(
    () =>
      parseEventBlock(
        data.resepsiInfo,
        data.event2Date,
        data.event2Time,
        data.event2Venue,
        data.event2Address,
        eventDateLabel,
        HARU_MINKA_DEMO_DEFAULTS.event2Venue,
        HARU_MINKA_DEMO_DEFAULTS.event2Address
      ),
    [
      data.event2Address,
      data.event2Date,
      data.event2Time,
      data.event2Venue,
      data.resepsiInfo,
      eventDateLabel,
    ]
  );

  const mapsUrl = data.mapsUrl?.trim() || "https://maps.google.com";

  // Dress Code — strict 4-swatch Fuji Sakura palette
  const dressCodeColors = useMemo(() => {
    if (data.dressCodeColors && data.dressCodeColors.length > 0) {
      return data.dressCodeColors.slice(0, 4);
    }
    return [...HARU_MINKA_DRESS_CODE_COLORS];
  }, [data.dressCodeColors]);

  // Gift accounts & shipping
  const giftAccounts = useMemo(
    () =>
      resolveGiftAccounts(
        data,
        emptyBlank ? [] : [...HARU_MINKA_DEFAULT_GIFT_ACCOUNTS],
        coupleTitle || "Mempelai"
      ),
    [coupleTitle, data, emptyBlank]
  );

  const giftShipping = useMemo(
    () =>
      resolveGiftShipping(
        data,
        emptyBlank ? undefined : HARU_MINKA_DEFAULT_SHIPPING
      ),
    [data, emptyBlank]
  );

  // RSVP & Wishes via unified hook
  const storageKey = `haru-minka-rsvp-${(coupleTitle || "demo")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;

  const { entries: wishes, submitWish } = useInvitationWishes({
    invitationSlug: data.invitationSlug,
    initialServerWishes: data.initialWishes,
    demoFallbackEntries: emptyBlank ? [] : [...INITIAL_HARU_MINKA_WISHES],
    demoStorageKey: storageKey,
  });

  const [rsvpName, setRsvpName] = useState(
    data.guestName &&
      data.guestName !== "Tamu Undangan" &&
      data.guestName !== "Bapak/Ibu/Saudara/i"
      ? data.guestName
      : ""
  );
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpGuests, setRsvpGuests] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  // Lock body scroll while cover is active (never touch html overflow so layout stays crisp)
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = isUnlocked ? "" : "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isUnlocked]);

  // Initial GSAP states & ScrollTrigger animations (React Strict Mode safe)
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Initial pre-open hero layer transforms (smooth Taman Botanical style)
      if (farBgRef.current) gsap.set(farBgRef.current, { scale: 1.1 });
      if (landmarkRef.current) gsap.set(landmarkRef.current, { scale: 1.1 });
      if (midLeftRef.current)
        gsap.set(midLeftRef.current, { x: -42, opacity: 0 });
      if (midRightRef.current)
        gsap.set(midRightRef.current, { x: 42, opacity: 0 });
      if (topFramingRef.current)
        gsap.set(topFramingRef.current, { y: -26, opacity: 0 });
      if (bottomFloralsRef.current)
        gsap.set(bottomFloralsRef.current, { y: 40, opacity: 0 });
      if (ambientRef.current) gsap.set(ambientRef.current, { opacity: 0 });
      if (scrollHintRef.current)
        gsap.set(scrollHintRef.current, { opacity: 0, y: 10 });

      const heroItems = heroTypoRef.current?.querySelectorAll(".hero-typo-item");
      if (heroItems && heroItems.length > 0) {
        gsap.set(heroItems, { opacity: 0, y: 14 });
      }

      // ScrollTrigger — Text & headings
      gsap.utils.toArray<HTMLElement>(".fs-reveal-text").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 82%",
              once: true,
            },
          }
        );
      });

      // ScrollTrigger — Photos & spot illustrations
      gsap.utils.toArray<HTMLElement>(".fs-reveal-media").forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, scale: 0.96 },
          {
            opacity: 1,
            scale: 1.0,
            duration: 1.0,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 82%",
              once: true,
            },
          }
        );
      });

      // ScrollTrigger — Divider 12-section-divider.webp
      gsap.utils.toArray<HTMLElement>(".fs-reveal-divider").forEach((el) => {
        gsap.fromTo(
          el,
          { scaleX: 0, transformOrigin: "center" },
          {
            scaleX: 1,
            duration: 0.9,
            ease: "power2.out",
            scrollTrigger: {
              trigger: el,
              start: "top 82%",
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // Cover-to-Hero 4.5s GSAP Choreography
  const handleOpenInvitation = useCallback(() => {
    if (isOpening || isUnlocked) return;
    setIsOpening(true);

    // Start background music immediately on user gesture
    if (audioRef.current && data.audioUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    }

    const tl = gsap.timeline();

    // 1. t = 0.0s: Cover UI fade-out & 00d-cover-florals slide-down
    if (coverUiRef.current) {
      tl.to(
        coverUiRef.current,
        {
          opacity: 0,
          y: 16,
          duration: 0.45,
          ease: "power2.in",
          onComplete: () => {
            if (coverUiRef.current) coverUiRef.current.style.display = "none";
          },
        },
        0.0
      );
    }
    if (coverFloralsRef.current) {
      tl.to(
        coverFloralsRef.current,
        {
          yPercent: 40,
          opacity: 0,
          duration: 0.6,
          ease: "power2.inOut",
          onComplete: () => {
            if (coverFloralsRef.current)
              coverFloralsRef.current.style.display = "none";
          },
        },
        0.0
      );
    }

    // 2. t = 0.3s: 3D Swing-Open Noren & Mist Panels (rapat tanpa celah)
    if (curtainLeftRef.current) {
      tl.to(
        curtainLeftRef.current,
        {
          rotateY: -108,
          duration: 1.5,
          ease: "power3.inOut",
          onComplete: () => {
            if (curtainLeftRef.current)
              curtainLeftRef.current.style.display = "none";
          },
        },
        0.3
      );
    }
    if (curtainRightRef.current) {
      tl.to(
        curtainRightRef.current,
        {
          rotateY: 108,
          duration: 1.5,
          ease: "power3.inOut",
          onComplete: () => {
            if (curtainRightRef.current)
              curtainRightRef.current.style.display = "none";
          },
        },
        0.3
      );
    }
    const curtainWraps = [
      curtainLeftRef.current,
      curtainRightRef.current,
    ].filter(Boolean);
    if (curtainWraps.length > 0) {
      tl.to(
        curtainWraps,
        { opacity: 0, duration: 0.45, ease: "power2.in" },
        1.35
      );
    }

    // 3. t = 0.75s: Camera Pull-Back (Mount Fuji & Minka)
    const pullBackTargets = [farBgRef.current, landmarkRef.current].filter(
      Boolean
    );
    if (pullBackTargets.length > 0) {
      tl.to(
        pullBackTargets,
        {
          scale: 1.0,
          duration: 2.1,
          ease: "power2.out",
        },
        0.75
      );
    }

    // 4. t = 1.65s–1.85s: Midground & framing glide in smoothly
    if (midLeftRef.current) {
      tl.to(
        midLeftRef.current,
        { x: 0, opacity: 1, duration: 1.25, ease: "power3.out" },
        1.65
      );
    }
    if (midRightRef.current) {
      tl.to(
        midRightRef.current,
        { x: 0, opacity: 1, duration: 1.25, ease: "power3.out" },
        1.65
      );
    }
    if (topFramingRef.current) {
      tl.to(
        topFramingRef.current,
        { y: 0, opacity: 1, duration: 1.15, ease: "power2.out" },
        1.85
      );
    }
    if (bottomFloralsRef.current) {
      tl.to(
        bottomFloralsRef.current,
        { y: 0, opacity: 1, duration: 1.15, ease: "power2.out" },
        1.85
      );
    }

    // 5. t = 2.35s+: Idle Motion (ambient drift + bottom florals gentle sway)
    tl.add(() => {
      if (ambientRef.current) {
        gsap.to(ambientRef.current, {
          opacity: 0.85,
          duration: 1.2,
          ease: "power1.out",
        });
        gsap.to(ambientRef.current, {
          x: 16,
          y: -8,
          duration: 6.5,
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
        });
      }
      if (bottomFloralsRef.current) {
        gsap.fromTo(
          bottomFloralsRef.current,
          { rotation: -1.1, transformOrigin: "bottom center" },
          {
            rotation: 1.1,
            duration: 4.0,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          }
        );
      }
    }, 2.35);

    // 6. t = 2.65s: Staggered Hero Typography
    const heroItems = heroTypoRef.current?.querySelectorAll(".hero-typo-item");
    if (heroItems && heroItems.length > 0) {
      tl.to(
        heroItems,
        {
          opacity: 1,
          y: 0,
          duration: 0.85,
          stagger: 0.2,
          ease: "power2.out",
        },
        2.65
      );
    }

    // 7. t = 3.8s: Unlock scroll, reveal scroll hint & refresh ScrollTrigger
    tl.add(() => {
      setIsUnlocked(true);
      if (scrollHintRef.current) {
        gsap.to(scrollHintRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power2.out",
        });
      }
      window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);
    }, 3.8);
  }, [data.audioUrl, isOpening, isUnlocked]);

  const toggleMusic = useCallback(() => {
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
  }, [musicOn]);

  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleCopyText = useCallback(
    async (value: string, label: string) => {
      try {
        await navigator.clipboard.writeText(value);
        triggerToast(`${label} berhasil disalin`);
      } catch {
        triggerToast(`Salin manual: ${value}`);
      }
    },
    [triggerToast]
  );

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRsvp) return;
    setSubmittingRsvp(true);
    setRsvpFeedback(null);

    const res = await submitWish({
      name: rsvpName,
      attendance: rsvpAttendance,
      guests: rsvpAttendance === "Berhalangan" ? 0 : rsvpGuests,
      message: rsvpMessage,
    });

    setSubmittingRsvp(false);
    if (res.ok) {
      setRsvpMessage("");
      setRsvpFeedback("Terima kasih, konfirmasi & doa Anda telah tercatat.");
    } else {
      setRsvpFeedback(res.error || "Mohon lengkapi nama dan ucapan Anda.");
    }
  };

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % photoPool.galleryFive.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + photoPool.galleryFive.length) %
              photoPool.galleryFive.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, photoPool.galleryFive.length]);

  const brideIg = formatIgHandle(data.brideInstagram, brideName);
  const groomIg = formatIgHandle(data.groomInstagram, groomName);

  const googleCalendarUrl = useMemo(
    () =>
      buildGoogleCalendarUrl(
        `The Wedding of ${coupleTitle || "Mempelai"}`,
        targetDateIso,
        [event1.venue, event1.address].filter(Boolean).join(", "),
        `Undangan Pernikahan ${coupleTitle} · ${eventDateLabel}`
      ),
    [coupleTitle, event1.address, event1.venue, eventDateLabel, targetDateIso]
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full bg-[#131E29] text-[#EFE9DD] font-sans antialiased selection:bg-[#B8925A]/30 selection:text-[#EFE9DD]"
    >
      {/* Background audio element */}
      {data.audioUrl ? (
        <audio ref={audioRef} src={data.audioUrl} loop preload="none" />
      ) : null}

      {/* =====================================================================
          DESKTOP LEFT FIXED STATIC SPLIT PANEL (lg:, pinned — never scrolls)
          Full-height #131E29 atmospheric panel with subtle washi texture,
          Mount Fuji & Minka silhouette, Kintsugi Gold accents & couple preview.
      ===================================================================== */}
      <aside className="hidden overflow-hidden bg-[#131E29] px-10 text-center lg:fixed lg:inset-y-0 lg:left-0 lg:right-[440px] lg:z-0 lg:flex lg:h-[100dvh] lg:flex-col lg:items-center lg:justify-center">
        {/* Atmospheric prewedding & Mount Fuji soft backdrop */}
        <img
          src={photoPool.desktopPreviewPhoto}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full scale-105 select-none object-cover opacity-[0.12] blur-[2px]"
        />
        <img
          src={HARU_MINKA_ASSETS.farBg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[66%] w-full select-none object-cover object-bottom opacity-[0.18]"
        />
        <img
          src={HARU_MINKA_ASSETS.mainLandmark}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 w-[78%] max-w-[600px] -translate-x-1/2 select-none opacity-[0.10] grayscale"
        />
        {/* Calm deep indigo veil & washi grain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#131E29]/75"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{ backgroundImage: WASHI_GRAIN_SVG, backgroundRepeat: "repeat" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 border border-[#B8925A]/20"
        />

        {/* Editorial center stack */}
        <div className="relative z-10 flex max-w-[420px] flex-col items-center">
          <img
            src={HARU_MINKA_ASSETS.coverCrest}
            alt=""
            aria-hidden="true"
            className="pointer-events-none mb-5 h-16 w-16 select-none object-contain opacity-90"
          />
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#B8925A]">
            The Wedding Of
          </p>
          <h2 className="mt-3 font-serif text-5xl font-medium tracking-tight text-[#EFE9DD]">
            {coupleTitle}
          </h2>
          <div className="my-5 h-px w-20 bg-[#B8925A]/55" />
          <p className="text-xs uppercase tracking-[0.22em] text-[#B8925A]">
            {eventDateLabel}
          </p>
          {event1.venue ? (
            <p className="mt-2 text-xs text-[#EFE9DD]/60">{event1.venue}</p>
          ) : null}
          <p className="mt-8 font-serif text-base italic leading-relaxed text-[#EFE9DD]/65">
            &ldquo;Ichigo Ichie — satu pertemuan yang dijaga sepanjang
            hayat.&rdquo;
          </p>
          <p className="mt-4 text-[10px] uppercase tracking-[0.22em] text-[#EFE9DD]/45">
            Kepada Yth. {resolvedGuestName}
          </p>
        </div>
      </aside>

      {/* =====================================================================
          RIGHT INTERACTIVE INVITATION CONTAINER (max-w-[440px])
      ===================================================================== */}
      <main className="relative z-10 mx-auto min-h-screen w-full max-w-[440px] overflow-x-clip border-l border-[#B8925A]/25 bg-[#131E29] shadow-none lg:ml-auto lg:mr-0">
        {/* ===================================================================
            COVER + HERO (100dvh Z-Index Stack: z-10 to z-90)
        =================================================================== */}
        <section
          id="fs-hero"
          className="relative h-[100dvh] min-h-[640px] w-full overflow-hidden bg-[#EFE9DD]"
        >
          {/* z-10: Sky Backdrop (top safe zone) */}
          <img
            src={HARU_MINKA_ASSETS.skyBackdrop}
            alt="Langit cat air Gunung Fuji"
            className="pointer-events-none absolute inset-0 z-10 h-full w-full select-none object-cover"
          />

          {/* z-20: Far Background (Mount Fuji + mist — positioned cleanly below Hero date) */}
          <img
            ref={farBgRef}
            src={HARU_MINKA_ASSETS.farBg}
            alt="Gunung Fuji dan kabut pagi"
            className="pointer-events-none absolute top-[32%] left-1/2 z-20 w-[96%] -translate-x-1/2 select-none object-contain will-change-transform"
          />

          {/* z-30: Main Landmark (Minka house, wooden bridge & lanterns) */}
          <img
            ref={landmarkRef}
            src={HARU_MINKA_ASSETS.mainLandmark}
            alt="Rumah Minka, jembatan kayu, dan lentera"
            className="pointer-events-none absolute bottom-[3%] left-0 z-30 max-h-[50%] w-full select-none object-contain object-bottom will-change-transform"
          />

          {/* z-40: Midground Left (pine & bamboo) & Midground Right (sakura branches) — framed cleanly at flanks */}
          <img
            ref={midLeftRef}
            src={HARU_MINKA_ASSETS.midgroundLeft}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 -left-5 z-40 h-[62%] max-w-[54%] select-none object-contain object-left-bottom will-change-transform"
          />
          <img
            ref={midRightRef}
            src={HARU_MINKA_ASSETS.midgroundRight}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-[-18px] bottom-0 z-40 h-[62%] max-w-[52%] select-none object-contain object-right-bottom will-change-transform"
          />

          {/* z-50: Top Framing (top canopy) & Bottom Florals */}
          <img
            ref={topFramingRef}
            src={HARU_MINKA_ASSETS.topFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-50 max-h-[16%] w-full select-none object-contain object-top will-change-transform"
          />
          <img
            ref={bottomFloralsRef}
            src={HARU_MINKA_ASSETS.bottomFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 z-50 max-h-[15%] w-full select-none object-contain object-bottom will-change-transform"
          />

          {/* z-60: Ambient Element (drifting sakura petals & cranes, flanking center crest) */}
          <div
            ref={ambientRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[7%] z-[60] h-[36%] will-change-transform"
          >
            {HARU_MINKA_ASSETS.ambientElement ? (
              <img
                src={HARU_MINKA_ASSETS.ambientElement}
                alt=""
                className="h-full w-full object-contain"
              />
            ) : (
              <AmbientSakuraSvgFallback />
            )}
          </div>

          {/* z-70: Hero Typography Container (cleanly in upper sky safe zone, clear of Fuji & trees) */}
          <div
            ref={heroTypoRef}
            className="pointer-events-none absolute left-1/2 top-[11%] z-[70] flex w-[78%] -translate-x-1/2 flex-col items-center text-center"
          >
            <img
              src={HARU_MINKA_ASSETS.textCrest}
              alt=""
              aria-hidden="true"
              className="hero-typo-item mb-2 h-10 w-10 object-contain opacity-90"
            />
            <p className="hero-typo-item text-[10px] font-medium uppercase tracking-[0.26em] text-[#B8925A]">
              The Wedding Of
            </p>
            <h1 className="hero-typo-item mt-1.5 font-serif text-[38px] font-medium leading-[1.06] tracking-[0.02em] text-[#131E29]">
              {coupleTitle}
            </h1>
            <div className="hero-typo-item my-2.5 h-px w-14 bg-[#B8925A]/65" />
            <p className="hero-typo-item text-[10px] font-semibold uppercase tracking-[0.22em] text-[#131E29]/85">
              {eventDateLabel}
            </p>
          </div>

          {/* Subtle scroll indicator with crisp washi pill backdrop */}
          <div
            ref={scrollHintRef}
            className="pointer-events-none absolute bottom-4 left-1/2 z-[72] flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#B8925A]/35 bg-[#EFE9DD]/88 px-3.5 py-1 text-[#131E29] backdrop-blur-[2px]"
          >
            <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#131E29]/85">
              Gulir ke bawah
            </span>
            <ChevronDown className="h-3.5 w-3.5 animate-bounce text-[#B8925A]" />
          </div>

          {/* z-80: 3D Swing-Open Noren & Mist Panels (2px overlap + scale-[1.14] fills seamlessly) */}
          <div
            className="pointer-events-none absolute inset-0 z-[80]"
            style={{ perspective: "1400px", transformStyle: "preserve-3d" }}
          >
            <div
              ref={curtainLeftRef}
              className="pointer-events-auto absolute top-0 left-0 h-full w-[calc(50%+2px)] overflow-hidden bg-[#131E29] will-change-transform"
              style={{
                transformOrigin: "left center",
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
              }}
            >
              <img
                src={HARU_MINKA_ASSETS.coverCurtainLeft}
                alt=""
                aria-hidden="true"
                className="pointer-events-none block h-full w-full origin-right scale-[1.14] select-none border-0 object-cover object-right outline-none backface-hidden"
              />
            </div>
            <div
              ref={curtainRightRef}
              className="pointer-events-auto absolute top-0 right-0 h-full w-[calc(50%+2px)] overflow-hidden bg-[#131E29] will-change-transform"
              style={{
                transformOrigin: "right center",
                transformStyle: "preserve-3d",
                backfaceVisibility: "hidden",
              }}
            >
              <img
                src={HARU_MINKA_ASSETS.coverCurtainRight}
                alt=""
                aria-hidden="true"
                className="pointer-events-none block h-full w-full origin-left scale-[1.14] select-none border-0 object-cover object-left outline-none backface-hidden"
              />
            </div>
          </div>

          {/* z-85: Cover Florals anchored at bottom of Cover */}
          <img
            ref={coverFloralsRef}
            src={HARU_MINKA_ASSETS.coverFlorals}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 z-[85] max-h-[16%] w-full select-none object-contain object-bottom will-change-transform"
          />

          {/* z-90: Cardless Cover UI over subtle radial dark scrim (Taman Botanical luxury style) */}
          <div
            ref={coverUiRef}
            className="absolute inset-0 z-[90] flex items-center justify-center px-6"
          >
            <div className="flex w-full max-w-[92%] flex-col items-center rounded-full bg-[radial-gradient(ellipse_at_center,rgba(19,30,41,0.86)_0%,rgba(19,30,41,0.50)_48%,transparent_76%)] px-6 py-14 text-center">
              <img
                src={HARU_MINKA_ASSETS.coverCrest}
                alt="Lambang Undangan"
                className="mb-3 h-14 w-14 object-contain opacity-95"
              />
              <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#B8925A]">
                The Wedding Of
              </p>
              <h2 className="mt-2 font-serif text-[40px] font-medium leading-[1.08] tracking-tight text-[#EFE9DD]">
                {coupleTitle}
              </h2>
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.22em] text-[#EFE9DD]/75">
                {eventDateLabel}
              </p>

              <div className="my-5 h-px w-14 bg-[#B8925A]/60" />

              <p className="text-[10px] uppercase tracking-[0.2em] text-[#EFE9DD]/75">
                Kepada Yth.
              </p>
              <p className="mt-1 font-serif text-xl font-medium text-[#EFE9DD]">
                {resolvedGuestName}
              </p>

              <button
                type="button"
                onClick={handleOpenInvitation}
                disabled={isOpening}
                className="mt-7 cursor-pointer border border-[#B8925A] bg-[#131E29]/65 px-7 py-3 text-[11px] font-medium uppercase tracking-[0.25em] text-[#EFE9DD] backdrop-blur-[2px] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29] focus:outline-none"
              >
                Buka Undangan
              </button>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 1: OPENING QUOTE [Dark #131E29]
        =================================================================== */}
        <section
          id="fs-quote"
          className="relative overflow-hidden bg-[#131E29] px-8 py-20 text-center text-[#EFE9DD]"
        >
          <SectionAtmosphere />

          {/* Top corner framing accent */}
          <img
            src={HARU_MINKA_ASSETS.topFraming}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[1] w-full object-cover opacity-[0.18]"
          />

          {/* Bottom Mount Fuji watermark */}
          <img
            src={HARU_MINKA_ASSETS.farBg}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-44 w-full object-cover object-bottom opacity-[0.08]"
          />

          <div className="relative z-10 mx-auto flex max-w-[340px] flex-col items-center">
            <img
              src={HARU_MINKA_ASSETS.quoteSpot}
              alt="Ornamen Lentera & Sakura"
              className="fs-reveal-media mb-6 h-16 w-16 object-contain opacity-90"
            />
            <p className="fs-reveal-text text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
              Prolog
            </p>
            <blockquote className="fs-reveal-text mt-4 font-serif text-[19px] italic leading-[1.75] text-[#EFE9DD]/95">
              &ldquo;{openingQuote}&rdquo;
            </blockquote>
            {quoteSource ? (
              <p className="fs-reveal-text mt-5 text-[10px] uppercase tracking-[0.22em] text-[#6F7D6B]">
                — {quoteSource}
              </p>
            ) : null}
          </div>
        </section>

        {/* ===================================================================
            SECTION 2: COUPLE SECTION [Light #EFE9DD]
            Archetype: Asymmetric Botanical Split (Foto 1 & Foto 2)
        =================================================================== */}
        <section
          id="fs-couple"
          className="relative overflow-hidden bg-[#EFE9DD] px-7 py-20 text-[#1A1D21]"
        >
          <SectionAtmosphere />

          <div className="relative z-10">
            {/* Heading */}
            <div className="fs-reveal-text text-center">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                Mempelai
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-normal leading-tight text-[#1A1D21]">
                Dua Jiwa, Satu Rumah
              </h2>
              <p className="mx-auto mt-3 max-w-[310px] text-xs leading-relaxed text-[#6F7D6B]">
                Dengan memohon rahmat dan restu, kami bermaksud menyatukan
                langkah dalam ikatan suci pernikahan.
              </p>
            </div>

            {/* ---- Foto 1: Mempelai Wanita (Staggered Left) ---- */}
            <div className="relative mt-14 grid grid-cols-12 items-center gap-3">
              {/* Oval masked photo inside 11-couple-frame.webp */}
              <div className="fs-reveal-media relative col-span-7 flex items-center justify-center">
                <div className="relative aspect-[3/4] w-full max-w-[215px]">
                  <div className="absolute inset-[13%_16%_14%_16%] overflow-hidden rounded-[50%]">
                    <img
                      src={photoPool.bridePhoto}
                      alt={brideName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <img
                    src={HARU_MINKA_ASSETS.coupleFrame}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                  />
                </div>
              </div>

              {/* Opposite empty space: botanical watermark + giant transparent initial */}
              <div className="relative col-span-5 flex flex-col items-end justify-center self-stretch text-right">
                <img
                  src={HARU_MINKA_ASSETS.midgroundRight}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 top-1/2 h-52 w-40 -translate-y-1/2 object-contain opacity-[0.10]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-serif text-[110px] leading-none text-[#1A1D21] opacity-[0.06]"
                >
                  {brideInitial}
                </span>
                <p className="relative z-10 mt-2 text-[10px] uppercase tracking-[0.2em] text-[#B8925A]">
                  The Bride
                </p>
              </div>
            </div>

            <div className="fs-reveal-text mt-4 text-left">
              <h3 className="font-serif text-[26px] font-normal leading-snug text-[#1A1D21]">
                {brideName}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6F7D6B]">
                {brideParents}
              </p>
              <a
                href={brideIg.href}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[10px] uppercase tracking-[0.2em] text-[#B8925A] underline-offset-4 hover:underline"
              >
                {brideIg.label}
              </a>
            </div>

            {/* Ampersand Separator */}
            <div className="fs-reveal-text my-12 flex items-center justify-center gap-4">
              <span className="h-px flex-1 bg-[#1A1D21]/15" />
              <span className="font-serif text-5xl italic leading-none text-[#B8925A]">
                &amp;
              </span>
              <span className="h-px flex-1 bg-[#1A1D21]/15" />
            </div>

            {/* ---- Foto 2: Mempelai Pria (Staggered Right) ---- */}
            <div className="relative grid grid-cols-12 items-center gap-3">
              {/* Opposite empty space: botanical watermark + giant transparent initial */}
              <div className="relative col-span-5 flex flex-col items-start justify-center self-stretch text-left">
                <img
                  src={HARU_MINKA_ASSETS.midgroundLeft}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-6 top-1/2 h-52 w-40 -translate-y-1/2 object-contain opacity-[0.10]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none font-serif text-[110px] leading-none text-[#1A1D21] opacity-[0.06]"
                >
                  {groomInitial}
                </span>
                <p className="relative z-10 mt-2 text-[10px] uppercase tracking-[0.2em] text-[#B8925A]">
                  The Groom
                </p>
              </div>

              {/* Oval masked photo inside 11-couple-frame.webp */}
              <div className="fs-reveal-media relative col-span-7 flex items-center justify-center">
                <div className="relative aspect-[3/4] w-full max-w-[215px]">
                  <div className="absolute inset-[13%_16%_14%_16%] overflow-hidden rounded-[50%]">
                    <img
                      src={photoPool.groomPhoto}
                      alt={groomName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <img
                    src={HARU_MINKA_ASSETS.coupleFrame}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                  />
                </div>
              </div>
            </div>

            <div className="fs-reveal-text mt-4 text-right">
              <h3 className="font-serif text-[26px] font-normal leading-snug text-[#1A1D21]">
                {groomName}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6F7D6B]">
                {groomParents}
              </p>
              <a
                href={groomIg.href}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[10px] uppercase tracking-[0.2em] text-[#B8925A] underline-offset-4 hover:underline"
              >
                {groomIg.label}
              </a>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: COUNTDOWN [Dark #131E29]
        =================================================================== */}
        <section
          id="fs-countdown"
          className="relative overflow-hidden bg-[#131E29] px-7 py-20 text-center text-[#EFE9DD]"
        >
          <SectionAtmosphere />

          {/* Background silhouette */}
          <img
            src={HARU_MINKA_ASSETS.closingSilhouette}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-48 w-full object-cover object-bottom opacity-[0.08]"
          />

          <div className="relative z-10 flex flex-col items-center">
            <img
              src={HARU_MINKA_ASSETS.emblemIcon}
              alt=""
              aria-hidden="true"
              className="fs-reveal-media mb-4 h-12 w-12 object-contain opacity-90"
            />
            <p className="fs-reveal-text text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
              Save The Date
            </p>
            <h2 className="fs-reveal-text mt-2 font-serif text-[30px] font-normal text-[#EFE9DD]">
              Menuju Hari Bahagia
            </h2>

            {/* Unboxed 4-column Countdown with vertical hairlines */}
            <div className="fs-reveal-text mt-9 grid w-full grid-cols-4 items-center">
              {[
                { value: countdown.days, label: "Hari" },
                { value: countdown.hours, label: "Jam" },
                { value: countdown.minutes, label: "Menit" },
                { value: countdown.seconds, label: "Detik" },
              ].map((item, idx) => (
                <div
                  key={item.label}
                  className="relative flex flex-col items-center px-1 py-2"
                >
                  {idx > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-9 w-px -translate-y-1/2 bg-[#B8925A]/30"
                    />
                  ) : null}
                  <span className="font-serif text-[36px] font-normal leading-none tracking-tight text-[#EFE9DD]">
                    {String(item.value).padStart(2, "0")}
                  </span>
                  <span className="mt-2 text-[10px] uppercase tracking-[0.2em] text-[#EFE9DD]/65">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <a
              href={googleCalendarUrl}
              target="_blank"
              rel="noreferrer"
              className="fs-reveal-text mt-10 inline-flex items-center gap-2 border border-[#B8925A] bg-[#131E29]/60 px-7 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#EFE9DD] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29]"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              SIMPAN TANGGAL
            </a>
          </div>
        </section>

        {/* ===================================================================
            SECTION 4: LOVE STORY [Light #EFE9DD]
            Archetype: Photo-Narrative Pairs (Foto 3 & Foto 4)
        =================================================================== */}
        {storyChapters.length > 0 ? (
          <section
            id="fs-story"
            className="relative overflow-hidden bg-[#EFE9DD] px-7 py-20 text-[#1A1D21]"
          >
            <SectionAtmosphere />

            {/* Subtle bottom corner watermark */}
            <img
              src={HARU_MINKA_ASSETS.topFraming}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2 right-0 z-[1] w-56 rotate-180 object-contain opacity-[0.15]"
            />

            <div className="relative z-10">
              <div className="fs-reveal-text text-center">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                  Kisah Kami
                </p>
                <h2 className="mt-2 font-serif text-[32px] font-normal text-[#1A1D21]">
                  Jurnal Perjalanan
                </h2>
              </div>

              <img
                src={HARU_MINKA_ASSETS.sectionDivider}
                alt=""
                aria-hidden="true"
                className="fs-reveal-divider mx-auto my-6 h-7 w-48 object-contain opacity-85"
              />

              <div className="mt-8 space-y-10">
                {/* Bab I + Foto 3 */}
                {storyChapters[0] ? (
                  <article className="space-y-4">
                    <div className="fs-reveal-text">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                        {storyChapters[0].chapter}
                        {storyChapters[0].year
                          ? ` · ${storyChapters[0].year}`
                          : ""}
                      </p>
                      <h3 className="mt-1 font-serif text-[24px] font-normal text-[#1A1D21]">
                        {storyChapters[0].title}
                      </h3>
                      <p className="mt-2 text-[13px] leading-[1.8] text-[#1A1D21]/80">
                        {storyChapters[0].body}
                      </p>
                    </div>
                    <figure className="fs-reveal-media border border-[#1A1D21]/15 bg-[#EFE9DD] p-1.5">
                      <img
                        src={photoPool.storyPhoto1}
                        alt={storyChapters[0].title}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </figure>
                  </article>
                ) : null}

                {/* Bab II */}
                {storyChapters[1] ? (
                  <article className="fs-reveal-text border-y border-[#1A1D21]/12 py-6">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                      {storyChapters[1].chapter}
                      {storyChapters[1].year
                        ? ` · ${storyChapters[1].year}`
                        : ""}
                    </p>
                    <h3 className="mt-1 font-serif text-[24px] font-normal text-[#1A1D21]">
                      {storyChapters[1].title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-[1.8] text-[#1A1D21]/80">
                      {storyChapters[1].body}
                    </p>
                  </article>
                ) : null}

                {/* Bab III + Foto 4 */}
                {storyChapters[2] ? (
                  <article className="space-y-4">
                    <figure className="fs-reveal-media border border-[#1A1D21]/15 bg-[#EFE9DD] p-1.5">
                      <img
                        src={photoPool.storyPhoto2}
                        alt={storyChapters[2].title}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </figure>
                    <div className="fs-reveal-text">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                        {storyChapters[2].chapter}
                        {storyChapters[2].year
                          ? ` · ${storyChapters[2].year}`
                          : ""}
                      </p>
                      <h3 className="mt-1 font-serif text-[24px] font-normal text-[#1A1D21]">
                        {storyChapters[2].title}
                      </h3>
                      <p className="mt-2 text-[13px] leading-[1.8] text-[#1A1D21]/80">
                        {storyChapters[2].body}
                      </p>
                    </div>
                  </article>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {/* ===================================================================
            SECTION 5: EVENT DETAILS & ATTIRE GUIDE [Dark #131E29]
            Archetype: Centered Editorial Stack
        =================================================================== */}
        <section
          id="fs-events"
          className="relative overflow-hidden bg-[#131E29] px-7 py-20 text-center text-[#EFE9DD]"
        >
          <SectionAtmosphere />

          {/* Bottom silhouette */}
          <img
            src={HARU_MINKA_ASSETS.closingSilhouette}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-44 w-full object-cover object-bottom opacity-[0.07]"
          />

          <div className="relative z-10">
            <p className="fs-reveal-text text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
              Rangkaian Acara
            </p>

            {/* Split Year Header: (20) — [13-venue-mini.webp] — (27) */}
            <div className="fs-reveal-media mt-4 flex items-center justify-center gap-4">
              <span className="font-serif text-[34px] font-normal tracking-wider text-[#EFE9DD]/90">
                ({targetYear.prefix})
              </span>
              <img
                src={HARU_MINKA_ASSETS.venueMini}
                alt="Ilustrasi Venue"
                className="h-20 w-24 object-contain"
              />
              <span className="font-serif text-[34px] font-normal tracking-wider text-[#EFE9DD]/90">
                ({targetYear.suffix})
              </span>
            </div>

            {/* Event 1: Akad / Pemberkatan */}
            {data.event1Enabled !== false ? (
              <div className="fs-reveal-text mt-10">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                  01 · Upacara Suci
                </p>
                <h3 className="mt-2 font-serif text-[28px] font-normal text-[#EFE9DD]">
                  {data.akadTitle?.trim() ||
                    HARU_MINKA_DEMO_DEFAULTS.event1Title}
                </h3>
                {event1.date ? (
                  <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-[#EFE9DD]/90">
                    {event1.date}
                  </p>
                ) : null}
                {event1.time ? (
                  <p className="mt-1 text-xs tracking-[0.14em] text-[#EFE9DD]/70">
                    {event1.time}
                  </p>
                ) : null}
                {event1.venue ? (
                  <p className="mt-4 font-serif text-lg text-[#EFE9DD]">
                    {event1.venue}
                  </p>
                ) : null}
                {event1.address ? (
                  <p className="mx-auto mt-1 max-w-[300px] text-xs leading-relaxed text-[#EFE9DD]/65">
                    {event1.address}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Hairline divider */}
            <div className="mx-auto my-10 h-px w-24 bg-[#B8925A]/35" />

            {/* Event 2: Resepsi */}
            {data.event2Enabled !== false ? (
              <div className="fs-reveal-text">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                  02 · Jamuan Hangat
                </p>
                <h3 className="mt-2 font-serif text-[28px] font-normal text-[#EFE9DD]">
                  {data.resepsiTitle?.trim() ||
                    HARU_MINKA_DEMO_DEFAULTS.event2Title}
                </h3>
                {event2.date ? (
                  <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-[#EFE9DD]/90">
                    {event2.date}
                  </p>
                ) : null}
                {event2.time ? (
                  <p className="mt-1 text-xs tracking-[0.14em] text-[#EFE9DD]/70">
                    {event2.time}
                  </p>
                ) : null}
                {event2.venue ? (
                  <p className="mt-4 font-serif text-lg text-[#EFE9DD]">
                    {event2.venue}
                  </p>
                ) : null}
                {event2.address ? (
                  <p className="mx-auto mt-1 max-w-[300px] text-xs leading-relaxed text-[#EFE9DD]/65">
                    {event2.address}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Google Maps Button */}
            <div className="fs-reveal-text mt-9">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 border border-[#B8925A] bg-[#131E29]/60 px-7 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#EFE9DD] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29]"
              >
                <MapPin className="h-3.5 w-3.5" />
                BUKA GOOGLE MAPS
              </a>
            </div>

            {/* Dress Code (4 circular swatches) */}
            <div className="fs-reveal-text mt-14 border-t border-[#EFE9DD]/15 pt-10">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                Panduan Busana
              </p>
              <h3 className="mt-2 font-serif text-[24px] font-normal text-[#EFE9DD]">
                {data.dressCodeTitle?.trim() || "Dress Code"}
              </h3>
              <p className="mx-auto mt-2 max-w-[310px] text-xs leading-relaxed text-[#EFE9DD]/70">
                {data.dressCodeDescription?.trim() ||
                  "Kami menganjurkan busana semi-formal bernuansa lembut sesuai palet warna berikut."}
              </p>

              <div className="mt-6 flex items-start justify-center gap-5">
                {dressCodeColors.map((swatch) => (
                  <div
                    key={swatch.hex + swatch.name}
                    className="flex flex-col items-center gap-2"
                  >
                    <span
                      className="h-10 w-10 rounded-full border border-[#EFE9DD]/35"
                      style={{ backgroundColor: swatch.hex }}
                      aria-label={swatch.name}
                    />
                    <span className="max-w-[68px] text-[10px] uppercase tracking-[0.12em] text-[#EFE9DD]/70">
                      {swatch.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: PHOTO GALLERY [Light #EFE9DD]
            Archetype: Magazine Editorial Grid (Foto 5, 6, 7, 8, 9)
        =================================================================== */}
        <section
          id="fs-gallery"
          className="relative overflow-hidden bg-[#EFE9DD] px-7 py-20 text-[#1A1D21]"
        >
          <SectionAtmosphere />

          <div className="relative z-10">
            <div className="fs-reveal-text text-center">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                Galeri Potret
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-normal text-[#1A1D21]">
                Bingkai Kenangan
              </h2>
            </div>

            <img
              src={HARU_MINKA_ASSETS.sectionDivider}
              alt=""
              aria-hidden="true"
              className="fs-reveal-divider mx-auto my-6 h-7 w-48 object-contain opacity-85"
            />

            <div className="mt-6 space-y-2.5">
              {/* Row 1: Foto 5 — Full-width 16:10 editorial landscape */}
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="fs-reveal-media group block w-full overflow-hidden border border-[#1A1D21]/15 bg-[#EFE9DD] p-1 focus:outline-none"
              >
                <img
                  src={photoPool.galleryFive[0]}
                  alt="Galeri Foto 5"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </button>

              {/* Row 2: Foto 6 & Foto 7 — 2-column 3:4 portrait */}
              <div className="grid grid-cols-2 gap-2.5">
                {[1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="fs-reveal-media group block w-full overflow-hidden border border-[#1A1D21]/15 bg-[#EFE9DD] p-1 focus:outline-none"
                  >
                    <img
                      src={photoPool.galleryFive[idx]}
                      alt={`Galeri Foto ${idx + 5}`}
                      className="aspect-[3/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </button>
                ))}
              </div>

              {/* Row 3: Foto 8 (7/12) & Foto 9 (5/12) equal height */}
              <div className="grid grid-cols-12 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(3)}
                  className="fs-reveal-media group col-span-7 block overflow-hidden border border-[#1A1D21]/15 bg-[#EFE9DD] p-1 focus:outline-none"
                >
                  <img
                    src={photoPool.galleryFive[3]}
                    alt="Galeri Foto 8"
                    className="h-[205px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(4)}
                  className="fs-reveal-media group col-span-5 block overflow-hidden border border-[#1A1D21]/15 bg-[#EFE9DD] p-1 focus:outline-none"
                >
                  <img
                    src={photoPool.galleryFive[4]}
                    alt="Galeri Foto 9"
                    className="h-[205px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 7: RSVP & WISHES [Dark #131E29]
        =================================================================== */}
        <section
          id="fs-rsvp"
          className="relative overflow-hidden bg-[#131E29] px-7 py-20 text-[#EFE9DD]"
        >
          <SectionAtmosphere />

          <div className="relative z-10">
            <div className="fs-reveal-text text-center">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                Konfirmasi &amp; Doa
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-normal text-[#EFE9DD]">
                RSVP &amp; Ucapan
              </h2>
              <p className="mx-auto mt-2 max-w-[310px] text-xs leading-relaxed text-[#EFE9DD]/70">
                Kehadiran dan doa restu Anda merupakan karunia terindah bagi
                perjalanan kami.
              </p>
            </div>

            {/* Editorial Underline Form */}
            <form
              onSubmit={handleRsvpSubmit}
              className="fs-reveal-text mt-10 space-y-7"
            >
              <div>
                <label
                  htmlFor="fs-rsvp-name"
                  className="block text-[10px] uppercase tracking-[0.2em] text-[#B8925A]"
                >
                  01 / Nama Lengkap
                </label>
                <input
                  id="fs-rsvp-name"
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Tuliskan nama Anda"
                  className="mt-2 w-full border-b border-[#EFE9DD]/30 bg-transparent pb-2.5 text-sm text-[#EFE9DD] placeholder:text-[#EFE9DD]/35 focus:border-[#B8925A] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-[#B8925A]">
                  02 / Konfirmasi Kehadiran
                </span>
                <div className="mt-3 flex gap-3">
                  {["Hadir", "Berhalangan"].map((opt) => {
                    const active = rsvpAttendance === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRsvpAttendance(opt)}
                        className={`flex-1 border-b pb-2.5 text-left text-xs uppercase tracking-[0.18em] transition-colors ${
                          active
                            ? "border-[#B8925A] text-[#EFE9DD]"
                            : "border-[#EFE9DD]/25 text-[#EFE9DD]/50 hover:text-[#EFE9DD]/80"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {rsvpAttendance !== "Berhalangan" ? (
                <div>
                  <label
                    htmlFor="fs-rsvp-guests"
                    className="block text-[10px] uppercase tracking-[0.2em] text-[#B8925A]"
                  >
                    03 / Jumlah Tamu
                  </label>
                  <select
                    id="fs-rsvp-guests"
                    value={rsvpGuests}
                    onChange={(e) => setRsvpGuests(Number(e.target.value))}
                    className="mt-2 w-full border-b border-[#EFE9DD]/30 bg-[#131E29] pb-2.5 text-sm text-[#EFE9DD] focus:border-[#B8925A] focus:outline-none"
                  >
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num} className="bg-[#131E29]">
                        {num} Tamu
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="fs-rsvp-message"
                  className="block text-[10px] uppercase tracking-[0.2em] text-[#B8925A]"
                >
                  04 / Ucapan &amp; Doa
                </label>
                <textarea
                  id="fs-rsvp-message"
                  rows={3}
                  required
                  value={rsvpMessage}
                  onChange={(e) => setRsvpMessage(e.target.value)}
                  placeholder="Sampaikan doa terbaik untuk kedua mempelai..."
                  className="mt-2 w-full resize-none border-b border-[#EFE9DD]/30 bg-transparent pb-2.5 text-sm leading-relaxed text-[#EFE9DD] placeholder:text-[#EFE9DD]/35 focus:border-[#B8925A] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingRsvp}
                className="w-full border border-[#B8925A] bg-[#131E29]/60 py-3 text-[11px] font-medium uppercase tracking-[0.24em] text-[#EFE9DD] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29] disabled:opacity-50"
              >
                {submittingRsvp ? "MENGIRIM..." : "KIRIM KONFIRMASI"}
              </button>

              {rsvpFeedback ? (
                <p className="text-center text-xs text-[#B8925A]">
                  {rsvpFeedback}
                </p>
              ) : null}
            </form>

            {/* Editorial Guestbook List (hairline-separated, no bubbles/cards) */}
            <div className="fs-reveal-text mt-14">
              <div className="flex items-center justify-between border-b border-[#EFE9DD]/20 pb-3">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                  Buku Tamu
                </span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#EFE9DD]/55">
                  {wishes.length} Ucapan
                </span>
              </div>

              {wishes.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#EFE9DD]/55">
                  Jadilah yang pertama menuliskan doa restu.
                </p>
              ) : (
                <ul className="max-h-[380px] divide-y divide-[#EFE9DD]/15 overflow-y-auto pr-1">
                  {wishes.map((w) => (
                    <li key={w.id} className="py-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-serif text-[18px] text-[#EFE9DD]">
                          {w.name}
                        </p>
                        <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-[#B8925A]">
                          {w.attendance}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[#EFE9DD]/80">
                        {w.message}
                      </p>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-[#EFE9DD]/45">
                        {w.createdAt}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 8: WEDDING GIFT [Light #EFE9DD]
        =================================================================== */}
        {giftAccounts.length > 0 || giftShipping ? (
          <section
            id="fs-gift"
            className="relative overflow-hidden bg-[#EFE9DD] px-7 py-20 text-center text-[#1A1D21]"
          >
            <SectionAtmosphere />

            <div className="relative z-10">
              <img
                src={HARU_MINKA_ASSETS.sectionDivider}
                alt=""
                aria-hidden="true"
                className="fs-reveal-divider mx-auto mb-6 h-7 w-48 object-contain opacity-85"
              />
              <p className="fs-reveal-text text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                Tanda Kasih
              </p>
              <h2 className="fs-reveal-text mt-2 font-serif text-[32px] font-normal text-[#1A1D21]">
                Wedding Gift
              </h2>
              <p className="fs-reveal-text mx-auto mt-3 max-w-[310px] text-xs leading-relaxed text-[#6F7D6B]">
                Doa restu Anda merupakan hadiah terindah. Namun apabila berkenan
                memberikan tanda kasih, dapat disampaikan melalui informasi
                berikut.
              </p>

              {/* Editorial Bank Accounts */}
              {giftAccounts.length > 0 ? (
                <div className="fs-reveal-text mt-10 divide-y divide-[#1A1D21]/15 border-y border-[#1A1D21]/15">
                  {giftAccounts.map((acc, idx) => (
                    <div
                      key={`${acc.bankName}-${acc.accountNumber}-${idx}`}
                      className="py-6"
                    >
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                        {acc.bankName}
                      </p>
                      <p className="mt-2 font-serif text-[26px] tracking-wider text-[#1A1D21]">
                        {acc.accountNumber}
                      </p>
                      <p className="mt-1 text-xs text-[#6F7D6B]">
                        a.n. {acc.accountHolder}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(acc.accountNumber, `Nomor ${acc.bankName}`)
                        }
                        className="mt-4 inline-flex items-center gap-2 border border-[#B8925A] px-5 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#1A1D21] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29]"
                      >
                        <Copy className="h-3 w-3" />
                        SALIN NOMOR
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Shipping Address */}
              {giftShipping ? (
                <div className="fs-reveal-text mt-8">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
                    Kirim Hadiah Fisik
                  </p>
                  <p className="mt-2 font-serif text-lg text-[#1A1D21]">
                    {giftShipping.recipientName}
                  </p>
                  <p className="mx-auto mt-1 max-w-[300px] text-xs leading-relaxed text-[#6F7D6B]">
                    {giftShipping.address}
                  </p>
                  {giftShipping.phone ? (
                    <p className="mt-1 text-[11px] text-[#6F7D6B]">
                      {giftShipping.phone}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(giftShipping.address, "Alamat pengiriman")
                    }
                    className="mt-4 inline-flex items-center gap-2 border border-[#B8925A] px-5 py-2 text-[10px] font-medium uppercase tracking-[0.22em] text-[#1A1D21] transition-colors duration-300 hover:bg-[#B8925A] hover:text-[#131E29]"
                  >
                    <Copy className="h-3 w-3" />
                    SALIN ALAMAT
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* ===================================================================
            SECTION 9: CLOSING [Dark #131E29]
        =================================================================== */}
        <section
          id="fs-closing"
          className="relative overflow-hidden bg-[#131E29] px-7 pb-10 pt-20 text-center text-[#EFE9DD]"
        >
          <SectionAtmosphere />

          {/* Full-width bottom silhouette watermark */}
          <img
            src={HARU_MINKA_ASSETS.closingSilhouette}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] w-full object-cover object-bottom opacity-[0.12]"
          />

          <div className="relative z-10 flex flex-col items-center">
            <img
              src={HARU_MINKA_ASSETS.emblemIcon}
              alt=""
              aria-hidden="true"
              className="fs-reveal-media mb-5 h-12 w-12 object-contain opacity-90"
            />
            <p className="fs-reveal-text text-[10px] uppercase tracking-[0.22em] text-[#B8925A]">
              {closingQuoteSource}
            </p>
            <p className="fs-reveal-text mx-auto mt-4 max-w-[320px] text-[13px] leading-[1.85] text-[#EFE9DD]/85">
              {closingQuote}
            </p>
            <h2 className="fs-reveal-text mt-8 font-serif text-[36px] font-normal text-[#EFE9DD]">
              {coupleTitle}
            </h2>
            <p className="fs-reveal-text mt-2 text-[10px] uppercase tracking-[0.22em] text-[#EFE9DD]/60">
              {eventDateLabel}
            </p>

            <div className="mt-14 w-full">
              <AmertaWatermarkFooter
                coupleTitle={coupleTitle}
                theme={{
                  bg: "transparent",
                  text: HARU_MINKA_PALETTE.light,
                  muted: "rgba(244, 239, 230, 0.62)",
                  accent: HARU_MINKA_PALETTE.gold,
                  border: "rgba(184, 146, 90, 0.28)",
                  isDark: true,
                }}
              />
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          FLOATING AUDIO CONTROL (appears after t = 4.2s unlock)
      ===================================================================== */}
      {isUnlocked && data.audioUrl ? (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicOn ? "Matikan musik latar" : "Putar musik latar"}
          className="fixed bottom-5 right-5 z-[95] flex h-10 w-10 items-center justify-center rounded-full border border-[#B8925A]/50 bg-[#131E29]/85 text-[#EFE9DD] backdrop-blur-sm transition-colors hover:border-[#B8925A] hover:bg-[#B8925A]"
        >
          {musicOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>
      ) : null}

      {/* =====================================================================
          SUBTLE TOAST NOTIFICATION (Copy feedback)
      ===================================================================== */}
      {toastMessage ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#B8925A]/40 bg-[#131E29] px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-[#EFE9DD]"
        >
          <Check className="h-3.5 w-3.5 text-[#B8925A]" />
          <span>{toastMessage}</span>
        </div>
      ) : null}

      {/* =====================================================================
          FULLSCREEN GALLERY LIGHTBOX
      ===================================================================== */}
      {lightboxIndex !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#131E29]/95 p-5"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Tutup galeri"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#EFE9DD]/30 text-[#EFE9DD] transition-colors hover:border-[#B8925A] hover:bg-[#B8925A]"
          >
            <X className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Foto sebelumnya"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex - 1 + photoPool.galleryFive.length) %
                  photoPool.galleryFive.length
              );
            }}
            className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFE9DD]/30 text-[#EFE9DD] transition-colors hover:border-[#B8925A] hover:bg-[#B8925A]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            className="max-h-[82vh] max-w-[90vw] border border-[#B8925A]/25 bg-[#131E29] p-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photoPool.galleryFive[lightboxIndex]}
              alt={`Galeri Foto ${lightboxIndex + 5}`}
              className="max-h-[78vh] max-w-[84vw] object-contain"
            />
          </div>

          <button
            type="button"
            aria-label="Foto selanjutnya"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex + 1) % photoPool.galleryFive.length
              );
            }}
            className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#EFE9DD]/30 text-[#EFE9DD] transition-colors hover:border-[#B8925A] hover:bg-[#B8925A]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-[0.22em] text-[#EFE9DD]/70">
            {lightboxIndex + 1} / {photoPool.galleryFive.length}
          </p>
        </div>
      ) : null}
    </div>
  );
}
