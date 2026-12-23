"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
import { resolveTemplateKey } from "@/components/templates/core/template-registry";
import type { Product, SiteSettings } from "@/lib/types";
import { useSmoothScroll } from "./SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

interface KeunggulanSectionProps {
  settings: SiteSettings;
  products?: Product[];
}

const ARCH_THEMES = [
  "bg-[linear-gradient(180deg,#092119_0%,#1C4D3C_100%)]",
  "bg-[linear-gradient(180deg,#1C4D3C_0%,#2E6B55_100%)]",
  "bg-[linear-gradient(180deg,#768772_0%,#586954_100%)]",
  "bg-[linear-gradient(180deg,#A27A41_0%,#7F5D2E_100%)]",
];

const FALLBACK_PREVIEWS = [
  "/images/catalog-ivory-clean.jpg",
  "/images/catalog-amerta-signature.jpg",
  "/images/catalog-royal-midnight.svg",
  "/images/catalog-bespoke-custom.svg",
];

function getFirstImage(product?: Product): string | null {
  return product?.media.find((m) => m.type === "image")?.url?.trim() || null;
}

function resolveKeunggulanPreviews(products: Product[]): string[] {
  const published = products.filter(
    (p) => p.status === "published" && Boolean(getFirstImage(p))
  );
  if (published.length === 0) return FALLBACK_PREVIEWS;

  const byNewest = [...published].sort(
    (a, b) =>
      new Date(b.updated_at || b.created_at).getTime() -
      new Date(a.updated_at || a.created_at).getTime()
  );

  // Card 1 ("Mulai Rp69rb"): latest no-photo / classic-text catalog item (fallback lowest price)
  const noPhotoCandidate =
    byNewest.find((p) => {
      const key = resolveTemplateKey(p.slug, p.id);
      return (
        key === "yunshan-noir" ||
        key === "casa-bellini" ||
        p.fitur.join(" ").toLowerCase().includes("teks saja") ||
        p.fitur.join(" ").toLowerCase().includes("tanpa foto")
      );
    }) ?? [...byNewest].sort((a, b) => a.harga - b.harga)[0];

  // Card 2 ("Jadi 10 Menit"): most sold catalog item (excluding Card 1 if possible)
  const bestSellerCandidate =
    [...published]
      .sort((a, b) => b.jumlah_terjual - a.jumlah_terjual)
      .find((p) => p.id !== noPhotoCandidate?.id) ?? byNewest[0];

  const usedIds = new Set(
    [noPhotoCandidate?.id, bestSellerCandidate?.id].filter(Boolean)
  );
  const rest = byNewest.filter((p) => !usedIds.has(p.id));
  const picked: (Product | undefined)[] = [
    noPhotoCandidate,
    bestSellerCandidate,
    rest[0] ?? byNewest[0],
    rest[1] ?? byNewest[1] ?? byNewest[0],
  ];

  return picked.map((p, idx) => getFirstImage(p) ?? FALLBACK_PREVIEWS[idx]);
}

export function KeunggulanSection({
  settings,
  products = [],
}: KeunggulanSectionProps) {
  const previewImages = resolveKeunggulanPreviews(products);
  const sectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const { scrollToId } = useSmoothScroll();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Display gradient-clipped lines entrance
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".keunggulan-display-line", {
          y: 42,
          opacity: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 76%",
            once: true,
          },
        });
      });

      // Desktop (>= 768px): 1-to-4 Fan-Out Scroll-Pinned Reveal
      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          const grid = gridRef.current;
          const cards = gsap.utils.toArray<HTMLElement>(".docked-arch-card");
          if (!grid || cards.length < 4) return;

          const getStepX = () => {
            const gap = parseFloat(getComputedStyle(grid).gap) || 18;
            const colWidth = (grid.clientWidth - gap * 3) / 4;
            return colWidth + gap;
          };

          // Stack all 4 cards behind the center point initially
          gsap.set(cards[0], {
            zIndex: 4,
            x: () => getStepX() * 1.5,
            yPercent: 105,
            opacity: 0,
          });
          gsap.set(cards[1], {
            zIndex: 3,
            x: () => getStepX() * 0.5,
            yPercent: 0,
            opacity: 0,
          });
          gsap.set(cards[2], {
            zIndex: 2,
            x: () => -getStepX() * 0.5,
            yPercent: 0,
            opacity: 0,
          });
          gsap.set(cards[3], {
            zIndex: 1,
            x: () => -getStepX() * 1.5,
            yPercent: 0,
            opacity: 0,
          });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "+=155%",
              pin: true,
              scrub: 1.15,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          // Phase 1 (0 -> 0.34): Center card rises from bottom edge
          tl.to(
            cards[0],
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.34,
              ease: "power2.out",
            },
            0
          )
            // Phase 2 (0.36 -> 0.88): Hidden cards appear behind center & all 4 fan out
            .to(
              [cards[1], cards[2], cards[3]],
              {
                opacity: 1,
                duration: 0.14,
                ease: "none",
              },
              0.36
            )
            .to(
              cards,
              {
                x: 0,
                duration: 0.52,
                ease: "sine.inOut",
              },
              0.36
            );
        }
      );

      // Mobile (<= 767px): clean sequential bottom-up reveal without pin
      mm.add(
        "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.from(".docked-arch-card", {
            y: 26,
            opacity: 0,
            duration: 0.7,
            stagger: 0.12,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: gridRef.current,
              start: "top 85%",
              once: true,
            },
          });
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="keunggulan"
      ref={sectionRef}
      data-header-theme="light"
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden bg-paper pt-22 pb-12 text-midnight md:h-[100dvh] md:pt-20 md:pb-0"
    >
      {/* Top Display Typography Stage (Gradient Clipped Watermark Feel) */}
      <div className="amerta-container flex flex-1 flex-col items-center justify-center pt-6 pb-4 text-center">
        <h2 className="select-none font-sans text-[clamp(2.4rem,6vw,5.25rem)] font-normal leading-[1.16] tracking-[-0.035em]">
          <span className="keunggulan-display-line block pb-[0.06em] bg-[linear-gradient(180deg,rgba(9,33,25,0.4)_0%,rgba(9,33,25,0.14)_100%)] bg-clip-text text-transparent">
            Empat Keunggulan.
          </span>
          <span className="keunggulan-display-line block pb-[0.12em] -mt-[0.08em] bg-[linear-gradient(180deg,rgba(9,33,25,0.36)_0%,rgba(9,33,25,0.12)_100%)] bg-clip-text text-transparent">
            Satu Undangan Abadi.
          </span>
        </h2>

        <div className="mt-10 md:mt-12">
          <button
            type="button"
            onClick={() => scrollToId("katalog-pilihan")}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-deep px-7 py-2.5 text-xs font-semibold tracking-wide text-white shadow-md shadow-deep/15 transition-all duration-200 hover:bg-midnight active:scale-[0.98]"
          >
            <span>See Our Catalog</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Docked Arch + Nested Preview 4-Card Row */}
      <div className="amerta-container mt-6 md:mt-0">
        <div
          ref={gridRef}
          className="grid grid-cols-1 items-end gap-4 md:grid-cols-4 md:gap-[clamp(0.85rem,1.5vw,1.35rem)]"
        >
          {settings.keunggulan_items.map((item, index) => {
            const bgClass = ARCH_THEMES[index % ARCH_THEMES.length];
            const previewSrc = previewImages[index % previewImages.length];

            return (
              <article
                key={item.key || index}
                className={`docked-arch-card group flex h-[310px] flex-col justify-between overflow-hidden rounded-[22px] px-5 pt-6 pb-0 text-white transition-[filter] duration-300 [@media(hover:hover)]:hover:brightness-105 md:h-[clamp(350px,49vh,440px)] md:rounded-t-[26px] md:rounded-b-none md:px-[clamp(1.15rem,1.75vw,1.6rem)] md:pt-[clamp(1.4rem,2.2vw,1.9rem)] ${bgClass}`}
              >
                <div className="flex flex-1 flex-col justify-start pb-4">
                  <h3 className="font-sans text-[clamp(1.08rem,1.38vw,1.32rem)] font-medium leading-[1.24] tracking-[-0.02em] text-white">
                    {item.value}
                  </h3>
                  <p className="mt-2 max-w-[34ch] text-[0.83rem] leading-[1.48] text-white/85 line-clamp-3">
                    {item.description}
                  </p>
                </div>

                {/* Nested Preview Image aligned uniformly at bottom */}
                <div className="relative h-[53%] w-full shrink-0 overflow-hidden rounded-t-[14px] bg-midnight/40 shadow-[0_-10px_30px_rgba(0,0,0,0.2)]">
                  <Image
                    src={previewSrc}
                    alt={item.value}
                    fill
                    unoptimized
                    sizes="(max-width: 767px) 100vw, 25vw"
                    className="object-cover transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-105"
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
