"use client";

import { MessageCircle, Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import type { FaqItem, SiteSettings } from "@/lib/types";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface FaqSectionProps {
  faqs: FaqItem[];
  settings: SiteSettings;
}

export function FaqSection({ faqs, settings }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const waUrl = getGeneralWhatsAppUrl(settings);

  return (
    <section
      id="faq"
      data-header-theme="light"
      className="bg-paper-alt py-[var(--section-pad-y)] text-midnight"
    >
      <div className="amerta-container">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Sticky Column (34%) */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28 space-y-6">
              <div>
                <span className="micro-label text-accent">
                  PERTANYAAN UMUM
                </span>
                <h2 className="mt-4 text-editorial-display text-midnight">
                  Semua yang{" "}
                  <span className="font-serif italic text-deep">perlu</span>{" "}
                  kamu tahu.
                </h2>
              </div>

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
            </div>
          </div>

          {/* Right Column: Archetype 5 Editorial Ledger Rows */}
          <div className="lg:col-span-8">
            <div className="border-t border-hairline">
              {faqs.map((item, idx) => {
                const isOpen = openId === item.id;
                const numberLabel = String(idx + 1).padStart(2, "0");

                return (
                  <div
                    key={item.id}
                    className="border-b border-hairline transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      className="group grid min-h-[68px] w-full grid-cols-[52px_1fr_auto] items-center gap-3 py-5 text-left sm:grid-cols-[88px_1fr_auto] sm:gap-5 focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <span className="font-mono text-xs font-medium tracking-[0.1em] text-accent">
                        [{numberLabel}]
                      </span>

                      <span className="text-base font-normal tracking-tight text-midnight transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-1.5 sm:text-xl">
                        {item.pertanyaan}
                      </span>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
                          isOpen
                            ? "border-accent bg-accent text-white"
                            : "border-hairline bg-paper text-midnight group-hover:border-midnight"
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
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
          </div>
        </div>
      </div>
    </section>
  );
}
