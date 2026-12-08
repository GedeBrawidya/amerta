"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import { parseVideoUrl } from "@/lib/media";
import type { SiteSettings } from "@/lib/types";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface HeroSectionProps {
  settings: SiteSettings;
}

const ROTATING_HEADLINES = [
  "Satu hari seumur hidup.",
  "Premium wedding design.",
  "Elegan dalam setiap detail.",
  "Kisah cinta yang abadi.",
];

export function HeroSection({ settings }: HeroSectionProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [failedMediaUrl, setFailedMediaUrl] = useState<string | null>(null);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const videoFailed = failedMediaUrl === settings.hero_media_url;
  const { scrollToId } = useSmoothScroll();

  const parsedVideo = useMemo(() => {
    if (settings.hero_type !== "video") return null;
    return parseVideoUrl(settings.hero_media_url, {
      autoplay: true,
      muted: true,
      loop: true,
      controls: false,
    });
  }, [settings.hero_type, settings.hero_media_url]);

  useEffect(() => {
    const el = videoRef.current;
    if (el && settings.hero_type === "video") {
      el.load();
      el.play().catch(() => {});
    }
  }, [settings.hero_type, settings.hero_media_url]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setHeadlineIndex((prev) => (prev + 1) % ROTATING_HEADLINES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-entrance", {
          y: 22,
          opacity: 0,
          duration: 0.85,
          stagger: 0.12,
          ease: "power3.out",
          clearProps: "transform",
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const posterSrc =
    settings.hero_poster_url ||
    settings.hero_media_url ||
    "/images/hero-amerta.jpg";
  const showVideo =
    settings.hero_type === "video" && parsedVideo !== null && !videoFailed;
  const waUrl = getGeneralWhatsAppUrl(settings);

  return (
    <section
      ref={containerRef}
      data-header-theme="dark"
      aria-label="Halaman utama Amerta"
      className="relative flex h-[100dvh] min-h-[600px] w-full items-center justify-center overflow-hidden bg-midnight text-white"
    >
      {/* Fullscreen Hero Media */}
      <div className="relative h-full w-full overflow-hidden bg-midnight">
        {showVideo ? (
          parsedVideo.kind === "mp4" || parsedVideo.kind === "gdrive" ? (
            <video
              ref={videoRef}
              src={
                parsedVideo.kind === "gdrive"
                  ? parsedVideo.directSrc
                  : parsedVideo.src
              }
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              disablePictureInPicture
              poster={posterSrc}
              onCanPlay={() => {
                videoRef.current?.play().catch(() => {});
              }}
              onError={() => setFailedMediaUrl(settings.hero_media_url)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <iframe
              src={parsedVideo.embedUrl}
              title="Video latar Amerta"
              allow="autoplay; fullscreen; picture-in-picture"
              onError={() => setFailedMediaUrl(settings.hero_media_url)}
              className="pointer-events-none absolute left-1/2 top-1/2 h-[120vh] w-[177.78vh] min-h-full min-w-full -translate-x-1/2 -translate-y-1/2 border-0"
            />
          )
        ) : (
          <Image
            src={
              settings.hero_type === "image"
                ? settings.hero_media_url || posterSrc
                : posterSrc
            }
            alt={settings.hero_headline}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        )}

        {/* Full-size Opacity Scrim Box matching Hero Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full bg-midnight/55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full bg-gradient-to-b from-midnight/65 via-transparent to-deep/80"
        />
      </div>

      {/* Centered Editorial Wedding Typography & Dual Pill CTAs */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-5 text-center sm:px-8">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center">
          {/* Pill Badge: Amerta */}
          <span className="hero-entrance inline-flex items-center rounded-full border border-white/40 bg-white/10 px-5 py-1.5 font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-white backdrop-blur-xs">
            {settings.brand_name}
          </span>

          {/* Single-Line Rotating Wedding Display Headline (Left-to-Right Swipe) */}
          <div className="hero-entrance mt-5 w-full overflow-hidden py-2">
            <AnimatePresence mode="wait">
              <motion.h1
                key={headlineIndex}
                initial={{
                  opacity: 0,
                  x: -44,
                  clipPath: "inset(-10% 100% -15% 0%)",
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                  clipPath: "inset(-10% 0% -15% 0%)",
                }}
                exit={{
                  opacity: 0,
                  x: 44,
                  clipPath: "inset(-10% 0% -15% 100%)",
                }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="pb-1 font-serif text-[clamp(2rem,4.9vw,4.65rem)] font-medium leading-[1.28] tracking-[-0.02em] text-white sm:whitespace-nowrap"
              >
                {ROTATING_HEADLINES[headlineIndex]}
              </motion.h1>
            </AnimatePresence>
          </div>

          {/* Italic Editorial Subheadline */}
          <p className="hero-entrance mt-3 font-serif text-lg italic tracking-wide text-ice/95 sm:text-2xl">
            Create your moment with us.
          </p>

          {/* 2 Pill CTA Buttons: BOOK & VIEW CATALOG */}
          <div className="hero-entrance pointer-events-auto mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAmertaEvent("cta_whatsapp", { source: "hero_book" })
              }
              className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-full border border-white/75 bg-white/12 px-8 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-xs transition-all duration-200 hover:bg-white hover:text-midnight active:scale-[0.98]"
            >
              BOOK
            </a>

            <Link
              href="/product"
              className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-full border border-white/65 bg-transparent px-8 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white backdrop-blur-xs transition-all duration-200 hover:border-ice hover:bg-ice hover:text-midnight active:scale-[0.98]"
            >
              VIEW CATALOG
            </Link>
          </div>
        </div>
      </div>

      {/* Minimal Bouncing Down Arrow */}
      <div className="pointer-events-auto absolute inset-x-0 bottom-7 z-20 flex justify-center sm:bottom-9">
        <button
          type="button"
          onClick={() => scrollToId("keunggulan")}
          aria-label="Scroll ke bagian keunggulan"
          className="flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-ice"
        >
          <ArrowDown
            className="h-6 w-6 animate-bounce"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
