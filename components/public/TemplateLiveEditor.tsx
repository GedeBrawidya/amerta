"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Heart,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Unlock,
  Upload,
  UserRound,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { InvitationRenderer } from "@/components/templates/core/InvitationRenderer";
import {
  getTemplateCapabilities,
  resolveTemplateKey,
} from "@/components/templates/core/template-registry";
import {
  formatBankAccountLegacyText,
  parseLegacyBankText,
} from "@/components/templates/core/gift-utils";
import type {
  GiftAccount,
  GiftShippingAddress,
  InvitationData,
} from "@/components/templates/core/invitation-types";
import { submitClientPortalAction } from "@/app/client/[token]/actions";
import { getEffectivePrice, getPackageTierLabel } from "@/lib/catalog-logic";
import { buildWhatsAppUrl, formatRupiahNumber } from "@/lib/whatsapp";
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
  adminWhatsappNumber?: string;
}

interface ThemeTokens {
  panelBg: string;
  headerBorder: string;
  surfaceMuted: string;
  sectionCard: string;
  tabActive: string;
  tabInactive: string;
  titleText: string;
  mutedText: string;
  accentText: string;
  primaryBtn: string;
  secondaryBtn: string;
  inputBorder: string;
  inputFocus: string;
  ring: string;
  badgeBg: string;
  progressFill: string;
}

function getTemplateFormConfig(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("chinese") || s === "cs" || s === "csp") {
    const theme: ThemeTokens = {
      panelBg: "bg-[#FAF6EE] text-[#1A1515] border-[#DFD2BA]",
      headerBorder: "border-[#DFD2BA]",
      surfaceMuted: "bg-[#F1E9DC]",
      sectionCard: "bg-white/95 border-[#E2D6C0]",
      tabActive: "bg-[#7A1B1E] text-[#F5ECD7] shadow-xs",
      tabInactive: "text-[#6E5648] hover:bg-[#EAE0CE] hover:text-[#1A1515]",
      titleText: "text-[#7A1B1E]",
      mutedText: "text-[#725F50]",
      accentText: "text-[#8A6A28]",
      primaryBtn: "bg-[#7A1B1E] hover:bg-[#912226] text-[#F5ECD7]",
      secondaryBtn:
        "border-[#D8C5A0] bg-[#F4ECE0] text-[#7A1B1E] hover:bg-[#EAE0CE]",
      inputBorder: "border-[#D9CBB2]",
      inputFocus: "focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/25",
      ring: "ring-[#D4AF37]",
      badgeBg: "bg-[#F2E6D0] text-[#7A1B1E] border-[#DFC99B]",
      progressFill: "bg-[#7A1B1E]",
    };
    return {
      coupleTitleLabel: "Nama Pasangan (Cover)",
      coupleTitlePlaceholder: "Contoh: Kevin & Mei",
      locationPlaceholder: "Contoh: The Imperial Pavilion · Jakarta",
      quoteLabel: "Kutipan / Ucapan (Bǎi Nián Hǎo Hé)",
      event1Label: "Judul Acara 1 (Tea Pai & Pemberkatan)",
      event1DetailLabel: "Detail Waktu & Tempat Tea Pai",
      event2Label: "Judul Acara 2 (Jamuan Resepsi)",
      event2DetailLabel: "Detail Waktu & Tempat Resepsi",
      hasLiveStream: false,
      theme,
    };
  }

  if (s.includes("balinese") || s.includes("bali")) {
    const theme: ThemeTokens = {
      panelBg: "bg-[#FAF7F2] text-[#2C241E] border-[#E3D8C6]",
      headerBorder: "border-[#E3D8C6]",
      surfaceMuted: "bg-[#F2ECE1]",
      sectionCard: "bg-white/90 border-[#E5DAC8]",
      tabActive: "bg-[#4A1F23] text-[#FAF5EC] shadow-xs",
      tabInactive: "text-[#6E5B49] hover:bg-[#EAE1D2] hover:text-[#2C241E]",
      titleText: "text-[#6E4F32]",
      mutedText: "text-[#7A6857]",
      accentText: "text-[#4A1F23]",
      primaryBtn: "bg-[#4A1F23] hover:bg-[#5F282D] text-[#FAF5EC]",
      secondaryBtn:
        "border-[#D9CBB5] bg-[#F4EEE4] text-[#4A1F23] hover:bg-[#EAE0CF]",
      inputBorder: "border-[#D8CBB7]",
      inputFocus: "focus:border-[#C2954E] focus:ring-2 focus:ring-[#C2954E]/20",
      ring: "ring-[#C2954E]",
      badgeBg: "bg-[#EFE6D7] text-[#5E4124] border-[#DECDB2]",
      progressFill: "bg-[#C2954E]",
    };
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
      theme,
    };
  }

  if (s.includes("kraton") || s.includes("jawa")) {
    const theme: ThemeTokens = {
      panelBg: "bg-[#FAF6EE] text-[#1E2A22] border-[#D9C5A0]",
      headerBorder: "border-[#E1D1B5]",
      surfaceMuted: "bg-[#F1E8D8]",
      sectionCard: "bg-white/90 border-[#E2D3B9]",
      tabActive: "bg-[#1B3B2B] text-[#FAF6EE] shadow-xs",
      tabInactive: "text-[#5C4E3C] hover:bg-[#E9DEC8] hover:text-[#1E2A22]",
      titleText: "text-[#5C4024]",
      mutedText: "text-[#6D5E4C]",
      accentText: "text-[#1B3B2B]",
      primaryBtn: "bg-[#1B3B2B] hover:bg-[#244E39] text-[#FAF6EE]",
      secondaryBtn:
        "border-[#D4C09B] bg-[#F2E9D9] text-[#1B3B2B] hover:bg-[#E7DAC3]",
      inputBorder: "border-[#D6C4A4]",
      inputFocus: "focus:border-[#C59B5F] focus:ring-2 focus:ring-[#C59B5F]/20",
      ring: "ring-[#C59B5F]",
      badgeBg: "bg-[#EDE2CC] text-[#5C4024] border-[#DAC5A0]",
      progressFill: "bg-[#1B3B2B]",
    };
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
      theme,
    };
  }

  const theme: ThemeTokens = {
    panelBg: "bg-[#F7F3EC] text-[#092119] border-[#DDD2C1]",
    headerBorder: "border-[#DDD2C1]",
    surfaceMuted: "bg-[#EFE8DC]",
    sectionCard: "bg-white border-[#DDD2C1]",
    tabActive: "bg-[#1C4D3C] text-[#E7DCCC] shadow-xs",
    tabInactive: "text-[#5B6B58] hover:bg-[#E7DCCC]/60 hover:text-[#092119]",
    titleText: "text-[#1C4D3C]",
    mutedText: "text-[#5B6B58]",
    accentText: "text-[#A27A41]",
    primaryBtn: "bg-[#1C4D3C] hover:bg-[#092119] text-[#E7DCCC]",
    secondaryBtn:
      "border-[#D1C4B0] bg-[#EFE8DC] text-[#1C4D3C] hover:bg-[#E7DCCC]",
    inputBorder: "border-[#D1C4B0]",
    inputFocus: "focus:border-[#A27A41] focus:ring-2 focus:ring-[#A27A41]/20",
    ring: "ring-[#A27A41]",
    badgeBg: "bg-[#EFE8DC] text-[#A27A41] border-[#DDD2C1]",
    progressFill: "bg-[#A27A41]",
  };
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
    theme,
  };
}

function parseEventParts(info: string): {
  date: string;
  time: string;
  venue: string;
  address: string;
} {
  const parts = (info || "")
    .split("·")
    .map((p) => p.trim());
  return {
    date: parts[0] ?? "",
    time: parts[1] ?? "",
    venue: parts[2] ?? "",
    address: parts.slice(3).join(", "),
  };
}

function composeEventInfo(parts: {
  date: string;
  time: string;
  venue: string;
  address: string;
}): string {
  return [parts.date, parts.time, parts.venue, parts.address]
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" · ");
}

function toDatetimeLocalValue(iso: string): string {
  if (!iso) return "";
  const match = iso.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  if (match) return match[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
  adminWhatsappNumber,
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
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const formScrollRef = useRef<HTMLDivElement | null>(null);

  const tplConfig = useMemo(
    () => getTemplateFormConfig(templateSlug),
    [templateSlug]
  );
  const theme = tplConfig.theme;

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

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const resolvedTemplateKey = resolveTemplateKey(templateSlug);
  const capabilities = getTemplateCapabilities(resolvedTemplateKey);
  const maxPhotos = submission?.max_photos ?? capabilities.defaultMaxPhotos;
  const effectiveCoverMediaType = capabilities.supportsCoverVideo
    ? coverMediaType
    : "photo";
  const coverUsed = effectiveCoverMediaType === "photo" && uploadedCoverUrl ? 1 : 0;
  const coupleUsed = (uploadedGroomUrl ? 1 : 0) + (uploadedBrideUrl ? 1 : 0);
  const storyUsed = capabilities.supportsStoryPhotos
    ? data.loveStories.filter((s) => Boolean(s.photo?.trim())).length
    : 0;
  const totalPhotosUsed = coverUsed + coupleUsed + storyUsed + photos.length;
  const remainingPhotoQuota = Math.max(0, maxPhotos - totalPhotosUsed);
  const photoQuotaPct =
    maxPhotos > 0 ? Math.min(100, Math.round((totalPhotosUsed / maxPhotos) * 100)) : 0;

  const revisionsAllowed = submission?.revisions_allowed ?? 1;
  const revisionsUsed = submission?.revisions_used ?? 0;
  const isUnlocked = Boolean(submission?.is_unlocked);
  const isSubmitted = submission?.status === "submitted";
  const isLocked =
    mode === "client" &&
    isSubmitted &&
    !isUnlocked &&
    revisionsUsed >= revisionsAllowed;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Lock background scroll on mobile when bottom sheet is open
  useEffect(() => {
    if (!panelOpen || !isMobileViewport) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [panelOpen, isMobileViewport]);

  const onboardingKey = useMemo(
    () =>
      mode === "client" && submission
        ? `amerta_onboarding_client_${submission.token}`
        : `amerta_onboarding_demo_${templateSlug}`,
    [mode, submission, templateSlug]
  );

  const dismissOnboarding = useCallback(() => {
    setOnboardingStep(null);
    if (mode === "demo") return;
    try {
      window.localStorage.setItem(onboardingKey, "1");
    } catch {
      // ignore
    }
  }, [mode, onboardingKey]);

  useEffect(() => {
    if (mode === "demo") return;
    const id = window.setTimeout(() => {
      try {
        const seen = window.localStorage.getItem(onboardingKey);
        if (!seen) {
          setOnboardingStep(0);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [onboardingKey, mode]);

  // Escape key closes onboarding or mobile sheet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (onboardingStep !== null) {
        dismissOnboarding();
      } else if (panelOpen && isMobileViewport) {
        setPanelOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onboardingStep, panelOpen, isMobileViewport, dismissOnboarding]);

  const goToOnboardingStep = (next: number) => {
    const clamped = Math.max(0, Math.min(3, next));
    setOnboardingStep(clamped);
    if (clamped === 0) {
      setPanelOpen(false);
    } else if (clamped === 1) {
      // On mobile, keep preview visible so user can actually see Live Preview!
      if (isMobileViewport) {
        setPanelOpen(false);
      } else {
        setPanelOpen(true);
      }
    } else {
      setPanelOpen(true);
    }
  };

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
      window.scrollTo({ top: 0, behavior: "smooth" });
      container
        .querySelectorAll<HTMLElement>('[class*="overflow-y-auto"]')
        .forEach((el) => el.scrollTo({ top: 0, behavior: "smooth" }));
      return;
    }
    const keywords: Record<EditorTab, string[]> = {
      mempelai: ["mempelai", "groom", "bride", "pasangan", "assalamu"],
      acara: ["akad", "resepsi", "pawiwahan", "acara", "schedule", "lokasi"],
      cerita: ["story", "kisah", "cerita", "hadiah", "gift", "tanda kasih"],
      foto: ["galeri", "gallery", "moment", "foto", "jejak"],
    };
    scrollToKeywords(keywords[tab]);
  };

  const handleTabChange = (tab: EditorTab) => {
    setActiveTab(tab);
    formScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    if (!isMobileViewport) {
      scrollToPreviewSection(tab);
    }
  };

  const handlePeekPreview = () => {
    scrollToPreviewSection(activeTab);
    if (isMobileViewport) {
      setPanelOpen(false);
    }
  };

  const waOrderUrl = useMemo(() => {
    const adminPhone = adminWhatsappNumber || "6285190044083";
    if (product) {
      const tierLabel = getPackageTierLabel(product.gaya);
      const priceLabel = formatRupiahNumber(getEffectivePrice(product));
      return buildWhatsAppUrl(
        adminPhone,
        `Halo Tim Elve, saya sudah mencoba Live Demo dan tertarik memesan undangan pernikahan digital desain *${product.nama}* (${tierLabel} — *Rp${priceLabel}*). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
      );
    }
    return buildWhatsAppUrl(
      adminPhone,
      `Halo Tim Elve, saya sudah mencoba Live Demo dan tertarik memesan undangan pernikahan digital desain *${productName}*. Mohon informasi langkah pemesanan selanjutnya. Terima kasih.`
    );
  }, [adminWhatsappNumber, product, productName]);

  const updateField = <K extends keyof InvitationData>(
    key: K,
    value: InvitationData[K]
  ) => {
    if (isLocked) return;
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetDemo = () => {
    setData(initialData);
    setMusicNote(submission?.music_note ?? "");
    setExtraNotes(submission?.extra_notes ?? "");
    setFeedback({
      type: "success",
      text: "Data demo berhasil dikembalikan ke awal.",
    });
    setTimeout(() => setFeedback(null), 2500);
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
        : Boolean(data.loveStories[slot.storyIdx]?.photo?.trim());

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
        next[slot.storyIdx] = { ...next[slot.storyIdx], photo: url };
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

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (mode === "demo" || isLocked || !submission) return;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingAudio(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("token", submission.token);
      fd.append("kind", "audio");
      const res = await fetch("/api/client-upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Gagal mengunggah lagu.");
      }
      updateField("audioUrl", json.url as string);
      setFeedback({
        type: "success",
        text: "File lagu berhasil diunggah! Jangan lupa klik Simpan.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal mengunggah lagu.",
      });
    } finally {
      setUploadingAudio(false);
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
        text:
          err instanceof Error
            ? err.message
            : "Gagal mengunggah foto. Silakan coba lagi.",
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
      capabilities.supportsCoverVideo &&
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
        love_story: data.loveStories
          .map((s) => `${s.year} - ${s.title}: ${s.body}`)
          .join("\n"),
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

  const tabs: { id: EditorTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: "mempelai",
      label: "Mempelai",
      shortLabel: "Mempelai",
      icon: <UserRound className="h-3.5 w-3.5" />,
    },
    {
      id: "acara",
      label: "Acara",
      shortLabel: "Acara",
      icon: <Calendar className="h-3.5 w-3.5" />,
    },
    {
      id: "cerita",
      label: "Cerita",
      shortLabel: "Cerita",
      icon: <Heart className="h-3.5 w-3.5" />,
    },
    {
      id: "foto",
      label: `Foto ${totalPhotosUsed}/${maxPhotos}`,
      shortLabel: "Foto",
      icon: <ImageIcon className="h-3.5 w-3.5" />,
    },
  ];

  const onboardingSteps = [
    {
      title: "Buka Panel Editor",
      body: "Ketuk tombol editor di pojok kiri bawah untuk mulai mengubah nama mempelai, jadwal acara, hingga cerita.",
      cta: "Buka Panel",
    },
    {
      title: "Live Preview Real-time",
      body: isMobileViewport
        ? "Setiap perubahan otomatis tampil langsung di halaman undangan ini. Ketuk 'Lihat Preview' kapan saja untuk mengecek hasilnya."
        : "Setiap perubahan di panel kiri langsung terlihat di halaman undangan sebelah kanan secara real-time.",
      cta: "Lanjut",
    },
    {
      title: "Isi Data per Bagian",
      body: "Gunakan tab Mempelai, Acara, Cerita, dan Foto untuk mengedit tiap bagian undangan dengan rapi.",
      cta: "Lanjut",
    },
    {
      title: mode === "demo" ? "Pesan Template Ini" : "Simpan Data Undangan",
      body:
        mode === "demo"
          ? "Sudah cocok dengan tampilannya? Ketuk 'Pesan Sekarang' untuk melanjutkan order via WhatsApp."
          : `Setelah semua data lengkap, ketuk 'Simpan & Kirim Data'. Kuota revisi Anda: ${revisionsAllowed}x.`,
      cta: "Selesai",
    },
  ];

  return (
    <div className="relative flex min-h-screen w-full overflow-x-clip bg-paper">
      {/* Mobile Backdrop */}
      {panelOpen && (
        <button
          type="button"
          aria-label="Tutup panel editor"
          onClick={() => setPanelOpen(false)}
          className="fixed inset-0 z-[150] bg-black/45 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Side Panel (Desktop) / Bottom Sheet (Mobile) */}
      {panelOpen && (
        <aside
          aria-label="Editor Data Undangan"
          data-lenis-prevent
          className={`fixed z-[170] flex flex-col overflow-hidden border shadow-[0_-8px_32px_rgba(15,23,42,0.16)] md:shadow-[4px_0_24px_rgba(15,23,42,0.08)] inset-x-0 bottom-0 rounded-t-3xl md:inset-y-0 md:left-0 md:right-auto md:h-[100dvh] md:max-h-[100dvh] md:w-[400px] md:rounded-none md:border-y-0 md:border-l-0 transition-[height,max-height] duration-300 ${
            onboardingStep === 2 || onboardingStep === 3
              ? "h-[68dvh] max-h-[68dvh]"
              : "h-[84dvh] max-h-[84dvh]"
          } ${theme.panelBg}`}
        >
          {/* Mobile Drag Handle */}
          <div className="flex justify-center pt-2.5 pb-1 md:hidden">
            <div className="h-1 w-10 rounded-full bg-black/20" />
          </div>

          {/* Header */}
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-3 md:px-5 md:py-3.5 ${theme.headerBorder}`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${theme.titleText}`}
                >
                  {mode === "demo" ? "Live Demo Editor" : "Dashboard Klien"}
                </span>
                {submission?.package_name && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${theme.badgeBg}`}
                  >
                    {submission.package_name}
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 truncate text-sm font-bold">{productName}</h2>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {mode === "demo" && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  title="Reset data demo"
                  aria-label="Reset data demo"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl opacity-75 transition hover:bg-black/5 hover:opacity-100"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => goToOnboardingStep(0)}
                title="Panduan Pengisian"
                aria-label="Panduan Pengisian"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl opacity-75 transition hover:bg-black/5 hover:opacity-100"
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                title="Tutup Panel"
                aria-label="Tutup Panel"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl opacity-75 transition hover:bg-black/5 hover:opacity-100"
              >
                <PanelLeftClose className="hidden h-4 w-4 md:block" />
                <X className="h-4 w-4 md:hidden" />
              </button>
            </div>
          </div>

          {/* Status / Revision Banner (Client mode only) */}
          {mode === "client" && (
            isLocked ? (
              <div className="border-b border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  Batas Revisi Tercapai ({revisionsUsed}/{revisionsAllowed})
                </p>
                <p className="mt-0.5 text-[11px] text-rose-800">
                  Fitur ubah data sedang dikunci. Hubungi admin Elve jika butuh revisi tambahan.
                </p>
              </div>
            ) : (
              <div
                className={`flex items-center justify-between gap-2 border-b px-4 py-2 text-xs ${theme.headerBorder} ${theme.surfaceMuted}`}
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  {isUnlocked ? (
                    <Unlock className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  ) : (
                    <Edit3 className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
                  )}
                  <span className="truncate">
                    {isUnlocked
                      ? "Akses Revisi Dibuka Admin"
                      : isSubmitted
                      ? `Revisi terpakai: ${revisionsUsed}/${revisionsAllowed}`
                      : `Pengisian Pertama (revisi ${revisionsAllowed}x)`}
                  </span>
                </span>
                {submission?.client_slug && (
                  <span className="shrink-0 text-[11px] font-semibold text-emerald-700">
                    /{submission.client_slug}
                  </span>
                )}
              </div>
            )
          )}

          {/* Segmented Tabs */}
          <div
            className={`border-b px-3 py-2 ${theme.headerBorder} ${theme.surfaceMuted} ${
              onboardingStep === 2 ? `relative z-10 ring-2 ring-inset ${theme.ring}` : ""
            }`}
          >
            <div className="grid grid-cols-4 gap-1.5">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition sm:flex-row sm:gap-1.5 ${
                      active ? theme.tabActive : theme.tabInactive
                    }`}
                  >
                    {tab.icon}
                    <span className="truncate sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden truncate sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Body */}
          <div
            ref={formScrollRef}
            data-lenis-prevent
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4"
          >
            {activeTab === "mempelai" && (
              <>
                <FormSection title="Identitas Cover" theme={theme}>
                  <FieldInput
                    label={tplConfig.coupleTitleLabel}
                    value={data.coupleTitle}
                    disabled={isLocked}
                    onChange={(v) => updateField("coupleTitle", v)}
                    placeholder={tplConfig.coupleTitlePlaceholder}
                    theme={theme}
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FieldInput
                      label="Monogram / Inisial"
                      value={data.monogram}
                      disabled={isLocked}
                      onChange={(v) => updateField("monogram", v)}
                      placeholder="A & C"
                      theme={theme}
                    />
                    <FieldInput
                      label="Tanggal Singkat"
                      value={data.eventDateLabel}
                      disabled={isLocked}
                      onChange={(v) => updateField("eventDateLabel", v)}
                      placeholder="20 Desember 2026"
                      theme={theme}
                    />
                  </div>
                  <FieldInput
                    label="Kota / Lokasi Singkat"
                    value={data.eventLocationLabel}
                    disabled={isLocked}
                    onChange={(v) => updateField("eventLocationLabel", v)}
                    placeholder={tplConfig.locationPlaceholder}
                    theme={theme}
                  />
                </FormSection>

                <FormSection title="Mempelai Pria" theme={theme}>
                  <FieldInput
                    label="Nama Lengkap & Gelar"
                    value={data.groomName}
                    disabled={isLocked}
                    onChange={(v) => updateField("groomName", v)}
                    placeholder="Nama lengkap mempelai pria"
                    theme={theme}
                  />
                  <FieldTextarea
                    label="Orang Tua Mempelai Pria"
                    value={data.groomParents}
                    disabled={isLocked}
                    onChange={(v) => updateField("groomParents", v)}
                    placeholder="Putra pertama dari Bpk. ... & Ibu ..."
                    rows={2}
                    theme={theme}
                  />
                  <FieldInput
                    label="Instagram (opsional)"
                    value={data.groomInstagram ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("groomInstagram", v)}
                    placeholder="https://instagram.com/username"
                    theme={theme}
                  />
                </FormSection>

                <FormSection title="Mempelai Wanita" theme={theme}>
                  <FieldInput
                    label="Nama Lengkap & Gelar"
                    value={data.brideName}
                    disabled={isLocked}
                    onChange={(v) => updateField("brideName", v)}
                    placeholder="Nama lengkap mempelai wanita"
                    theme={theme}
                  />
                  <FieldTextarea
                    label="Orang Tua Mempelai Wanita"
                    value={data.brideParents}
                    disabled={isLocked}
                    onChange={(v) => updateField("brideParents", v)}
                    placeholder="Putri kedua dari Bpk. ... & Ibu ..."
                    rows={2}
                    theme={theme}
                  />
                  <FieldInput
                    label="Instagram (opsional)"
                    value={data.brideInstagram ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("brideInstagram", v)}
                    placeholder="https://instagram.com/username"
                    theme={theme}
                  />
                </FormSection>

                <FormSection title="Salam & Kutipan Pembuka" theme={theme}>
                  <FieldTextarea
                    label={tplConfig.quoteLabel}
                    value={data.quote3Lines}
                    disabled={isLocked}
                    onChange={(v) => updateField("quote3Lines", v)}
                    placeholder="Tuliskan doa atau kutipan pembuka..."
                    rows={3}
                    theme={theme}
                  />
                  <FieldInput
                    label="Sumber Kutipan / Ayat (opsional)"
                    value={data.quoteSource ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("quoteSource", v)}
                    placeholder="Contoh: RGVEDA X.85.42 atau QS. Ar-Rum: 21"
                    theme={theme}
                  />
                </FormSection>
              </>
            )}

            {activeTab === "acara" && (() => {
              const e1Parsed = parseEventParts(data.akadInfo);
              const e2Parsed = parseEventParts(data.resepsiInfo);
              const e1Enabled = data.event1Enabled !== false;
              const e2Enabled = data.event2Enabled !== false;
              const e1Date = data.event1Date ?? e1Parsed.date;
              const e1Time = data.event1Time ?? e1Parsed.time;
              const e1Venue = data.event1Venue ?? e1Parsed.venue;
              const e1Address = data.event1Address ?? e1Parsed.address;
              const e2Date = data.event2Date ?? e2Parsed.date;
              const e2Time = data.event2Time ?? e2Parsed.time;
              const e2Venue = data.event2Venue ?? e2Parsed.venue;
              const e2Address = data.event2Address ?? e2Parsed.address;

              const updateEvent1 = (patch: Partial<{ date: string; time: string; venue: string; address: string }>) => {
                if (isLocked) return;
                const next = {
                  date: patch.date ?? e1Date,
                  time: patch.time ?? e1Time,
                  venue: patch.venue ?? e1Venue,
                  address: patch.address ?? e1Address,
                };
                setData((prev) => ({
                  ...prev,
                  event1Date: next.date,
                  event1Time: next.time,
                  event1Venue: next.venue,
                  event1Address: next.address,
                  akadInfo: composeEventInfo(next),
                }));
              };

              const updateEvent2 = (patch: Partial<{ date: string; time: string; venue: string; address: string }>) => {
                if (isLocked) return;
                const next = {
                  date: patch.date ?? e2Date,
                  time: patch.time ?? e2Time,
                  venue: patch.venue ?? e2Venue,
                  address: patch.address ?? e2Address,
                };
                setData((prev) => ({
                  ...prev,
                  event2Date: next.date,
                  event2Time: next.time,
                  event2Venue: next.venue,
                  event2Address: next.address,
                  resepsiInfo: composeEventInfo(next),
                }));
              };

              return (
                <>
                  <FormSection title="Countdown Acara" theme={theme}>
                    <label className="block space-y-1">
                      <span className="block text-[11px] font-semibold opacity-80">
                        Tanggal &amp; Jam Target Countdown
                      </span>
                      <input
                        type="datetime-local"
                        value={toDatetimeLocalValue(data.targetDateIso)}
                        disabled={isLocked}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!val) return;
                          const tz = templateSlug.toLowerCase().includes("bal") ? "+08:00" : "+07:00";
                          updateField("targetDateIso", `${val}:00${tz}`);
                        }}
                        className={`min-h-[44px] md:min-h-[38px] w-full rounded-xl border bg-white px-3 py-2 text-base md:text-xs text-neutral-900 transition focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500 ${theme.inputBorder} ${theme.inputFocus}`}
                      />
                    </label>
                    <p className={`text-[11px] ${theme.mutedText}`}>
                      Menentukan hitung mundur Hari / Jam / Menit / Detik pada undangan.
                    </p>
                  </FormSection>

                  <section className={`rounded-2xl border p-3.5 space-y-3 ${theme.sectionCard}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-[11px] font-bold uppercase tracking-wider ${theme.titleText}`}>
                        Rangkaian Acara 1
                      </h3>
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-pressed={e1Enabled}
                        onClick={() => updateField("event1Enabled", !e1Enabled)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
                          e1Enabled
                            ? theme.tabActive
                            : "border-black/15 bg-black/5 text-neutral-500"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            e1Enabled ? "bg-emerald-300" : "bg-neutral-400"
                          }`}
                        />
                        {e1Enabled ? "Aktif" : "Nonaktif"}
                      </button>
                    </div>

                    {e1Enabled && (
                      <div className="space-y-2.5">
                        <FieldInput
                          label={tplConfig.event1Label}
                          value={data.akadTitle}
                          disabled={isLocked}
                          onChange={(v) => updateField("akadTitle", v)}
                          theme={theme}
                        />
                        <FieldInput
                          label="Hari & Tanggal"
                          value={e1Date}
                          disabled={isLocked}
                          onChange={(v) => updateEvent1({ date: v })}
                          placeholder="Minggu, 20 Desember 2026"
                          theme={theme}
                        />
                        <FieldInput
                          label="Jam Acara"
                          value={e1Time}
                          disabled={isLocked}
                          onChange={(v) => updateEvent1({ time: v })}
                          placeholder="09.00 – 11.00 WITA"
                          theme={theme}
                        />
                        <FieldInput
                          label="Nama Tempat / Venue"
                          value={e1Venue}
                          disabled={isLocked}
                          onChange={(v) => updateEvent1({ venue: v })}
                          placeholder="Puri Saren Agung, Ubud, Gianyar, Bali"
                          theme={theme}
                        />
                        <FieldInput
                          label="Alamat Lengkap"
                          value={e1Address}
                          disabled={isLocked}
                          onChange={(v) => updateEvent1({ address: v })}
                          placeholder="Jl. Raya Ubud, Ubud, Kabupaten Gianyar, Bali"
                          theme={theme}
                        />
                      </div>
                    )}
                  </section>

                  <section className={`rounded-2xl border p-3.5 space-y-3 ${theme.sectionCard}`}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className={`text-[11px] font-bold uppercase tracking-wider ${theme.titleText}`}>
                        Rangkaian Acara 2
                      </h3>
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-pressed={e2Enabled}
                        onClick={() => updateField("event2Enabled", !e2Enabled)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
                          e2Enabled
                            ? theme.tabActive
                            : "border-black/15 bg-black/5 text-neutral-500"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            e2Enabled ? "bg-emerald-300" : "bg-neutral-400"
                          }`}
                        />
                        {e2Enabled ? "Aktif" : "Nonaktif"}
                      </button>
                    </div>

                    {e2Enabled ? (
                      <div className="space-y-2.5">
                        <FieldInput
                          label={tplConfig.event2Label}
                          value={data.resepsiTitle}
                          disabled={isLocked}
                          onChange={(v) => updateField("resepsiTitle", v)}
                          theme={theme}
                        />
                        <FieldInput
                          label="Hari & Tanggal"
                          value={e2Date}
                          disabled={isLocked}
                          onChange={(v) => updateEvent2({ date: v })}
                          placeholder="Minggu, 20 Desember 2026"
                          theme={theme}
                        />
                        <FieldInput
                          label="Jam Acara"
                          value={e2Time}
                          disabled={isLocked}
                          onChange={(v) => updateEvent2({ time: v })}
                          placeholder="18.00 – 21.00 WITA"
                          theme={theme}
                        />
                        <FieldInput
                          label="Nama Tempat / Venue"
                          value={e2Venue}
                          disabled={isLocked}
                          onChange={(v) => updateEvent2({ venue: v })}
                          placeholder="Nama gedung / lokasi resepsi"
                          theme={theme}
                        />
                        <FieldInput
                          label="Alamat Lengkap"
                          value={e2Address}
                          disabled={isLocked}
                          onChange={(v) => updateEvent2({ address: v })}
                          placeholder="Jl. Lengkap, Kota, Provinsi"
                          theme={theme}
                        />
                      </div>
                    ) : (
                      <p className={`text-[11px] ${theme.mutedText}`}>
                        Acara 2 disembunyikan — undangan hanya menampilkan Acara 1.
                      </p>
                    )}
                  </section>

                  <FormSection title="Lokasi Maps" theme={theme}>
                    <FieldInput
                      label="Link Google Maps"
                      value={data.mapsUrl}
                      disabled={isLocked}
                      onChange={(v) => updateField("mapsUrl", v)}
                      placeholder="https://maps.app.goo.gl/..."
                      theme={theme}
                    />
                  </FormSection>
                </>
              );
            })()}

            {activeTab === "cerita" && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold uppercase tracking-wider ${theme.titleText}`}>
                      Love Story ({data.loveStories.length})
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
                        className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${theme.secondaryBtn}`}
                      >
                        <Plus className="h-3.5 w-3.5" /> Tambah
                      </button>
                    )}
                  </div>

                  {data.loveStories.map((story, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl border p-3.5 space-y-2.5 ${theme.sectionCard}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-bold uppercase tracking-wider ${theme.mutedText}`}>
                          Momen #{idx + 1}
                        </span>
                        {!isLocked && data.loveStories.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Hapus momen ${idx + 1}`}
                            onClick={() =>
                              updateField(
                                "loveStories",
                                data.loveStories.filter((_, i) => i !== idx)
                              )
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-[96px_1fr] gap-2.5">
                        <FieldInput
                          label="Tahun"
                          value={story.year}
                          disabled={isLocked}
                          placeholder="2024"
                          onChange={(val) => {
                            const next = [...data.loveStories];
                            next[idx] = { ...next[idx], year: val };
                            updateField("loveStories", next);
                          }}
                          theme={theme}
                        />
                        <FieldInput
                          label="Judul Momen"
                          value={story.title}
                          disabled={isLocked}
                          placeholder="Judul singkat"
                          onChange={(val) => {
                            const next = [...data.loveStories];
                            next[idx] = { ...next[idx], title: val };
                            updateField("loveStories", next);
                          }}
                          theme={theme}
                        />
                      </div>

                      <FieldTextarea
                        label="Cerita Singkat"
                        rows={2}
                        value={story.body}
                        disabled={isLocked}
                        placeholder="Ceritakan momen spesial kalian..."
                        onChange={(val) => {
                          const next = [...data.loveStories];
                          next[idx] = { ...next[idx], body: val };
                          updateField("loveStories", next);
                        }}
                        theme={theme}
                      />

                      {mode === "client" && maxPhotos > 0 && capabilities.supportsStoryPhotos && (
                        <div className="pt-1">
                          {story.photo ? (
                            <div className="flex items-center gap-3">
                              <img
                                src={story.photo}
                                alt={`Story ${idx + 1}`}
                                className="h-12 w-12 rounded-xl border border-black/10 object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...data.loveStories];
                                    next[idx] = { ...next[idx], photo: "" };
                                    updateField("loveStories", next);
                                  }}
                                  className="min-h-[36px] rounded-lg px-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                                >
                                  Hapus Foto
                                </button>
                              )}
                            </div>
                          ) : !isLocked ? (
                            <label
                              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${theme.secondaryBtn}`}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              Upload Foto Story (1 kuota)
                              <input
                                type="file"
                                accept="image/*"
                                disabled={
                                  uploading || isLocked || remainingPhotoQuota <= 0
                                }
                                onChange={(e) =>
                                  handleSlotUpload({ storyIdx: idx }, e)
                                }
                                className="sr-only"
                              />
                            </label>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {capabilities.supportsDressCode && (
                <FormSection title="Dress Code / Palet Warna" theme={theme}>
                  <FieldInput
                    label="Judul Bagian Warna"
                    value={data.dressCodeTitle ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("dressCodeTitle", v)}
                    placeholder="Contoh: Warna Kehangatan Bali"
                    theme={theme}
                  />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold opacity-80">
                        Palet Warna ({data.dressCodeColors.length}/5)
                      </span>
                      {!isLocked && data.dressCodeColors.length < 5 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField("dressCodeColors", [
                              ...data.dressCodeColors,
                              { hex: "#C2954E", name: "Warna Baru" },
                            ])
                          }
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${theme.secondaryBtn}`}
                        >
                          <Plus className="h-3 w-3" /> Tambah
                        </button>
                      )}
                    </div>
                    {data.dressCodeColors.map((swatch, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={`Pilih warna ${idx + 1}`}
                          disabled={isLocked}
                          value={/^#[0-9a-fA-F]{6}$/.test(swatch.hex) ? swatch.hex : "#C2954E"}
                          onChange={(e) => {
                            const next = [...data.dressCodeColors];
                            next[idx] = { ...next[idx], hex: e.target.value };
                            updateField("dressCodeColors", next);
                          }}
                          className="h-9 w-10 shrink-0 cursor-pointer rounded-lg border border-black/15 bg-white p-0.5 disabled:opacity-50"
                        />
                        <input
                          type="text"
                          disabled={isLocked}
                          value={swatch.name}
                          placeholder="Nama warna"
                          onChange={(e) => {
                            const next = [...data.dressCodeColors];
                            next[idx] = { ...next[idx], name: e.target.value };
                            updateField("dressCodeColors", next);
                          }}
                          className={`min-h-[38px] min-w-0 flex-1 rounded-xl border bg-white px-2.5 py-1.5 text-xs text-neutral-900 focus:outline-none disabled:bg-neutral-100 ${theme.inputBorder} ${theme.inputFocus}`}
                        />
                        <input
                          type="text"
                          disabled={isLocked}
                          value={swatch.hex}
                          placeholder="#C2954E"
                          onChange={(e) => {
                            const next = [...data.dressCodeColors];
                            next[idx] = { ...next[idx], hex: e.target.value };
                            updateField("dressCodeColors", next);
                          }}
                          className={`min-h-[38px] w-20 shrink-0 rounded-xl border bg-white px-2 py-1.5 font-mono text-[11px] text-neutral-900 focus:outline-none disabled:bg-neutral-100 ${theme.inputBorder} ${theme.inputFocus}`}
                        />
                        {!isLocked && data.dressCodeColors.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Hapus warna ${idx + 1}`}
                            onClick={() =>
                              updateField(
                                "dressCodeColors",
                                data.dressCodeColors.filter((_, i) => i !== idx)
                              )
                            }
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <FieldTextarea
                    label="Deskripsi / Arahan Busana"
                    value={data.dressCodeDescription ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("dressCodeDescription", v)}
                    placeholder="Contoh: Mohon berkenan mengenakan busana bernuansa hangat..."
                    rows={2}
                    theme={theme}
                  />
                </FormSection>
                )}

                <FormSection title="Hadiah & Amplop Digital" theme={theme}>
                  {(() => {
                    const accounts: GiftAccount[] =
                      data.giftAccounts && data.giftAccounts.length > 0
                        ? data.giftAccounts
                        : (() => {
                            const parsed = parseLegacyBankText(
                              data.bankAccountText,
                              data.coupleTitle
                            );
                            return parsed.length > 0
                              ? parsed
                              : [
                                  {
                                    bankName: "",
                                    accountNumber: "",
                                    accountHolder: "",
                                  },
                                ];
                          })();

                    const syncAccounts = (next: GiftAccount[]) => {
                      setData((prev) => ({
                        ...prev,
                        giftAccounts: next,
                        bankAccountText: formatBankAccountLegacyText(next),
                      }));
                    };

                    const shipping: GiftShippingAddress = data.giftShipping ?? {
                      recipientName: "",
                      phone: "",
                      address: "",
                    };

                    const updateShipping = (
                      patch: Partial<GiftShippingAddress>
                    ) => {
                      setData((prev) => ({
                        ...prev,
                        giftShipping: {
                          recipientName: prev.giftShipping?.recipientName ?? "",
                          phone: prev.giftShipping?.phone ?? "",
                          address: prev.giftShipping?.address ?? "",
                          ...patch,
                        },
                      }));
                    };

                    return (
                      <>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <p className={`text-[11px] font-semibold uppercase tracking-wider ${theme.mutedText}`}>
                              Amplop Digital (Rekening / E-Wallet)
                            </p>
                            {!isLocked && (
                              <button
                                type="button"
                                onClick={() =>
                                  syncAccounts([
                                    ...accounts,
                                    {
                                      bankName: "",
                                      accountNumber: "",
                                      accountHolder: "",
                                    },
                                  ])
                                }
                                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${theme.secondaryBtn}`}
                              >
                                <Plus className="h-3 w-3" />
                                Tambah Rekening
                              </button>
                            )}
                          </div>

                          {accounts.map((acc, idx) => (
                            <div
                              key={idx}
                              className={`space-y-2 rounded-xl border p-3 ${theme.surfaceMuted}`}
                            >
                              <div className="flex items-center justify-between">
                                <span className={`text-[10px] font-semibold uppercase tracking-wider ${theme.accentText}`}>
                                  Rekening {idx + 1}
                                </span>
                                {!isLocked && accounts.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      syncAccounts(
                                        accounts.filter((_, i) => i !== idx)
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-rose-600 hover:underline"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Hapus
                                  </button>
                                )}
                              </div>
                              <FieldInput
                                label="Nama Bank / E-Wallet"
                                value={acc.bankName}
                                disabled={isLocked}
                                onChange={(v) =>
                                  syncAccounts(
                                    accounts.map((item, i) =>
                                      i === idx ? { ...item, bankName: v } : item
                                    )
                                  )
                                }
                                placeholder="Contoh: Mandiri, BCA, BRI, DANA"
                                theme={theme}
                              />
                              <FieldInput
                                label="No. Rekening / Nomor HP (Disalin terpisah)"
                                value={acc.accountNumber}
                                disabled={isLocked}
                                onChange={(v) =>
                                  syncAccounts(
                                    accounts.map((item, i) =>
                                      i === idx
                                        ? { ...item, accountNumber: v }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Contoh: 1750000201599"
                                theme={theme}
                              />
                              <FieldInput
                                label="Atas Nama"
                                value={acc.accountHolder}
                                disabled={isLocked}
                                onChange={(v) =>
                                  syncAccounts(
                                    accounts.map((item, i) =>
                                      i === idx
                                        ? { ...item, accountHolder: v }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Contoh: Kadek Suten Darmayasa"
                                theme={theme}
                              />
                            </div>
                          ))}
                        </div>

                        <div className="space-y-2 border-t border-black/10 pt-3">
                          <p className={`text-[11px] font-semibold uppercase tracking-wider ${theme.mutedText}`}>
                            Kirim Kado / Hadiah Fisik (Opsional)
                          </p>
                          <FieldInput
                            label="Nama Penerima Kado"
                            value={shipping.recipientName}
                            disabled={isLocked}
                            onChange={(v) =>
                              updateShipping({ recipientName: v })
                            }
                            placeholder="Contoh: Nadia & Raka"
                            theme={theme}
                          />
                          <FieldInput
                            label="No. HP Penerima (opsional)"
                            value={shipping.phone ?? ""}
                            disabled={isLocked}
                            onChange={(v) => updateShipping({ phone: v })}
                            placeholder="Contoh: 081234567890"
                            theme={theme}
                          />
                          <FieldTextarea
                            label="Alamat Lengkap Pengiriman"
                            value={shipping.address}
                            disabled={isLocked}
                            onChange={(v) => updateShipping({ address: v })}
                            placeholder="Contoh: Jl. Raya Sawan No. 12, Singaraja, Bali"
                            rows={2}
                            theme={theme}
                          />
                        </div>

                        <div className="border-t border-black/10 pt-3">
                          <FieldInput
                            label="WhatsApp Konfirmasi Hadiah"
                            value={data.giftConfirmWaNumber ?? ""}
                            disabled={isLocked}
                            onChange={(v) =>
                              updateField("giftConfirmWaNumber", v)
                            }
                            placeholder="081234567890 atau 6281234567890"
                            theme={theme}
                          />
                          <p className={`mt-1 text-[10px] ${theme.mutedText}`}>
                            Dipakai untuk tombol &ldquo;Konfirmasi via WhatsApp&rdquo; di bagian amplop &amp; kado.
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </FormSection>

                <FormSection title="Penutup Undangan" theme={theme}>
                  <FieldTextarea
                    label="Paragraf / Doa Penutup"
                    value={data.closingQuote}
                    disabled={isLocked}
                    onChange={(v) => updateField("closingQuote", v)}
                    placeholder="Pisahkan paragraf dengan Enter..."
                    rows={3}
                    theme={theme}
                  />
                  <FieldInput
                    label="Kalimat Penutup / Sign-off"
                    value={data.closingQuoteSource}
                    disabled={isLocked}
                    onChange={(v) => updateField("closingQuoteSource", v)}
                    placeholder="Contoh: Kami yang berbahagia"
                    theme={theme}
                  />
                  <FieldInput
                    label="Salam Penutup (opsional)"
                    value={data.closingGreeting ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("closingGreeting", v)}
                    placeholder="Contoh: Om Shanti Shanti Shanti Om"
                    theme={theme}
                  />
                  <FieldInput
                    label="Hashtag Acara (opsional)"
                    value={data.closingHashtag ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("closingHashtag", v)}
                    placeholder="Contoh: AryaCandra2026"
                    theme={theme}
                  />
                </FormSection>

                <FormSection title="Musik & Catatan" theme={theme}>
                  {mode === "client" && (
                    <div className="space-y-2">
                      <span className="block text-[11px] font-semibold opacity-80">
                        Upload File Lagu (MP3 / M4A / WAV / OGG, maks 15 MB)
                      </span>
                      {data.audioUrl ? (
                        <div className={`space-y-2 rounded-xl border p-2.5 ${theme.surfaceMuted} ${theme.headerBorder}`}>
                          <audio
                            controls
                            src={data.audioUrl}
                            className="h-9 w-full"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className={`truncate text-[10px] ${theme.mutedText}`}>
                              Lagu terpasang
                            </span>
                            {!isLocked && (
                              <button
                                type="button"
                                onClick={() => updateField("audioUrl", "")}
                                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                Hapus Lagu
                              </button>
                            )}
                          </div>
                        </div>
                      ) : null}
                      {!isLocked && (
                        <label
                          className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-xs font-semibold transition ${theme.inputBorder} ${theme.surfaceMuted}`}
                        >
                          <Upload className="h-4 w-4" />
                          {uploadingAudio
                            ? "Mengunggah lagu..."
                            : data.audioUrl
                            ? "Ganti File Lagu"
                            : "Upload File Lagu (.mp3 / .m4a)"}
                          <input
                            type="file"
                            accept="audio/*,.mp3,.m4a,.wav,.ogg"
                            disabled={uploadingAudio || isLocked}
                            onChange={handleAudioUpload}
                            className="sr-only"
                          />
                        </label>
                      )}
                    </div>
                  )}
                  <FieldInput
                    label="Atau URL Lagu Langsung (.mp3)"
                    value={data.audioUrl ?? ""}
                    disabled={isLocked}
                    onChange={(v) => updateField("audioUrl", v)}
                    placeholder="https://.../backsound.mp3"
                    theme={theme}
                  />
                  <FieldInput
                    label="Referensi Musik (Link YouTube / Spotify)"
                    value={musicNote}
                    disabled={isLocked}
                    onChange={setMusicNote}
                    placeholder="https://open.spotify.com/..."
                    theme={theme}
                  />
                  <FieldTextarea
                    label="Catatan Tambahan untuk Admin"
                    value={extraNotes}
                    disabled={isLocked}
                    onChange={setExtraNotes}
                    placeholder="Permintaan khusus jika ada..."
                    rows={2}
                    theme={theme}
                  />
                </FormSection>
              </>
            )}

            {activeTab === "foto" && (
              <div className="space-y-4">
                {mode === "demo" ? (
                  <div
                    className={`rounded-2xl border p-4 text-xs leading-relaxed space-y-2 ${theme.sectionCard}`}
                  >
                    <p className={`font-bold ${theme.titleText}`}>
                      Mode Live Demo
                    </p>
                    <p className={theme.mutedText}>
                      Upload foto dinonaktifkan pada mode demo. Saat Anda memesan,
                      dashboard klien otomatis membagi kuota foto untuk Cover/Hero
                      (atau Video YouTube), Foto Mempelai Pria &amp; Wanita, Foto
                      Love Story, dan Galeri.
                    </p>
                  </div>
                ) : maxPhotos === 0 ? (
                  <div
                    className={`rounded-2xl border p-4 text-xs ${theme.sectionCard} ${theme.mutedText}`}
                  >
                    Paket Anda adalah paket Teks Saja (tanpa galeri foto).
                  </div>
                ) : (
                  <>
                    {/* Live Quota Summary */}
                    <div
                      className={`rounded-2xl border p-3.5 text-xs space-y-2 ${theme.sectionCard}`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>Kuota Foto Paket</span>
                        <span className={theme.accentText}>
                          {totalPhotosUsed} / {maxPhotos} Terpakai
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-black/10">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${theme.progressFill}`}
                          style={{ width: `${photoQuotaPct}%` }}
                        />
                      </div>
                      <p className={`text-[11px] ${theme.mutedText}`}>
                        Cover ({coverUsed}) · Mempelai ({coupleUsed}) · Story (
                        {storyUsed}) · Galeri ({photos.length}) ·{" "}
                        <strong className={theme.accentText}>
                          Sisa: {remainingPhotoQuota}
                        </strong>
                      </p>
                    </div>

                    {/* 1. Cover / Hero */}
                    <FormSection title="1. Cover / Hero (Kiri Desktop)" theme={theme}>
                      {capabilities.supportsCoverVideo && (
                        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/5 p-1 text-xs">
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => setCoverMediaType("photo")}
                            className={`min-h-[36px] rounded-lg font-semibold transition ${
                              coverMediaType === "photo"
                                ? theme.tabActive
                                : theme.tabInactive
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
                            className={`min-h-[36px] rounded-lg font-semibold transition ${
                              coverMediaType === "video"
                                ? theme.tabActive
                                : theme.tabInactive
                            }`}
                          >
                            Video YT (0 slot)
                          </button>
                        </div>
                      )}

                      {capabilities.supportsCoverVideo && coverMediaType === "video" ? (
                        <FieldInput
                          label="Link YouTube Wajib (hemat 1 kuota foto)"
                          value={data.videoUrl ?? ""}
                          disabled={isLocked}
                          onChange={(v) => updateField("videoUrl", v)}
                          placeholder="https://www.youtube.com/watch?v=..."
                          theme={theme}
                        />
                      ) : (
                        <div className="flex items-center gap-3">
                          {uploadedCoverUrl && (
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-black/10">
                              <img
                                src={uploadedCoverUrl}
                                alt="Cover"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  aria-label="Hapus foto cover"
                                  onClick={() => {
                                    setUploadedCoverUrl("");
                                    updateField("coverPhoto", initialData.coverPhoto);
                                  }}
                                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                          {!isLocked && (
                            <label
                              className={`flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-xs font-semibold transition ${theme.inputBorder} ${theme.surfaceMuted}`}
                            >
                              <Upload className="h-4 w-4" />
                              {uploadedCoverUrl
                                ? "Ganti Foto Cover"
                                : "Upload Foto Cover"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("cover", e)}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </FormSection>

                    {/* 2. Foto Mempelai */}
                    <FormSection title="2. Foto Mempelai" theme={theme}>
                      <div className="grid grid-cols-2 gap-3">
                        <div
                          className={`rounded-xl border p-2.5 text-center space-y-2 ${theme.surfaceMuted} ${theme.headerBorder}`}
                        >
                          <p className="text-[11px] font-semibold">Mempelai Pria</p>
                          {uploadedGroomUrl && (
                            <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-xl border border-black/10">
                              <img
                                src={uploadedGroomUrl}
                                alt="Mempelai Pria"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  aria-label="Hapus foto mempelai pria"
                                  onClick={() => {
                                    setUploadedGroomUrl("");
                                    updateField("groomPhoto", initialData.groomPhoto);
                                  }}
                                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                          {!isLocked && (
                            <label
                              className={`inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-xs font-semibold transition ${theme.secondaryBtn}`}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {uploadedGroomUrl ? "Ganti" : "Upload"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("groom", e)}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>

                        <div
                          className={`rounded-xl border p-2.5 text-center space-y-2 ${theme.surfaceMuted} ${theme.headerBorder}`}
                        >
                          <p className="text-[11px] font-semibold">
                            Mempelai Wanita
                          </p>
                          {uploadedBrideUrl && (
                            <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-xl border border-black/10">
                              <img
                                src={uploadedBrideUrl}
                                alt="Mempelai Wanita"
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  aria-label="Hapus foto mempelai wanita"
                                  onClick={() => {
                                    setUploadedBrideUrl("");
                                    updateField("bridePhoto", initialData.bridePhoto);
                                  }}
                                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                          {!isLocked && (
                            <label
                              className={`inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 py-1 text-xs font-semibold transition ${theme.secondaryBtn}`}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {uploadedBrideUrl ? "Ganti" : "Upload"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={uploading || isLocked}
                                onChange={(e) => handleSlotUpload("bride", e)}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </FormSection>

                    {/* 3. Galeri Foto */}
                    <FormSection
                      title={`3. Galeri Foto (Sisa: ${remainingPhotoQuota})`}
                      theme={theme}
                    >
                      {!isLocked && (
                        <label
                          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition ${
                            remainingPhotoQuota > 0
                              ? `cursor-pointer ${theme.inputBorder} ${theme.surfaceMuted}`
                              : "cursor-not-allowed border-black/10 bg-black/5 opacity-60"
                          }`}
                        >
                          <Upload className={`h-5 w-5 ${theme.accentText}`} />
                          <span className="mt-1.5 text-xs font-semibold">
                            {uploading
                              ? "Mengunggah..."
                              : remainingPhotoQuota > 0
                              ? "Pilih / Upload Foto Galeri"
                              : "Kuota Foto Penuh"}
                          </span>
                          <span className={`text-[11px] ${theme.mutedText}`}>
                            Sisa kuota galeri: {remainingPhotoQuota} foto
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={
                              uploading || isLocked || remainingPhotoQuota <= 0
                            }
                            onChange={handlePhotoUpload}
                            className="sr-only"
                          />
                        </label>
                      )}
                      {photos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {photos.map((p, idx) => (
                            <div
                              key={idx}
                              className="group relative aspect-square overflow-hidden rounded-xl border border-black/10"
                            >
                              <img
                                src={p.url}
                                alt={`Galeri ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              {!isLocked && (
                                <button
                                  type="button"
                                  aria-label={`Hapus foto galeri ${idx + 1}`}
                                  onClick={() => handleRemovePhoto(idx)}
                                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white opacity-100 transition md:opacity-0 md:group-hover:opacity-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </FormSection>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer Action */}
          <div
            className={`border-t px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-2 ${theme.headerBorder} ${theme.panelBg}`}
          >
            {feedback && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-900"
                }`}
              >
                {feedback.text}
              </div>
            )}

            {mode === "client" && submission && (
              <Link
                href={`/client/${submission.token}/tamu`}
                className={`flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${theme.secondaryBtn}`}
              >
                <Users className="h-3.5 w-3.5" />
                {submission.guest_system_tier === "dashboard-pro"
                  ? `Dashboard Tamu Pro & QR VIP (${submission.guests?.length ?? 0}/1000)`
                  : submission.guest_system_tier === "qr-checkin"
                  ? `QR Check-In & Daftar Tamu (${submission.guests?.length ?? 0}/300)`
                  : `Kelola Tamu & Share WA (${submission.guests?.length ?? 0})`}
              </Link>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePeekPreview}
                className={`inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition md:hidden ${theme.secondaryBtn}`}
              >
                <Eye className="h-4 w-4" />
                Preview
              </button>

              {mode === "demo" ? (
                <a
                  href={waOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold shadow-sm transition ${theme.primaryBtn} ${
                    onboardingStep === 3 ? `ring-2 ${theme.ring} ring-offset-2` : ""
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  Pesan Sekarang
                </a>
              ) : isLocked ? (
                <button
                  type="button"
                  disabled
                  className="flex min-h-[46px] flex-1 cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-rose-100 px-4 text-xs font-semibold text-rose-700"
                >
                  <Lock className="h-4 w-4" />
                  Edit Terkunci
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className={`flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-60 ${theme.primaryBtn} ${
                    onboardingStep === 3 ? `ring-2 ${theme.ring} ring-offset-2` : ""
                  }`}
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Menyimpan..." : "Simpan & Kirim Data"}
                </button>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Floating Toggle Button when panel is closed */}
      {!panelOpen && (
        <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-[160]">
          <button
            type="button"
            onClick={() => {
              setPanelOpen(true);
              if (onboardingStep === 0) goToOnboardingStep(1);
            }}
            className={`flex min-h-[46px] items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-xs font-semibold shadow-xl transition active:scale-[0.98] ${theme.primaryBtn} ${
              onboardingStep === 0 ? `ring-2 ${theme.ring} ring-offset-2` : ""
            }`}
          >
            <PanelLeftOpen className="h-4 w-4" />
            <span>{mode === "demo" ? "Edit Data Demo" : "Edit Data Undangan"}</span>
          </button>
        </div>
      )}

      {/* Responsive Step-by-Step Onboarding Card */}
      {onboardingStep !== null && (
        <OnboardingCard
          step={onboardingStep}
          totalSteps={onboardingSteps.length}
          title={onboardingSteps[onboardingStep].title}
          body={onboardingSteps[onboardingStep].body}
          ctaLabel={onboardingSteps[onboardingStep].cta}
          panelOpen={panelOpen}
          theme={theme}
          onBack={() => goToOnboardingStep(onboardingStep - 1)}
          onNext={() => {
            if (onboardingStep >= onboardingSteps.length - 1) {
              dismissOnboarding();
            } else {
              goToOnboardingStep(onboardingStep + 1);
            }
          }}
          onDismiss={dismissOnboarding}
        />
      )}

      {/* Main Live Preview Area (isolated stacking context so template z-[100]/z-[130] overlays NEVER hide editor/onboarding) */}
      <main
        className={`relative z-0 min-w-0 flex-1 overflow-x-clip transition-all duration-300 ${
          panelOpen ? "md:pl-[400px]" : ""
        }`}
      >
        {/* Clean Floating Preview Pill */}
        <div
          className={`fixed top-3 right-3 z-[140] items-center gap-1.5 rounded-full border border-hairline bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-deep shadow-sm backdrop-blur-md sm:text-xs ${
            panelOpen ? "hidden md:flex" : "flex"
          } ${onboardingStep === 1 ? `ring-2 ${theme.ring} ring-offset-2` : ""}`}
        >
          <Eye className="h-3.5 w-3.5 shrink-0 text-[#A27A41]" />
          <span className="max-w-[170px] truncate sm:max-w-none">
            Live Preview · {productName}
          </span>
        </div>

        <div ref={previewRef} className="relative z-0 w-full min-w-0 overflow-x-clip isolate">
          <InvitationRenderer
            templateSlug={templateSlug}
            productId={productId || product?.id}
            productName={productName}
            data={data}
          />
        </div>
      </main>
    </div>
  );
}

function OnboardingCard({
  step,
  totalSteps,
  title,
  body,
  ctaLabel,
  panelOpen,
  theme,
  onBack,
  onNext,
  onDismiss,
}: {
  step: number;
  totalSteps: number;
  title: string;
  body: string;
  ctaLabel: string;
  panelOpen: boolean;
  theme: ThemeTokens;
  onBack: () => void;
  onNext: () => void;
  onDismiss: () => void;
}) {
  // Smart non-overlapping positioning for mobile & desktop
  const positionClass =
    step === 0
      ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 md:right-auto md:w-80"
      : step === 1
      ? "top-14 left-4 right-4 md:left-auto md:right-4 md:w-80"
      : step === 2
      ? "top-3 left-4 right-4 md:top-24 md:left-[416px] md:right-auto md:w-80"
      : panelOpen
      ? "top-3 left-4 right-4 md:top-auto md:bottom-6 md:left-[416px] md:right-auto md:w-80"
      : "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 md:right-auto md:w-80";

  return (
    <div
      role="dialog"
      aria-label={`Panduan langkah ${step + 1} dari ${totalSteps}`}
      className={`fixed z-[180] rounded-2xl border p-3.5 shadow-2xl backdrop-blur-md transition-all sm:p-4 ${theme.panelBg} ${positionClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${theme.badgeBg}`}
            >
              {step + 1}/{totalSteps}
            </span>
            <p className={`truncate text-xs font-bold ${theme.titleText}`}>
              {title}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className={`shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-medium transition hover:bg-black/5 ${theme.mutedText}`}
        >
          Lewati
        </button>
      </div>

      <p className={`mt-2 text-xs leading-relaxed ${theme.mutedText}`}>{body}</p>

      {/* Progress dots & Navigation */}
      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step
                  ? `w-5 ${theme.progressFill}`
                  : "w-1.5 bg-black/15"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {step > 0 && (
            <button
              type="button"
              onClick={onBack}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold transition ${theme.secondaryBtn}`}
            >
              <ArrowLeft className="h-3 w-3" />
              Kembali
            </button>
          )}
          <button
            type="button"
            onClick={onNext}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-3.5 text-[11px] font-semibold transition ${theme.primaryBtn}`}
          >
            {step >= totalSteps - 1 ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {ctaLabel}
              </>
            ) : (
              <>
                {ctaLabel}
                <ArrowRight className="h-3 w-3" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function FormSection({
  title,
  theme,
  children,
}: {
  title: string;
  theme: ThemeTokens;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-2xl border p-3.5 space-y-3 ${theme.sectionCard}`}
    >
      <h3
        className={`text-[11px] font-bold uppercase tracking-wider ${theme.titleText}`}
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

function FieldInput({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  theme,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
  theme: ThemeTokens;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-semibold opacity-80">{label}</span>
      <input
        type="text"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`min-h-[44px] md:min-h-[38px] w-full rounded-xl border bg-white px-3 py-2 text-base md:text-xs text-neutral-900 placeholder:text-neutral-400 transition focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500 ${theme.inputBorder} ${theme.inputFocus}`}
      />
    </label>
  );
}

function FieldTextarea({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  rows = 3,
  theme,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
  theme: ThemeTokens;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-semibold opacity-80">{label}</span>
      <textarea
        rows={rows}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border bg-white px-3 py-2 text-base md:text-xs text-neutral-900 placeholder:text-neutral-400 transition focus:outline-none disabled:bg-neutral-100 disabled:text-neutral-500 ${theme.inputBorder} ${theme.inputFocus}`}
      />
    </label>
  );
}
