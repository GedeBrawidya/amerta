"use client";

import {
  ArrowUpRight,
  Check,
  Crown,
  FileSpreadsheet,
  MessageCircle,
  MonitorPlay,
  QrCode,
  ScanLine,
} from "lucide-react";
import Link from "next/link";
import { trackAmertaEvent } from "@/lib/analytics";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import type { SiteSettings } from "@/lib/types";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface GuestSystemCatalogDemosProps {
  settings: SiteSettings;
  compactHeader?: boolean;
}

export function GuestSystemCatalogDemos({
  settings,
  compactHeader = false,
}: GuestSystemCatalogDemosProps) {
  const waQrHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Tim Elve, saya tertarik memesan *Paket QR Check-In* (*Rp250rb/acara* — hingga 300 tamu). Mohon dibantu informasi aktivasi untuk acara kami. Terima kasih."
  );
  const waProHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Tim Elve, saya tertarik memesan *Paket Dashboard Tamu Pro* (*Rp550rb/acara* — hingga 1.000 tamu, VIP & Layar Sapaan). Boleh berkonsultasi mengenai detailnya? Terima kasih."
  );

  const lightLogoUrl = BRAND_LOGOS.lightTransparent;
  const darkLogoUrl = BRAND_LOGOS.darkTransparent;

  return (
    <div className="space-y-8">
      {!compactHeader && (
        <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
          <div>
            <span className="micro-label text-accent">
              GUESTBOOK &amp; QR SYSTEM · LIVE DEMO
            </span>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-midnight sm:text-3xl">
              2 Paket Sistem QR Tamu &amp;{" "}
              <span className="italic text-deep">Dashboard Pro</span>
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-muted">
              Otomatis terhubung ke daftar tamu undangan digital Elve kamu.
              Coba langsung simulasi scan QR kamera HP, tag VIP &amp; nomor meja,
              hingga layar sapaan TV resepsi.
            </p>
          </div>
          <Link
            href="/product?tab=guestbook-dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent hover:underline"
          >
            Panduan Step-by-Step <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        {/* CARD 1: QR CHECK-IN (Solid Linen Editorial Surface) */}
        <article className="group flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#092119]/15 bg-[#F6F1E7] shadow-[0_18px_40px_-24px_rgba(9,33,25,0.22)] transition-all duration-300 hover:border-[#1C4D3C]/40 hover:shadow-[0_24px_48px_-24px_rgba(9,33,25,0.3)]">
          <div className="flex flex-1 flex-col p-6 sm:p-8">
            {/* Eyebrow row: tier label + natural horizontal brand wordmark */}
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#1C4D3C]/20 bg-white px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1C4D3C]">
                <QrCode className="h-3 w-3" aria-hidden="true" />
                Paket 01 · Starter
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightLogoUrl}
                alt={BRAND_NAME}
                className="h-5 w-auto object-contain opacity-80"
              />
            </div>

            {/* Title & Price */}
            <div className="mt-6 flex flex-col gap-3 border-b border-[#092119]/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h4 className="font-serif text-[1.85rem] font-semibold leading-[1.08] tracking-tight text-[#092119] sm:text-[2.1rem]">
                  QR Check-In
                </h4>
                <p className="mt-1.5 text-sm text-[#092119]/65">
                  Registrasi cepat berbasis kamera HP
                </p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="font-sans text-3xl font-semibold leading-none tracking-tight text-[#1C4D3C] tabular-nums">
                  Rp250rb
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#092119]/55">
                  / acara · maks. 300 tamu
                </p>
              </div>
            </div>

            {/* Solid 3-spec strip */}
            <div className="mt-5 grid grid-cols-3 divide-x divide-[#092119]/10 rounded-2xl border border-[#092119]/10 bg-white/85">
              {[
                { icon: QrCode, label: "Kuota", value: "300 Tamu" },
                { icon: ScanLine, label: "Scanner", value: "Kamera HP" },
                { icon: FileSpreadsheet, label: "Laporan", value: "Excel/CSV" },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.label}
                    className="flex flex-col items-center gap-1 px-2 py-3 text-center"
                  >
                    <Icon className="h-4 w-4 text-[#1C4D3C]" aria-hidden="true" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#092119]/50">
                      {spec.label}
                    </span>
                    <span className="text-[11px] font-semibold text-[#092119] sm:text-xs">
                      {spec.value}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#092119]/75">
              Meja registrasi bebas antrean. Setiap nama tamu di undangan Anda
              otomatis mendapat E-Ticket QR unik yang bisa di-scan langsung
              menggunakan kamera HP penerima tamu.
            </p>

            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#092119]">
              {[
                "Terhubung otomatis ke daftar tamu undangan Elve",
                "Generate E-Ticket QR unik (PNG & Link) per nama tamu",
                "Scanner berbasis web (Android / iPhone tanpa install aplikasi)",
                "Pencatatan jam hadir real-time & buku tamu hadir",
                "1-klik Export laporan kehadiran ke Excel (.CSV)",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1C4D3C]/12 text-[#1C4D3C]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                  </span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#092119]/10 bg-white/70 p-5 sm:px-8">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/demo/qr-checkin"
                onClick={() =>
                  trackAmertaEvent("view_demo", {
                    product_id: "demo-qr-checkin",
                    product_name: "Paket QR Check-In",
                  })
                }
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#092119] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#E7DCCC] transition-colors hover:bg-[#1C4D3C]"
              >
                <span>Coba Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <a
                href={waQrHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#092119]/25 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#092119] transition-colors hover:border-[#092119] hover:bg-[#F6F1E7]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pesan Paket</span>
              </a>
            </div>
          </div>
        </article>

        {/* CARD 2: DASHBOARD TAMU PRO (Solid Obsidian Emerald Signature Surface) */}
        <article className="group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-[#A27A41]/45 bg-[#092119] text-[#E7DCCC] shadow-[0_24px_56px_-22px_rgba(9,33,25,0.6)] transition-all duration-300 hover:border-[#A27A41]/75">
          {/* Subtle top gold hairline accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[linear-gradient(90deg,#A27A41_0%,#E7DCCC_50%,#A27A41_100%)]"
          />

          <div className="relative z-10 flex flex-1 flex-col p-6 sm:p-8">
            {/* Eyebrow row: tier badge + natural horizontal brand wordmark */}
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#A27A41]/55 bg-[#A27A41]/18 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F7E7C4]">
                <Crown className="h-3 w-3 text-[#A27A41]" aria-hidden="true" />
                Paket 02 · Rekomendasi WO
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={darkLogoUrl}
                alt={BRAND_NAME}
                className="h-5 w-auto object-contain opacity-90"
              />
            </div>

            {/* Title & Price */}
            <div className="mt-6 flex flex-col gap-3 border-b border-white/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h4 className="font-serif text-[1.85rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-[2.1rem]">
                  Dashboard Pro
                </h4>
                <p className="mt-1.5 text-sm text-[#E7DCCC]/70">
                  Kontrol resepsi penuh + layar TV &amp; WO
                </p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="font-sans text-3xl font-semibold leading-none tracking-tight text-[#F7E7C4] tabular-nums">
                  Rp550rb
                </p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#E7DCCC]/60">
                  / acara · maks. 1.000 tamu
                </p>
              </div>
            </div>

            {/* Solid 3-spec strip */}
            <div className="mt-5 grid grid-cols-3 divide-x divide-white/12 rounded-2xl border border-white/12 bg-white/[0.06]">
              {[
                { icon: Crown, label: "Tagging", value: "VIP & Meja" },
                { icon: ScanLine, label: "Operator", value: "Multi-HP" },
                { icon: MonitorPlay, label: "Display", value: "Layar TV" },
              ].map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.label}
                    className="flex flex-col items-center gap-1 px-2 py-3 text-center"
                  >
                    <Icon className="h-4 w-4 text-[#A27A41]" aria-hidden="true" />
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#E7DCCC]/55">
                      {spec.label}
                    </span>
                    <span className="text-[11px] font-semibold text-white sm:text-xs">
                      {spec.value}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#E7DCCC]/80">
              Sistem manajemen resepsi skala penuh untuk pasangan &amp; Wedding
              Organizer: pengelompokan VIP &amp; nomor meja, multi-operator
              penerima tamu, validasi suvenir, hingga layar sapaan TV otomatis.
            </p>

            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#E7DCCC]/95">
              {[
                "Semua fitur QR Check-In dengan kuota hingga 1.000 undangan",
                "Kategori VIP / Keluarga / Sahabat, Nomor Meja & checklist suvenir",
                "Link khusus Multi-Operator WO (2–5 HP scan bersamaan real-time)",
                "Layar Sapaan Selamat Datang otomatis di TV / Proyektor gedung",
                "Import daftar tamu massal dari Excel / CSV & kirim WA",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#A27A41]/25 text-[#F7E7C4]">
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
                  </span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 border-t border-white/12 bg-black/20 p-5 sm:px-8">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/demo/dashboard-tamu-pro"
                onClick={() =>
                  trackAmertaEvent("view_demo", {
                    product_id: "demo-dashboard-pro",
                    product_name: "Paket Dashboard Tamu Pro",
                  })
                }
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#A27A41] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#b88d4e]"
              >
                <span>Coba Live Demo Pro</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <a
                href={waProHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#E7DCCC]/30 bg-white/8 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:border-white hover:bg-white/15"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pesan Paket Pro</span>
              </a>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
