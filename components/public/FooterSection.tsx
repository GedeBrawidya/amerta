"use client";

import { ArrowUp, Clock, Mail, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { trackAmertaEvent } from "@/lib/analytics";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import type { SiteSettings } from "@/lib/types";
import {
  getGeneralWhatsAppUrl,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp";

interface FooterSectionProps {
  settings: SiteSettings;
}

const FOOTER_NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/catalog", label: "Catalog" },
  { href: "/product", label: "Product" },
  { href: "/#faq", label: "FAQ" },
  { href: "/#review", label: "Review" },
];

export function FooterSection({ settings }: FooterSectionProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isProduct = pathname === "/product";
  const waUrl = getGeneralWhatsAppUrl(settings);
  const logoSrc = BRAND_LOGOS.darkTransparent;

  const handleBackToTopHome = () => {
    window.dispatchEvent(new CustomEvent("amerta:back-to-home"));
  };

  const handleFooterNavClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    const targetPath = href.split("#")[0] || "/";
    if (targetPath !== pathname) {
      e.preventDefault();
      window.dispatchEvent(
        new CustomEvent("amerta:route-transition", { detail: { href } })
      );
    }
  };

  return (
    <div
      className={
        isHome
          ? "bg-midnight"
          : isProduct
            ? "bg-[#0a0a0a]"
            : "bg-paper pt-4 sm:pt-6"
      }
    >
      <footer
        data-header-theme="dark"
        className={`relative overflow-hidden text-white ${
          isHome
            ? "bg-[linear-gradient(180deg,#092119_0%,#0E2E23_35%,#1C4D3C_100%)]"
            : isProduct
              ? "rounded-t-[28px] border-t border-white/10 bg-[linear-gradient(180deg,#112920_0%,#0D241C_52%,#092119_100%)] sm:rounded-t-[40px]"
              : "rounded-t-[28px] border-t border-ice/15 bg-[linear-gradient(180deg,#1C4D3C_0%,#133A2C_52%,#092119_100%)] sm:rounded-t-[40px]"
        }`}
      >
        {/* Subtle top gradient sheen tailored to adjacent section */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 ${
            isHome
              ? "h-24 bg-[linear-gradient(180deg,rgba(9,33,25,1)_0%,rgba(9,33,25,0)_100%)]"
              : isProduct
                ? "h-24 bg-[linear-gradient(180deg,rgba(255,255,255,0.04)_0%,rgba(17,41,32,0)_100%)]"
                : "h-28 bg-[linear-gradient(180deg,rgba(231,220,204,0.12)_0%,rgba(28,77,60,0)_100%)]"
          }`}
        />
        {/* Subtle champagne gold ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-[10%] h-64 w-64 rounded-full bg-[#A27A41]/12 blur-3xl"
        />

      <div className="amerta-container relative z-10 pt-20 pb-10">
        {/* Upper Asymmetric Conversion Block (1.15fr : 1fr) */}
        <div className="grid grid-cols-1 gap-8 border-b border-ice/20 pb-14 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="micro-label text-accent">
              BY ELVE
            </span>
            <h2 className="mt-4 text-editorial-display text-white">
              {settings.footer_cta_title}
            </h2>
          </div>

          <div className="flex flex-col items-start lg:col-span-5 lg:items-end lg:text-right">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAmertaEvent("cta_whatsapp", { source: "footer_hero_cta" })
              }
              className="inline-flex min-h-[52px] items-center justify-center gap-3 rounded-full bg-accent px-8 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-ice hover:text-midnight active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{settings.cta_footer_text}</span>
            </a>
          </div>
        </div>

        {/* Middle Columns */}
        <div className="grid grid-cols-1 gap-10 border-b border-ice/20 py-12 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="relative h-14 w-44 overflow-hidden rounded-[2px] sm:h-16 sm:w-48">
                <Image
                  src={logoSrc}
                  alt={BRAND_NAME}
                  fill
                  sizes="192px"
                  className="object-contain object-left"
                />
              </div>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-ice/75">
              {settings.tagline}
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="micro-label text-ice/75">Navigasi</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/85">
              {FOOTER_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(e) => handleFooterNavClick(e, item.href)}
                    className="inline-flex min-h-[34px] items-center hover:text-ice transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="micro-label text-ice/75">Kontak</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/85">
              <li>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackAmertaEvent("cta_whatsapp", { source: "footer_contact" })
                  }
                  className="inline-flex items-center gap-2.5 hover:text-ice transition-colors"
                >
                  <MessageCircle className="h-4 w-4 text-ice" aria-hidden="true" />
                  <span>+{normalizeWhatsAppNumber(settings.whatsapp_number)}</span>
                </a>
              </li>
              <li>
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-ice transition-colors"
                >
                  <svg
                    className="h-4 w-4 text-ice"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-2.5 hover:text-ice transition-colors"
                >
                  <Mail className="h-4 w-4 text-ice" aria-hidden="true" />
                  <span>{settings.email}</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between gap-6 lg:col-span-3 lg:items-end lg:text-right">
            <div>
              <h3 className="micro-label text-ice/75">Jam Layanan</h3>
              <p className="mt-4 inline-flex items-start gap-2 text-sm text-white/85">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-ice"
                  aria-hidden="true"
                />
                <span>{settings.service_hours}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleBackToTopHome}
              className="inline-flex min-h-[42px] w-fit items-center gap-2 rounded-full border border-ice/35 bg-white/5 px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-ice transition-colors hover:border-accent hover:bg-accent hover:text-white"
            >
              <span>Kembali ke Atas</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Copyright Hairline */}
        <div className="mt-7 flex flex-col items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-wider text-ice/65 sm:flex-row">
          <p>{settings.copyright_text}</p>
          <p>MULAI RP69RB · JADI 10 MENIT · AKTIF HINGGA 1 TAHUN · PORTAL KLIEN MANDIRI</p>
        </div>
      </div>
      </footer>
    </div>
  );
}
