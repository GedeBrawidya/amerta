"use client";

import {
  ArrowLeft,
  Check,
  Contact,
  Copy,
  Crown,
  FastForward,
  Lock,
  MessageCircle,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { saveClientGuestsAction } from "@/app/client/[token]/actions";
import { canUseBulkWa, getPackageDisplayLabel } from "@/lib/package-gating";
import {
  buildGuestInvitationUrl,
  generateGuestAccessToken,
  renderWaInviteMessage,
} from "@/lib/private-link";
import type {
  ClientGuestItem,
  ClientSubmission,
  InvitationWishItem,
} from "@/lib/types";
import { BulkWaQueueModal } from "./BulkWaQueueModal";
import { FastQueueWaModal } from "./FastQueueWaModal";
import { GuestAccessRequestsPanel } from "./GuestAccessRequestsPanel";
import { GuestShareSettingsPanel } from "./GuestShareSettingsPanel";
import { GuestSystemWorkspace } from "./GuestSystemWorkspace";

interface ClientGuestManagerProps {
  submission: ClientSubmission;
  templateSlug: string;
  initialWishes?: InvitationWishItem[];
}

function getTheme(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("balinese") || s.includes("bali")) {
    return {
      pageBg: "bg-[#FAF8F5] text-[#2C241E]",
      card: "border-[#E5DDD0] bg-white text-[#2C241E]",
      accentText: "text-[#6E4F32]",
      btn: "bg-[#4A1F23] hover:bg-[#5F282D] text-[#FAF5EC]",
      badge: "bg-[#FAF5EC] text-[#6E4F32] border-[#E5DDD0]",
    };
  }
  if (s.includes("kraton") || s.includes("jawa")) {
    return {
      pageBg: "bg-[#FAF6EE] text-[#1E2A22]",
      card: "border-[#D9C5A0] bg-white text-[#1E2A22]",
      accentText: "text-[#5C4024]",
      btn: "bg-[#1B3B2B] hover:bg-[#244E39] text-[#FAF6EE]",
      badge: "bg-[#FAF6EE] text-[#5C4024] border-[#D9C5A0]",
    };
  }
  return {
    pageBg: "bg-paper text-midnight",
    card: "border-hairline bg-white text-midnight",
    accentText: "text-[#1C4D3C]",
    btn: "bg-[#1C4D3C] hover:bg-[#092119] text-[#E7DCCC]",
    badge: "bg-[#EFE8DC] text-[#1C4D3C] border-[#DDD2C1]",
  };
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatShortTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE = 25;

type ShareTab = "guests" | "wishes" | "access" | "settings";

export function ClientGuestManager({
  submission,
  templateSlug,
  initialWishes = [],
}: ClientGuestManagerProps) {
  const activeTier = submission.guest_system_tier ?? "default";
  const hasQrWorkspace =
    activeTier === "qr-checkin" || activeTier === "dashboard-pro";
  const [viewMode, setViewMode] = useState<"qr" | "share">(
    hasQrWorkspace ? "qr" : "share"
  );

  if (hasQrWorkspace && viewMode === "qr") {
    return (
      <div className="min-h-screen bg-paper">
        <div className="border-b border-hairline bg-white px-4 py-2.5 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink-muted">
              Kelola QR Check-In atau buka kontrol Private Link, Approval &amp; Bulk WA:
            </p>
            <button
              type="button"
              onClick={() => setViewMode("share")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C4D3C] px-3 py-1.5 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Sebar, RSVP &amp; Privasi ({initialWishes.length} Ucapan)
            </button>
          </div>
        </div>
        <GuestSystemWorkspace
          mode="client"
          tier={activeTier}
          submission={submission}
          templateSlug={templateSlug}
        />
      </div>
    );
  }

  return (
    <DefaultClientGuestList
      submission={submission}
      templateSlug={templateSlug}
      initialWishes={initialWishes}
      onSwitchToQr={hasQrWorkspace ? () => setViewMode("qr") : undefined}
    />
  );
}

function DefaultClientGuestList({
  submission,
  templateSlug,
  initialWishes = [],
  onSwitchToQr,
}: ClientGuestManagerProps & { onSwitchToQr?: () => void }) {
  const theme = useMemo(() => getTheme(templateSlug), [templateSlug]);
  const [activeTab, setActiveTab] = useState<ShareTab>("guests");
  const [guests, setGuests] = useState<ClientGuestItem[]>(
    submission.guests ?? []
  );
  const [isPrivateLink, setIsPrivateLink] = useState(
    Boolean(submission.is_private_link)
  );
  const [allowAccessRequests, setAllowAccessRequests] = useState(
    submission.allow_access_requests ?? true
  );
  const [waTemplate, setWaTemplate] = useState(
    submission.wa_invite_template ?? ""
  );
  const [ownerWaNumber, setOwnerWaNumber] = useState(
    submission.whatsapp_number ?? ""
  );

  // Form add guest
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [maxPax, setMaxPax] = useState(2);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [sentFilter, setSentFilter] = useState<"all" | "sent" | "unsent">(
    "all"
  );
  const [openFilter, setOpenFilter] = useState<"all" | "opened" | "unopened">(
    "all"
  );
  const [page, setPage] = useState(1);

  // Selection & Bulk WA
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [fastQueueOpen, setFastQueueOpen] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const canBulk = useMemo(() => canUseBulkWa(submission), [submission]);
  const packageLabel = useMemo(
    () => getPackageDisplayLabel(submission),
    [submission]
  );

  const persistGuests = (next: ClientGuestItem[]) => {
    setGuests(next);
    startTransition(async () => {
      const res = await saveClientGuestsAction(submission.token, next);
      if (res.ok) setStatusMsg("Daftar tamu tersimpan.");
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const next: ClientGuestItem[] = [
      {
        id: `gst-${crypto.randomUUID()}`,
        name: cleanName,
        phone: phone.trim(),
        maxPax: Math.max(1, Number(maxPax) || 1),
        sent: false,
        sent_at: null,
        opened_at: null,
        access_token: generateGuestAccessToken(),
      },
      ...guests,
    ];
    setName("");
    setPhone("");
    setMaxPax(2);
    setPage(1);
    persistGuests(next);
  };

  const handlePickContacts = async () => {
    const nav = navigator as Navigator & {
      contacts?: {
        select: (
          props: string[],
          opts?: { multiple?: boolean }
        ) => Promise<{ name?: string[]; tel?: string[] }[]>;
      };
    };
    if (!nav.contacts?.select) {
      setStatusMsg(
        "Fitur pilih kontak langsung hanya tersedia di browser HP (Chrome Android). Silakan tambah manual di atas."
      );
      return;
    }
    try {
      const picked = await nav.contacts.select(["name", "tel"], {
        multiple: true,
      });
      if (!picked || picked.length === 0) return;
      const added: ClientGuestItem[] = picked
        .map((c) => ({
          id: `gst-${crypto.randomUUID()}`,
          name: (c.name?.[0] ?? "").trim(),
          phone: (c.tel?.[0] ?? "").replace(/[^\d+]/g, ""),
          maxPax: 2,
          sent: false,
          sent_at: null,
          opened_at: null,
          access_token: generateGuestAccessToken(),
        }))
        .filter((c) => c.name);
      if (added.length > 0) {
        persistGuests([...added, ...guests]);
      }
    } catch {
      // user cancelled
    }
  };

  const getGuestUrl = (item: ClientGuestItem) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return buildGuestInvitationUrl({
      origin,
      slug: submission.client_slug,
      token: submission.token,
      guest: item,
      isPrivate: isPrivateLink,
    });
  };

  const handleCopy = async (item: ClientGuestItem) => {
    await navigator.clipboard.writeText(getGuestUrl(item)).catch(() => {});
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((c) => (c === item.id ? null : c)), 2000);
  };

  const handleSendWa = (item: ClientGuestItem) => {
    const url = getGuestUrl(item);
    const rawMessage = renderWaInviteMessage(waTemplate, {
      guestName: item.name,
      coupleLabel: submission.client_label,
      invitationUrl: url,
      qrCode: item.qrCode,
    });
    const msg = encodeURIComponent(rawMessage);
    const digits = item.phone.replace(/\D/g, "");
    const normalized = digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits;
    const waUrl = normalized
      ? `https://wa.me/${normalized}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    const nowIso = new Date().toISOString();
    const next = guests.map((g) =>
      g.id === item.id
        ? { ...g, sent: true, sent_at: g.sent_at || nowIso }
        : g
    );
    persistGuests(next);
  };

  const summary = useMemo(() => {
    const total = guests.length;
    const estPax = guests.reduce((acc, g) => acc + (g.maxPax ?? 2), 0);
    const sentCount = guests.filter((g) => g.sent).length;
    const openedCount = guests.filter((g) => Boolean(g.opened_at)).length;
    const sentPct = total > 0 ? Math.round((sentCount / total) * 100) : 0;
    const unsentWithPhoneCount = guests.filter(
      (g) => !g.sent && g.phone.replace(/\D/g, "").length >= 8
    ).length;
    return {
      total,
      estPax,
      sentCount,
      openedCount,
      sentPct,
      unsentWithPhoneCount,
    };
  }, [guests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (sentFilter === "sent" && !g.sent) return false;
      if (sentFilter === "unsent" && g.sent) return false;
      if (openFilter === "opened" && !g.opened_at) return false;
      if (openFilter === "unopened" && g.opened_at) return false;
      if (q) {
        return (
          g.name.toLowerCase().includes(q) || g.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [guests, search, sentFilter, openFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectPage = () => {
    const pageIds = paginated.map((g) => g.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  return (
    <div className={`min-h-screen px-4 py-8 sm:px-6 lg:px-8 ${theme.pageBg}`}>
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/client/${submission.token}`}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${theme.accentText}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Editor Undangan
              </Link>
              {onSwitchToQr && (
                <button
                  type="button"
                  onClick={onSwitchToQr}
                  className="text-xs font-semibold text-ink-muted underline hover:text-midnight"
                >
                  Buka Workspace QR Check-In
                </button>
              )}
            </div>
            <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
              Sebar Undangan &amp; Privasi — {submission.client_label}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${theme.badge}`}
              >
                Paket: {packageLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                  isPrivateLink
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-ink-muted"
                }`}
              >
                <Lock className="h-3 w-3" />
                {isPrivateLink ? "Private Link Aktif" : "Mode Link Publik"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFastQueueOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C4D3C]/30 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1C4D3C] transition hover:bg-[#F2F6F4]"
            >
              <FastForward className="h-3.5 w-3.5" />
              Antrean Cepat WA
            </button>
            <button
              type="button"
              onClick={() => setBulkModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                canBulk
                  ? theme.btn
                  : "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              {canBulk ? (
                <Send className="h-3.5 w-3.5" />
              ) : (
                <Crown className="h-3.5 w-3.5" />
              )}
              Kirim Bulk Otomatis
              {!canBulk && (
                <span className="ml-1 rounded bg-amber-200/70 px-1.5 py-0.5 text-[10px]">
                  Premium
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Summary KPI Cards + Progress Bar */}
        <div className={`rounded-2xl border p-5 shadow-xs space-y-4 ${theme.card}`}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-hairline/70 bg-paper/40 p-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Total Daftar Tamu
              </p>
              <p className="mt-1 font-serif text-2xl font-bold">
                {summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-hairline/70 bg-paper/40 p-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Estimasi Orang
              </p>
              <p className="mt-1 font-serif text-2xl font-bold">
                {summary.estPax} <span className="text-xs font-normal">pax</span>
              </p>
            </div>
            <div className="rounded-xl border border-hairline/70 bg-paper/40 p-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Sudah Dikirim
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#1C4D3C]">
                {summary.sentCount}
              </p>
            </div>
            <div className="rounded-xl border border-hairline/70 bg-paper/40 p-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Sudah Dibuka
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-sky-700">
                {summary.openedCount}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-muted">
                Progres Pengiriman Undangan
              </span>
              <span className="font-bold text-midnight">{summary.sentPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#1C4D3C] transition-all duration-300"
                style={{ width: `${summary.sentPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-hairline pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("guests")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "guests"
                ? theme.btn
                : "border border-hairline bg-white text-ink-muted hover:text-midnight"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Daftar Tamu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("wishes")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "wishes"
                ? theme.btn
                : "border border-hairline bg-white text-ink-muted hover:text-midnight"
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            RSVP &amp; Ucapan ({initialWishes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("access")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "access"
                ? theme.btn
                : "border border-hairline bg-white text-ink-muted hover:text-midnight"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Akses Tamu (Approval)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === "settings"
                ? theme.btn
                : "border border-hairline bg-white text-ink-muted hover:text-midnight"
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            Pengaturan
          </button>
        </div>

        {/* Tab: Pengaturan */}
        {activeTab === "settings" && (
          <GuestShareSettingsPanel
            token={submission.token}
            initialIsPrivate={isPrivateLink}
            initialTemplate={waTemplate}
            initialWhatsappNumber={ownerWaNumber}
            onSettingsSaved={(next) => {
              setIsPrivateLink(next.isPrivateLink);
              setWaTemplate(next.waInviteTemplate);
              setOwnerWaNumber(next.whatsappNumber);
              if (next.guests) setGuests(next.guests);
            }}
          />
        )}

        {/* Tab: Akses Tamu */}
        {activeTab === "access" && (
          <GuestAccessRequestsPanel
            token={submission.token}
            initialAllowRequests={allowAccessRequests}
            onAllowRequestsChange={setAllowAccessRequests}
          />
        )}

        {/* Tab: RSVP & Ucapan Doa */}
        {activeTab === "wishes" && (
          <div className={`space-y-4 rounded-2xl border p-5 shadow-xs ${theme.card}`}>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3">
                <p className="text-[11px] font-medium text-emerald-800">
                  Konfirmasi Hadir
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-emerald-900">
                  {
                    initialWishes.filter(
                      (w) =>
                        w.attendance.toLowerCase() === "hadir"
                    ).length
                  }{" "}
                  <span className="text-xs font-normal">
                    (
                    {initialWishes
                      .filter((w) => w.attendance.toLowerCase() === "hadir")
                      .reduce((sum, w) => sum + (w.guests || 1), 0)}{" "}
                    pax)
                  </span>
                </p>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-3">
                <p className="text-[11px] font-medium text-amber-800">
                  Masih Ragu
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-amber-900">
                  {
                    initialWishes.filter((w) =>
                      w.attendance.toLowerCase().includes("ragu")
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Berhalangan
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-slate-800">
                  {
                    initialWishes.filter(
                      (w) =>
                        w.attendance.toLowerCase().includes("berhalangan") ||
                        w.attendance.toLowerCase().includes("tidak")
                    ).length
                  }
                </p>
              </div>
            </div>

            {initialWishes.length === 0 ? (
              <p className="py-10 text-center text-xs opacity-65">
                {submission.client_slug
                  ? "Belum ada tamu yang mengisi form RSVP & Ucapan Doa di halaman undangan."
                  : "RSVP & Ucapan Doa akan masuk otomatis setelah URL undangan Anda diaktifkan oleh admin."}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {initialWishes.map((wish) => {
                  const isAttend = wish.attendance.toLowerCase() === "hadir";
                  const isUnsure = wish.attendance.toLowerCase().includes("ragu");
                  return (
                    <div key={wish.id} className="space-y-1.5 py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold">{wish.name}</p>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              isAttend
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : isUnsure
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            {wish.attendance}
                            {isAttend ? ` · ${wish.guests || 1} orang` : ""}
                            {wish.event_choice ? ` · ${wish.event_choice}` : ""}
                          </span>
                        </div>
                        <span className="text-[11px] opacity-60">
                          {formatShortDate(wish.created_at)}{" "}
                          {formatShortTime(wish.created_at)}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed opacity-85">
                        {wish.message}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab: Daftar Tamu */}
        {activeTab === "guests" && (
          <>
            {/* Add Guest Form */}
            <form
              onSubmit={handleAdd}
              className={`rounded-2xl border p-5 shadow-xs space-y-4 ${theme.card}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <Users className="h-4 w-4" /> Tambah Daftar Tamu
                </h2>
                <button
                  type="button"
                  onClick={handlePickContacts}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${theme.badge}`}
                >
                  <Contact className="h-3.5 w-3.5" />
                  Ambil dari Kontak HP
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Tamu (Contoh: Bpk. Budi Santoso)"
                  className="min-h-[42px] rounded-xl border border-hairline px-3.5 text-sm sm:col-span-5"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="No. WhatsApp (0812...)"
                  className="min-h-[42px] rounded-xl border border-hairline px-3.5 text-sm sm:col-span-3"
                />
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={maxPax}
                  onChange={(e) => setMaxPax(Number(e.target.value) || 1)}
                  title="Estimasi jumlah orang (pax)"
                  placeholder="Pax"
                  className="min-h-[42px] rounded-xl border border-hairline px-3 text-sm sm:col-span-1"
                />
                <button
                  type="submit"
                  disabled={pending}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition sm:col-span-3 ${theme.btn}`}
                >
                  <Plus className="h-4 w-4" />
                  Tambah Tamu
                </button>
              </div>
              {statusMsg && <p className="text-xs opacity-75">{statusMsg}</p>}
            </form>

            {/* Search, Filter & List */}
            <div
              className={`space-y-4 rounded-2xl border p-5 shadow-xs ${theme.card}`}
            >
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="relative md:col-span-6">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Cari nama atau nomor WhatsApp..."
                    className="min-h-[40px] w-full rounded-xl border border-hairline pl-10 pr-4 text-sm"
                  />
                </div>
                <select
                  value={sentFilter}
                  onChange={(e) => {
                    setSentFilter(
                      e.target.value as "all" | "sent" | "unsent"
                    );
                    setPage(1);
                  }}
                  className="min-h-[40px] rounded-xl border border-hairline bg-white px-3 text-xs font-medium md:col-span-3"
                >
                  <option value="all">Kirim: Semua</option>
                  <option value="unsent">Kirim: Belum dikirim</option>
                  <option value="sent">Kirim: Sudah dikirim</option>
                </select>
                <select
                  value={openFilter}
                  onChange={(e) => {
                    setOpenFilter(
                      e.target.value as "all" | "opened" | "unopened"
                    );
                    setPage(1);
                  }}
                  className="min-h-[40px] rounded-xl border border-hairline bg-white px-3 text-xs font-medium md:col-span-3"
                >
                  <option value="all">Buka: Semua</option>
                  <option value="unopened">Buka: Belum dibuka</option>
                  <option value="opened">Buka: Sudah dibuka</option>
                </select>
              </div>

              {paginated.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/70 pb-2 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink-muted">
                    <input
                      type="checkbox"
                      checked={
                        paginated.length > 0 &&
                        paginated.every((g) => selectedIds.includes(g.id))
                      }
                      onChange={toggleSelectPage}
                      className="h-4 w-4 rounded border-hairline"
                    />
                    Pilih semua di halaman ini ({selectedIds.length} terpilih)
                  </label>
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBulkModalOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1C4D3C] px-3 py-1 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119]"
                    >
                      <Send className="h-3 w-3" />
                      Kirim Bulk ({selectedIds.length})
                    </button>
                  )}
                </div>
              )}

              {paginated.length === 0 ? (
                <p className="py-8 text-center text-xs opacity-60">
                  {guests.length === 0
                    ? "Belum ada tamu yang ditambahkan."
                    : "Tidak ada tamu yang sesuai dengan filter."}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {paginated.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          className="mt-1 h-4 w-4 rounded border-hairline"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">{item.name}</p>
                            <span className="rounded bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                              {item.maxPax ?? 2} pax
                            </span>
                            {item.sent ? (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Dikirim
                                {item.sent_at
                                  ? ` · ${formatShortDate(item.sent_at)}`
                                  : ""}
                              </span>
                            ) : (
                              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                Belum dikirim
                              </span>
                            )}
                            {item.opened_at ? (
                              <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                                Dibuka · {formatShortTime(item.opened_at)}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-0.5 text-xs opacity-65">
                            {item.phone || "Tanpa nomor WA"}
                            {isPrivateLink && item.bound_devices?.length
                              ? ` · ${item.bound_devices.length} perangkat terikat`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium hover:bg-paper"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendWa(item)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${theme.btn}`}
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Kirim WA
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            persistGuests(
                              guests.filter((g) => g.id !== item.id)
                            )
                          }
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Hapus"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-hairline/70 pt-3 text-xs">
                  <span>
                    Halaman {safePage} dari {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-hairline px-3 py-1 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="rounded-lg border border-hairline px-3 py-1 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <BulkWaQueueModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        token={submission.token}
        canUseBulk={canBulk}
        packageLabel={packageLabel}
        selectedGuestIds={selectedIds}
        unsentWithPhoneCount={summary.unsentWithPhoneCount}
        customTemplate={waTemplate}
        onJobsUpdated={() => setSelectedIds([])}
        onOpenFastQueue={() => setFastQueueOpen(true)}
      />

      <FastQueueWaModal
        open={fastQueueOpen}
        onClose={() => setFastQueueOpen(false)}
        guests={guests}
        onSendGuest={handleSendWa}
      />
    </div>
  );
}
