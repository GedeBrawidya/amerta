"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  Calendar,
  Check,
  Copy,
  Gift,
  MapPin,
  Radio,
} from "lucide-react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { InvitationData } from "./AmertaPremium-SvaraEditorial";
import { useSmoothScroll } from "@/components/public/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const EASE_MAG = [0.22, 1, 0.36, 1] as const;

const REVEAL = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.85, ease: EASE_MAG },
};

function HairlineRule() {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, ease: EASE_MAG }}
      className="h-px w-full origin-center bg-[var(--border-hairline)]"
    />
  );
}

export function AtelierOverlapTemplate({
  data,
}: {
  data: InvitationData;
}) {
  const [opened, setOpened] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [rsvpName, setRsvpName] = useState(
    data.guestName !== "Tamu Undangan" ? data.guestName : ""
  );
  const [rsvpGuests, setRsvpGuests] = useState("2");
  const [rsvpStatus, setRsvpStatus] = useState("Hadir");
  const [rsvpWish, setRsvpWish] = useState("");
  const [rsvpDone, setRsvpDone] = useState(false);

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  const rsvpSectionRef = useRef<HTMLElement | null>(null);
  const storySectionRef = useRef<HTMLElement | null>(null);
  const { setLocked } = useSmoothScroll();

  useEffect(() => {
    setLocked(!opened);
    document.documentElement.style.overflow = opened ? "" : "hidden";
    return () => {
      setLocked(false);
      document.documentElement.style.overflow = "";
    };
  }, [opened, setLocked]);

  const rawWa = (data.giftConfirmWaNumber || "").replace(/[^\d]/g, "");
  const normalizedWa = rawWa.startsWith("0")
    ? `62${rawWa.slice(1)}`
    : rawWa || "6281234567890";
  const giftConfirmWaUrl = `https://wa.me/${normalizedWa}?text=${encodeURIComponent(
    `Halo ${data.coupleTitle}, saya ingin mengkonfirmasi pengiriman tanda kasih/kado pernikahan.`
  )}`;

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const items = gsap.utils.toArray<HTMLElement>(".mo-story-item");
      items.forEach((item) => {
        const photo = item.querySelector(".mo-story-photo");
        const num = item.querySelector(".mo-story-num");
        const copy = item.querySelector(".mo-story-copy");

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: item,
            start: "top 80%",
            once: true,
          },
        });

        if (photo) {
          tl.fromTo(
            photo,
            { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, opacity: 0.3 },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              scale: 1,
              opacity: 1,
              duration: 0.95,
              ease: "power3.out",
              clearProps: "clipPath,transform",
            }
          );
        }
        if (num) {
          tl.from(
            num,
            {
              x: -18,
              opacity: 0,
              duration: 0.6,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.65"
          );
        }
        if (copy) {
          tl.from(
            copy,
            {
              y: 20,
              opacity: 0,
              duration: 0.7,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.5"
          );
        }
      });
    },
    { scope: storySectionRef }
  );
  const { scrollYProgress: rsvpProgress } = useScroll({
    target: rsvpSectionRef,
    offset: ["start end", "end start"],
  });
  const rsvpCardY = useTransform(rsvpProgress, [0, 1], [16, -16]);
  const rsvpPhotoY = useTransform(rsvpProgress, [0, 1], [-10, 10]);

  useEffect(() => {
    const target = new Date(data.targetDateIso).getTime();
    const update = () => {
      const diff = Math.max(0, target - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [data.targetDateIso]);

  const handleCopy = async (idx: number, val: string) => {
    await navigator.clipboard.writeText(val).catch(() => {});
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 2000);
  };

  const tokenStyles = {
    "--bg-canvas": "#F4F7FA",
    "--bg-subtle": "#EBF1F6",
    "--bg-dark-band": "#0F4C75",
    "--bg-footer": "#1B262C",
    "--border-hairline": "rgba(27, 38, 44, 0.16)",
    "--text-primary": "#1B262C",
    "--text-muted": "#51616D",
  } as CSSProperties;

  const masonryPhotos = data.galleryPhotos.slice(0, 6);
  const giftCards = [
    {
      bank: "BCA",
      note: "Rekening Mempelai Wanita",
      account: data.bankAccountText,
    },
    {
      bank: "MANDIRI",
      note: "Rekening Mempelai Pria",
      account: "Mandiri · 1370009876543 · a.n. Raka Pratama",
    },
    {
      bank: "QRIS / E-WALLET",
      note: "Transfer Instan",
      account: "0812-3456-7890 · a.n. Nadia & Raka",
    },
  ];

  return (
    <div
      style={tokenStyles}
      className="relative min-h-screen overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Top Editorial Reading Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[var(--bg-dark-band)]"
      />
      {data.backHref ? (
        <div className="fixed top-4 right-4 z-40">
          <Link
            href={data.backHref}
            className="inline-flex h-10 items-center border border-[var(--border-hairline)] bg-white px-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition-colors hover:bg-[var(--text-primary)] hover:text-white"
          >
            {data.backLabel || "Kembali"}
          </Link>
        </div>
      ) : null}

      {/* 1. HERO SECTION (Asymmetric 3-Part Editorial Split) */}
      <section className="mx-auto max-w-[1140px] px-5 pt-24 pb-20 sm:px-8 lg:pt-28 lg:pb-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[38%_52%_10%] lg:gap-6">
          {/* Left Column */}
          <div className="space-y-6 text-left">
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_MAG }}
              className="font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--text-muted)]"
            >
              ATELIER WEDDING EDITION
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08, ease: EASE_MAG }}
              className="font-serif text-5xl font-medium leading-[1.05] tracking-tight sm:text-6xl"
            >
              {data.coupleTitle.split("&")[0]}
              <span className="block italic text-[var(--bg-dark-band)]">
                &amp; {data.coupleTitle.split("&")[1] || "Partner"}
              </span>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.16, ease: EASE_MAG }}
              className="border-l border-[var(--border-hairline)] pl-4"
            >
              <p className="text-xs text-[var(--text-muted)]">
                Kepada Yth. Bapak/Ibu/Saudara/i
              </p>
              <p className="mt-1 font-serif text-xl font-medium">
                {data.guestName}
              </p>
            </motion.div>

            <motion.button
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.24, ease: EASE_MAG }}
              onClick={() => {
                setOpened(true);
                window.setTimeout(() => {
                  document
                    .getElementById("mo-couple")
                    ?.scrollIntoView({ behavior: "smooth" });
                }, 60);
              }}
              className="inline-flex min-h-[46px] items-center border border-[var(--text-primary)] px-7 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-primary)] transition-colors duration-250 hover:bg-[var(--text-primary)] hover:text-white"
            >
              Buka Undangan
            </motion.button>
          </div>

          {/* Center-Right: Single-Corner Arch Hero Photo */}
          <motion.div
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.0, ease: EASE_MAG }}
            className="relative"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-tl-[160px] border border-[var(--border-hairline)] lg:rounded-tl-[200px]">
              <Image
                src={data.coverPhoto}
                alt={data.coupleTitle}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 52vw"
                className="object-cover"
              />
            </div>
            <div className="mt-3 flex items-center gap-3 text-[var(--text-muted)]">
              <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em]">
                {data.eventLocationLabel}
              </span>
            </div>
          </motion.div>

          {/* Far-Right: Vertical Display Date */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: EASE_MAG }}
            className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0 lg:text-right"
          >
            <div className="flex gap-3 font-serif text-4xl font-medium tracking-tight text-[var(--bg-dark-band)] lg:flex-col lg:gap-0 lg:text-5xl">
              <span>20</span>
              <span>12</span>
              <span>26</span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)] lg:mt-6 lg:[writing-mode:vertical-rl]">
              SAVE THE DATE
            </span>
          </motion.div>
        </div>
      </section>

      {/* 2. BRIDE & GROOM (5-Part Horizontal Editorial Row) */}
      <section
        id="mo-couple"
        className="border-t border-[var(--border-hairline)] py-24"
      >
        <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
          <div className="grid grid-cols-1 items-center gap-8 text-center lg:grid-cols-[1fr_200px_64px_200px_1fr] lg:gap-6">
            {/* 1. Groom Info */}
            <motion.div {...REVEAL} className="lg:text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                MEMPELAI PRIA
              </p>
              <h2 className="mt-2 font-serif text-2xl font-medium">
                {data.groomName}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {data.groomParents}
              </p>
              <div className="mt-4 flex justify-center gap-1.5 lg:justify-end">
                {["IG", "FB", "X", "YT", "WA"].map((s) => (
                  <span
                    key={s}
                    className="flex h-7 w-7 items-center justify-center border border-[var(--border-hairline)] font-mono text-[9px]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* 2. Groom Arch Photo */}
            <motion.div
              {...REVEAL}
              className="mx-auto h-64 w-48 overflow-hidden rounded-t-full border border-[var(--border-hairline)]"
            >
              <div className="relative h-full w-full">
                <Image
                  src={data.groomPhoto}
                  alt={data.groomName}
                  fill
                  sizes="192px"
                  className="object-cover"
                />
              </div>
            </motion.div>

            {/* 3. Giant & */}
            <div className="font-serif text-5xl italic text-[var(--bg-dark-band)]">
              &amp;
            </div>

            {/* 4. Bride Arch Photo */}
            <motion.div
              {...REVEAL}
              className="mx-auto h-64 w-48 overflow-hidden rounded-t-full border border-[var(--border-hairline)]"
            >
              <div className="relative h-full w-full">
                <Image
                  src={data.bridePhoto}
                  alt={data.brideName}
                  fill
                  sizes="192px"
                  className="object-cover"
                />
              </div>
            </motion.div>

            {/* 5. Bride Info */}
            <motion.div {...REVEAL} className="lg:text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                MEMPELAI WANITA
              </p>
              <h2 className="mt-2 font-serif text-2xl font-medium">
                {data.brideName}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {data.brideParents}
              </p>
              <div className="mt-4 flex justify-center gap-1.5 lg:justify-start">
                {["IG", "FB", "X", "YT", "WA"].map((s) => (
                  <span
                    key={s}
                    className="flex h-7 w-7 items-center justify-center border border-[var(--border-hairline)] font-mono text-[9px]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. WEDDING DAY & SCHEDULE (Minimalist 3-Col Metadata + Hairline Draw) */}
      <section className="py-20">
        <div className="mx-auto max-w-[860px] px-5 text-center sm:px-8">
          <Calendar className="mx-auto h-5 w-5 text-[var(--bg-dark-band)]" />
          <h2 className="mt-3 font-serif text-4xl font-medium">Wedding Day</h2>

          {/* 4-Column Borderless Countdown */}
          <div className="mt-10 grid grid-cols-4 gap-3 tabular-nums">
            {[
              { label: "Days", val: countdown.days },
              { label: "Hours", val: countdown.hours },
              { label: "Minutes", val: countdown.minutes },
              { label: "Seconds", val: countdown.seconds },
            ].map((c) => (
              <div key={c.label} className="py-3">
                <span className="block font-serif text-3xl font-medium sm:text-4xl">
                  {String(c.val).padStart(2, "0")}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  {c.label}
                </span>
              </div>
            ))}
          </div>

          <div className="my-12">
            <HairlineRule />
          </div>

          {[
            { title: data.akadTitle, info: data.akadInfo },
            { title: data.resepsiTitle, info: data.resepsiInfo },
          ].map((ev, idx) => (
            <div key={ev.title}>
              <motion.div {...REVEAL} className="py-6">
                <h3 className="font-serif text-2xl font-medium">{ev.title}</h3>
                <div className="mt-6 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
                  <div className="border-b border-[var(--border-hairline)] pb-3 md:border-b-0 md:border-r md:pb-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Tanggal
                    </p>
                    <p className="mt-1 font-medium">{data.eventDateLabel}</p>
                  </div>
                  <div className="border-b border-[var(--border-hairline)] pb-3 md:border-b-0 md:border-r md:pb-0">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Lokasi
                    </p>
                    <p className="mt-1 font-medium">{ev.info}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      Waktu
                    </p>
                    <p className="mt-1 font-medium">
                      {idx === 0 ? "08.00 – 10.00 WIB" : "11.00 – 14.00 WIB"}
                    </p>
                  </div>
                </div>
                <div className="mt-6 flex justify-center gap-3">
                  <a
                    href={data.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--text-primary)] px-5 font-mono text-[10px] uppercase tracking-wider hover:bg-[var(--text-primary)] hover:text-white"
                  >
                    <MapPin className="h-3 w-3" />
                    <span>Google Maps</span>
                  </a>
                  <a
                    href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                      ev.title
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 border border-[var(--text-primary)] px-5 font-mono text-[10px] uppercase tracking-wider hover:bg-[var(--text-primary)] hover:text-white"
                  >
                    <span>Simpan Tanggal</span>
                  </a>
                </div>
              </motion.div>
              <div className="my-8">
                <HairlineRule />
              </div>
            </div>
          ))}

          {/* Live Streaming Block */}
          <motion.div {...REVEAL} className="pt-4">
            <Radio className="mx-auto h-4 w-4 text-[var(--bg-dark-band)]" />
            <h3 className="mt-2 font-serif text-2xl font-medium">
              Live Streaming
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {data.liveStreamSchedule}
            </p>
            <a
              href={data.liveStreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[40px] items-center border border-[var(--text-primary)] px-6 font-mono text-[10px] uppercase tracking-wider hover:bg-[var(--text-primary)] hover:text-white"
            >
              Tonton Siaran Langsung
            </a>
          </motion.div>
        </div>
      </section>

      {/* 4. OVERLAPPING VIDEO + DARK CONTRAST GALLERY */}
      <section className="relative mt-12">
        {/* Video Bridge #1 (top 20% in light canvas, bottom 80% overlapping dark band) */}
        <motion.div
          {...REVEAL}
          className="relative z-20 mx-auto max-w-[880px] px-5 sm:px-8"
        >
          <div className="aspect-video w-full overflow-hidden border border-[var(--border-hairline)] bg-midnight shadow-xl">
            <video
              src={data.videoUrl}
              controls
              playsInline
              poster={data.coverPhoto}
              className="h-full w-full object-cover"
            />
          </div>
        </motion.div>

        {/* Dark Gallery Band */}
        <div className="-mt-40 bg-[var(--bg-dark-band)] pt-52 pb-36 text-white sm:-mt-56 sm:pt-72">
          <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
            <div className="text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-ice/80">
                EDITORIAL GALLERY
              </p>
              <h2 className="mt-2 font-serif text-4xl font-medium">
                Our Moments
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
              {masonryPhotos.map((src, idx) => (
                <motion.div
                  key={`${src}-${idx}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.75,
                    delay: idx * 0.08,
                    ease: EASE_MAG,
                  }}
                  className={`relative overflow-hidden border border-white/15 ${
                    idx % 2 === 0 ? "aspect-[3/4]" : "aspect-[4/5]"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`Moment ${idx + 1}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* 5. FLOATING BRIDGE QUOTE CARD (50/50 Overlap) */}
        <motion.div
          {...REVEAL}
          className="relative z-20 mx-auto -mt-20 max-w-[640px] px-5"
        >
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-8 py-10 text-center shadow-lg">
            <p className="font-serif text-lg italic leading-relaxed">
              &ldquo;{data.closingQuote}&rdquo;
            </p>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              {data.closingQuoteSource}
            </p>
          </div>
        </motion.div>
      </section>

      {/* 6. OUR LOVE STORY (Editorial Lookbook Spread with Vertical Curtain GSAP) */}
      <section ref={storySectionRef} className="py-24">
        <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
          <motion.div {...REVEAL} className="text-center">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--text-muted)]">
              CHAPTERS
            </p>
            <h2 className="mt-2 font-serif text-4xl font-medium">
              Our Love Story
            </h2>
          </motion.div>

          <div className="mt-14 space-y-14 md:space-y-20">
            {data.loveStories.slice(0, 3).map((story, idx) => {
              const reversed = idx === 1;
              const chapterNum = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={`${story.year}-${idx}`}
                  className="mo-story-item grid grid-cols-1 items-center gap-0 border border-[var(--border-hairline)] bg-[var(--bg-subtle)] md:grid-cols-12 md:border-0 md:bg-transparent md:gap-10"
                >
                  {/* Photo Column */}
                  <div
                    className={`mo-story-photo relative aspect-[4/3] w-full overflow-hidden md:col-span-6 md:aspect-[4/5] md:border md:border-[var(--border-hairline)] ${
                      reversed ? "md:order-2" : "md:order-1"
                    }`}
                  >
                    <Image
                      src={data.galleryPhotos[idx] ?? data.coverPhoto}
                      alt={story.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>

                  {/* Editorial Copy Column */}
                  <div
                    className={`bg-[var(--bg-subtle)] p-7 text-left md:col-span-6 md:border md:border-[var(--border-hairline)] md:p-10 ${
                      reversed ? "md:order-1" : "md:order-2"
                    }`}
                  >
                    <div className="mo-story-num flex items-baseline justify-between border-b border-[var(--border-hairline)] pb-4">
                      <span className="font-serif text-4xl italic text-[var(--bg-dark-band)]/75 md:text-5xl">
                        {chapterNum}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                        {story.year}
                      </span>
                    </div>

                    <div className="mo-story-copy pt-5">
                      <h3 className="font-serif text-2xl font-medium sm:text-3xl">
                        {story.title}
                      </h3>
                      <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                        {story.body}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. ASYMMETRIC OVERLAPPING RSVP MODULE */}
      <section ref={rsvpSectionRef} className="py-20">
        <div className="relative mx-auto max-w-[1040px] px-5 sm:px-8">
          <div className="relative flex flex-col lg:block">
            {/* Layer Belakang Kiri (z-10) */}
            <motion.div
              style={{ y: rsvpPhotoY }}
              className="relative z-10 aspect-[4/5] w-full overflow-hidden rounded-2xl lg:w-[38%]"
            >
              <Image
                src={data.coverPhoto}
                alt="RSVP Editorial"
                fill
                sizes="(max-width: 1024px) 100vw, 38vw"
                className="object-cover"
              />
            </motion.div>

            {/* Layer Depan Overlapping (z-20) */}
            <motion.form
              style={{ y: rsvpCardY }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!rsvpName.trim()) return;
                setRsvpDone(true);
                setRsvpWish("");
              }}
              className="relative z-20 -mt-12 w-full rounded-tl-[24px] rounded-tr-[48px] bg-midnight/88 p-7 text-white shadow-2xl backdrop-blur-md lg:ml-auto lg:-mt-[420px] lg:w-[74%] sm:p-10"
            >
              <h2 className="font-serif text-4xl font-medium">RSVP</h2>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Nama Tamu"
                  className="min-h-[44px] border border-white/25 bg-white/10 px-3 text-sm text-white placeholder:text-ice/60 focus:border-ice focus:outline-none"
                />
                <select
                  value={rsvpGuests}
                  onChange={(e) => setRsvpGuests(e.target.value)}
                  className="min-h-[44px] border border-white/25 bg-midnight px-3 text-sm text-white focus:border-ice focus:outline-none"
                >
                  <option value="1">1 Tamu</option>
                  <option value="2">2 Tamu</option>
                  <option value="3">3+ Tamu</option>
                </select>
                <select
                  value={rsvpStatus}
                  onChange={(e) => setRsvpStatus(e.target.value)}
                  className="min-h-[44px] border border-white/25 bg-midnight px-3 text-sm text-white focus:border-ice focus:outline-none"
                >
                  <option value="Hadir">Hadir</option>
                  <option value="Ragu">Ragu-ragu</option>
                  <option value="Tidak">Berhalangan</option>
                </select>
              </div>

              <textarea
                rows={3}
                value={rsvpWish}
                onChange={(e) => setRsvpWish(e.target.value)}
                placeholder="Ucapan & doa terbaik..."
                className="mt-3 w-full border border-white/25 bg-white/10 p-3.5 text-sm text-white placeholder:text-ice/60 focus:border-ice focus:outline-none"
              />

              <button
                type="submit"
                className="mt-4 inline-flex min-h-[44px] items-center bg-white px-7 font-mono text-xs font-semibold uppercase tracking-wider text-midnight hover:bg-ice"
              >
                {rsvpDone ? "Terkirim ✓" : "Kirim RSVP"}
              </button>
            </motion.form>
          </div>
        </div>
      </section>

      {/* 8. SEND YOUR GIFT & FLUSH CUTOUT */}
      <section className="pt-20 pb-0">
        <div className="mx-auto max-w-[960px] px-5 text-center sm:px-8">
          <Gift className="mx-auto h-5 w-5 -rotate-12 text-[var(--bg-dark-band)]" />
          <div className="mx-auto my-3 h-6 w-px bg-[var(--border-hairline)]" />
          <h2 className="font-serif text-4xl font-medium">Send Your Gift</h2>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {giftCards.map((card, idx) => (
              <div
                key={card.bank}
                className="flex flex-col justify-between border-b border-[var(--border-hairline)] bg-white p-6 shadow-xs"
              >
                <div>
                  <p className="font-mono text-xs font-semibold tracking-wider text-[var(--bg-dark-band)]">
                    {card.bank}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {card.note}
                  </p>
                  <p className="mt-3 font-mono text-xs font-medium">
                    {card.account}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(idx, card.account)}
                  className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 border border-[var(--text-primary)] font-mono text-[10px] uppercase tracking-wider hover:bg-[var(--text-primary)] hover:text-white"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-10">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              SHIPPING ADDRESS
            </p>
            <p className="mt-1.5 text-xs text-[var(--text-primary)]">
              Jl. Senopati Raya No. 18, Kebayoran Baru, Jakarta Selatan
            </p>
            <a
              href={giftConfirmWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 border border-[var(--text-primary)] bg-[var(--text-primary)] px-6 font-mono text-[10px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-transparent hover:text-[var(--text-primary)]"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Konfirmasi Gift (WA)</span>
            </a>
          </div>

          {/* Flush bottom gift illustration */}
          <div className="mt-8 flex justify-center">
            <div className="border-x border-t border-[var(--border-hairline)] bg-white px-5 pt-4 pb-3 text-[var(--bg-dark-band)]">
              <Gift className="h-8 w-8 stroke-[1.25]" />
            </div>
          </div>
        </div>
        <HairlineRule />
      </section>

      {/* 9. CLOSING MONOGRAM, VENDOR STRIP & BLACK FOOTER */}
      <section className="bg-[var(--bg-subtle)] px-5 py-20 text-center">
        <p className="text-xs text-[var(--text-muted)]">
          Terima kasih atas kehadiran dan doa restu Anda.
        </p>
        <div className="mt-6 font-serif text-6xl tracking-widest text-[var(--bg-dark-band)]">
          {data.monogram}
        </div>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.26em] text-[var(--text-muted)]">
          {data.coupleTitle}
        </p>
      </section>

      <section className="bg-[var(--bg-canvas)] px-5 py-12 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
          Vendor
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-6 font-serif text-sm text-[var(--text-muted)]">
          <span>Amerta Digital Atelier</span>
          <span>·</span>
          <span>Senopati Florist</span>
          <span>·</span>
          <span>Niskala Studio</span>
        </div>
      </section>

      <footer className="bg-[var(--bg-footer)] px-5 py-4 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-white/70">
        © 2026 Amerta Digital Wedding Atelier
      </footer>
    </div>
  );
}
