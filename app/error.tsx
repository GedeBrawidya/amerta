"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function RootErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[elve/error]", error.digest || error.message);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-20 text-center text-midnight">
      <div className="w-full max-w-lg rounded-3xl border border-hairline bg-white p-8 shadow-sm sm:p-12">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
          Kendala Sementara
        </p>
        <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-midnight sm:text-4xl">
          Halaman belum dapat dimuat saat ini.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          Terjadi gangguan koneksi atau pemrosesan sementara. Silakan muat ulang
          halaman atau kembali ke beranda Elve.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-ink-muted/70">
            Kode Referensi: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-deep px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-midnight sm:w-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-hairline bg-paper px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-midnight transition hover:border-deep sm:w-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
