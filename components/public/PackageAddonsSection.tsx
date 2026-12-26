"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  MessageCircle,
  Minus,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import {
  ADDON_CATEGORIES,
  ADDONS_LIST,
  BASE_FEATURES,
  CLASSIC_VARIANTS,
  COMPANY_PROFILE_TIERS,
  COMPARISON_ROWS,
  CUSTOM_WEB_TIERS,
  GUEST_SYSTEM_TIERS,
  INVITATION_TIERS,
  SERVICE_TABS,
  type AddonCategory,
  type ClassicVariant,
  type PackageTabId,
  type PackageTier,
} from "@/lib/packages-data";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl, getGeneralWhatsAppUrl } from "@/lib/whatsapp";

gsap.registerPlugin(ScrollTrigger);

interface PackageAddonsSectionProps {
  settings: SiteSettings;
  isStandalonePage?: boolean;
}

const TIERS_BY_TAB: Record<Exclude<PackageTabId, "addons">, PackageTier[]> = {
  invitation: INVITATION_TIERS,
  "guest-system": GUEST_SYSTEM_TIERS,
  "company-profile": COMPANY_PROFILE_TIERS,
  "custom-web": CUSTOM_WEB_TIERS,
};

export function PackageAddonsSection({
  settings,
  isStandalonePage = false,
}: PackageAddonsSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hasMountedRef = useRef(false);

  const [activeTab, setActiveTab] = useState<PackageTabId>("invitation");
  const [addonCategory, setAddonCategory] = useState<AddonCategory>("populer");
  const [classicVariant, setClassicVariant] =
    useState<ClassicVariant>("with-photo");
  const [openBaseIds, setOpenBaseIds] = useState<Record<string, boolean>>({});
  const [compareOpen, setCompareOpen] = useState(false);

  const waUrl = getGeneralWhatsAppUrl(settings);
  const addonsWaUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Tim Elve, saya ingin berkonsultasi mengenai layanan tambahan (*Add-Ons*) untuk undangan digital kami. Mohon informasi lebih lanjut. Terima kasih."
  );
  const currentTabMeta =
    SERVICE_TABS.find((t) => t.id === activeTab) ?? SERVICE_TABS[0];
  const visibleAddons = ADDONS_LIST.filter(
    (item) => item.category === addonCategory
  );

  // Initial scroll reveal for section header & tabs
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".pkg-header-reveal", {
          y: 18,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 84%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  // Clean GSAP entrance & tab-switch stagger on cards / addons panel
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const targets = gsap.utils.toArray<HTMLElement>(
          ".pkg-stagger-item",
          contentRef.current
        );
        if (targets.length === 0) return;

        if (!hasMountedRef.current) {
          hasMountedRef.current = true;
          gsap.from(targets, {
            y: 22,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: contentRef.current,
              start: "top 86%",
              once: true,
            },
          });
          return;
        }

        gsap.fromTo(
          targets,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.36,
            stagger: 0.055,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      });

      return () => mm.revert();
    },
    { scope: contentRef, dependencies: [activeTab] }
  );

  // Micro-transition when switching Elve Classic variant
  const handleClassicVariantChange = (next: ClassicVariant) => {
    if (next === classicVariant) return;
    setClassicVariant(next);

    const morphEls = gsap.utils.toArray<HTMLElement>(
      ".classic-morph",
      contentRef.current
    );
    if (morphEls.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.fromTo(
      morphEls,
      { y: 6, opacity: 0.25 },
      {
        y: 0,
        opacity: 1,
        duration: 0.24,
        ease: "power2.out",
        clearProps: "transform,opacity",
      }
    );
  };

  const toggleBaseFeatures = (id: string) => {
    setOpenBaseIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderTierGrid = (tabId: Exclude<PackageTabId, "addons">) => {
    const tiers = TIERS_BY_TAB[tabId];
    const isInvitation = tabId === "invitation";

    return (
      <div>
        {/* 3 Cards (Highlighted appears first on mobile) */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {tiers.map((baseTier) => {
            const isClassic = isInvitation && baseTier.id === "amerta-classic";
            const tier = isClassic
              ? { ...baseTier, ...CLASSIC_VARIANTS[classicVariant] }
              : baseTier;
            const baseExpanded = Boolean(openBaseIds[tier.id]);
            const morphClass = isClassic ? "classic-morph" : "";

            const tierWaHref = tier.waMessage
              ? buildWhatsAppUrl(settings.whatsapp_number, tier.waMessage)
              : waUrl;

            return (
              <article
                key={tier.id}
                className={`pkg-stagger-item relative flex flex-col justify-between overflow-hidden rounded-[22px] border p-6 transition-[border-color,box-shadow] duration-300 sm:p-7 md:rounded-[26px] ${
                  tier.highlighted
                    ? "order-first border-accent/50 bg-white shadow-[0_18px_40px_-16px_rgba(28,77,60,0.18)] md:order-none [@media(hover:hover)]:hover:border-accent"
                    : "border-hairline bg-white shadow-[0_10px_28px_-18px_rgba(28,77,60,0.14)] [@media(hover:hover)]:hover:border-deep/40 [@media(hover:hover)]:hover:shadow-[0_18px_36px_-16px_rgba(28,77,60,0.18)]"
                }`}
              >
                <div>
                  {/* 1. Name (serif) + Tagline + Badge */}
                  <div className="flex items-start justify-between gap-2 md:min-h-[84px]">
                    <div>
                      <h3 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-[1.75rem]">
                        {tier.name}
                      </h3>
                      <p className="mt-1 text-sm text-ink-muted">
                        {tier.tagline}
                      </p>
                    </div>
                    {tier.badge ? (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-accent px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-xs">
                        {tier.badge}
                      </span>
                    ) : null}
                  </div>

                  {/* Classic Segmented Toggle (with desktop spacer on Premium & Custom) */}
                  {isInvitation ? (
                    isClassic ? (
                      <div
                        role="group"
                        aria-label="Pilih versi Elve Classic"
                        className="mt-4 grid min-h-[52px] w-full grid-cols-2 items-center rounded-full border border-hairline bg-paper p-1"
                      >
                        <button
                          type="button"
                          aria-pressed={classicVariant === "text-only"}
                          onClick={() =>
                            handleClassicVariantChange("text-only")
                          }
                          className={`min-h-[44px] w-full rounded-full px-3 py-2 font-sans text-xs font-semibold transition-all duration-200 ${
                            classicVariant === "text-only"
                              ? "bg-deep text-white shadow-xs"
                              : "text-ink-muted hover:text-deep"
                          }`}
                        >
                          Teks Saja
                        </button>
                        <button
                          type="button"
                          aria-pressed={classicVariant === "with-photo"}
                          onClick={() =>
                            handleClassicVariantChange("with-photo")
                          }
                          className={`min-h-[44px] w-full rounded-full px-3 py-2 font-sans text-xs font-semibold transition-all duration-200 ${
                            classicVariant === "with-photo"
                              ? "bg-deep text-white shadow-xs"
                              : "text-ink-muted hover:text-deep"
                          }`}
                        >
                          Dengan Foto
                        </button>
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="hidden md:mt-4 md:block md:min-h-[52px]"
                      />
                    )
                  ) : null}

                  {/* 2. Prominent Big Price */}
                  <div className="mt-5 border-y border-hairline py-5">
                    <div className={`flex items-baseline gap-1.5 ${morphClass}`}>
                      <span className="font-sans text-[36px] font-bold leading-none tracking-tight text-midnight tabular-nums sm:text-[40px]">
                        {tier.priceShort}
                      </span>
                      <span className="font-sans text-xs text-ink-muted">
                        {tier.priceUnit}
                      </span>
                    </div>
                    {tier.priceNote ? (
                      <p className="mt-2 min-h-[20px] font-sans text-xs text-ink-muted">
                        {tier.priceNote}
                      </p>
                    ) : (
                      <p
                        aria-hidden="true"
                        className="hidden md:mt-2 md:block md:min-h-[20px]"
                      />
                    )}
                  </div>

                  {/* 3. Key Differentiator Chips */}
                  <div className={`mt-5 flex flex-wrap gap-2 ${morphClass}`}>
                    {tier.chips.map((chip) => (
                      <span
                        key={chip}
                        className={`inline-flex items-center rounded-full border px-3 py-1 font-sans text-xs font-semibold ${
                          tier.highlighted
                            ? "border-accent/25 bg-accent/10 text-deep"
                            : "border-hairline bg-paper text-deep"
                        }`}
                      >
                        {chip}
                      </span>
                    ))}
                  </div>

                  {/* 4. Differentiating Features */}
                  <div className={`mt-6 ${morphClass}`}>
                    <p className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      {tier.plusHeading || "Yang kamu dapat:"}
                    </p>
                    <ul className="mt-3 space-y-2.5 text-[14px] leading-snug text-midnight">
                      {tier.highlights.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              tier.highlighted ? "text-accent" : "text-deep"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Collapsible Shared Base Features (Invitation only) */}
                  {isInvitation ? (
                    <div className="mt-5 border-t border-hairline pt-4">
                      <button
                        type="button"
                        onClick={() => toggleBaseFeatures(tier.id)}
                        aria-expanded={baseExpanded}
                        className="flex w-full items-center justify-between text-left font-sans text-xs font-semibold text-midnight/80 hover:text-midnight"
                      >
                        <span>Fitur dasar semua paket</span>
                        <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                          <span>Lihat semua fitur</span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform duration-250 ${
                              baseExpanded ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                          baseExpanded
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <ul className="mt-3 space-y-2.5 text-[14px] text-ink-muted">
                            {BASE_FEATURES.map((baseItem) => (
                              <li
                                key={baseItem}
                                className="flex items-start gap-2.5"
                              >
                                <Check
                                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                                  aria-hidden="true"
                                />
                                <span>{baseItem}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {/* 5. Excluded Features */}
                  {tier.excluded && tier.excluded.length > 0 ? (
                    <ul
                      className={`mt-4 space-y-2.5 border-t border-hairline pt-4 text-[14px] text-ink-muted/75 ${morphClass}`}
                    >
                      {tier.excluded.map((exc) => (
                        <li key={exc} className="flex items-start gap-2.5">
                          <Minus
                            className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted/60"
                            aria-hidden="true"
                          />
                          <span>{exc}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                {/* 6. CTA Button */}
                <div
                  className={`mt-7 -mx-6 -mb-6 rounded-t-[16px] border-t px-6 pt-4 pb-6 sm:-mx-7 sm:-mb-7 sm:px-7 sm:pb-7 ${
                    tier.highlighted
                      ? "border-accent/20 bg-accent/[0.06]"
                      : "border-hairline/80 bg-paper/75"
                  }`}
                >
                  {tier.catalogHref ? (
                    <Link
                      href={tier.catalogHref}
                      className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] ${
                        tier.highlighted
                          ? "bg-accent text-white hover:bg-deep"
                          : "border border-deep/30 bg-white text-deep hover:border-deep hover:bg-deep hover:text-white"
                      }`}
                    >
                      <span>{tier.ctaLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <div className="space-y-2">
                      {tier.demoHref ? (
                        <Link
                          href={tier.demoHref}
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-deep/30 bg-white px-5 py-2 font-sans text-xs font-semibold uppercase tracking-wider text-deep transition-all hover:border-deep hover:bg-deep hover:text-white"
                        >
                          <span>Coba Live Demo</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                      <a
                        href={tierWaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackAmertaEvent("cta_whatsapp", {
                            source: `package_${tier.id}`,
                          })
                        }
                        className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 font-sans text-xs font-semibold uppercase tracking-wider transition-all active:scale-[0.98] ${
                          tier.highlighted
                            ? "bg-accent text-white hover:bg-deep"
                            : "border border-deep/30 bg-white text-deep hover:border-deep hover:bg-deep hover:text-white"
                        }`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tier.ctaLabel}</span>
                      </a>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Collapsible Comparison Table (Invitation only) + Chat Admin Link */}
        <div className="pkg-stagger-item mt-10 flex flex-col items-center gap-4">
          {isInvitation ? (
            <>
              <button
                type="button"
                onClick={() => setCompareOpen((o) => !o)}
                aria-expanded={compareOpen}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-midnight/20 bg-white px-6 py-2 font-sans text-xs font-semibold text-midnight transition-colors hover:bg-paper"
              >
                <span>Bandingkan semua fitur</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-250 ${
                    compareOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div
                className={`grid w-full transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  compareOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="mt-2 overflow-x-auto rounded-[6px] border border-hairline bg-white">
                    <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-hairline bg-paper/50">
                          <th className="px-5 py-3.5 font-sans text-xs font-semibold uppercase tracking-wider text-midnight">
                            Fitur Undangan
                          </th>
                          <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                            Classic
                          </th>
                          <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                            Premium
                          </th>
                          <th className="px-4 py-3.5 text-center font-serif text-base font-medium text-midnight">
                            Custom
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {COMPARISON_ROWS.map((row) => {
                          const renderCell = (val: string | boolean) => {
                            if (typeof val === "string") {
                              return (
                                <span className="font-sans text-xs font-semibold text-midnight">
                                  {val}
                                </span>
                              );
                            }
                            return val ? (
                              <Check
                                className="mx-auto h-4 w-4 text-midnight"
                                aria-label="Termasuk"
                              />
                            ) : (
                              <Minus
                                className="mx-auto h-4 w-4 text-ink-muted/50"
                                aria-label="Tidak termasuk"
                              />
                            );
                          };
                          return (
                            <tr
                              key={row.feature}
                              className="border-b border-hairline/70 last:border-0"
                            >
                              <td className="px-5 py-3 text-[14px] text-midnight">
                                {row.feature}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {renderCell(row.classic)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {renderCell(row.premium)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                {renderCell(row.custom)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          ) : null}

          <p className="pt-1 text-center text-sm text-ink-muted">
            Ada pertanyaan atau butuh penawaran khusus?{" "}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAmertaEvent("cta_whatsapp", {
                  source: "pricing_help_chat",
                })
              }
              className="font-semibold text-midnight underline underline-offset-4 hover:text-deep"
            >
              Chat admin
            </a>
          </p>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="paket-produk"
      data-header-theme="light"
      className={`scroll-mt-28 bg-white text-midnight ${
        isStandalonePage
          ? "pt-36 pb-28 sm:pt-40 sm:pb-32"
          : "border-b border-hairline py-24 sm:py-28"
      }`}
    >
      <div className="amerta-container">
        {/* Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-hairline pb-7">
          <div className="pkg-header-reveal">
            <span className="micro-label text-accent">
              PILIH PAKET &amp; LAYANAN
            </span>
            <h2 className="mt-3 text-editorial-display text-midnight">
              Pilih{" "}
              <span className="font-serif italic text-deep">paket</span>{" "}
              sesuai kebutuhanmu.
            </h2>
            <p className="mt-2.5 max-w-2xl text-sm text-ink-muted">
              {currentTabMeta.shortDesc}
            </p>
          </div>

          {/* Multi-Service Pill Switcher */}
          <div
            role="tablist"
            aria-label="Pilih kategori layanan dan paket"
            className="pkg-header-reveal grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center"
          >
            {SERVICE_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[42px] w-full items-center justify-center rounded-full border px-2.5 py-2 text-center font-mono text-[10px] font-medium uppercase leading-tight tracking-[0.06em] transition-colors sm:min-h-[40px] sm:w-auto sm:px-4 sm:text-[11px] sm:tracking-[0.08em] ${
                    isSelected
                      ? "border-deep bg-deep text-white shadow-sm"
                      : "border-hairline bg-paper/60 text-ink-muted hover:border-deep/40 hover:text-deep"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Switchable Content */}
        <div ref={contentRef} className="mt-8">
          {activeTab === "addons" ? (
            <div className="pkg-stagger-item rounded-[6px] border border-hairline bg-white p-6 sm:p-9">
              <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 lg:flex-row lg:items-center">
                <div>
                  <h3 className="font-serif text-2xl font-medium tracking-tight text-midnight sm:text-3xl">
                    ADD-ONS
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    Pilih kategori di bawah untuk melihat rincian fitur
                    tambahan.
                  </p>
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                  {ADDON_CATEGORIES.map((cat) => {
                    const active = addonCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setAddonCategory(cat.id)}
                        className={`flex min-h-[38px] w-full items-center justify-center rounded-full border px-2.5 py-1.5 text-center font-mono text-[10px] font-medium uppercase leading-tight tracking-wider transition-all sm:min-h-0 sm:w-auto sm:px-4 sm:text-[11px] ${
                          active
                            ? "border-deep bg-deep text-white"
                            : "border-hairline bg-white text-deep hover:border-accent/60 hover:text-accent"
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-5 lg:grid-cols-2">
                {visibleAddons.map((addon) => (
                  <div
                    key={addon.name}
                    className="rounded-[4px] border border-hairline/70 bg-white px-4 py-3.5"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-sm font-semibold text-midnight">
                        {addon.name}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex-1 border-b border-dashed border-midnight/20"
                      />
                      <span className="shrink-0 font-mono text-xs font-semibold text-midnight tabular-nums">
                        {addon.price}
                      </span>
                    </div>
                    {addon.note ? (
                      <p className="mt-1.5 text-xs italic leading-relaxed text-ink-muted">
                        Note: {addon.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-hairline pt-6 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-xs text-ink-muted">
                    Butuh kombinasi add-ons khusus? Konsultasikan langsung
                    dengan tim By Elve.
                  </p>
                  <p className="text-[11px] text-ink-muted/75">
                    * / ** / *SK: Syarat &amp; ketentuan berlaku menyesuaikan
                    kelengkapan materi dan antrean pengerjaan.
                  </p>
                </div>
                <a
                  href={addonsWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackAmertaEvent("cta_whatsapp", {
                      source: "addons_consult",
                    })
                  }
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-deep px-6 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Konsultasi Add-Ons</span>
                </a>
              </div>
            </div>
          ) : (
            renderTierGrid(activeTab)
          )}
        </div>
      </div>
    </section>
  );
}
