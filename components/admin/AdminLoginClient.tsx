"use client";

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  loginAdminAction,
  requestPasswordResetAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";

interface AdminLoginClientProps {
  brandName: string;
  tagline: string;
  heroImageUrl: string;
  logoUrl: string | null;
  expired: boolean;
  supabaseConfigured: boolean;
  isDev: boolean;
}

export function AdminLoginClient({
  brandName,
  tagline,
  heroImageUrl,
  logoUrl,
  expired,
  supabaseConfigured,
  isDev,
}: AdminLoginClientProps) {
  const [state, formAction, isPending] = useActionState<
    ActionResult | null,
    FormData
  >(loginAdminAction, null);

  // Controlled email so it isn't cleared when Server Action returns an error
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMsg, setResetMsg] = useState<ActionResult | null>(null);
  const [isResetting, startResetTransition] = useTransition();

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState("CapsLock"));
  };

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    setResetMsg(null);
    startResetTransition(async () => {
      const res = await requestPasswordResetAction(resetEmail);
      setResetMsg(res);
    });
  };

  const year = new Date().getFullYear();

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#092119] via-[#103025] to-[#1C4D3C] px-4 py-8 sm:px-6 sm:py-12">
      {/* Subtle Ambient Shapes (inspired by reference background) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-accent/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-ice/10 blur-3xl"
      />

      {/* Main Split Card */}
      <div className="relative z-10 grid w-full max-w-[960px] grid-cols-1 overflow-hidden rounded-[28px] border border-ice/20 bg-midnight shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)] md:min-h-[580px] md:grid-cols-12">
        {/* LEFT PANEL: Full-Bleed Hero Image + Organic Wave Divider */}
        <div className="relative h-48 w-full overflow-hidden bg-deep md:col-span-6 md:h-auto">
          <Image
            src={heroImageUrl}
            alt={`${brandName} Hero`}
            fill
            priority
            sizes="(max-width: 767px) 100vw, 50vw"
            className="object-cover"
          />

          {/* Subtle cinematic gradient for logo & caption legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-midnight/55 via-midnight/15 to-midnight/75"
          />

          {/* Top-left Brand / Logo */}
          <div className="absolute top-5 left-5 right-5 flex items-center justify-between md:top-7 md:left-7 md:right-12">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-midnight/35 px-3.5 py-1.5 backdrop-blur-md transition hover:bg-midnight/55"
            >
              {logoUrl ? (
                <span className="relative h-6 w-16 overflow-hidden">
                  <Image
                    src={logoUrl}
                    alt={brandName}
                    fill
                    sizes="64px"
                    className="object-contain object-left"
                  />
                </span>
              ) : (
                <span className="font-serif text-lg font-medium tracking-wide text-white">
                  {brandName}
                </span>
              )}
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-midnight/35 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition hover:bg-midnight/60 md:hidden"
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>Web</span>
            </Link>
          </div>

          {/* Bottom-left subtle caption (desktop) */}
          <div className="absolute right-14 bottom-7 left-7 hidden text-white md:block">
            {tagline ? (
              <p className="max-w-[28ch] font-serif text-lg italic leading-snug text-white/95 drop-shadow-sm">
                &ldquo;{tagline}&rdquo;
              </p>
            ) : null}
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ice/80">
              © {year} {brandName} · Admin Console
            </p>
          </div>

          {/* Organic S-Curve Vertical Wave Divider (Desktop) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 600"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 -right-px hidden h-full w-20 text-midnight md:block lg:w-24"
          >
            <path
              d="M120,0 L48,0 C98,110 8,210 56,315 C98,405 18,505 64,600 L120,600 Z"
              fill="currentColor"
            />
          </svg>

          {/* Organic Horizontal Wave Divider (Mobile) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 64"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -bottom-px h-8 w-full text-midnight md:hidden"
          >
            <path
              d="M0,64 L0,30 C130,0 240,62 390,26 C470,8 545,16 600,28 L600,64 Z"
              fill="currentColor"
            />
          </svg>
        </div>

        {/* RIGHT PANEL: Dark Amerta Login Form */}
        <div className="flex flex-col justify-between bg-midnight px-6 pt-3 pb-7 text-white sm:px-9 md:col-span-6 md:px-10 md:py-10 lg:px-12">
          {/* Desktop Back Link */}
          <div className="hidden items-center justify-between md:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ice/20 bg-white/[0.04] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ice/85">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>{supabaseConfigured ? "Supabase Auth" : "Protected Access"}</span>
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-ice/75 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Web</span>
            </Link>
          </div>

          {/* Center Form Block */}
          <div className="my-auto py-4 md:py-6">
            <h1 className="font-serif text-4xl font-medium tracking-tight text-white sm:text-[2.6rem]">
              {showReset ? "Reset Password" : "Login"}
            </h1>
            <p className="mt-2 text-sm text-ice/75">
              {showReset
                ? "Masukkan email admin untuk menerima tautan pemulihan akses."
                : `Masuk ke panel admin ${brandName} untuk mengelola katalog & data klien.`}
            </p>

            {expired ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300/35 bg-amber-500/15 px-4 py-3 text-xs text-amber-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <span>
                  Sesi Anda telah berakhir otomatis karena tidak aktif. Silakan masuk kembali.
                </span>
              </div>
            ) : null}

            {!showReset ? (
              <form action={formAction} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 block pl-1 text-xs font-medium text-ice/85"
                  >
                    Email Admin
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ice/55"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@amerta.id"
                      aria-invalid={Boolean(state && !state.ok)}
                      className="min-h-[46px] w-full rounded-full border border-ice/20 bg-white/[0.08] pr-4 pl-11 text-base text-white placeholder:text-white/40 transition focus:border-accent focus:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-accent/30 md:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block pl-1 text-xs font-medium text-ice/85"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ice/55"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      onKeyUp={handlePasswordKeyEvent}
                      onKeyDown={handlePasswordKeyEvent}
                      placeholder="Masukkan password"
                      aria-invalid={Boolean(state && !state.ok)}
                      aria-describedby={
                        state && !state.ok ? "login-error-msg" : undefined
                      }
                      className="min-h-[46px] w-full rounded-full border border-ice/20 bg-white/[0.08] pr-12 pl-11 text-base text-white placeholder:text-white/40 transition focus:border-accent focus:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-accent/30 md:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Sembunyikan password" : "Lihat password"
                      }
                      className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ice/65 transition hover:bg-white/10 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between px-1">
                    {capsLockOn ? (
                      <span className="text-[11px] font-medium text-amber-300">
                        Caps Lock aktif
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setShowReset(true);
                        setResetMsg(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-ice/80 underline-offset-4 transition hover:text-white hover:underline"
                    >
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      <span>Lupa password?</span>
                    </button>
                  </div>
                </div>

                {state && !state.ok ? (
                  <div
                    id="login-error-msg"
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs text-red-100"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                    <span>{state.message}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isPending}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-deep/40 transition-all hover:bg-ice hover:text-midnight active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    <span>Login</span>
                  )}
                </button>

                {!supabaseConfigured && isDev ? (
                  <div className="rounded-2xl border border-ice/15 bg-white/[0.04] px-4 py-2.5 text-[11px] leading-relaxed text-ice/70">
                    Mode Dev Lokal ·{" "}
                    <code className="text-white">admin@amerta.id</code> /{" "}
                    <code className="text-white">amerta2026</code>
                  </div>
                ) : null}
              </form>
            ) : (
              <form onSubmit={handleReset} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="mb-1.5 block pl-1 text-xs font-medium text-ice/85"
                  >
                    Email Terdaftar
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ice/55"
                      aria-hidden="true"
                    />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      inputMode="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="admin@amerta.id"
                      className="min-h-[46px] w-full rounded-full border border-ice/20 bg-white/[0.08] pr-4 pl-11 text-base text-white placeholder:text-white/40 transition focus:border-accent focus:bg-white/[0.12] focus:outline-none focus:ring-2 focus:ring-accent/30 md:text-sm"
                    />
                  </div>
                </div>

                {resetMsg ? (
                  <div
                    role="alert"
                    className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs ${
                      resetMsg.ok
                        ? "border border-emerald-300/35 bg-emerald-500/15 text-emerald-100"
                        : "border border-red-400/35 bg-red-500/15 text-red-100"
                    }`}
                  >
                    {resetMsg.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                    )}
                    <span>{resetMsg.message}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isResetting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-ice hover:text-midnight active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {isResetting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Memproses...</span>
                    </>
                  ) : (
                    <span>Kirim Instruksi Reset</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowReset(false)}
                  className="w-full py-1 text-center text-xs text-ice/80 transition hover:text-white"
                >
                  ← Kembali ke Login
                </button>
              </form>
            )}
          </div>

          {/* Subtle Footer Info */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ice/10 pt-4 text-[11px] text-ice/55">
            <span>Akses khusus pengelola {brandName}</span>
            <span className="font-mono">
              {supabaseConfigured ? "TLS + Auth" : "Session Token"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
