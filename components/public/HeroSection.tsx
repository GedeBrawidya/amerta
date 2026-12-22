"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import { isSupportedVideoUrl, parseVideoUrl } from "@/lib/media";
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
    if (
      settings.hero_type !== "video" ||
      !isSupportedVideoUrl(settings.hero_media_url)
    ) return null;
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
          clearProps: "transform,opacity",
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
      aria-label="Halaman utama By Elve"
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
              title="Video latar By Elve"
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
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-5 sm:gap-6">
          {/* Giant Italic Calligraphy Brand Wordmark with Handwriting Reveal */}
          <h1
            className="hero-entrance relative inline-block font-script font-normal text-white drop-shadow-[0_4px_28px_rgba(0,0,0,0.28)]"
            style={{
              fontSize: "clamp(4.4rem, 15.5vw, 12rem)",
              lineHeight: 1.35,
              paddingInline: "0.35em",
              paddingBlock: "0.18em",
              transform: "skewX(-7deg)",
            }}
          >
            <motion.span
              className="inline-block"
              style={{ paddingBlock: "0.25em", paddingInline: "0.2em" }}
              initial={{ clipPath: "inset(-40% 100% -40% -20%)", opacity: 0.35 }}
              animate={{ clipPath: "inset(-40% -15% -40% -20%)", opacity: 1 }}
              transition={{
                clipPath: { duration: 2.3, ease: [0.42, 0, 0.25, 1], delay: 0.15 },
                opacity: { duration: 0.4, delay: 0.15 },
              }}
            >
              By Elve
            </motion.span>
          </h1>

          {/* Rotating Wedding Subheadline Centered Visually Between Title & Buttons */}
          <div className="hero-entrance -mt-10 mb-2 w-full overflow-hidden sm:-mt-16 sm:mb-3">
            <AnimatePresence mode="wait">
              <motion.p
                key={headlineIndex}
                initial={{
                  opacity: 0,
                  x: -28,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: 28,
                }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif font-normal italic text-ice/95 sm:whitespace-nowrap"
                style={{
                  fontSize: "clamp(1.25rem, 2.2vw, 1.95rem)",
                  lineHeight: 1.3,
                  letterSpacing: "0.015em",
                }}
              >
                {ROTATING_HEADLINES[headlineIndex]}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* 2 Solid Pill CTA Buttons: BOOK & VIEW CATALOG */}
          <div className="hero-entrance pointer-events-auto mt-1 flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAmertaEvent("cta_whatsapp", { source: "hero_book" })
              }
              className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-full bg-white px-8 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-midnight shadow-sm transition-all duration-200 hover:bg-ice active:scale-[0.98]"
            >
              BOOK
            </a>

            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] min-w-[200px] items-center justify-center rounded-full bg-midnight px-8 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] text-white shadow-sm transition-all duration-200 hover:bg-deep active:scale-[0.98]"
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
