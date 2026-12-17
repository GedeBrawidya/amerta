"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Edit3,
  Eye,
  HelpCircle,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import { InvitationRenderer } from "@/components/templates/InvitationRenderer";
import type { InvitationData } from "@/components/templates/AmertaPremium-SvaraEditorial";
import { submitClientPortalAction } from "@/app/client/[token]/actions";
import type { ClientPhotoItem, ClientSubmission, Product } from "@/lib/types";

type EditorTab = "mempelai" | "acara" | "cerita" | "foto";

interface TemplateLiveEditorProps {
  mode: "client" | "demo";
  templateSlug: string;
  productId: string;
  productName: string;
  initialData: InvitationData;
  submission?: ClientSubmission;
  product?: Product | null;
}

export function TemplateLiveEditor({
  mode,
  templateSlug,
  productId,
  productName,
  initialData,
  submission,
  product,
}: TemplateLiveEditorProps) {
  const [data, setData] = useState<InvitationData>(initialData);
  const [photos, setPhotos] = useState<ClientPhotoItem[]>(
    submission?.photos ?? []
  );
  const [musicNote, setMusicNote] = useState(submission?.music_note ?? "");
  const [extraNotes, setExtraNotes] = useState(submission?.extra_notes ?? "");

  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<EditorTab>("mempelai");
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const maxPhotos = submission?.max_photos ?? 20;
  const revisionsAllowed = submission?.revisions_allowed ?? 1;
  const revisionsUsed = submission?.revisions_used ?? 0;
  const isUnlocked = Boolean(submission?.is_unlocked);
  const isSubmitted = submission?.status === "submitted";
  const isLocked =
    mode === "client" &&
    isSubmitted &&
    !isUnlocked &&
    revisionsUsed >= revisionsAllowed;

  const onboardingKey = useMemo(
    () =>
      mode === "client" && submission
        ? `amerta_onboarding_client_${submission.token}`
        : `amerta_onboarding_demo_${templateSlug}`,
    [mode, submission, templateSlug]
  );

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(onboardingKey);
      if (!seen) {
        setShowOnboarding(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [onboardingKey]);

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      window.localStorage.setItem(onboardingKey, "1");
    } catch {
      // ignore
    }
  };

  const updateField = <K extends keyof InvitationData>(
    key: K,
    value: InvitationData[K]
  ) => {
    if (isLocked) return;
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (mode === "demo" || isLocked || !submission) return;
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remaining = maxPhotos - photos.length;
    if (remaining <= 0) {
      setFeedback({
        type: "error",
        text: `Maksimal ${maxPhotos} foto untuk paket ini sudah tercapai.`,
      });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const uploaded: ClientPhotoItem[] = [];
      for (const file of files.slice(0, remaining)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("token", submission.token);
        const res = await fetch("/api/client-upload", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (res.ok && json.url) {
          uploaded.push({ url: json.url });
        }
      }
      if (uploaded.length > 0) {
        const nextPhotos = [...photos, ...uploaded];
        setPhotos(nextPhotos);
        const urls = nextPhotos.map((p) => p.url);
        setData((prev) => ({
          ...prev,
          coverPhoto: urls[0] ?? prev.coverPhoto,
          groomPhoto: urls[1] ?? prev.groomPhoto,
          bridePhoto: urls[2] ?? prev.bridePhoto,
          galleryPhotos: urls.length > 0 ? urls : prev.galleryPhotos,
        }));
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal mengunggah foto. Silakan coba lagi.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = (index: number) => {
    if (isLocked) return;
    const nextPhotos = photos.filter((_, i) => i !== index);
    setPhotos(nextPhotos);
    const urls = nextPhotos.map((p) => p.url);
    setData((prev) => ({
      ...prev,
      coverPhoto: urls[0] ?? initialData.coverPhoto,
      galleryPhotos: urls.length > 0 ? urls : initialData.galleryPhotos,
    }));
  };

  const handleSave = async () => {
    if (mode === "demo" || isLocked || !submission) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await submitClientPortalAction(submission.token, {
        groom_name: data.groomName,
        bride_name: data.brideName,
        groom_parents: data.groomParents,
        bride_parents: data.brideParents,
        akad_info: data.akadInfo,
        resepsi_info: data.resepsiInfo,
        maps_url: data.mapsUrl,
        opening_quote: data.quote3Lines,
        love_story: data.loveStories.map((s) => `${s.year} - ${s.title}: ${s.body}`).join("\n"),
        music_note: musicNote,
        extra_notes: extraNotes || data.bankAccountText,
        whatsapp_number: data.giftConfirmWaNumber,
        photos,
        invitation_data: data as unknown as Record<string, unknown>,
      });
      setFeedback({
        type: res.ok ? "success" : "error",
        text: res.message,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan saat menyimpan data.",
      });
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: EditorTab; label: string }[] = [
    { id: "mempelai", label: "Mempelai" },
    { id: "acara", label: "Acara" },
    { id: "cerita", label: "Cerita & Hadiah" },
    { id: "foto", label: `Foto (${photos.length}/${maxPhotos})` },
  ];

  return (
    <div className="relative flex min-h-screen w-full bg-neutral-950">
      {/* Side Panel Editor */}
      {panelOpen && (
        <aside className="fixed inset-y-0 left-0 z-50 flex w-full max-w-[390px] flex-col border-r border-neutral-200 bg-white text-neutral-900 shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                  {mode === "demo" ? "Live Demo Editor" : "Dashboard Klien"}
                </span>
                {submission?.package_name && (
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-medium text-sky-800">
                    {submission.package_name}
                  </span>
                )}
              </div>
              <h2 className="text-sm font-bold text-neutral-900 line-clamp-1">
                {productName}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowOnboarding(true)}
                title="Panduan Pengisian"
                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                title="Tutup Panel"
                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Status / Revision / Demo Banner */}
          {mode === "demo" ? (
            <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <p className="font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Mode Demo (Preview Lokal)
              </p>
              <p className="mt-0.5 text-[11px] text-amber-800">
                Ubah teks di bawah untuk melihat live preview. Perubahan di mode demo tidak dapat disimpan ke server.
              </p>
            </div>
          ) : isLocked ? (
            <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
              <p className="font-semibold flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-rose-600" />
                Batas Revisi Tercapai ({revisionsUsed}/{revisionsAllowed})
              </p>
              <p className="mt-0.5 text-[11px] text-rose-800">
                Fitur ubah data sedang dikunci. Hubungi admin Amerta jika Anda membutuhkan akses unlock untuk revisi tambahan.
              </p>
            </div>
          ) : (
            <div className="border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-xs text-neutral-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                {isUnlocked ? (
                  <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Edit3 className="h-3.5 w-3.5 text-sky-600" />
                )}
                {isUnlocked
                  ? "Akses Revisi Dibuka Admin"
                  : isSubmitted
                  ? `Revisi terpakai: ${revisionsUsed} / ${revisionsAllowed}`
                  : `Pengisian Pertama (Kuota revisi: ${revisionsAllowed}x)`}
              </span>
              {submission?.client_slug && (
                <span className="text-[11px] font-medium text-emerald-700">
                  /{submission.client_slug}
                </span>
              )}
            </div>
          )}

          {/* Tabs */}
          <div className="flex border-b border-neutral-200 bg-neutral-50 px-2 pt-2 gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap rounded-t-lg px-3 py-2 text-xs font-medium transition ${
                  activeTab === tab.id
                    ? "bg-white text-sky-700 border border-b-0 border-neutral-200"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Form Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === "mempelai" && (
              <>
                <FieldInput
                  label="Judul Pasangan (Cover)"
                  value={data.coupleTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("coupleTitle", v)}
                  placeholder="Contoh: Nadia & Raka"
                />
                <div className="grid grid-cols-2 gap-3">
                  <FieldInput
                    label="Monogram / Inisial"
                    value={data.monogram}
                    disabled={isLocked}
                    onChange={(v) => updateField("monogram", v)}
                    placeholder="N & R"
                  />
                  <FieldInput
                    label="Tanggal Singkat"
                    value={data.eventDateLabel}
                    disabled={isLocked}
                    onChange={(v) => updateField("eventDateLabel", v)}
                    placeholder="20 Desember 2026"
                  />
                </div>
                <FieldInput
                  label="Kota / Lokasi Singkat"
                  value={data.eventLocationLabel}
                  disabled={isLocked}
                  onChange={(v) => updateField("eventLocationLabel", v)}
                  placeholder="Jakarta Selatan"
                />
                <hr className="border-neutral-200" />
                <FieldInput
                  label="Nama Lengkap Mempelai Pria"
                  value={data.groomName}
                  disabled={isLocked}
                  onChange={(v) => updateField("groomName", v)}
                />
                <FieldTextarea
                  label="Orang Tua Mempelai Pria"
                  value={data.groomParents}
                  disabled={isLocked}
                  onChange={(v) => updateField("groomParents", v)}
                  rows={2}
                />
                <FieldInput
                  label="Instagram Mempelai Pria (opsional)"
                  value={data.groomInstagram ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("groomInstagram", v)}
                />
                <hr className="border-neutral-200" />
                <FieldInput
                  label="Nama Lengkap Mempelai Wanita"
                  value={data.brideName}
                  disabled={isLocked}
                  onChange={(v) => updateField("brideName", v)}
                />
                <FieldTextarea
                  label="Orang Tua Mempelai Wanita"
                  value={data.brideParents}
                  disabled={isLocked}
                  onChange={(v) => updateField("brideParents", v)}
                  rows={2}
                />
                <FieldInput
                  label="Instagram Mempelai Wanita (opsional)"
                  value={data.brideInstagram ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("brideInstagram", v)}
                />
                <FieldTextarea
                  label="Kutipan Pembuka"
                  value={data.quote3Lines}
                  disabled={isLocked}
                  onChange={(v) => updateField("quote3Lines", v)}
                  rows={3}
                />
              </>
            )}

            {activeTab === "acara" && (
              <>
                <FieldInput
                  label="Judul Acara 1"
                  value={data.akadTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("akadTitle", v)}
                />
                <FieldTextarea
                  label="Detail Waktu & Tempat Acara 1"
                  value={data.akadInfo}
                  disabled={isLocked}
                  onChange={(v) => updateField("akadInfo", v)}
                  rows={3}
                />
                <FieldInput
                  label="Judul Acara 2"
                  value={data.resepsiTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("resepsiTitle", v)}
                />
                <FieldTextarea
                  label="Detail Waktu & Tempat Acara 2"
                  value={data.resepsiInfo}
                  disabled={isLocked}
                  onChange={(v) => updateField("resepsiInfo", v)}
                  rows={3}
                />
                <FieldInput
                  label="Link Google Maps"
                  value={data.mapsUrl}
                  disabled={isLocked}
                  onChange={(v) => updateField("mapsUrl", v)}
                />
                <FieldInput
                  label="Jadwal Live Streaming (opsional)"
                  value={data.liveStreamSchedule ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("liveStreamSchedule", v)}
                />
                <FieldInput
                  label="Link Live Streaming (opsional)"
                  value={data.liveStreamUrl ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("liveStreamUrl", v)}
                />
              </>
            )}

            {activeTab === "cerita" && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-700">
                      Love Story
                    </span>
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField("loveStories", [
                            ...data.loveStories,
                            { year: "2026", title: "Momen Baru", body: "" },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100"
                      >
                        <Plus className="h-3 w-3" /> Tambah
                      </button>
                    )}
                  </div>
                  {data.loveStories.map((story, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          disabled={isLocked}
                          value={story.year}
                          onChange={(e) => {
                            const next = [...data.loveStories];
                            next[idx] = { ...next[idx], year: e.target.value };
                            updateField("loveStories", next);
                          }}
                          className="w-24 rounded border border-neutral-300 bg-white px-2 py-1 text-xs"
                          placeholder="Tahun"
                        />
                        {!isLocked && data.loveStories.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                "loveStories",
                                data.loveStories.filter((_, i) => i !== idx)
                              )
                            }
                            className="text-rose-600 hover:text-rose-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        disabled={isLocked}
                        value={story.title}
                        onChange={(e) => {
                          const next = [...data.loveStories];
                          next[idx] = { ...next[idx], title: e.target.value };
                          updateField("loveStories", next);
                        }}
                        className="w-full rounded border border-neutral-300 bg-white px-2 py-1 text-xs font-medium"
                        placeholder="Judul momen"
                      />
                      <textarea
                        disabled={isLocked}
                        rows={2}
                        value={story.body}
                        onChange={(e) => {
                          const next = [...data.loveStories];
                          next[idx] = { ...next[idx], body: e.target.value };
                          updateField("loveStories", next);
                        }}
                        className="w-full rounded border border-neutral-300 bg-white px-2 py-1 text-xs"
                        placeholder="Cerita singkat..."
                      />
                    </div>
                  ))}
                </div>

                <hr className="border-neutral-200" />
                <FieldInput
                  label="Rekening / Amplop Digital"
                  value={data.bankAccountText}
                  disabled={isLocked}
                  onChange={(v) => updateField("bankAccountText", v)}
                  placeholder="BCA · 1234567890 · a.n. Nama"
                />
                <FieldInput
                  label="WhatsApp Konfirmasi Hadiah"
                  value={data.giftConfirmWaNumber ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("giftConfirmWaNumber", v)}
                  placeholder="6281234567890"
                />
                <FieldTextarea
                  label="Kutipan Penutup"
                  value={data.closingQuote}
                  disabled={isLocked}
                  onChange={(v) => updateField("closingQuote", v)}
                  rows={2}
                />
                <FieldInput
                  label="Catatan Musik Latar"
                  value={musicNote}
                  disabled={isLocked}
                  onChange={setMusicNote}
                  placeholder="Judul lagu / link YouTube"
                />
                <FieldTextarea
                  label="Catatan Tambahan untuk Admin"
                  value={extraNotes}
                  disabled={isLocked}
                  onChange={setExtraNotes}
                  rows={2}
                />
              </>
            )}

            {activeTab === "foto" && (
              <div className="space-y-3">
                {mode === "demo" ? (
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    Upload foto dinonaktifkan pada mode demo. Pada dashboard klien asli, Anda dapat mengunggah foto sesuai kuota paket.
                  </p>
                ) : maxPhotos === 0 ? (
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    Paket Anda adalah paket Teks Saja (tanpa galeri foto).
                  </p>
                ) : (
                  <>
                    {!isLocked && (
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-4 text-center hover:border-sky-500">
                        <Upload className="h-5 w-5 text-sky-600" />
                        <span className="mt-1 text-xs font-medium text-neutral-700">
                          {uploading ? "Mengunggah..." : "Pilih / Upload Foto"}
                        </span>
                        <span className="text-[11px] text-neutral-500">
                          Maksimal {maxPhotos} foto ({photos.length}/{maxPhotos} terpakai)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploading || isLocked}
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                    <div className="grid grid-cols-3 gap-2">
                      {photos.map((p, idx) => (
                        <div
                          key={idx}
                          className="group relative aspect-square overflow-hidden rounded-lg border border-neutral-200"
                        >
                          <img
                            src={p.url}
                            alt={`Foto ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(idx)}
                              className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white opacity-0 transition group-hover:opacity-100"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className="border-t border-neutral-200 bg-white p-4 space-y-2">
            {feedback && (
              <div
                className={`rounded-lg px-3 py-2 text-xs ${
                  feedback.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {feedback.text}
              </div>
            )}
            {mode === "demo" ? (
              <button
                type="button"
                disabled
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-500 cursor-not-allowed"
              >
                <Lock className="h-4 w-4" />
                Simpan Dinonaktifkan (Mode Demo)
              </button>
            ) : isLocked ? (
              <button
                type="button"
                disabled
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-100 px-4 py-2.5 text-xs font-semibold text-rose-700 cursor-not-allowed"
              >
                <Lock className="h-4 w-4" />
                Edit Terkunci — Hubungi Admin
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {saving ? "Menyimpan..." : "Simpan & Kirim Data"}
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Floating Toggle Button when panel is closed */}
      {!panelOpen && (
        <button
          type="button"
          onClick={() => setPanelOpen(true)}
          className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-full bg-sky-700 px-4 py-3 text-xs font-semibold text-white shadow-xl hover:bg-sky-800"
        >
          <PanelLeftOpen className="h-4 w-4" />
          {mode === "demo" ? "Coba Edit Data (Live)" : "Edit Data Undangan"}
        </button>
      )}

      {/* Main Live Preview Area */}
      <main
        className={`flex-1 transition-all duration-300 ${
          panelOpen ? "md:pl-[390px]" : ""
        }`}
      >
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-neutral-900/90 px-4 py-2 text-xs text-neutral-300 backdrop-blur">
          <span className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-sky-400" />
            Live Preview — {productName}
          </span>
          <span className="text-[11px] text-neutral-400">
            Aset desain template terkunci otomatis
          </span>
        </div>
        <InvitationRenderer
          templateSlug={templateSlug}
          productId={productId || product?.id}
          data={data}
        />
      </main>

      {/* First-time Onboarding Modal */}
      {showOnboarding && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-neutral-900 shadow-2xl">
            <div className="flex items-center gap-2 text-sky-700">
              <BookOpen className="h-5 w-5" />
              <h3 className="text-base font-bold">
                Panduan Pengisian Data Undangan
              </h3>
            </div>
            <p className="mt-2 text-xs text-neutral-600">
              Selamat datang di {mode === "demo" ? "Live Demo Editor" : "Dashboard Klien Amerta"}. Berikut cara menggunakan editor ini:
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-neutral-700">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Aset Desain Terkunci:</strong> Ornamen, layout, dan elemen grafis template tidak dapat diubah agar estetika tetap terjaga.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Live Preview Real-time:</strong> Isi data di panel samping (Mempelai, Acara, Cerita &amp; Hadiah, Foto) dan lihat hasilnya langsung di layar.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Batas Revisi:</strong>{" "}
                  {mode === "demo"
                    ? "Pada mode demo, perubahan hanya bersifat preview lokal dan tidak disimpan."
                    : `Paket Anda memiliki kuota ${revisionsAllowed}x revisi setelah pengiriman pertama. Jika kuota habis, fitur edit akan terkunci dan dapat dibuka kembali oleh Admin.`}
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={dismissOnboarding}
              className="mt-5 w-full rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-800"
            >
              Mengerti, Mulai Mengisi Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-neutral-700">{label}</span>
      <input
        type="text"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 focus:border-sky-600 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500"
      />
    </label>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  disabled,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  rows?: number;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-neutral-700">{label}</span>
      <textarea
        rows={rows}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs text-neutral-900 focus:border-sky-600 focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500"
      />
    </label>
  );
}
