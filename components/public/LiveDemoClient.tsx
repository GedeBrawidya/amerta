"use client";

import {
  Calendar,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { claimPromoCouponAction } from "@/app/(public)/catalog/promo-actions";
import { getEffectivePrice, getStyleLabel } from "@/lib/catalog-logic";
import { computeCouponDiscountedPrice } from "@/lib/promo-coupon";
import type { Product, PromoCoupon, SiteSettings } from "@/lib/types";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatRupiahNumber,
  getProductWhatsAppUrl,
} from "@/lib/whatsapp";

interface LiveDemoClientProps {
  product: Product;
  settings: SiteSettings;
  referenceTime: string;
}

export function LiveDemoClient({
  product,
  settings,
  referenceTime,
}: LiveDemoClientProps) {
  const [opened, setOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [rsvpSent, setRsvpSent] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [attendance, setAttendance] = useState("Hadir");
  const [wish, setWish] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<PromoCoupon | null>(null);

  useEffect(() => {
    try {
      const savedCode = window.sessionStorage.getItem("elve_claimed_promo_code");
      if (!savedCode) return;
      void claimPromoCouponAction(savedCode).then((res) => {
        if (res.valid) {
          setAppliedCoupon(res.coupon);
        } else {
          window.sessionStorage.removeItem("elve_claimed_promo_code");
        }
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  const isDarkTheme =
    product.gaya.includes("luxury") ||
    product.gaya.includes("jawa") ||
    product.gaya.includes("custom");

  const primaryImage =
    product.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-ivory-clean.jpg";
  const baseEffectivePrice = getEffectivePrice(product, referenceTime);
  const couponResult = computeCouponDiscountedPrice(
    baseEffectivePrice,
    product,
    appliedCoupon
  );
  const effectivePrice = couponResult.eligible
    ? couponResult.finalPrice
    : baseEffectivePrice;
  const waUrl =
    couponResult.eligible && appliedCoupon
      ? buildWhatsAppUrl(
          settings.whatsapp_number,
          `Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *${product.nama}* dengan kode promo *${appliedCoupon.code}* (harga setelah promo: *Rp${formatRupiahNumber(effectivePrice)}*, normal Rp${formatRupiahNumber(baseEffectivePrice)}). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
        )
      : getProductWhatsAppUrl(settings, product, referenceTime);

  return (
    <div
      className={`min-h-screen pt-18 ${
        isDarkTheme
          ? "bg-midnight text-white"
          : "bg-surface-soft text-midnight"
      }`}
    >
      {/* Floating Demo Banner */}
      <div className="sticky top-18 z-20 border-b border-ice/20 bg-deep/95 px-4 py-2.5 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-ice/20 px-2.5 py-0.5 font-semibold text-ice">
              Live Demo
            </span>
            <span>
              Tema <strong>{product.nama}</strong> ·{" "}
              {formatRupiah(effectivePrice)}
              {couponResult.eligible && appliedCoupon ? (
                <>
                  {" "}
                  <span className="text-ice/60 line-through">
                    {formatRupiah(baseEffectivePrice)}
                  </span>{" "}
                  <span className="rounded bg-accent/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {appliedCoupon.code}
                  </span>
                </>
              ) : null}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/catalog"
              className="rounded-full border border-ice/35 px-3 py-1.5 text-xs font-medium text-ice hover:bg-white/10"
            >
              Kembali ke Katalog
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-ice hover:text-midnight"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pesan Desain Ini</span>
            </a>
          </div>
        </div>
      </div>

      {/* Invitation Cover / Opened Content */}
      <div className="mx-auto max-w-xl px-4 py-10 sm:py-14">
        <AnimatePresence mode="wait">
          {!opened ? (
            <motion.div
              key="cover"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`overflow-hidden rounded-3xl border p-7 text-center shadow-2xl sm:p-10 ${
                isDarkTheme
                  ? "border-ice/25 bg-gradient-to-b from-midnight to-deep"
                  : "border-ice bg-white"
              }`}
            >
              <div className="mx-auto relative h-56 w-44 overflow-hidden rounded-2xl border border-ice/30 shadow-lg">
                <Image
                  src={primaryImage}
                  alt={product.nama}
                  fill
                  sizes="176px"
                  className="object-cover"
                />
              </div>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                {product.gaya.map((st) => getStyleLabel(st)).join(" · ")}
              </p>
              <h1 className="mt-3 font-serif text-4xl font-semibold">
                Nadia &amp; Raka
              </h1>
              <p
                className={`mt-2 text-sm ${
                  isDarkTheme ? "text-ice/80" : "text-midnight/70"
                }`}
              >
                Minggu, 20 Desember 2026 · Jakarta
              </p>
              <div
                className={`mt-6 rounded-2xl border px-4 py-3 text-xs ${
                  isDarkTheme
                    ? "border-ice/20 bg-white/5 text-ice/90"
                    : "border-ice bg-surface-soft text-deep"
                }`}
              >
                Kepada Yth. Bapak/Ibu/Saudara/i{" "}
                <strong>Tamu Kehormatan</strong>
              </div>
              <button
                type="button"
                onClick={() => setOpened(true)}
                className="mt-7 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.98]"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>Buka Undangan</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="inside"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div
                className={`rounded-3xl border p-7 text-center shadow-xl sm:p-9 ${
                  isDarkTheme
                    ? "border-ice/20 bg-white/[0.04]"
                    : "border-ice bg-white"
                }`}
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setMusicOn((m) => !m)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ice/30 px-3 py-1 text-xs"
                  >
                    {musicOn ? (
                      <Music className="h-3.5 w-3.5 text-accent" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5" />
                    )}
                    <span>{musicOn ? "Musik Aktif" : "Musik Dijeda"}</span>
                  </button>
                </div>
                <p className="text-xs uppercase tracking-[0.22em] text-accent">
                  The Wedding Of
                </p>
                <h2 className="mt-2 font-serif text-4xl font-semibold">
                  Nadia Putri &amp; Raka Pratama
                </h2>
                <p
                  className={`mt-3 text-sm leading-relaxed ${
                    isDarkTheme ? "text-ice/80" : "text-midnight/70"
                  }`}
                >
                  Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami
                  mengundang Anda menghadiri momen sakral pernikahan kami.
                </p>

                <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div
                    className={`rounded-2xl border p-4 text-left ${
                      isDarkTheme
                        ? "border-ice/20 bg-midnight/60"
                        : "border-ice bg-surface-soft"
                    }`}
                  >
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                      <Calendar className="h-4 w-4" /> Akad Nikah
                    </p>
                    <p className="mt-2 font-serif text-lg font-semibold">
                      09.00 – 10.30 WIB
                    </p>
                    <p className="mt-1 text-xs opacity-75">
                      Pendopo Kencana, Jakarta Selatan
                    </p>
                  </div>
                  <div
                    className={`rounded-2xl border p-4 text-left ${
                      isDarkTheme
                        ? "border-ice/20 bg-midnight/60"
                        : "border-ice bg-surface-soft"
                    }`}
                  >
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                      <MapPin className="h-4 w-4" /> Resepsi
                    </p>
                    <p className="mt-2 font-serif text-lg font-semibold">
                      11.30 – 14.30 WIB
                    </p>
                    <p className="mt-1 text-xs opacity-75">
                      Grand Glasshouse Ballroom
                    </p>
                  </div>
                </div>
              </div>

              {/* Interactive RSVP Demo */}
              <div
                className={`rounded-3xl border p-7 shadow-xl ${
                  isDarkTheme
                    ? "border-ice/20 bg-white/[0.04]"
                    : "border-ice bg-white"
                }`}
              >
                <h3 className="font-serif text-2xl font-semibold">
                  Konfirmasi Kehadiran (RSVP)
                </h3>
                {rsvpSent ? (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl bg-accent/20 p-4 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-accent shrink-0" />
                    <span>
                      Terima kasih {guestName || "Tamu"}! Status ({attendance})
                      berhasil disimulasikan di live demo.
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setRsvpSent(true);
                    }}
                    className="mt-4 space-y-3"
                  >
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Nama Lengkap Anda"
                      className="w-full rounded-xl border border-ice/40 bg-transparent px-4 py-3 text-sm focus:border-accent focus:outline-none"
                    />
                    <select
                      value={attendance}
                      onChange={(e) => setAttendance(e.target.value)}
                      className="w-full rounded-xl border border-ice/40 bg-midnight/90 px-4 py-3 text-sm text-white focus:border-accent focus:outline-none"
                    >
                      <option value="Hadir">Ya, Saya Akan Hadir</option>
                      <option value="Berhalangan">Maaf, Berhalangan Hadir</option>
                    </select>
                    <textarea
                      rows={3}
                      value={wish}
                      onChange={(e) => setWish(e.target.value)}
                      placeholder="Tuliskan ucapan & doa restu..."
                      className="w-full rounded-xl border border-ice/40 bg-transparent px-4 py-3 text-sm focus:border-accent focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[46px] w-full rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Kirim RSVP Demo
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
