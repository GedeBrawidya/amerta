"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown, MessageCircle } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import type { FaqItem, SiteSettings } from "@/lib/types";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";

gsap.registerPlugin(ScrollTrigger);

interface FaqSectionProps {
  faqs: FaqItem[];
  settings: SiteSettings;
}

export function FaqSection({ faqs, settings }: FaqSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const waUrl = getGeneralWhatsAppUrl(settings);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Left header spill reveal
        gsap.from(".faq-header-spill", {
          y: 26,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            once: true,
          },
        });

        // Right FAQ top divider hairline draw
        gsap.from(".faq-top-line", {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: listRef.current,
            start: "top 85%",
            once: true,
          },
        });

        // Cascading row-by-row "terspill" reveal
        gsap.from(".faq-row-spill", {
          y: 24,
          opacity: 0,
          duration: 0.62,
          stagger: 0.075,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: listRef.current,
            start: "top 84%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [faqs.length] }
  );

  const contactPrompt = (
    <div className="border-t border-hairline pt-6 space-y-3">
      <p className="font-serif text-2xl font-medium text-midnight">
        Masih ada pertanyaan?
      </p>
      <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
        Tanyakan langsung kebutuhan acara atau permintaan tema custom dengan tim kami.
      </p>
      <div className="pt-1">
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackAmertaEvent("cta_whatsapp", { source: "faq_bottom" })
          }
          className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-deep"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Chat Kami</span>
        </a>
      </div>
    </div>
  );

  return (
    <section
      id="faq"
      ref={sectionRef}
      data-header-theme="light"
      className="bg-paper-alt py-[var(--section-pad-y)] text-midnight"
    >
      <div className="amerta-container">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-14">
          {/* Left Sticky Column (34%) */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28 space-y-6">
              <div>
                <span className="faq-header-spill micro-label inline-block text-accent">
                  PERTANYAAN UMUM
                </span>
                <h2 className="faq-header-spill mt-4 text-editorial-display text-midnight">
                  Semua yang{" "}
                  <span className="font-serif italic text-deep">perlu</span>{" "}
                  kamu tahu.
                </h2>
              </div>

              <div className="faq-header-spill hidden lg:block">
                {contactPrompt}
              </div>
            </div>
          </div>

          {/* Right Column: Archetype 5 Editorial Ledger Rows */}
          <div ref={listRef} className="lg:col-span-8">
            <div className="faq-top-line h-px w-full bg-hairline" />
            <div>
              {faqs.map((item, idx) => {
                const isOpen = openId === item.id;
                const numberLabel = String(idx + 1).padStart(2, "0");

                return (
                  <div
                    key={item.id}
                    className="faq-row-spill border-b border-hairline transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      className="group grid min-h-[68px] w-full grid-cols-[52px_1fr_auto] items-center gap-3 py-5 text-left sm:grid-cols-[88px_1fr_auto] sm:gap-5 focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <span className="font-serif text-lg font-medium italic tracking-[0.04em] text-accent tabular-nums sm:text-xl">
                        {numberLabel}
                      </span>

                      <span className="text-base font-normal tracking-tight text-midnight transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-1.5 sm:text-xl">
                        {item.pertanyaan}
                      </span>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? "border-accent bg-accent text-white"
                            : "border-hairline bg-paper text-midnight group-hover:border-accent group-hover:text-deep"
                        }`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isOpen ? "rotate-180" : "rotate-0"
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          id={`faq-panel-${item.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.28,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <p className="pb-6 pl-[64px] pr-8 text-sm leading-relaxed text-ink-muted sm:pl-[108px] sm:text-[0.97rem] max-w-[660px]">
                            {item.jawaban}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 lg:hidden">{contactPrompt}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
