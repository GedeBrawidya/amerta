"use client";

import { ArrowLeft, KeyRound, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  loginAdminAction,
  requestPasswordResetAction,
  type ActionResult,
} from "@/app/gerbang-amerta-9x4k/panel/actions";

interface AdminLoginClientProps {
  brandName: string;
  expired: boolean;
  supabaseConfigured: boolean;
  isDev: boolean;
}

export function AdminLoginClient({
  brandName,
  expired,
  supabaseConfigured,
  isDev,
}: AdminLoginClientProps) {
  const [state, formAction, isPending] = useActionState<
    ActionResult | null,
    FormData
  >(loginAdminAction, null);

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetMsg, setResetMsg] = useState<ActionResult | null>(null);
  const [isResetting, startResetTransition] = useTransition();

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    startResetTransition(async () => {
      const res = await requestPasswordResetAction(resetEmail);
      setResetMsg(res);
    });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-midnight via-midnight to-deep px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-3xl border border-ice/20 bg-white/[0.06] p-7 shadow-2xl backdrop-blur-md sm:p-9">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-ice/25 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-ice">
            {brandName} Admin
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-ice/80 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Website</span>
          </Link>
        </div>

        <h1 className="mt-6 font-serif text-3xl font-semibold text-white">
          {showReset ? "Reset Password Admin" : "Masuk Dashboard"}
        </h1>
        <p className="mt-2 text-sm text-ice/75">
          {showReset
            ? "Masukkan email pemilik untuk menerima instruksi pemulihan akses."
            : "Kelola katalog, promo, hero, FAQ, dan tampilan website tanpa kode."}
        </p>

        {expired ? (
          <div className="mt-4 rounded-xl border border-amber-300/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
            Sesi Anda telah berakhir otomatis karena tidak aktif. Silakan masuk kembali.
          </div>
        ) : null}

        {!showReset ? (
          <form action={formAction} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold uppercase tracking-wider text-ice/80"
              >
                Email Admin
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-ice/60" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@amerta.id"
                  className="min-h-[46px] w-full rounded-xl border border-ice/25 bg-midnight/70 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-ice focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-ice/80"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-ice/60" />
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="min-h-[46px] w-full rounded-xl border border-ice/25 bg-midnight/70 pl-10 pr-4 text-sm text-white placeholder:text-white/35 focus:border-ice focus:outline-none"
                />
              </div>
            </div>

            {state && !state.ok ? (
              <div className="rounded-xl border border-red-400/40 bg-red-500/20 px-4 py-2.5 text-xs text-red-100">
                {state.message}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isPending}
              className="min-h-[48px] w-full rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-ice hover:text-midnight disabled:opacity-60"
            >
              {isPending ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setShowReset(true);
                  setResetMsg(null);
                }}
                className="inline-flex items-center gap-1.5 text-ice/80 hover:text-white"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lupa password?</span>
              </button>
              <span className="text-ice/55">
                {supabaseConfigured ? "Supabase Auth" : "Local / VPS Auth"}
              </span>
            </div>

            {!supabaseConfigured && isDev ? (
              <div className="mt-3 rounded-xl border border-ice/20 bg-white/5 px-3.5 py-2.5 text-[11px] leading-relaxed text-ice/75">
                Mode Dev Lokal aktif (env Supabase belum diisi). Kredensial bawaan:{" "}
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
                className="block text-xs font-semibold uppercase tracking-wider text-ice/80"
              >
                Email Terdaftar
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@amerta.id"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-ice/25 bg-midnight/70 px-4 text-sm text-white focus:border-ice focus:outline-none"
              />
            </div>

            {resetMsg ? (
              <div
                className={`rounded-xl px-4 py-3 text-xs ${
                  resetMsg.ok
                    ? "border border-emerald-300/40 bg-emerald-500/20 text-emerald-100"
                    : "border border-red-400/40 bg-red-500/20 text-red-100"
                }`}
              >
                {resetMsg.message}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isResetting}
              className="min-h-[46px] w-full rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white"
            >
              {isResetting ? "Memproses..." : "Kirim Instruksi Reset"}
            </button>

            <button
              type="button"
              onClick={() => setShowReset(false)}
              className="w-full text-center text-xs text-ice/80 hover:text-white"
            >
              Kembali ke Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
