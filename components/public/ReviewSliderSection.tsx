"use client";

import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { ReviewItem } from "@/lib/types";
import { useSmoothScroll } from "./SmoothScrollProvider";

interface ReviewSliderSectionProps {
  reviews: ReviewItem[];
}

const FALLBACK_COUPLE_PHOTOS = [
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761888/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_5.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761887/Gemini_Generated_Image_r5cu5gr5cu5gr5cu.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761890/Gemini_Generated_Image_bhrm1bbhrm1bbhrm.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761889/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_2.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761873/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_1.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761871/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_3.jpg",
  "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761871/Gemini_Generated_Image_r5cu5gr5cu5gr5cu_1.jpg",
];

// 4 columns across, each with 3 compact cards of varied heights & alternating drift direction
const COLUMN_DEFINITIONS = [
  {
    direction: "down" as const,
    duration: "28s",
    heights: ["h-[165px]", "h-[125px]", "h-[185px]"],
  },
  {
    direction: "up" as const,
    duration: "25s",
    heights: ["h-[130px]", "h-[185px]", "h-[145px]"],
  },
  {
    direction: "down" as const,
    duration: "31s",
    heights: ["h-[175px]", "h-[135px]", "h-[160px]"],
  },
  {
    direction: "up" as const,
    duration: "27s",
    heights: ["h-[140px]", "h-[170px]", "h-[125px]"],
  },
];

export function ReviewSliderSection({ reviews }: ReviewSliderSectionProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { setLocked } = useSmoothScroll();

  useEffect(() => {
    setLocked(selectedIndex !== null);
    return () => setLocked(false);
  }, [selectedIndex, setLocked]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowRight") {
        setSelectedIndex((curr) =>
          curr === null ? null : (curr + 1) % reviews.length
        );
      }
      if (e.key === "ArrowLeft") {
        setSelectedIndex((curr) =>
          curr === null ? null : (curr - 1 + reviews.length) % reviews.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, reviews.length]);

  const columns = useMemo(() => {
    if (reviews.length === 0) return [];
    return COLUMN_DEFINITIONS.map((colDef, colIdx) => {
      const baseCards = colDef.heights.map((heightClass, rowIdx) => {
        const revIdx = (colIdx + rowIdx * 2) % reviews.length;
        const photoIdx = (colIdx * 3 + rowIdx) % FALLBACK_COUPLE_PHOTOS.length;
        return {
          id: `col-${colIdx}-row-${rowIdx}`,
          reviewIndex: revIdx,
          review: reviews[revIdx],
          photo: reviews[revIdx].foto_url || FALLBACK_COUPLE_PHOTOS[photoIdx],
          heightClass,
        };
      });
      return {
        ...colDef,
        // Duplicate 2x for seamless infinite vertical loop
        loopCards: [
          ...baseCards.map((c) => ({ ...c, dupKey: `${c.id}-a` })),
          ...baseCards.map((c) => ({ ...c, dupKey: `${c.id}-b` })),
        ],
      };
    });
  }, [reviews]);

  if (reviews.length === 0) return null;

  const activeReview =
    selectedIndex !== null ? reviews[selectedIndex] ?? null : null;

  const getModalPhotoSrc = (rev: ReviewItem, idx: number) =>
    rev.foto_url ||
    FALLBACK_COUPLE_PHOTOS[idx % FALLBACK_COUPLE_PHOTOS.length];

  return (
    <section
      id="review"
      data-header-theme="dark"
      className="relative overflow-hidden bg-midnight py-16 text-white sm:py-20"
    >
      <div className="amerta-container relative z-10">
        {/* Compact Editorial Header */}
        <div className="border-b border-ice/20 pb-5">
          <span className="micro-label text-ice/80">CERITA PASANGAN</span>
          <h2 className="mt-2.5 text-editorial-display text-white">
            Suara{" "}
            <span className="font-serif italic text-ice">klien</span> yang
            telah berbagi kabar bahagia.
          </h2>
        </div>

        {/* 4-Column Opposing Vertical Masonry Collage (3 varied compact cards per column, pauses on hover) */}
        <div className="relative mt-8 h-[480px] w-full overflow-hidden sm:h-[540px]">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-gradient-to-b from-midnight to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-midnight to-transparent" />

          <div className="grid h-full grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {columns.map((col, colIdx) => (
              <div
                key={colIdx}
                className={`amerta-marquee-col h-full overflow-hidden ${
                  colIdx >= 2 ? "hidden lg:block" : ""
                }`}
              >
                <div
                  style={{ animationDuration: col.duration }}
                  className={`flex flex-col gap-3 pb-3 sm:gap-4 sm:pb-4 ${
                    col.direction === "up"
                      ? "amerta-marquee-up"
                      : "amerta-marquee-down"
                  }`}
                >
                  {col.loopCards.map((card) => (
                    <button
                      key={card.dupKey}
                      type="button"
                      onClick={() => setSelectedIndex(card.reviewIndex)}
                      aria-label={`Baca ulasan dari ${card.review.nama_pasangan}`}
                      className="group block w-full cursor-pointer overflow-hidden rounded-[6px] bg-deep/85 text-left shadow-md transition-colors duration-300 hover:bg-deep focus-visible:outline-2 focus-visible:outline-ice"
                    >
                      <div
                        className={`relative w-full overflow-hidden bg-midnight ${card.heightClass}`}
                      >
                        <Image
                          src={card.photo}
                          alt={`Foto ${card.review.nama_pasangan}`}
                          fill
                          sizes="(max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-serif text-sm font-medium text-white sm:text-base">
                            {card.review.nama_pasangan}
                          </p>
                          <p className="truncate font-mono text-[9px] uppercase tracking-wider text-ice/70">
                            {card.review.kota}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className={`h-2.5 w-2.5 ${
                                starIdx < card.review.rating
                                  ? "fill-ice text-ice"
                                  : "text-white/25"
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expanded 2-Column Review Card Modal (Left: Prewed Photo | Right: Review Quote) */}
      <AnimatePresence>
        {activeReview && selectedIndex !== null ? (
          <motion.div
            key="review-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/85 p-4 backdrop-blur-md sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              role="dialog"
              aria-modal="true"
              aria-label={`Ulasan ${activeReview.nama_pasangan}`}
              onClick={(e) => e.stopPropagation()}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="relative grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[6px] border border-ice/30 bg-deep shadow-2xl md:grid-cols-12"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label="Tutup ulasan"
                className="absolute top-3.5 right-3.5 z-20 flex h-10 w-10 items-center justify-center rounded-[2px] border border-ice/35 bg-midnight/85 text-white transition-colors hover:bg-accent"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              {/* Left Column: Prewedding Photo */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-midnight md:col-span-6 md:aspect-auto md:min-h-[420px]">
                <Image
                  src={getModalPhotoSrc(activeReview, selectedIndex)}
                  alt={activeReview.nama_pasangan}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>

              {/* Right Column: Review Text, Rating, & Navigation */}
              <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6">
                <div>
                  <div className="flex items-center gap-1 pr-10">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star
                        key={starIdx}
                        className={`h-4 w-4 ${
                          starIdx < activeReview.rating
                            ? "fill-ice text-ice"
                            : "text-white/25"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>

                  <blockquote className="mt-5 font-serif text-xl italic leading-relaxed text-white sm:text-2xl">
                    &ldquo;{activeReview.teks}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-8 flex items-end justify-between gap-4 border-t border-ice/20 pt-5">
                  <div>
                    <p className="font-serif text-2xl font-medium text-white">
                      {activeReview.nama_pasangan}
                    </p>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ice/80">
                      {activeReview.kota} · {activeReview.tanggal_acara}
                    </p>
                  </div>

                  {reviews.length > 1 ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex(
                            (selectedIndex - 1 + reviews.length) %
                              reviews.length
                          )
                        }
                        aria-label="Ulasan sebelumnya"
                        className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-ice/30 bg-midnight/50 text-white hover:bg-accent"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex((selectedIndex + 1) % reviews.length)
                        }
                        aria-label="Ulasan berikutnya"
                        className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-ice/30 bg-midnight/50 text-white hover:bg-accent"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
