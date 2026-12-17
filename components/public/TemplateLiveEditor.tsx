"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Eye,
  HelpCircle,
  Lock,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Save,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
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

function getTemplateFormConfig(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("balinese") || s.includes("bali")) {
    return {
      coupleTitleLabel: "Nama Pasangan (Cover & Hero)",
      coupleTitlePlaceholder: "Contoh: Arya & Candra",
      locationPlaceholder: "Contoh: Gianyar, Bali",
      quoteLabel: "Salam Pembuka / Doa (Om Swastyastu)",
      event1Label: "Judul Upacara 1 (Pawiwahan)",
      event1DetailLabel: "Detail Waktu & Tempat Pawiwahan",
      event2Label: "Judul Upacara 2 (Resepsi)",
      event2DetailLabel: "Detail Waktu & Tempat Resepsi",
      hasLiveStream: false,
      theme: {
        card: "border-[#E5DDD0] bg-[#FAF8F5] text-[#2C241E]",
        title: "text-[#6E4F32]",
        btn: "bg-[#4A1F23] hover:bg-[#5F282D] text-[#FAF5EC]",
        ring: "ring-[#C2954E]",
      },
    };
  }
  if (s.includes("kraton") || s.includes("jawa")) {
    return {
      coupleTitleLabel: "Nama Pasangan (Cover Kraton)",
      coupleTitlePlaceholder: "Contoh: Bagus & Sekar",
      locationPlaceholder: "Contoh: Yogyakarta / Surakarta",
      quoteLabel: "Kutipan / Doa Pembuka",
      event1Label: "Judul Acara 1 (Akad Nikah)",
      event1DetailLabel: "Detail Waktu & Tempat Akad Nikah",
      event2Label: "Judul Acara 2 (Resepsi Adat)",
      event2DetailLabel: "Detail Waktu & Tempat Resepsi",
      hasLiveStream: false,
      theme: {
        card: "border-[#D9C5A0] bg-[#FAF6EE] text-[#1E2A22]",
        title: "text-[#5C4024]",
        btn: "bg-[#1B3B2B] hover:bg-[#244E39] text-[#FAF6EE]",
        ring: "ring-[#C59B5F]",
      },
    };
  }
  return {
    coupleTitleLabel: "Judul Pasangan (Cover)",
    coupleTitlePlaceholder: "Contoh: Nadia & Raka",
    locationPlaceholder: "Contoh: Jakarta Selatan",
    quoteLabel: "Kutipan Pembuka",
    event1Label: "Judul Acara 1 (Akad Nikah)",
    event1DetailLabel: "Detail Waktu & Tempat Acara 1",
    event2Label: "Judul Acara 2 (Resepsi)",
    event2DetailLabel: "Detail Waktu & Tempat Acara 2",
    hasLiveStream: true,
    theme: {
      card: "border-slate-200 bg-white text-slate-900",
      title: "text-[#0F4C75]",
      btn: "bg-[#0F4C75] hover:bg-[#1B262C] text-white",
      ring: "ring-[#3282B8]",
    },
  };
}

async function compressImageToWebp(file: File, maxWidth = 1600): Promise<File> {
  if (typeof window === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.82)
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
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

  const [panelOpen, setPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>("mempelai");
  const [onboardingStep, setOnboardingStep] = useState<number | null>(null);
  const previewRef = React.useRef<HTMLDivElement | null>(null);
  const tplConfig = useMemo(() => getTemplateFormConfig(templateSlug), [templateSlug]);

  const savedInvData = submission?.invitation_data as
    | (Partial<InvitationData> & {
        uploadedCoverUrl?: string;
        uploadedGroomUrl?: string;
        uploadedBrideUrl?: string;
        coverMediaType?: "photo" | "video";
      })
    | undefined;

  const [coverMediaType, setCoverMediaType] = useState<"photo" | "video">(
    savedInvData?.coverMediaType ?? "photo"
  );
  const [uploadedCoverUrl, setUploadedCoverUrl] = useState<string>(
    savedInvData?.uploadedCoverUrl ?? ""
  );
  const [uploadedGroomUrl, setUploadedGroomUrl] = useState<string>(
    savedInvData?.uploadedGroomUrl ?? ""
  );
  const [uploadedBrideUrl, setUploadedBrideUrl] = useState<string>(
    savedInvData?.uploadedBrideUrl ?? ""
  );

  const coverUsed = coverMediaType === "photo" && uploadedCoverUrl ? 1 : 0;
  const coupleUsed = (uploadedGroomUrl ? 1 : 0) + (uploadedBrideUrl ? 1 : 0);
  const storyUsed = data.loveStories.filter((s) =>
    Boolean((s as { photo?: string }).photo?.trim())
  ).length;
  const totalPhotosUsed = coverUsed + coupleUsed + storyUsed + photos.length;
  const remainingPhotoQuota = Math.max(0, maxPhotos - totalPhotosUsed);

  const scrollToKeywords = (targets: string[]) => {
    const container = previewRef.current;
    if (!container) return;
    const elements = Array.from(
      container.querySelectorAll("h1, h2, h3, h4, p, blockquote, section, [id]")
    );
    const match = elements.find((el) => {
      const text = (el.textContent ?? "").trim().toLowerCase();
      const id = (el.id ?? "").toLowerCase();
      return targets.some(
        (kw) => kw && (id.includes(kw) || text.slice(0, 180).includes(kw))
      );
    });
    if (match) {
      match.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const scrollToPreviewSection = (tab: EditorTab) => {
    const container = previewRef.current;
    if (!container) return;
    if (tab === "mempelai") {
      container.scrollIntoView({ behavior: "smooth", block: "start" });
      window.scrollTo({ top: 0, behavior: "smooth" });
      container
        .querySelectorAll<HTMLElement>('[class*="overflow-y-auto"]')
        .forEach((el) => el.scrollTo({ top: 0, behavior: "smooth" }));
      return;
    }
    const keywords: Record<EditorTab, string[]> = {
      mempelai: ["mempelai", "groom", "bride", "pasangan", "assalamu"],
      acara: ["akad", "resepsi", "pawiwahan", "acara", "schedule", "lokasi", "dress"],
      cerita: ["story", "kisah", "cerita", "hadiah", "gift", "doa", "tanda kasih"],
      foto: ["galeri", "gallery", "moment", "foto", "jejak"],
    };
    scrollToKeywords(keywords[tab]);
  };

  const scrollToField = (key: keyof InvitationData, prevVal?: string) => {
    const container = previewRef.current;
    if (!container) return;
    if (
      key === "coupleTitle" ||
      key === "monogram" ||
      key === "eventDateLabel" ||
      key === "eventLocationLabel"
    ) {
      container.scrollIntoView({ behavior: "smooth", block: "start" });
      window.scrollTo({ top: 0, behavior: "smooth" });
      container
        .querySelectorAll<HTMLElement>('[class*="overflow-y-auto"]')
        .forEach((el) => el.scrollTo({ top: 0, behavior: "smooth" }));
      return;
    }
    const snippet =
      typeof prevVal === "string" && prevVal.trim().length >= 3
        ? prevVal.trim().slice(0, 16).toLowerCase()
        : "";
    if (key === "groomName" || key === "groomParents" || key === "groomInstagram") {
      scrollToKeywords([snippet, "mempelai pria", "putra pertama", "putra"]);
    } else if (key === "brideName" || key === "brideParents" || key === "brideInstagram") {
      scrollToKeywords([snippet, "mempelai wanita", "putri kedua", "putri"]);
    } else if (key === "quote3Lines" || key === "quoteSource") {
      scrollToKeywords([snippet, "rgveda", "ar-rum", "swastyastu", "tanda-tanda"]);
    } else if (
      key === "akadTitle" ||
      key === "akadInfo" ||
      key === "resepsiTitle" ||
      key === "resepsiInfo" ||
      key === "mapsUrl"
    ) {
      scrollToKeywords([snippet, "akad", "pawiwahan", "resepsi", "rangkaian acara"]);
    } else if (key === "loveStories") {
      scrollToKeywords(["our story", "love story", "kisah", "cerita"]);
    } else if (key === "bankAccountText" || key === "giftConfirmWaNumber") {
      scrollToKeywords(["tanda kasih", "amplop", "hadiah", "rekening"]);
    } else if (key === "closingQuote" || key === "closingQuoteSource") {
      scrollToKeywords([snippet, "terima kasih", "doa pengantin", "penutup"]);
    } else {
      scrollToPreviewSection(activeTab);
    }
  };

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
    if (mode === "demo") {
      setOnboardingStep(0);
      return;
    }
    try {
      const seen = window.localStorage.getItem(onboardingKey);
      if (!seen) {
        setOnboardingStep(0);
      }
    } catch {
      // ignore storage errors
    }
  }, [onboardingKey, mode]);

  const dismissOnboarding = () => {
    setOnboardingStep(null);
    if (mode === "demo") return;
    try {
      window.localStorage.setItem(onboardingKey, "1");
    } catch {
      // ignore
    }
  };

  const waOrderUrl = useMemo(() => {
    const num = (data.giftConfirmWaNumber || "6281234567890").replace(/\D/g, "");
    const text = encodeURIComponent(
      `Halo Amerta, saya tertarik memesan template undangan "${productName}" setelah mencoba Live Demo.`
    );
    return `https://wa.me/${num}?text=${text}`;
  }, [data.giftConfirmWaNumber, productName]);

  const updateField = <K extends keyof InvitationData>(
    key: K,
    value: InvitationData[K]
  ) => {
    if (isLocked) return;
    const prevVal = typeof data[key] === "string" ? (data[key] as string) : undefined;
    setData((prev) => ({ ...prev, [key]: value }));
    scrollToField(key, prevVal);
  };

  const uploadSinglePhoto = async (file: File): Promise<string | null> => {
    if (!submission) return null;
    const optimized = await compressImageToWebp(file);
    const fd = new FormData();
    fd.append("file", optimized);
    fd.append("token", submission.token);
    const res = await fetch("/api/client-upload", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    if (!res.ok || !json.url) {
      throw new Error(json.error || "Gagal mengunggah foto.");
    }
    return json.url as string;
  };

  const handleSlotUpload = async (
    slot: "cover" | "groom" | "bride" | { storyIdx: number },
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (mode === "demo" || isLocked || !submission) return;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const alreadyHasSlotPhoto =
      slot === "cover"
        ? Boolean(uploadedCoverUrl)
        : slot === "groom"
        ? Boolean(uploadedGroomUrl)
        : slot === "bride"
        ? Boolean(uploadedBrideUrl)
        : Boolean((data.loveStories[slot.storyIdx] as { photo?: string } | undefined)?.photo?.trim());

    if (!alreadyHasSlotPhoto && remainingPhotoQuota <= 0) {
      setFeedback({
        type: "error",
        text: `Kuota foto paket (${maxPhotos} foto) sudah penuh. Hapus foto lain terlebih dahulu.`,
      });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const url = await uploadSinglePhoto(file);
      if (!url) return;
      if (slot === "cover") {
        setUploadedCoverUrl(url);
        updateField("coverPhoto", url);
      } else if (slot === "groom") {
        setUploadedGroomUrl(url);
        updateField("groomPhoto", url);
      } else if (slot === "bride") {
        setUploadedBrideUrl(url);
        updateField("bridePhoto", url);
      } else {
        const next = [...data.loveStories];
        next[slot.storyIdx] = {
          ...next[slot.storyIdx],
          photo: url,
        } as (typeof next)[number];
        updateField("loveStories", next);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengunggah foto.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (mode === "demo" || isLocked || !submission) return;
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    if (remainingPhotoQuota <= 0) {
      setFeedback({
        type: "error",
        text: `Kuota foto paket (${maxPhotos} foto) sudah penuh. Sisa kuota galeri: 0.`,
      });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const uploaded: ClientPhotoItem[] = [];
      for (const file of files.slice(0, remainingPhotoQuota)) {
        const url = await uploadSinglePhoto(file);
        if (url) uploaded.push({ url });
      }
      if (uploaded.length > 0) {
        const nextPhotos = [...photos, ...uploaded];
        setPhotos(nextPhotos);
        const urls = nextPhotos.map((p) => p.url);
        setData((prev) => ({
          ...prev,
          galleryPhotos: urls.length > 0 ? urls : prev.galleryPhotos,
        }));
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengunggah foto. Silakan coba lagi.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    if (isLocked) return;
    const nextPhotos = photos.filter((_, i) => i !== index);
    setPhotos(nextPhotos);
    const urls = nextPhotos.map((p) => p.url);
    setData((prev) => ({
      ...prev,
      galleryPhotos: urls.length > 0 ? urls : initialData.galleryPhotos,
    }));
  };

  const handleSave = async () => {
    if (mode === "demo" || isLocked || !submission) return;
    if (
      coverMediaType === "video" &&
      !/youtu\.be|youtube\.com/i.test(data.videoUrl ?? "")
    ) {
      setFeedback({
        type: "error",
        text: "Jika Cover/Media menggunakan Video, wajib memasukkan URL YouTube yang valid.",
      });
      return;
    }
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
        invitation_data: {
          ...data,
          coverMediaType,
          uploadedCoverUrl,
          uploadedGroomUrl,
          uploadedBrideUrl,
        } as unknown as Record<string, unknown>,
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
    { id: "foto", label: `Foto (${totalPhotosUsed}/${maxPhotos})` },
  ];

  return (
    <div className="relative flex min-h-screen w-full bg-slate-50">
      {/* Side Panel Editor */}
      {panelOpen && (
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-full max-w-[390px] flex-col border-r backdrop-blur-xl shadow-[4px_0_24px_rgba(15,23,42,0.06)] ${tplConfig.theme.card}`}>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-black/10 px-5 py-3.5">
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${tplConfig.theme.title}`}>
                  {mode === "demo" ? "Live Demo Editor" : "Dashboard Klien"}
                </span>
                {submission?.package_name && (
                  <span className="rounded-full bg-sky-50 border border-sky-200/60 px-2 py-0.5 text-[10px] font-medium text-sky-800">
                    {submission.package_name}
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 text-sm font-bold text-slate-900 line-clamp-1">
                {productName}
              </h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOnboardingStep(0)}
                title="Panduan Pengisian"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                title="Tutup Panel"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Status / Revision Banner (Client mode only) */}
          {mode === "demo" ? null : isLocked ? (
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
          <div className="relative">
            <div className="flex border-b border-slate-200/80 bg-slate-50/70 px-3 py-2 gap-1.5 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    scrollToPreviewSection(tab.id);
                  }}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? "bg-white text-sky-700 shadow-xs border border-slate-200/80"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {onboardingStep === 2 && (
              <div className={`absolute left-3 right-3 top-full z-50 mt-2 rounded-2xl border p-4 shadow-2xl ${tplConfig.theme.card}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-xs font-bold ${tplConfig.theme.title}`}>
                    3. Isi Data Undangan
                  </p>
                  <button
                    type="button"
                    onClick={dismissOnboarding}
                    className="text-[11px] text-neutral-400 hover:text-neutral-700"
                  >
                    Lewati
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                  Pilih tab di atas dan ubah judul pasangan, detail acara, hingga doa—tampilan undangan langsung berubah secara real-time.
                </p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(3)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold transition ${tplConfig.theme.btn}`}
                  >
                    Lanjut <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Form Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === "mempelai" && (
              <>
                <FieldInput
                  label={tplConfig.coupleTitleLabel}
                  value={data.coupleTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("coupleTitle", v)}
                  placeholder={tplConfig.coupleTitlePlaceholder}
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
                  placeholder={tplConfig.locationPlaceholder}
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
                  label={tplConfig.quoteLabel}
                  value={data.quote3Lines}
                  disabled={isLocked}
                  onChange={(v) => updateField("quote3Lines", v)}
                  rows={3}
                />
                <FieldInput
                  label="Sumber Kutipan / Ayat (opsional)"
                  value={data.quoteSource ?? ""}
                  disabled={isLocked}
                  onChange={(v) => updateField("quoteSource", v)}
                  placeholder="Contoh: RGVEDA X.85.42 atau QS. Ar-Rum: 21"
                />
              </>
            )}

            {activeTab === "acara" && (
              <>
                <FieldInput
                  label={tplConfig.event1Label}
                  value={data.akadTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("akadTitle", v)}
                />
                <FieldTextarea
                  label={tplConfig.event1DetailLabel}
                  value={data.akadInfo}
                  disabled={isLocked}
                  onChange={(v) => updateField("akadInfo", v)}
                  rows={3}
                />
                <FieldInput
                  label={tplConfig.event2Label}
                  value={data.resepsiTitle}
                  disabled={isLocked}
                  onChange={(v) => updateField("resepsiTitle", v)}
                />
                <FieldTextarea
                  label={tplConfig.event2DetailLabel}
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
                {tplConfig.hasLiveStream && (
                  <>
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
                      {mode === "client" && maxPhotos > 0 && (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          {(story as { photo?: string }).photo ? (
                            <div className="flex items-center gap-2">
                              <img
                                src={(story as { photo?: string }).photo}
                                alt={`Story ${idx + 1}`}
                                className="h-10 w-10 rounded object-cover border border-neutral-200"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...data.loveStories];
                                    next[idx] = {
                                      ...next[idx],
                                      photo: "",
                                    } as (typeof next)[number];
                                    updateField("loveStories", next);
                                  }}
                                  className="text-[11px] font-medium text-rose-600 hover:underline"
                                >
                                  Hapus Foto
                                </button>
                              )}
                            </div>
                          ) : !isLocked ? (
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50">
                              <Upload className="h-3 w-3" />
                              Upload Foto Story (1 kuota)
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked || remainingPhotoQuota <= 0}
                                onChange={(e) => handleSlotUpload({ storyIdx: idx }, e)}
                                className="hidden"
                              />
                            </label>
                          ) : null}
                        </div>
                      )}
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
                  label="Kutipan / Doa Penutup"
                  value={data.closingQuote}
                  disabled={isLocked}
                  onChange={(v) => updateField("closingQuote", v)}
                  rows={2}
                />
                <FieldInput
                  label="Sumber / Judul Doa Penutup"
                  value={data.closingQuoteSource}
                  disabled={isLocked}
                  onChange={(v) => updateField("closingQuoteSource", v)}
                  placeholder="Contoh: Doa Pengantin / QS. Ar-Rum: 21"
                />
                <FieldInput
                  label="Musik Latar (Link YouTube Music / Spotify)"
                  value={musicNote}
                  disabled={isLocked}
                  onChange={setMusicNote}
                  placeholder="https://music.youtube.com/... atau https://open.spotify.com/..."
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
              <div className="space-y-4">
                {mode === "demo" ? (
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    Upload foto dinonaktifkan pada mode demo. Pada dashboard klien asli, kuota foto otomatis terbagi untuk Cover/Hero (atau Video YouTube), Foto Mempelai Pria &amp; Wanita, Foto Love Story, dan sisanya untuk Galeri.
                  </p>
                ) : maxPhotos === 0 ? (
                  <p className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-600">
                    Paket Anda adalah paket Teks Saja (tanpa galeri foto).
                  </p>
                ) : (
                  <>
                    {/* Live Quota Summary */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between font-semibold text-slate-800">
                        <span>Kuota Foto Paket</span>
                        <span>
                          {totalPhotosUsed} / {maxPhotos} Terpakai
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Cover ({coverUsed}) · Mempelai ({coupleUsed}) · Story ({storyUsed}) · Galeri ({photos.length}) ·{" "}
                        <strong className="text-sky-700">
                          Sisa Galeri: {remainingPhotoQuota}
                        </strong>
                      </p>
                    </div>

                    {/* 1. Cover / Hero (Foto atau Video YouTube) */}
                    <div className="rounded-xl border border-neutral-200 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-neutral-800">
                          1. Cover / Hero (Kiri Desktop)
                        </span>
                        <div className="flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-[11px]">
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => setCoverMediaType("photo")}
                            className={`rounded-md px-2 py-0.5 font-medium ${
                              coverMediaType === "photo"
                                ? "bg-white text-neutral-900 shadow-xs"
                                : "text-neutral-500"
                            }`}
                          >
                            Foto (1 slot)
                          </button>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => {
                              setCoverMediaType("video");
                              if (uploadedCoverUrl) {
                                setUploadedCoverUrl("");
                                updateField("coverPhoto", initialData.coverPhoto);
                              }
                            }}
                            className={`rounded-md px-2 py-0.5 font-medium ${
                              coverMediaType === "video"
                                ? "bg-white text-neutral-900 shadow-xs"
                                : "text-neutral-500"
                            }`}
                          >
                            Video YT (0 slot)
                          </button>
                        </div>
                      </div>

                      {coverMediaType === "video" ? (
                        <FieldInput
                          label="Link YouTube Wajib (hemat 1 kuota foto)"
                          value={data.videoUrl ?? ""}
                          disabled={isLocked}
                          onChange={(v) => updateField("videoUrl", v)}
                          placeholder="https://www.youtube.com/watch?v=..."
                        />
                      ) : (
                        <div className="flex items-center gap-3">
                          {uploadedCoverUrl ? (
                            <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-neutral-200">
                              <img
                                src={uploadedCoverUrl}
                                alt="Cover"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadedCoverUrl("");
                                    updateField("coverPhoto", initialData.coverPhoto);
                                  }}
                                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ) : null}
                          {!isLocked && (
                            <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-700 hover:border-sky-500">
                              <Upload className="h-3.5 w-3.5" />
                              {uploadedCoverUrl ? "Ganti Foto Cover" : "Upload Foto Cover"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("cover", e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 2. Foto Mempelai Pria & Wanita */}
                    <div className="rounded-xl border border-neutral-200 p-3 space-y-2.5">
                      <span className="block text-xs font-semibold text-neutral-800">
                        2. Foto Mempelai Pria &amp; Wanita
                      </span>
                      <div className="grid grid-cols-2 gap-2.5">
                        {/* Groom */}
                        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-center space-y-1.5">
                          <p className="text-[11px] font-medium text-neutral-700">
                            Mempelai Pria
                          </p>
                          {uploadedGroomUrl && (
                            <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-lg border">
                              <img
                                src={uploadedGroomUrl}
                                alt="Mempelai Pria"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadedGroomUrl("");
                                    updateField("groomPhoto", initialData.groomPhoto);
                                  }}
                                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                          {!isLocked && (
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 py-1 text-[11px] font-medium hover:bg-neutral-50">
                              <Upload className="h-3 w-3" />
                              {uploadedGroomUrl ? "Ganti" : "Upload"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("groom", e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>

                        {/* Bride */}
                        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-center space-y-1.5">
                          <p className="text-[11px] font-medium text-neutral-700">
                            Mempelai Wanita
                          </p>
                          {uploadedBrideUrl && (
                            <div className="relative mx-auto h-16 w-16 overflow-hidden rounded-lg border">
                              <img
                                src={uploadedBrideUrl}
                                alt="Mempelai Wanita"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadedBrideUrl("");
                                    updateField("bridePhoto", initialData.bridePhoto);
                                  }}
                                  className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                          {!isLocked && (
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 py-1 text-[11px] font-medium hover:bg-neutral-50">
                              <Upload className="h-3 w-3" />
                              {uploadedBrideUrl ? "Ganti" : "Upload"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("bride", e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 3. Galeri Foto (Sisa Kuota) */}
                    <div className="space-y-2.5">
                      <span className="block text-xs font-semibold text-neutral-800">
                        3. Galeri Foto (Sisa Kuota: {remainingPhotoQuota})
                      </span>
                      {!isLocked && (
                        <label
                          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center ${
                            remainingPhotoQuota > 0
                              ? "cursor-pointer border-neutral-300 bg-neutral-50 hover:border-sky-500"
                              : "cursor-not-allowed border-neutral-200 bg-neutral-100 opacity-60"
                          }`}
                        >
                          <Upload className="h-5 w-5 text-sky-600" />
                          <span className="mt-1 text-xs font-medium text-neutral-700">
                            {uploading
                              ? "Mengunggah..."
                              : remainingPhotoQuota > 0
                              ? "Pilih / Upload Foto Galeri"
                              : "Kuota Foto Penuh"}
                          </span>
                          <span className="text-[11px] text-neutral-500">
                            Sisa kuota untuk galeri: {remainingPhotoQuota} foto
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={uploading || isLocked || remainingPhotoQuota <= 0}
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
                              alt={`Galeri ${idx + 1}`}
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
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div className="relative border-t border-black/10 p-4 space-y-2">
            {onboardingStep === 3 && (
              <div className={`absolute bottom-full left-3 right-3 z-50 mb-2 rounded-2xl border p-4 shadow-2xl ${tplConfig.theme.card}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-xs font-bold ${tplConfig.theme.title}`}>
                    {mode === "demo" ? "4. Pesan Template Ini" : "4. Simpan Data Undangan"}
                  </p>
                  <button
                    type="button"
                    onClick={dismissOnboarding}
                    className="text-[11px] text-neutral-400 hover:text-neutral-700"
                  >
                    Tutup
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                  {mode === "demo"
                    ? "Suka dengan tampilannya? Klik Pesan Sekarang di bawah untuk order template ini via WhatsApp."
                    : `Setelah semua data terisi, klik Simpan & Kirim Data. Kuota revisi Anda: ${revisionsAllowed}x.`}
                </p>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={dismissOnboarding}
                    className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold transition ${tplConfig.theme.btn}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
                  </button>
                </div>
              </div>
            )}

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
            {mode === "client" && submission && (
              <Link
                href={`/client/${submission.token}/tamu`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-black/15 bg-black/5 px-4 py-2 text-xs font-semibold hover:bg-black/10 transition"
              >
                <Users className="h-3.5 w-3.5" />
                Kelola Tamu &amp; Share WA ({submission.guests?.length ?? 0})
              </Link>
            )}
            {mode === "demo" ? (
              <a
                href={waOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm transition ${tplConfig.theme.btn} ${
                  onboardingStep === 3 ? `ring-2 ${tplConfig.theme.ring} ring-offset-2` : ""
                }`}
              >
                <MessageCircle className="h-4 w-4" />
                Pesan Sekarang
              </a>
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
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold disabled:opacity-60 transition ${tplConfig.theme.btn} ${
                  onboardingStep === 3 ? `ring-2 ${tplConfig.theme.ring} ring-offset-2` : ""
                }`}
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
        <div className="fixed bottom-5 left-5 z-50">
          {onboardingStep === 0 && (
            <div className={`mb-3 w-72 rounded-2xl border p-4 shadow-2xl ${tplConfig.theme.card}`}>
              <div className="flex items-start justify-between gap-2">
                <p className={`text-xs font-bold ${tplConfig.theme.title}`}>
                  1. Buka Panel Editor Data
                </p>
                <button
                  type="button"
                  onClick={dismissOnboarding}
                  className="text-[11px] text-neutral-400 hover:text-neutral-700"
                >
                  Lewati
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
                Klik tombol di bawah untuk membuka side panel dan mulai mengubah data undangan secara langsung.
              </p>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setPanelOpen(true);
                    setOnboardingStep(1);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold transition ${tplConfig.theme.btn}`}
                >
                  Buka Panel <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setPanelOpen(true);
              if (onboardingStep === 0) setOnboardingStep(1);
            }}
            className={`flex items-center gap-2 rounded-full border border-black/10 px-4 py-3 text-xs font-semibold shadow-xl transition ${tplConfig.theme.btn} ${
              onboardingStep === 0 ? `ring-2 ${tplConfig.theme.ring} ring-offset-2` : ""
            }`}
          >
            <PanelLeftOpen className="h-4 w-4" />
            {mode === "demo" ? "Coba Edit Data (Live)" : "Edit Data Undangan"}
          </button>
        </div>
      )}

      {/* Main Live Preview Area */}
      <main
        className={`relative flex-1 transition-all duration-300 ${
          panelOpen ? "md:pl-[390px]" : ""
        }`}
      >
        {/* Clean Floating Preview Pill */}
        <div
          className={`fixed top-4 right-4 z-30 flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm backdrop-blur-md ${
            onboardingStep === 1 ? `ring-2 ${tplConfig.theme.ring} ring-offset-2` : ""
          }`}
        >
          <Eye className="h-3.5 w-3.5 text-sky-600" />
          <span>Live Preview · {productName}</span>
        </div>

        {onboardingStep === 1 && (
          <div className={`fixed top-14 right-4 z-50 w-72 rounded-2xl border p-4 shadow-2xl ${tplConfig.theme.card}`}>
            <div className="flex items-start justify-between gap-2">
              <p className={`text-xs font-bold ${tplConfig.theme.title}`}>
                2. Live Preview Real-time
              </p>
              <button
                type="button"
                onClick={dismissOnboarding}
                className="text-[11px] text-neutral-400 hover:text-neutral-700"
              >
                Lewati
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
              Setiap perubahan di panel kiri langsung terlihat di halaman undangan ini secara real-time.
            </p>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setOnboardingStep(2)}
                className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-[11px] font-semibold transition ${tplConfig.theme.btn}`}
              >
                Lanjut <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        <div ref={previewRef}>
          <InvitationRenderer
            templateSlug={templateSlug}
            productId={productId || product?.id}
            data={data}
          />
        </div>
      </main>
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
