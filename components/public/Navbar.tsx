"use client";

import gsap from "gsap";
import { MessageCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import type { SiteSettings } from "@/lib/types";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface NavbarProps {
  settings: SiteSettings;
}

const NAV_LINKS = [
  {
    href: "/",
    index: "01",
    label: "Home",
    cycles: ["Home", "Beranda", "Griya", "Umah"],
  },
  {
    href: "/catalog",
    index: "02",
    label: "Catalog",
    cycles: ["Catalog", "Katalog", "Koleksi", "Cakepan"],
  },
  {
    href: "/product",
    index: "03",
    label: "Product",
    cycles: ["Product", "Produk", "Paketan", "Paket"],
  },
];

export function Navbar({ settings }: NavbarProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [headerTheme, setHeaderTheme] = useState<"dark" | "light">(
    isHome ? "dark" : "light"
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [langIndex, setLangIndex] = useState(0);

  const linkTextRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const { setLocked } = useSmoothScroll();

  // Adaptive contrast detection from [data-header-theme] sections (zero solid bar)
  useEffect(() => {
    const detectSectionTheme = () => {
      const themedSections = Array.from(
        document.querySelectorAll<HTMLElement>("[data-header-theme]")
      );
      if (themedSections.length === 0) {
        setHeaderTheme(isHome ? "dark" : "light");
        return;
      }

      const probeY = 48;
      let activeTheme: "dark" | "light" = isHome ? "dark" : "light";
      for (const sec of themedSections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          const val = sec.dataset.headerTheme;
          if (val === "light" || val === "dark") {
            activeTheme = val;
          }
          break;
        }
      }
      setHeaderTheme(activeTheme);
    };

    detectSectionTheme();
    window.addEventListener("scroll", detectSectionTheme, { passive: true });
    window.addEventListener("resize", detectSectionTheme, { passive: true });
    return () => {
      window.removeEventListener("scroll", detectSectionTheme);
      window.removeEventListener("resize", detectSectionTheme);
    };
  }, [isHome, pathname]);

  // Multilingual cycling text every 2800ms (respects prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const interval = window.setInterval(() => {
      const targets = linkTextRefs.current.filter(
        (el): el is HTMLSpanElement => el !== null
      );
      if (targets.length === 0) {
        setLangIndex((prev) => (prev + 1) % 4);
        return;
      }

      gsap.to(targets, {
        yPercent: -110,
        opacity: 0,
        duration: 0.32,
        stagger: 0.04,
        ease: "power2.in",
        onComplete: () => {
          setLangIndex((prev) => (prev + 1) % 4);
          gsap.fromTo(
            targets,
            { yPercent: 110, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.42,
              stagger: 0.04,
              ease: "power3.out",
              clearProps: "transform",
            }
          );
        },
      });
    }, 2800);

    return () => window.clearInterval(interval);
  }, []);

  // Lock scroll & bind Escape when drawer is open
  useEffect(() => {
    setLocked(drawerOpen);
    return () => setLocked(false);
  }, [drawerOpen, setLocked]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Elastic Bounce micro-interaction on MENU button
  const handleMenuMouseEnter = () => {
    const btn = menuBtnRef.current;
    if (!btn) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.killTweensOf(btn);
    gsap
      .timeline()
      .to(btn, {
        y: 7,
        scaleY: 0.94,
        scaleX: 1.04,
        duration: 0.16,
        ease: "power2.out",
      })
      .to(btn, {
        y: 0,
        scaleY: 1,
        scaleX: 1,
        duration: 0.65,
        ease: "bounce.out",
      });
  };

  const handleMenuMouseLeave = () => {
    const btn = menuBtnRef.current;
    if (!btn) return;
    gsap.killTweensOf(btn);
    gsap.to(btn, {
      y: 0,
      scaleY: 1,
      scaleX: 1,
      duration: 0.25,
      ease: "power2.out",
    });
  };

  const waUrl = getGeneralWhatsAppUrl(settings);
  const isLightText = headerTheme === "dark";
  const activeLogoSrc =
    isLightText && settings.footer_logo_url
      ? settings.footer_logo_url
      : settings.logo_url;

  return (
    <>
      {/* Floating Transparent Architectural Header (pointer-events pass-through in middle) */}
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-[80px] bg-transparent transition-colors duration-300 ${
          isLightText ? "text-white" : "text-midnight"
        }`}
      >
        <div className="amerta-container flex h-full items-center justify-between">
          {/* Left: Clean Brand (pointer-events-auto) */}
          <Link
            href="/"
            onClick={() => setDrawerOpen(false)}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-[2px] py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {activeLogoSrc ? (
              <div className="relative h-9 w-24 overflow-hidden rounded-[2px] sm:h-10 sm:w-28">
                <Image
                  key={activeLogoSrc}
                  src={activeLogoSrc}
                  alt={settings.brand_name || "Amerta"}
                  fill
                  sizes="112px"
                  className="object-contain object-left"
                />
              </div>
            ) : null}
            {settings.brand_name?.trim() ? (
              <span className="font-sans text-[1.125rem] font-semibold tracking-[-0.02em]">
                {settings.brand_name}
              </span>
            ) : null}
          </Link>

          {/* Right Group: Desktop Nav + Pill WhatsApp CTA + 52x52 Sharp MENU Button */}
          <div className="pointer-events-auto flex items-center gap-5 lg:gap-9">
            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-7"
            >
              {NAV_LINKS.map((item, idx) => {
                const active = pathname === item.href;
                const displayText =
                  item.cycles[langIndex % item.cycles.length] ?? item.label;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative inline-flex h-[28px] min-w-[78px] items-center justify-center overflow-hidden text-[0.875rem] tracking-[0.02em] transition-opacity duration-200 ${
                      active
                        ? "font-medium opacity-100"
                        : "font-normal opacity-85 hover:opacity-100"
                    }`}
                  >
                    <span
                      ref={(el) => {
                        linkTextRefs.current[idx] = el;
                      }}
                      className="inline-block whitespace-nowrap"
                    >
                      {displayText}
                    </span>
                    {/* Active Indicator Inset (left 12%, right 12%) */}
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute right-[12%] bottom-0 left-[12%] h-[2px] bg-accent"
                      />
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAmertaEvent("cta_whatsapp", { source: "navbar_desktop" })
              }
              className="hidden md:inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold tracking-wide text-white transition-colors duration-200 hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{settings.cta_navbar_text}</span>
            </a>

            {/* Signature 52x52px 2px Solid Accent MENU Button (Mobile only) */}
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              onMouseEnter={handleMenuMouseEnter}
              onMouseLeave={handleMenuMouseLeave}
              aria-label="Buka menu navigasi"
              aria-expanded={drawerOpen}
              aria-controls="amerta-nav-drawer"
              className="inline-flex md:hidden h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[2px] bg-accent font-mono text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              MENU
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Editorial Navigation Drawer (z-100, Midnight #1B262C) */}
      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            id="amerta-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi layar penuh"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.6, ease: [0.77, 0, 0.175, 1] }}
            className="fixed inset-0 z-[100] flex h-[100dvh] flex-col justify-between bg-midnight text-white"
          >
            {/* Top Row aligned pixel-for-pixel at 76px height */}
            <div className="amerta-container flex h-[76px] shrink-0 items-center justify-between">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center gap-2.5 rounded-[2px] py-1"
              >
                {settings.footer_logo_url || settings.logo_url ? (
                  <div className="relative h-9 w-24 overflow-hidden rounded-[2px]">
                    <Image
                      src={settings.footer_logo_url || settings.logo_url || ""}
                      alt={settings.brand_name || "Amerta"}
                      fill
                      sizes="96px"
                      className="object-contain object-left"
                    />
                  </div>
                ) : null}
                {settings.brand_name?.trim() ? (
                  <span className="font-sans text-[1.125rem] font-semibold tracking-[-0.02em] text-white">
                    {settings.brand_name}
                  </span>
                ) : null}
              </Link>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[2px] bg-accent font-mono text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-white transition-colors hover:bg-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice"
              >
                CLOSE
              </button>
            </div>

            {/* Center Vertical Main Links (Left-aligned, Giant Display + Mono Index) */}
            <nav
              aria-label="Menu utama fullscreen"
              className="amerta-container my-auto flex flex-col gap-3"
            >
              {NAV_LINKS.map((item, idx) => {
                const active = pathname === item.href;
                return (
                  <div key={item.href} className="overflow-hidden">
                    <motion.div
                      initial={{ y: "105%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      exit={{ y: "60%", opacity: 0 }}
                      transition={{
                        delay: 0.18 + idx * 0.06,
                        duration: 0.6,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={`group inline-flex items-baseline gap-5 py-1.5 transition-all duration-300 hover:translate-x-2 hover:opacity-65 ${
                          active ? "text-ice" : "text-white"
                        }`}
                      >
                        <span className="font-mono text-[0.875rem] text-white/55">
                          {item.index}
                        </span>
                        <span className="font-sans text-[clamp(2.25rem,5.5vw,4.5rem)] font-normal leading-[1.15] tracking-[-0.03em]">
                          {item.label}
                        </span>
                      </Link>
                    </motion.div>
                  </div>
                );
              })}
            </nav>

            {/* Bottom WhatsApp CTA + Footer Meta Hairline */}
            <div className="amerta-container pb-7 space-y-5">
              <div>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    trackAmertaEvent("cta_whatsapp", {
                      source: "navbar_drawer",
                    });
                    setDrawerOpen(false);
                  }}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-ice hover:text-midnight sm:w-fit"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{settings.cta_navbar_text}</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ice/25 pt-4 font-mono text-[11px] uppercase tracking-wider text-white/70">
                <span>{settings.brand_name?.trim() || "Amerta"} Studio</span>
                <span>{settings.email}</span>
                <span>{settings.service_hours}</span>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
