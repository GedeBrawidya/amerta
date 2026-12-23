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
    "Halo Elve, saya tertarik memesan *Paket QR Check-In* (Rp250rb/acara). Boleh dibantu hubungkan ke undangan kami?"
  );
  const waProHref = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Elve, saya tertarik memesan *Paket Dashboard Tamu Pro* (Rp550rb/acara). Boleh konsultasi detailnya?"
  );

  const lightLogoUrl = settings.logo_url || settings.footer_logo_url || null;
  const darkLogoUrl = settings.footer_logo_url || settings.logo_url || null;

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* CARD 1: QR CHECK-IN */}
        <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-hairline bg-white p-6 shadow-xs transition hover:border-deep/40 sm:p-7">
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-hairline bg-paper p-2 text-deep">
                  {lightLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={lightLogoUrl}
                      alt={settings.brand_name || "Logo"}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <QrCode className="h-6 w-6" />
                  )}
                </span>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
                    Paket 01 · Starter Event
                  </p>
                  <h4 className="font-serif text-2xl font-bold text-midnight">
                    QR Check-In Tamu
                  </h4>
                </div>
              </div>
              <div className="text-right">
                <p className="font-serif text-2xl font-bold text-deep">
                  Rp250rb
                </p>
                <p className="font-mono text-[10px] uppercase text-ink-muted">
                  / Acara · Maks. 300 Tamu
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-ink-muted">
              Meja registrasi bebas antrean. Setiap nama tamu di undangan Anda
              otomatis mendapat E-Ticket QR unik yang bisa di-scan langsung
              menggunakan kamera HP penerima tamu.
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { icon: QrCode, text: "Hingga 300 Tamu" },
                { icon: ScanLine, text: "Scan Kamera HP" },
                { icon: FileSpreadsheet, text: "Export Excel / CSV" },
              ].map((chip) => {
                const Icon = chip.icon;
                return (
                  <span
                    key={chip.text}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-paper px-3 py-1 text-xs font-medium text-midnight"
                  >
                    <Icon className="h-3.5 w-3.5 text-deep" />
                    {chip.text}
                  </span>
                );
              })}
            </div>

            <ul className="space-y-2 border-t border-hairline pt-4 text-xs text-midnight">
              {[
                "Terhubung otomatis ke daftar tamu undangan pernikahan Elve",
                "Generate E-Ticket QR unik (PNG & Link) per nama tamu",
                "Scanner berbasis web (kamera HP Android / iPhone tanpa aplikasi)",
                "Pencatatan jam hadir real-time & buku tamu hadir",
                "1-klik Export laporan kehadiran ke Microsoft Excel (.CSV)",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-deep" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              href="/demo/qr-checkin"
              onClick={() =>
                trackAmertaEvent("view_demo", {
                  product_id: "demo-qr-checkin",
                  product_name: "Paket QR Check-In",
                })
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-deep px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-midnight"
            >
              <span>Coba Live Demo</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href={waQrHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-deep/30 bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-deep transition hover:border-deep hover:bg-paper"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Pesan Paket</span>
            </a>
          </div>
        </article>

        {/* CARD 2: DASHBOARD TAMU PRO */}
        <article className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#A27A41]/40 bg-[#092119] p-6 text-[#E7DCCC] shadow-md sm:p-7">
          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-[#A27A41]/40 bg-white/5 p-2 text-[#A27A41]">
                  {darkLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={darkLogoUrl}
                      alt={settings.brand_name || "Logo"}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Crown className="h-6 w-6" />
                  )}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#A27A41]">
                      Paket 02 · Rekomendasi WO
                    </p>
                  </div>
                  <h4 className="font-serif text-2xl font-bold text-white">
                    Dashboard Tamu Pro
                  </h4>
                </div>
              </div>
              <div className="text-right">
                <p className="font-serif text-2xl font-bold text-[#F7E7C4]">
                  Rp550rb
                </p>
                <p className="font-mono text-[10px] uppercase text-[#E7DCCC]/70">
                  / Acara · Maks. 1.000 Tamu
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#E7DCCC]/80">
              Sistem manajemen resepsi skala penuh untuk pasangan &amp; Wedding
              Organizer: pengelompokan VIP &amp; nomor meja, multi-operator
              penerima tamu, validasi suvenir, hingga layar sapaan TV otomatis.
            </p>

            <div className="flex flex-wrap gap-2">
              {[
                { icon: Crown, text: "VIP & Nomor Meja" },
                { icon: ScanLine, text: "Multi-Operator WO" },
                { icon: MonitorPlay, text: "Layar Sapaan TV" },
              ].map((chip) => {
                const Icon = chip.icon;
                return (
                  <span
                    key={chip.text}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#A27A41]" />
                    {chip.text}
                  </span>
                );
              })}
            </div>

            <ul className="space-y-2 border-t border-white/15 pt-4 text-xs text-[#E7DCCC]/90">
              {[
                "Semua fitur QR Check-In dengan kuota hingga 1.000 undangan",
                "Kategori VIP / Keluarga / Sahabat, Nomor Meja & checklist suvenir",
                "Link khusus Multi-Operator WO (2–5 HP scan bersamaan real-time)",
                "Layar Sapaan Selamat Datang otomatis di TV / Proyektor gedung",
                "Import daftar tamu massal langsung dari Excel / CSV & kirim WA",
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A27A41]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Link
              href="/demo/dashboard-tamu-pro"
              onClick={() =>
                trackAmertaEvent("view_demo", {
                  product_id: "demo-dashboard-pro",
                  product_name: "Paket Dashboard Tamu Pro",
                })
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#A27A41] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#b88d4e]"
            >
              <span>Coba Live Demo Pro</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href={waProHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-white/20"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Pesan Paket Pro</span>
            </a>
          </div>
        </article>
      </div>
    </div>
  );
}
