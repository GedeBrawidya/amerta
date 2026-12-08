"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUp,
  CalendarHeart,
  Check,
  Copy,
  ExternalLink,
  Footprints,
  Gift,
  Heart,
  MapPin,
  Music,
  Pause,
  Radio,
} from "lucide-react";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { InvitationData } from "./AmertaPremium-SvaraEditorial";
import { useSmoothScroll } from "@/components/public/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const EASE_CLASSIC = [0.22, 1, 0.36, 1] as const;

const FADE_UP = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.8, ease: EASE_CLASSIC },
};

export function KratonArchTemplate({ data }: { data: InvitationData }) {
  const [opened, setOpened] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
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
  const heroBgY = useTransform(scrollYProgress, [0, 0.25], ["0%", "14%"]);
  const heroBgScale = useTransform(scrollYProgress, [0, 0.25], [1, 1.08]);

  const quoteBannerRef = useRef<HTMLElement | null>(null);
  const rsvpBannerRef = useRef<HTMLElement | null>(null);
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

      const spine = storySectionRef.current?.querySelector(".gc-story-spine");
      if (spine) {
        gsap.from(spine, {
          scaleY: 0,
          transformOrigin: "top center",
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: storySectionRef.current,
            start: "top 75%",
            once: true,
          },
        });
      }

      const rows = gsap.utils.toArray<HTMLElement>(".gc-story-row");
      rows.forEach((row) => {
        const photo = row.querySelector(".gc-story-photo");
        const card = row.querySelector(".gc-story-card");
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: row,
            start: "top 82%",
            once: true,
          },
        });

        if (photo) {
          tl.fromTo(
            photo,
            { clipPath: "inset(0% 100% 0% 0%)", scale: 1.08, opacity: 0.2 },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              scale: 1,
              opacity: 1,
              duration: 0.85,
              ease: "power3.out",
              clearProps: "clipPath,transform",
            }
          );
        }
        if (card) {
          tl.from(
            card,
            {
              y: 22,
              opacity: 0,
              duration: 0.7,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.45"
          );
        }
      });
    },
    { scope: storySectionRef }
  );

  const { scrollYProgress: quoteProgress } = useScroll({
    target: quoteBannerRef,
    offset: ["start end", "end start"],
  });
  const quoteParallaxY = useTransform(quoteProgress, [0, 1], ["-10%", "10%"]);

  const { scrollYProgress: rsvpProgress } = useScroll({
    target: rsvpBannerRef,
    offset: ["start end", "end start"],
  });
  const rsvpParallaxY = useTransform(rsvpProgress, [0, 1], ["-10%", "10%"]);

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

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCopyAccount = async (idx: number, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpDone(true);
    setRsvpWish("");
  };

  const tokenStyles = {
    "--bg-light": "#FFFFFF",
    "--bg-dark": "#1B262C",
    "--surface-tint": "#F4F7FA",
    "--accent": "#0F4C75",
    "--text-dark": "#1B262C",
    "--text-light": "#F4F7FA",
  } as CSSProperties;

  const masonryPhotos = data.galleryPhotos.slice(0, 8);
  const giftCards = [
    {
      bank: "BANK BCA",
      instruction: "Transfer ke rekening mempelai wanita",
      account: data.bankAccountText,
    },
    {
      bank: "BANK MANDIRI",
      instruction: "Transfer ke rekening mempelai pria",
      account: "Mandiri · 1370009876543 · a.n. Raka Pratama",
    },
    {
      bank: "QRIS / E-WALLET",
      instruction: "Dompet digital & konfirmasi instan",
      account: "0812-3456-7890 · a.n. Nadia & Raka",
    },
  ];

  return (
    <div
      style={tokenStyles}
      className="relative min-h-screen overflow-x-hidden bg-[var(--bg-light)] text-[var(--text-dark)]"
    >
      {/* Top Reading Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-[var(--accent)]"
      />
      {/* Floating Utility Button (z-40) */}
      <div className="fixed right-5 bottom-5 z-40 flex items-center gap-2">
        {data.backHref ? (
          <Link
            href={data.backHref}
            className="flex h-10 items-center rounded-[4px] border border-ice/30 bg-[var(--bg-dark)]/90 px-3 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-md"
          >
            {data.backLabel || "Kembali"}
          </Link>
        ) : null}
        <button
          type="button"
          onClick={() => setMusicPlaying((p) => !p)}
          aria-label={musicPlaying ? "Pause music" : "Play music"}
          className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-ice/30 bg-[var(--bg-dark)]/90 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-[1.04]"
        >
          {musicPlaying ? (
            <Pause className="h-4 w-4 text-ice" />
          ) : (
            <Music className="h-4 w-4 text-ice" />
          )}
        </button>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-ice/30 bg-[var(--bg-dark)]/90 text-white shadow-lg backdrop-blur-md transition-transform hover:scale-[1.04]"
        >
          <ArrowUp className="h-4 w-4 text-ice" />
        </button>
      </div>

      {/* 1. HERO SECTION (Full-Bleed + Smooth Rounded Bottom + Translucent Card max-w-440px) */}
      <section className="relative flex h-[100dvh] min-h-[640px] w-full items-center justify-center overflow-hidden rounded-b-[48px] bg-[var(--bg-dark)] px-5 text-white sm:rounded-b-[88px]">
        <motion.div
          style={{ y: heroBgY, scale: heroBgScale }}
          className="pointer-events-none absolute inset-0"
        >
          <Image
            src={data.coverPhoto}
            alt={data.coupleTitle}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-70"
          />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-midnight/45" />

        {/* Centered Translucent Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE_CLASSIC }}
          className="relative z-20 w-full max-w-[440px] rounded-2xl border border-white/25 bg-midnight/65 p-6 text-center shadow-2xl backdrop-blur-md sm:p-8"
        >
          <Heart className="mx-auto h-5 w-5 text-ice" aria-hidden="true" />
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.24em] text-ice/85">
            THE WEDDING CELEBRATION
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">
            {data.coupleTitle}
          </h1>

          {/* 4 Mini Countdown Cards */}
          <div className="mt-6 grid grid-cols-4 gap-2 tabular-nums">
            {[
              { label: "Hari", val: countdown.days },
              { label: "Jam", val: countdown.hours },
              { label: "Menit", val: countdown.minutes },
              { label: "Detik", val: countdown.seconds },
            ].map((c) => (
              <div
                key={c.label}
                className="py-1"
              >
                <span className="block font-serif text-2xl font-medium text-white">
                  {String(c.val).padStart(2, "0")}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-ice/80">
                  {c.label}
                </span>
              </div>
            ))}
          </div>

          {/* Sub-box Guest Greeting + Rounded CTA */}
          <div className="mt-6 rounded-xl border border-white/20 bg-white/10 p-4">
            <p className="text-xs text-ice/80">Kepada Yth. Bapak/Ibu/Saudara/i</p>
            <p className="mt-1 font-serif text-lg font-medium text-white">
              {data.guestName}
            </p>
            <button
              type="button"
              onClick={() => {
                setOpened(true);
                window.setTimeout(() => scrollToSection("gc-couple"), 60);
              }}
              className="mt-3 inline-flex min-h-[40px] items-center justify-center rounded-full bg-white px-6 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-midnight transition-transform hover:scale-[1.02]"
            >
              Buka Undangan
            </button>
          </div>
        </motion.div>
      </section>

      {/* 2. GROOM & BRIDE (Symmetric 2-Column Circular Portraits) */}
      <section id="gc-couple" className="bg-[var(--bg-light)] py-20">
        <div className="mx-auto max-w-[980px] px-5 sm:px-8">
          <motion.div {...FADE_UP} className="text-center">
            <img
              src="/images/kraton-gunungan.svg"
              alt=""
              aria-hidden="true"
              className="mx-auto mb-3 h-14 w-auto opacity-85"
            />
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
              MEMPELAI BERBAHAGIA
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
              Groom &amp; Bride
            </h2>
            <img
              src="/images/kraton-divider.svg"
              alt=""
              aria-hidden="true"
              className="mx-auto mt-4 h-5 w-52 opacity-80"
            />
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
            {[
              {
                name: data.groomName,
                parents: data.groomParents,
                photo: data.groomPhoto,
              },
              {
                name: data.brideName,
                parents: data.brideParents,
                photo: data.bridePhoto,
              },
            ].map((person) => (
              <motion.div
                key={person.name}
                {...FADE_UP}
                className="flex flex-col items-center text-center"
              >
                <div className="relative h-44 w-44 overflow-hidden rounded-full border-4 border-[var(--surface-tint)] shadow-md">
                  <Image
                    src={person.photo}
                    alt={person.name}
                    fill
                    sizes="176px"
                    className="object-cover"
                  />
                </div>
                <h3 className="mt-5 font-serif text-2xl font-medium">
                  {person.name}
                </h3>
                <p className="mt-1.5 max-w-xs text-xs text-ink-muted">
                  {person.parents}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  {["IG", "FB", "X"].map((soc) => (
                    <span
                      key={soc}
                      className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-hairline bg-[var(--surface-tint)] font-mono text-[10px] font-semibold text-[var(--accent)]"
                    >
                      {soc}
                    </span>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. WEDDING DAY (Giant Arch Container) */}
      <section className="px-5 py-12 sm:px-8">
        <motion.div
          {...FADE_UP}
          style={{
            backgroundImage: "url('/images/kraton-kawung.svg')",
            backgroundSize: "48px 48px",
          }}
          className="relative mx-auto max-w-[800px] overflow-hidden rounded-t-[180px] bg-[var(--accent)] px-6 pt-20 pb-16 text-center text-white shadow-xl sm:rounded-t-[999px] sm:px-12 sm:pt-28"
        >
          <CalendarHeart className="mx-auto h-7 w-7 text-ice" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-4xl font-medium text-white">
            Wedding Day
          </h2>

          {/* 4 Outlined Countdown Boxes */}
          <div className="mx-auto mt-8 grid max-w-md grid-cols-4 gap-2.5 tabular-nums">
            {[
              { label: "Hari", val: countdown.days },
              { label: "Jam", val: countdown.hours },
              { label: "Menit", val: countdown.minutes },
              { label: "Detik", val: countdown.seconds },
            ].map((c) => (
              <div
                key={c.label}
                className="py-2"
              >
                <span className="block font-serif text-3xl font-medium">
                  {String(c.val).padStart(2, "0")}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-ice/85">
                  {c.label}
                </span>
              </div>
            ))}
          </div>

          {/* 2-Column Schedule inside Giant Arch */}
          <div className="mt-12 grid grid-cols-1 gap-8 border-y border-ice/20 py-10 md:grid-cols-2">
            {[
              { title: data.akadTitle, info: data.akadInfo },
              { title: data.resepsiTitle, info: data.resepsiInfo },
            ].map((ev) => (
              <div key={ev.title} className="space-y-3">
                <h3 className="font-serif text-2xl font-medium text-white">
                  {ev.title}
                </h3>
                <p className="text-xs leading-relaxed text-ice/85">{ev.info}</p>
                <div className="flex justify-center gap-2 pt-2">
                  <a
                    href={data.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-ice/45 px-4 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white hover:text-midnight"
                  >
                    <MapPin className="h-3 w-3" />
                    <span>Maps</span>
                  </a>
                  <a
                    href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                      ev.title
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-ice/45 px-4 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white hover:text-midnight"
                  >
                    <span>Kalender</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Live Streaming inside same Giant Arch */}
          <div className="mt-10 space-y-3">
            <Radio className="mx-auto h-5 w-5 text-ice" aria-hidden="true" />
            <h3 className="font-serif text-2xl font-medium text-white">
              Live Streaming
            </h3>
            <p className="text-xs text-ice/85">{data.liveStreamSchedule}</p>
            <a
              href={data.liveStreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-ice/50 px-6 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white hover:text-midnight"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Gabung Live</span>
            </a>
          </div>
        </motion.div>
      </section>

      {/* 4. OUR MOMENTS (Video + 4-Col Masonry + Callout Bar) */}
      <section className="py-20">
        <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
          <motion.div {...FADE_UP} className="text-center">
            <Heart className="mx-auto h-5 w-5 text-[var(--accent)]" />
            <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
              Our Moments
            </h2>
          </motion.div>

          <motion.div
            {...FADE_UP}
            className="mx-auto mt-8 aspect-video w-full overflow-hidden rounded-xl bg-midnight"
          >
            <video
              src={data.videoUrl}
              controls
              playsInline
              poster={data.coverPhoto}
              className="h-full w-full object-cover"
            />
          </motion.div>

          {/* 4-Column Masonry Photo Grid */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 md:grid-cols-4">
            {masonryPhotos.map((src, idx) => (
              <motion.div
                key={`${src}-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.65,
                  delay: (idx % 4) * 0.08,
                  ease: EASE_CLASSIC,
                }}
                className={`relative overflow-hidden rounded-lg border border-hairline ${
                  idx % 3 === 0 ? "aspect-[3/4]" : "aspect-[4/3]"
                }`}
              >
                <Image
                  src={src}
                  alt={`Momen ${idx + 1}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
                />
              </motion.div>
            ))}
          </div>

          {/* Solid Callout Bar */}
          <motion.div
            {...FADE_UP}
            className="mt-6 flex flex-col items-center justify-between gap-4 rounded-xl bg-[var(--accent)] px-6 py-6 text-center text-white sm:flex-row sm:text-left"
          >
            <div>
              <p className="font-serif text-xl font-medium">
                Ingin melihat lebih banyak momen kami?
              </p>
              <p className="text-xs text-ice/85">
                Simpan tanggal bahagia kami dan kirimkan doa terbaik Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection("gc-rsvp")}
              className="inline-flex min-h-[42px] shrink-0 items-center rounded-full border border-ice/50 px-6 font-mono text-[10px] uppercase tracking-wider text-white hover:bg-white hover:text-midnight"
            >
              Isi Buku Tamu
            </button>
          </motion.div>
        </div>
      </section>

      {/* 5. FULL-BLEED QUOTE BANNER (Parallax Window) */}
      <section
        ref={quoteBannerRef}
        className="relative flex min-h-[300px] w-full items-center justify-center overflow-hidden bg-[var(--bg-dark)] px-5 py-16"
      >
        <motion.div
          style={{ y: quoteParallaxY }}
          className="pointer-events-none absolute -inset-y-12 inset-x-0"
        >
          <Image
            src={data.dressCodePhoto}
            alt="Quote backdrop"
            fill
            sizes="100vw"
            className="object-cover opacity-40"
          />
        </motion.div>

        <motion.div
          {...FADE_UP}
          className="relative z-10 w-full max-w-[540px] bg-[var(--accent)] px-6 py-8 text-center text-white shadow-xl"
        >
          <p className="font-mono text-xs uppercase leading-relaxed tracking-[0.12em]">
            {data.closingQuote}
          </p>
          <p className="mt-3 font-serif text-sm italic text-ice">
            — {data.closingQuoteSource}
          </p>
        </motion.div>
      </section>

      {/* 6. OUR LOVE STORY (Mobile Left-Rail Timeline + Desktop Center-Spine Zig-Zag with GSAP) */}
      <section ref={storySectionRef} className="py-20">
        <div className="mx-auto max-w-[960px] px-5 sm:px-8">
          <motion.div {...FADE_UP} className="text-center">
            <Heart className="mx-auto h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
              Our Love Story
            </h2>
            <img
              src="/images/kraton-divider.svg"
              alt=""
              aria-hidden="true"
              className="mx-auto mt-3 h-5 w-48 opacity-75"
            />
          </motion.div>

          <div className="relative mt-12">
            {/* Desktop Center Dashed Journey Trail */}
            <div
              aria-hidden="true"
              className="gc-story-spine pointer-events-none absolute top-8 bottom-8 left-1/2 hidden -translate-x-1/2 border-l-2 border-dashed border-[var(--accent)]/45 md:block"
            />

            <div className="space-y-10 border-l-2 border-dashed border-[var(--accent)]/45 pl-5 md:space-y-14 md:border-l-0 md:pl-0">
              {data.loveStories.slice(0, 4).map((story, idx) => {
                const photoFirstDesktop = idx % 2 === 1;
                const chapterNum = String(idx + 1).padStart(2, "0");

                const textBlock = (
                  <div className="gc-story-card flex flex-col justify-center rounded-xl border border-hairline bg-[var(--surface-tint)] p-6 text-left sm:p-7">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tracking-widest text-[var(--accent)]">
                        {story.year}
                      </span>
                      <span className="font-serif text-sm italic text-[var(--accent)]/70">
                        Bab {chapterNum}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-2xl font-medium">
                      {story.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                      {story.body}
                    </p>
                  </div>
                );

                const photoBlock = (
                  <div className="gc-story-photo relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-hairline">
                    <Image
                      src={data.galleryPhotos[8 + idx] ?? data.galleryPhotos[idx] ?? data.coverPhoto}
                      alt={story.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 45vw"
                      className="object-cover"
                    />
                  </div>
                );

                return (
                  <div
                    key={`${story.year}-${idx}`}
                    className="gc-story-row relative grid grid-cols-1 items-center gap-5 md:grid-cols-2 md:gap-12"
                  >
                    {/* Mobile Rail Dot */}
                    <span
                      aria-hidden="true"
                      className="absolute top-5 -left-[25px] flex h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-4 ring-white md:hidden"
                    />
                    {/* Desktop Center Spine Node with Footsteps Trail */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1/2 left-1/2 z-10 hidden h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent)]/45 bg-white text-[var(--accent)] shadow-xs md:flex"
                    >
                      <Footprints className="h-4 w-4" />
                    </span>

                    {/* Mobile always stacks Photo -> Text cleanly; Desktop alternates */}
                    <div className={photoFirstDesktop ? "md:order-1" : "md:order-2"}>
                      {photoBlock}
                    </div>
                    <div className={photoFirstDesktop ? "md:order-2" : "md:order-1"}>
                      {textBlock}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FULL-BLEED RSVP (Parallax Window + 35%/65% Asymmetric Split) */}
      <section
        id="gc-rsvp"
        ref={rsvpBannerRef}
        className="relative w-full overflow-hidden bg-[var(--bg-dark)] px-5 py-20 text-white sm:px-8"
      >
        <motion.div
          style={{ y: rsvpParallaxY }}
          className="pointer-events-none absolute -inset-y-12 inset-x-0"
        >
          <Image
            src={data.galleryPhotos[12] ?? data.coverPhoto}
            alt="RSVP Backdrop"
            fill
            sizes="100vw"
            className="object-cover opacity-35"
          />
        </motion.div>

        <div className="relative z-10 mx-auto grid max-w-[960px] grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <h2 className="font-serif text-4xl font-medium sm:text-5xl">
              RSVP
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-ice/85 sm:text-sm">
              Mohon konfirmasi kehadiran Anda agar kami dapat menyambut dengan persiapan terbaik.
            </p>
          </div>

          <form
            onSubmit={handleRsvpSubmit}
            className="space-y-4 rounded-2xl border border-white/20 bg-midnight/75 p-6 backdrop-blur-md md:col-span-8 sm:p-8"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Nama Tamu"
                className="min-h-[44px] w-full rounded-lg border border-white/25 bg-white/10 px-3.5 text-sm text-white placeholder:text-ice/60 focus:border-ice focus:outline-none"
              />
              <select
                value={rsvpGuests}
                onChange={(e) => setRsvpGuests(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-white/25 bg-midnight px-3.5 text-sm text-white focus:border-ice focus:outline-none"
              >
                <option value="1">1 Tamu</option>
                <option value="2">2 Tamu</option>
                <option value="3">3+ Tamu</option>
              </select>
            </div>

            <select
              value={rsvpStatus}
              onChange={(e) => setRsvpStatus(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-white/25 bg-midnight px-3.5 text-sm text-white focus:border-ice focus:outline-none"
            >
              <option value="Hadir">Saya Berkenan Hadir</option>
              <option value="Ragu">Masih Menyesuaikan Jadwal</option>
              <option value="Tidak">Berhalangan Hadir</option>
            </select>

            <textarea
              rows={3}
              value={rsvpWish}
              onChange={(e) => setRsvpWish(e.target.value)}
              placeholder="Ucapan & doa untuk kedua mempelai..."
              className="w-full rounded-lg border border-white/25 bg-white/10 p-3.5 text-sm text-white placeholder:text-ice/60 focus:border-ice focus:outline-none"
            />

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--accent)] px-7 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-accent"
            >
              {rsvpDone ? "Konfirmasi Terkirim ✓" : "Kirim Konfirmasi"}
            </button>
          </form>
        </div>
      </section>

      {/* 8. SEND YOUR GIFT & SHIPPING ADDRESS */}
      <section className="py-20">
        <div className="mx-auto max-w-[960px] px-5 text-center sm:px-8">
          <motion.div {...FADE_UP}>
            <div className="relative mx-auto mb-6 aspect-[16/9] max-w-md overflow-hidden rounded-xl border border-hairline">
              <Image
                src={data.giftPhoto}
                alt="Wedding Gift"
                fill
                sizes="(max-width: 768px) 100vw, 448px"
                className="object-cover"
              />
            </div>
            <Gift className="mx-auto h-5 w-5 text-[var(--accent)]" />
            <h2 className="mt-2 font-serif text-3xl font-medium sm:text-4xl">
              Send Your Gift
            </h2>
            <p className="mt-2 text-xs text-ink-muted sm:text-sm">
              Doa restu Anda sangat berarti. Berikut opsi tanda kasih apabila berkenan:
            </p>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {giftCards.map((card, idx) => (
              <motion.div
                key={card.bank}
                {...FADE_UP}
                className="flex flex-col justify-between rounded-xl bg-[var(--surface-tint)] p-6 text-center"
              >
                <div>
                  <p className="font-mono text-xs font-semibold tracking-wider text-[var(--accent)]">
                    {card.bank}
                  </p>
                  <p className="mt-2 text-xs text-ink-muted">
                    {card.instruction}
                  </p>
                  <p className="mt-3 font-mono text-xs font-medium text-[var(--text-dark)]">
                    {card.account}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyAccount(idx, card.account)}
                  className="mt-5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-white"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 space-y-2">
            <h3 className="font-serif text-2xl font-medium">
              Shipping Address
            </h3>
            <p className="text-xs text-ink-muted">
              Untuk pengiriman kado fisik dapat ditujukan ke alamat berikut:
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-medium text-white">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>Jl. Senopati Raya No. 18, Kebayoran Baru, Jakarta Selatan</span>
              </div>
              <a
                href={giftConfirmWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)] bg-white px-5 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-white"
              >
                <Gift className="h-3.5 w-3.5 shrink-0" />
                <span>Konfirmasi Gift (WA)</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. CLOSING WAVE & DARK FOOTER */}
      <div className="relative bg-[var(--accent)] pt-16 pb-16 text-center text-white">
        <svg
          viewBox="0 0 1440 64"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-x-0 -top-px h-10 w-full text-[var(--bg-light)]"
        >
          <path
            d="M0 0H1440V22C1180 64 960 0 720 32C480 64 240 12 0 42V0Z"
            fill="currentColor"
          />
        </svg>

        <div className="mx-auto max-w-lg px-5 pt-6">
          <div className="mx-auto mb-6 grid max-w-sm grid-cols-2 gap-3">
            {[13, 14].map((photoIdx) => (
              <div
                key={photoIdx}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/20"
              >
                <Image
                  src={data.galleryPhotos[photoIdx] ?? data.coverPhoto}
                  alt={`Momen penutup ${photoIdx - 12}`}
                  fill
                  sizes="192px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
          <Heart className="mx-auto h-5 w-5 text-ice" />
          <h2 className="mt-3 font-serif text-3xl font-medium">Terima Kasih</h2>
          <p className="mt-2 text-xs leading-relaxed text-ice/85 sm:text-sm">
            Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
          </p>
        </div>
      </div>

      <footer className="bg-[var(--bg-dark)] px-5 py-12 text-center text-white">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-ice/70">
          Vendor
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-6 font-serif text-sm text-ice/80">
          <span>Amerta Studio</span>
          <span>·</span>
          <span>Senopati Florist</span>
          <span>·</span>
          <span>Niskala Photo</span>
        </div>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.18em] text-ice/50">
          © 2026 Amerta Digital Wedding Atelier
        </p>
      </footer>
    </div>
  );
}
