import { ArrowLeft, LayoutGrid } from "lucide-react";
import Link from "next/link";

interface TemplateUnavailableStateProps {
  productName?: string | null;
  templateSlug?: string | null;
}

export function TemplateUnavailableState({
  productName,
  templateSlug,
}: TemplateUnavailableStateProps) {
  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#F7F3EC] px-4 py-12 text-[#092119]">
      <div className="w-full max-w-md rounded-3xl border border-[#DDD2C1] bg-white p-7 text-center shadow-[0_12px_40px_rgba(9,33,25,0.08)] sm:p-9">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE8DC] text-[#1C4D3C]">
          <LayoutGrid className="h-7 w-7" aria-hidden="true" />
        </div>

        <span className="mt-5 inline-block rounded-full border border-[#DDD2C1] bg-[#F7F3EC] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A27A41]">
          Template Tidak Tersedia
        </span>

        <h1 className="mt-3 font-serif text-2xl font-semibold leading-tight text-[#092119] sm:text-3xl">
          Desain Ini Sudah Tidak Ada
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#5B6B58]">
          Template{" "}
          <strong>
            {productName || templateSlug || "yang Anda cari"}
          </strong>{" "}
          sudah diarsipkan atau dihapus dari koleksi aktif kami. Silakan jelajahi
          pilihan desain undangan lain yang masih tersedia di katalog.
        </p>

        {templateSlug ? (
          <p className="mt-3 inline-block rounded-lg bg-[#F7F3EC] px-2.5 py-1 font-mono text-[11px] text-[#5B6B58]">
            slug: {templateSlug}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/catalog"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#1C4D3C] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#092119]"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>Lihat Katalog Desain</span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#DDD2C1] bg-white px-5 text-sm font-semibold text-[#092119] transition-colors hover:bg-[#F7F3EC]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
