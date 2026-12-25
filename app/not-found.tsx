import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-20 text-center text-midnight">
      <div className="w-full max-w-lg rounded-3xl border border-hairline bg-white p-8 shadow-sm sm:p-12">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
          404 · Tidak Ditemukan
        </p>
        <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-midnight sm:text-4xl">
          Halaman atau undangan tidak tersedia.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          Tautan yang kamu buka mungkin sudah melewati masa aktif, salah ketik,
          atau telah dipindahkan.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-deep px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-midnight sm:w-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link
            href="/catalog"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-hairline bg-paper px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-midnight transition hover:border-deep sm:w-auto"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lihat Katalog</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
