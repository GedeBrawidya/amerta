"use client";

import {
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { ClientGuestItem } from "@/lib/types";
import {
  getDefaultWelcomeConfig,
  WELCOME_THEMES,
  type WelcomeScreenConfig,
  type WelcomeThemeId,
} from "@/lib/welcome-screen-config";

interface WelcomeScreenViewProps {
  clientLabel: string;
  activeGuest: ClientGuestItem | null;
  activeGuestKey?: string | number | null;
  /** Optional override duration in seconds (e.g. shorter when more guests are queued). */
  activeDurationSeconds?: number;
  queueCount?: number;
  onIdle?: () => void;
  onSimulateScan?: () => void;
  defaultPhotoUrl?: string;
  config: WelcomeScreenConfig;
  onChangeConfig: (next: WelcomeScreenConfig) => void;
  onClose?: () => void;
  isOverlay?: boolean;
}

function formatTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WelcomeScreenView({
  clientLabel,
  activeGuest,
  activeGuestKey,
  activeDurationSeconds,
  queueCount = 0,
  onIdle,
  onSimulateScan,
  defaultPhotoUrl = "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg",
  config,
  onChangeConfig,
  onClose,
  isOverlay = false,
}: WelcomeScreenViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const hideControlsTimerRef = useRef<number | null>(null);

  const theme = WELCOME_THEMES[config.theme] ?? WELCOME_THEMES.emerald;
  const displaySeconds =
    config.guestDisplaySeconds >= 3 ? config.guestDisplaySeconds : 10;
  const effectiveDurationSeconds =
    activeDurationSeconds && activeDurationSeconds > 0
      ? activeDurationSeconds
      : displaySeconds;

  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (fs) {
        setControlsVisible(false);
        setSettingsOpen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Auto-advance queue or return to Idle screen after `effectiveDurationSeconds`
  useEffect(() => {
    if (!activeGuest) return;
    const timerId = window.setTimeout(() => {
      onIdle?.();
    }, effectiveDurationSeconds * 1000);
    return () => window.clearTimeout(timerId);
  }, [activeGuest, activeGuestKey, effectiveDurationSeconds, onIdle]);

  // In fullscreen mode, reveal controls briefly only when mouse moves
  const handlePointerActivity = () => {
    if (!isFullscreen) return;
    setControlsVisible(true);
    if (hideControlsTimerRef.current) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    hideControlsTimerRef.current = window.setTimeout(() => {
      if (!settingsOpen) {
        setControlsVisible(false);
      }
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  };

  const handleSwitchMode = (mode: "invitation" | "wo-custom") => {
    const defaults = getDefaultWelcomeConfig(clientLabel, mode, defaultPhotoUrl);
    onChangeConfig({
      ...defaults,
      theme: config.theme,
      couplePhotoUrl: config.couplePhotoUrl || defaultPhotoUrl,
      showIdlePhoto: config.showIdlePhoto,
      guestDisplaySeconds: config.guestDisplaySeconds,
      showCategory: config.showCategory,
      showTable: config.showTable,
      showCheckInTime: config.showCheckInTime,
      showFrameBorder: config.showFrameBorder,
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChangeConfig({ ...config, couplePhotoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const effectiveTitle =
    config.sourceMode === "invitation"
      ? clientLabel
      : config.eventTitle.trim() || clientLabel;

  const photoSrc = config.couplePhotoUrl.trim() || defaultPhotoUrl;
  const showFloatingControls = !isFullscreen || controlsVisible || settingsOpen;

  return (
    <div
      onMouseMove={handlePointerActivity}
      className={`${
        isOverlay
          ? "fixed inset-0 z-50 h-screen w-screen"
          : "relative min-h-screen w-full"
      } flex flex-col items-center justify-between overflow-hidden px-8 py-9 text-center transition-colors duration-300 sm:px-16 sm:py-12 ${theme.bgClass} ${theme.textClass}`}
    >
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: theme.radialGlow }}
      />

      {/* Editorial Frame Border */}
      {config.showFrameBorder && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-5 rounded-2xl border sm:inset-9 ${theme.borderClass}`}
        />
      )}

      {/* Floating Top-Right Controls — Completely hidden during idle fullscreen TV */}
      <div
        className={`fixed right-6 top-6 z-30 flex items-center gap-2 transition-opacity duration-300 sm:right-12 sm:top-10 ${
          showFloatingControls
            ? "opacity-90 hover:opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider backdrop-blur-xs transition ${theme.controlClass}`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Kustomisasi</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider backdrop-blur-xs transition ${theme.controlClass}`}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar Penuh</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Layar Penuh</span>
            </>
          )}
        </button>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider backdrop-blur-xs transition ${theme.controlClass}`}
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        )}
      </div>

      {/* Centered Top Label — extra top padding on narrow screens so floating controls never overlap */}
      <div className="relative z-10 flex w-full justify-center pt-12 sm:pt-14 md:pt-1">
        <span
          className={`font-mono text-[11px] uppercase tracking-[0.34em] sm:text-xs ${theme.accentTextClass}`}
        >
          {config.topLabel || "The Wedding Celebration"}
        </span>
      </div>

      {/* Main Centered Display: Active Guest (10s) OR Idle Couple Photo + Name */}
      <div className="relative z-10 my-auto flex w-full max-w-5xl flex-col items-center px-4 py-6">
        <AnimatePresence mode="wait">
          {activeGuest ? (
            <motion.div
              key={`${activeGuest.id}-${activeGuestKey ?? activeGuest.checkedInAt ?? "in"}`}
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center space-y-6 sm:space-y-7"
            >
              <p
                className={`font-mono text-xs uppercase tracking-[0.34em] sm:text-sm ${theme.accentTextClass}`}
              >
                {config.greetingText}
              </p>

              <h1
                className={`font-serif text-5xl font-medium leading-[1.08] tracking-tight sm:text-7xl lg:text-8xl ${theme.textClass}`}
              >
                {activeGuest.name}
              </h1>

              {(config.showCategory ||
                config.showTable ||
                config.showCheckInTime) && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 sm:gap-4">
                  {config.showCategory && activeGuest.category && (
                    <span
                      className={`rounded-full px-6 py-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] sm:text-sm ${theme.badgeClass}`}
                    >
                      Tamu {activeGuest.category}
                    </span>
                  )}
                  {config.showTable && activeGuest.tableNumber && (
                    <span
                      className={`rounded-full px-6 py-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] sm:text-sm ${theme.tableBadgeClass}`}
                    >
                      Meja {activeGuest.tableNumber}
                    </span>
                  )}
                  {config.showCheckInTime && activeGuest.checkedInAt && (
                    <span
                      className={`rounded-full border px-5 py-2 font-mono text-xs tracking-wider sm:text-sm ${theme.borderClass} ${theme.mutedTextClass}`}
                    >
                      Hadir {formatTime(activeGuest.checkedInAt)}
                    </span>
                  )}
                </div>
              )}

              {/* Subtle countdown hairline (matches active queue duration) */}
              <div className="mt-4 flex flex-col items-center gap-2">
                <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    key={`bar-${activeGuest.id}-${activeGuestKey ?? ""}-${effectiveDurationSeconds}`}
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{
                      duration: effectiveDurationSeconds,
                      ease: "linear",
                    }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full bg-[#C59B5F]/80"
                  />
                </div>
                {queueCount > 0 && (
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.2em] ${theme.mutedTextClass}`}
                  >
                    +{queueCount} tamu berikutnya
                  </span>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle-couple"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center space-y-5 sm:space-y-6"
            >
              {config.showIdlePhoto && photoSrc && (
                <div
                  className={`relative h-48 w-36 overflow-hidden rounded-t-full rounded-b-2xl border p-1.5 shadow-2xl sm:h-64 sm:w-48 lg:h-72 lg:w-56 ${theme.borderClass}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoSrc}
                    alt={effectiveTitle}
                    className="h-full w-full rounded-t-full rounded-b-xl object-cover object-top"
                  />
                </div>
              )}

              <div className="space-y-2.5">
                <h1
                  className={`font-serif text-5xl italic leading-tight sm:text-6xl lg:text-7xl ${theme.textClass}`}
                >
                  {effectiveTitle}
                </h1>
                <p className={`text-xs sm:text-sm ${theme.mutedTextClass}`}>
                  {config.standbySubtitle}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Centered Footer */}
      <div
        className={`relative z-10 font-serif text-sm italic sm:text-base ${theme.mutedTextClass}`}
      >
        {config.footerText || effectiveTitle}
      </div>

      {/* Slide-over Customization Panel */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-[#DDD2C1] bg-[#FAF8F4] text-left text-[#092119] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#DDD2C1] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E6932]">
                  Pengaturan Display TV
                </p>
                <h2 className="font-serif text-lg font-semibold">
                  Kustomisasi Layar Sapaan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg border border-[#DDD2C1] p-1.5 text-[#092119] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-xs">
              {/* Quick Test Controls */}
              {(onSimulateScan || onIdle) && (
                <div className="grid grid-cols-2 gap-2">
                  {onSimulateScan && (
                    <button
                      type="button"
                      onClick={onSimulateScan}
                      className="rounded-lg bg-[#092119] px-3 py-2 text-xs font-medium text-[#F7F3EC] hover:bg-[#1C4D3C]"
                    >
                      Tes Scan Tamu
                    </button>
                  )}
                  {onIdle && (
                    <button
                      type="button"
                      onClick={onIdle}
                      className="rounded-lg border border-[#DDD2C1] bg-white px-3 py-2 text-xs font-medium text-[#092119] hover:border-[#092119]/40"
                    >
                      Lihat Idle
                    </button>
                  )}
                </div>
              )}

              {/* Source Mode */}
              <div className="space-y-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                  Sumber Data Acara
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("invitation")}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      config.sourceMode === "invitation"
                        ? "border-[#092119] bg-[#092119] text-[#F7F3EC]"
                        : "border-[#DDD2C1] bg-white text-[#092119] hover:border-[#092119]/40"
                    }`}
                  >
                    <p className="font-semibold">Link Undangan</p>
                    <p
                      className={`mt-0.5 text-[10px] ${
                        config.sourceMode === "invitation"
                          ? "text-[#E7DCCC]/80"
                          : "text-[#5B6B58]"
                      }`}
                    >
                      Otomatis data mempelai
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("wo-custom")}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      config.sourceMode === "wo-custom"
                        ? "border-[#092119] bg-[#092119] text-[#F7F3EC]"
                        : "border-[#DDD2C1] bg-white text-[#092119] hover:border-[#092119]/40"
                    }`}
                  >
                    <p className="font-semibold">Mode WO / Custom</p>
                    <p
                      className={`mt-0.5 text-[10px] ${
                        config.sourceMode === "wo-custom"
                          ? "text-[#E7DCCC]/80"
                          : "text-[#5B6B58]"
                      }`}
                    >
                      Bebas atur judul &amp; brand
                    </p>
                  </button>
                </div>
              </div>

              {/* Couple Photo Upload for Idle Screen */}
              <div className="space-y-2 border-t border-[#DDD2C1] pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                  Foto Pengantin (Mode Idle)
                </p>
                <div className="flex items-center gap-3">
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-t-full rounded-b-md border border-[#DDD2C1] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoSrc}
                      alt="Preview"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD2C1] bg-white px-3 py-1.5 text-xs font-medium text-[#092119] hover:border-[#092119]/40">
                      <Upload className="h-3.5 w-3.5" />
                      Ganti Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-[10px] text-[#5B6B58]">
                      Muncul saat tidak ada tamu yang di-scan.
                    </p>
                  </div>
                </div>
              </div>

              {/* Duration Timer */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                    Durasi Tampil Nama Tamu
                  </label>
                  <span className="font-mono text-xs font-semibold text-[#092119]">
                    {displaySeconds} detik
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={displaySeconds}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      guestDisplaySeconds: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#092119]"
                />
                <p className="text-[10px] text-[#5B6B58]">
                  Otomatis kembali ke mode idle setelah {displaySeconds} detik
                  jika tidak ada scan baru.
                </p>
              </div>

              {/* Theme Picker */}
              <div className="space-y-2 border-t border-[#DDD2C1] pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                  Tema Warna Layar
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(WELCOME_THEMES) as WelcomeThemeId[]).map(
                    (id) => {
                      const t = WELCOME_THEMES[id];
                      const active = config.theme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            onChangeConfig({ ...config, theme: id })
                          }
                          className={`rounded-xl border p-2 text-center transition ${
                            active
                              ? "border-[#092119] ring-1 ring-[#092119]"
                              : "border-[#DDD2C1] hover:border-[#092119]/40"
                          }`}
                        >
                          <div
                            className={`mx-auto mb-1.5 h-6 w-full rounded-md border border-black/10 ${t.bgClass}`}
                          />
                          <span className="block text-[10px] font-medium leading-tight">
                            {t.label.split(" ")[0]}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Editable Text Fields */}
              <div className="space-y-3 border-t border-[#DDD2C1] pt-4">
                <div>
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                    Label Atas
                  </label>
                  <input
                    type="text"
                    value={config.topLabel}
                    onChange={(e) =>
                      onChangeConfig({ ...config, topLabel: e.target.value })
                    }
                    placeholder="The Wedding Celebration"
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DDD2C1] bg-white px-3 text-xs"
                  />
                </div>

                {config.sourceMode === "wo-custom" && (
                  <div>
                    <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                      Judul Acara / Nama Mempelai
                    </label>
                    <input
                      type="text"
                      value={config.eventTitle}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          eventTitle: e.target.value,
                        })
                      }
                      placeholder={clientLabel}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DDD2C1] bg-white px-3 text-xs"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                    Kalimat Sapaan (Saat Scan)
                  </label>
                  <input
                    type="text"
                    value={config.greetingText}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        greetingText: e.target.value,
                      })
                    }
                    placeholder="Selamat Datang"
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DDD2C1] bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                    Subjudul Idle
                  </label>
                  <input
                    type="text"
                    value={config.standbySubtitle}
                    onChange={(e) =>
                      onChangeConfig({
                        ...config,
                        standbySubtitle: e.target.value,
                      })
                    }
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DDD2C1] bg-white px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                    Teks Footer / Kredit WO
                  </label>
                  <input
                    type="text"
                    value={config.footerText}
                    onChange={(e) =>
                      onChangeConfig({ ...config, footerText: e.target.value })
                    }
                    placeholder="Nama Mempelai / Brand WO"
                    className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DDD2C1] bg-white px-3 text-xs"
                  />
                </div>
              </div>

              {/* Display Toggles */}
              <div className="space-y-2.5 border-t border-[#DDD2C1] pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B6B58]">
                  Elemen yang Ditampilkan
                </p>
                {[
                  { key: "showIdlePhoto" as const, label: "Foto pengantin saat idle" },
                  {
                    key: "showCategory" as const,
                    label: "Badge kategori (VIP / Keluarga)",
                  },
                  { key: "showTable" as const, label: "Nomor meja tamu" },
                  { key: "showCheckInTime" as const, label: "Jam hadir check-in" },
                  { key: "showFrameBorder" as const, label: "Garis bingkai editorial" },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DDD2C1]/80 bg-white px-3 py-2"
                  >
                    <span className="font-medium text-[#092119]">
                      {opt.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={config[opt.key]}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          [opt.key]: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#092119]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#DDD2C1] px-5 py-3.5">
              <button
                type="button"
                onClick={() =>
                  onChangeConfig(
                    getDefaultWelcomeConfig(
                      clientLabel,
                      config.sourceMode,
                      defaultPhotoUrl
                    )
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6B58] hover:text-[#092119]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg bg-[#092119] px-4 py-2 text-xs font-semibold text-[#F7F3EC] hover:bg-[#1C4D3C]"
              >
                Selesai
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
