"use client";

import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { submitClientPortalAction } from "@/app/client/[token]/actions";
import type { ClientPhotoItem, ClientSubmission, Product } from "@/lib/types";

interface ClientPortalFormProps {
  submission: ClientSubmission;
  product: Product | null;
}

export function ClientPortalForm({
  submission,
  product,
}: ClientPortalFormProps) {
  const [groomName, setGroomName] = useState(submission.groom_name);
  const [brideName, setBrideName] = useState(submission.bride_name);
  const [groomParents, setGroomParents] = useState(submission.groom_parents);
  const [brideParents, setBrideParents] = useState(submission.bride_parents);
  const [akadInfo, setAkadInfo] = useState(submission.akad_info);
  const [resepsiInfo, setResepsiInfo] = useState(submission.resepsi_info);
  const [mapsUrl, setMapsUrl] = useState(submission.maps_url);
  const [openingQuote, setOpeningQuote] = useState(submission.opening_quote);
  const [loveStory, setLoveStory] = useState(submission.love_story);
  const [musicNote, setMusicNote] = useState(submission.music_note);
  const [extraNotes, setExtraNotes] = useState(submission.extra_notes);
  const [whatsappNumber, setWhatsappNumber] = useState(
    submission.whatsapp_number ?? ""
  );
  const [photos, setPhotos] = useState<ClientPhotoItem[]>(submission.photos);

  const maxPhotos = submission.max_photos || 20;
  const revisionsAllowed = submission.revisions_allowed || 1;
  const revisionsUsed = submission.revisions_used || 0;
  const isSubmitted = submission.status === "submitted";
  const revisionsLeft = Math.max(0, revisionsAllowed - revisionsUsed);
  const isLocked = isSubmitted && revisionsLeft <= 0;
  const isAdatTemplate = Boolean(
    product?.gaya.some((g) => g === "jawa" || g === "bali")
  );

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);

    try {
      const uploaded: ClientPhotoItem[] = [];
      for (const file of files.slice(0, maxPhotos - photos.length)) {
        const fd = new FormData();
        fd.append("token", submission.token);
        fd.append("file", file);
        const res = await fetch("/api/client-upload", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Gagal mengunggah foto.");
        }
        uploaded.push({ url: data.url });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Gagal mengunggah foto."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitClientPortalAction(submission.token, {
        groom_name: groomName,
        bride_name: brideName,
        groom_parents: groomParents,
        bride_parents: brideParents,
        akad_info: akadInfo,
        resepsi_info: resepsiInfo,
        maps_url: mapsUrl,
        opening_quote: openingQuote,
        love_story: loveStory,
        music_note: musicNote,
        extra_notes: extraNotes,
        whatsapp_number: whatsappNumber,
        photos,
      });
      setStatusMsg(res);
    });
  };

  const templateThumb =
    product?.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-ivory-clean.jpg";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Header & Template Card */}
      <div className="rounded-3xl border border-ice bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-accent">
              PORTAL PENGISIAN DATA KLIEN · AMERTA
            </span>
            <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-midnight sm:text-4xl">
              Halo, {submission.client_label}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Lengkapi data mempelai, kata-kata undangan, dan upload foto sesuai template pilihanmu.
            </p>
            <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-deep">
              <span className="rounded-full border border-ice bg-paper px-3 py-1">
                Maks. {maxPhotos} Foto
              </span>
              <span className="rounded-full border border-ice bg-paper px-3 py-1">
                Kesempatan Perbaikan: {revisionsAllowed}x
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3.5 rounded-2xl border border-hairline bg-paper p-3">
            <div className="relative h-16 w-14 overflow-hidden rounded-xl border border-hairline">
              <Image
                src={templateThumb}
                alt={submission.product_name}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-accent">
                Template Dipilih
              </p>
              <p className="font-serif text-base font-medium text-midnight">
                {submission.product_name}
              </p>
              {product?.link_demo ? (
                <a
                  href={product.link_demo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-deep hover:underline"
                >
                  <span>Lihat Demo</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {submission.published_url ? (
        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              UNDANGAN DIGITAL SUDAH JADI
            </p>
            <p className="mt-1 text-sm font-medium">
              Undangan kalian sudah aktif dan siap dibagikan ke tamu!
            </p>
          </div>
          <a
            href={submission.published_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <span>Buka Undangan ({submission.published_url})</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      ) : null}

      {isSubmitted ? (
        <div
          className={`mt-6 rounded-2xl border px-5 py-4 text-sm ${
            isLocked
              ? "border-slate-200 bg-slate-100 text-slate-700"
              : "border-ice bg-white text-midnight"
          }`}
        >
          {isLocked ? (
            <p>
              <strong>Data sudah terkunci.</strong> Kesempatan perbaikan data ({revisionsAllowed}x) untuk paket{" "}
              <strong>{submission.product_name}</strong> sudah digunakan. Hubungi tim Amerta via WhatsApp jika butuh revisi tambahan.
            </p>
          ) : (
            <p>
              <strong>Data sudah diterima tim Amerta.</strong> Anda masih memiliki{" "}
              <strong>{revisionsLeft}x kesempatan</strong> jika ingin memperbaiki data atau mengganti foto sebelum/sesudah diproses.
            </p>
          )}
        </div>
      ) : null}

      {statusMsg ? (
        <div
          role="status"
          className={`mt-6 flex items-center gap-2.5 rounded-2xl border px-5 py-4 text-sm font-medium ${
            statusMsg.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{statusMsg.message}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <fieldset disabled={isLocked} className="space-y-6 disabled:opacity-75">
        {/* 1. Data Mempelai */}
        <div className="rounded-3xl border border-ice bg-white p-6 shadow-xs sm:p-8">
          <h2 className="font-serif text-2xl font-medium text-midnight">
            1. Data Mempelai &amp; Orang Tua
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Nama Lengkap &amp; Panggilan Pria *
              </label>
              <input
                type="text"
                required
                value={groomName}
                onChange={(e) => setGroomName(e.target.value)}
                placeholder="Contoh: Raka Pratama, S.T. (Raka)"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Nama Lengkap &amp; Panggilan Wanita *
              </label>
              <input
                type="text"
                required
                value={brideName}
                onChange={(e) => setBrideName(e.target.value)}
                placeholder="Contoh: Nadia Kusuma, S.Psi. (Nadia)"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Nama Orang Tua Mempelai Pria
              </label>
              <input
                type="text"
                value={groomParents}
                onChange={(e) => setGroomParents(e.target.value)}
                placeholder="Putra dari Bpk. ... & Ibu ..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Nama Orang Tua Mempelai Wanita
              </label>
              <input
                type="text"
                value={brideParents}
                onChange={(e) => setBrideParents(e.target.value)}
                placeholder="Putri dari Bpk. ... & Ibu ..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Acara & Lokasi */}
        <div className="rounded-3xl border border-ice bg-white p-6 shadow-xs sm:p-8">
          <h2 className="font-serif text-2xl font-medium text-midnight">
            2. Waktu &amp; Lokasi Acara
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Tanggal, Jam &amp; Alamat Akad / Pemberkatan
              </label>
              <input
                type="text"
                value={akadInfo}
                onChange={(e) => setAkadInfo(e.target.value)}
                placeholder="Contoh: Minggu, 20 Desember 2026 · 08.00 WIB · Masjid Al-Ikhlas Jakarta"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Tanggal, Jam &amp; Alamat Resepsi
              </label>
              <input
                type="text"
                value={resepsiInfo}
                onChange={(e) => setResepsiInfo(e.target.value)}
                placeholder="Contoh: Minggu, 20 Desember 2026 · 11.00 - 14.00 WIB · Ballroom Hotel ..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Link Google Maps Lokasi
              </label>
              <input
                type="url"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 3. Kata-Kata & Cerita */}
        <div className="rounded-3xl border border-ice bg-white p-6 shadow-xs sm:p-8">
          <h2 className="font-serif text-2xl font-medium text-midnight">
            3. Kata-Kata, Kutipan &amp; Musik
          </h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Kata Pembuka / Kutipan / Ayat
              </label>
              <textarea
                rows={3}
                value={openingQuote}
                onChange={(e) => setOpeningQuote(e.target.value)}
                placeholder="Tuliskan doa, kutipan ayat, atau ucapan selamat datang untuk tamu..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                Cerita Singkat (Love Story)
              </label>
              <textarea
                rows={3}
                value={loveStory}
                onChange={(e) => setLoveStory(e.target.value)}
                placeholder="Pertemuan pertama, lamaran, hingga hari bahagia..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                  Judul Lagu / Link Musik Latar
                </label>
                <input
                  type="text"
                  value={musicNote}
                  onChange={(e) => setMusicNote(e.target.value)}
                  placeholder="Contoh: YouTube / Spotify / Judul lagu"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                  {isAdatTemplate
                    ? "Gelar Adat, Tata Upacara & Rekening Amplop Digital"
                    : "Rekening Amplop Digital / Catatan"}
                </label>
                <input
                  type="text"
                  value={extraNotes}
                  onChange={(e) => setExtraNotes(e.target.value)}
                  placeholder={
                    isAdatTemplate
                      ? "Gelar adat/keraton, prosesi khusus, serta No. Rekening..."
                      : "Nama Bank, No. Rekening, & Atas Nama"
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                  No. WhatsApp Pengantin (untuk Tombol Konfirmasi Gift)
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="Contoh: 081234567890 atau 6281234567890"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Upload Foto Galeri */}
        <div className="rounded-3xl border border-ice bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-medium text-midnight">
                4. Upload Foto Undangan ({photos.length}/{maxPhotos})
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Format JPG, PNG, atau WebP (maks. 10 MB per foto). Foto otomatis dikonversi ke WebP ringan &amp; tersimpan ke storage Amerta.
              </p>
            </div>
            {!isLocked ? (
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-deep">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                <span>{uploading ? "Mengunggah..." : "Pilih Foto"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || photos.length >= maxPhotos}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            ) : null}
          </div>

          {uploadError ? (
            <p className="mt-3 text-xs font-medium text-rose-600">
              {uploadError}
            </p>
          ) : null}

          {photos.length > 0 ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {photos.map((photo, idx) => (
                <div
                  key={`${photo.url}-${idx}`}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-hairline bg-paper"
                >
                  <Image
                    src={photo.url}
                    alt={`Foto ${idx + 1}`}
                    fill
                    sizes="180px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPhotos((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Hapus foto"
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-midnight/80 text-white opacity-90 transition-opacity hover:bg-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        </fieldset>

        {!isLocked ? (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={pending || uploading}
              className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-midnight px-8 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-deep disabled:opacity-50"
            >
              {pending
                ? "Menyimpan..."
                : isSubmitted
                  ? `Simpan Perbaikan Data (Sisa ${revisionsLeft}x)`
                  : "Kirim Data & Foto ke Amerta"}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
