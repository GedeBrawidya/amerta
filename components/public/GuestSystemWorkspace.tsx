"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  MessageCircle,
  MonitorPlay,
  Plus,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  addWalkInGuestAction,
  checkInGuestAction,
  resetGuestCheckInAction,
  saveClientGuestsAction,
  toggleGuestSouvenirAction,
} from "@/app/client/[token]/actions";
import {
  deriveOperatorAccessKey,
  derivePublicEventCode,
  ensureGuestTicketFields,
  getGuestTierMaxQuota,
  makeTicketCodeFromSeed,
} from "@/lib/guest-ticket";
import { downloadQrTicketPng, QrCodeSvg } from "@/lib/qr-svg";
import type {
  ClientGuestItem,
  ClientSubmission,
  GuestCategory,
  GuestSystemTier,
} from "@/lib/types";
import {
  getDefaultWelcomeConfig,
  loadWelcomeConfig,
  saveWelcomeConfig,
  WELCOME_THEMES,
  type WelcomeScreenConfig,
  type WelcomeThemeId,
} from "@/lib/welcome-screen-config";
import { GuestCameraScanner, playCheckInChime } from "./GuestCameraScanner";
import { WelcomeScreenView } from "./WelcomeScreenView";

interface GuestSystemWorkspaceProps {
  mode: "client" | "demo";
  tier: Exclude<GuestSystemTier, "default">;
  submission: ClientSubmission;
  templateSlug?: string;
  whatsappOrderUrl?: string;
}

type WorkspaceTab = "guests" | "scanner" | "log" | "pro-hub";

const GUEST_CATEGORIES: readonly GuestCategory[] = [
  "VIP",
  "Keluarga",
  "Sahabat",
  "Reguler",
];

const CATEGORY_BADGE_STYLE: Record<GuestCategory, string> = {
  VIP: "border-[#A27A41]/40 bg-[#FBF6EC] text-[#7D5B2B]",
  Keluarga: "border-[#1C4D3C]/25 bg-[#F2F6F4] text-[#1C4D3C]",
  Sahabat: "border-[#D8D1C6] bg-[#F7F5F0] text-[#3F4A42]",
  Reguler: "border-[#E3DDD2] bg-white text-[#5B6B58]",
};

function formatCheckInTime(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function exportGuestsToCsv(
  guests: ClientGuestItem[],
  coupleLabel: string,
  isPro: boolean
) {
  const headers = isPro
    ? [
        "No",
        "Kode QR",
        "Nama Tamu",
        "WhatsApp",
        "Kategori",
        "Nomor Meja",
        "Kuota Pax",
        "Status Check-In",
        "Jam Hadir",
        "Pax Masuk",
        "Suvenir",
        "Operator",
      ]
    : [
        "No",
        "Kode QR",
        "Nama Tamu",
        "WhatsApp",
        "Kuota Pax",
        "Status Check-In",
        "Jam Hadir",
        "Pax Masuk",
      ];

  const escapeCell = (val: string | number | undefined | null) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = guests.map((g, idx) => {
    const timeStr = g.checkedInAt
      ? new Date(g.checkedInAt).toLocaleString("id-ID")
      : "-";
    if (isPro) {
      return [
        idx + 1,
        g.qrCode ?? "",
        g.name,
        g.phone || "-",
        g.category ?? "Reguler",
        g.tableNumber || "-",
        g.maxPax ?? 2,
        g.checkedIn ? "Hadir" : "Belum Hadir",
        timeStr,
        g.checkedIn ? g.paxCheckedIn ?? 1 : 0,
        g.souvenirClaimed ? "Sudah Ambil" : "Belum",
        g.checkedInBy || "-",
      ]
        .map(escapeCell)
        .join(",");
    }
    return [
      idx + 1,
      g.qrCode ?? "",
      g.name,
      g.phone || "-",
      g.maxPax ?? 2,
      g.checkedIn ? "Hadir" : "Belum Hadir",
      timeStr,
      g.checkedIn ? g.paxCheckedIn ?? 1 : 0,
    ]
      .map(escapeCell)
      .join(",");
  });

  // UTF-8 BOM so Microsoft Excel detects columns & UTF-8 cleanly
  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rekap-tamu-${coupleLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function GuestSystemWorkspace({
  mode,
  tier,
  submission,
  whatsappOrderUrl,
}: GuestSystemWorkspaceProps) {
  const isPro = tier === "dashboard-pro";
  const isStandaloneDashboard = submission.package_id === "guest-system-only";
  const maxQuota = getGuestTierMaxQuota(tier);

  const [guests, setGuests] = useState<ClientGuestItem[]>(() =>
    ensureGuestTicketFields(submission.guests ?? [])
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("guests");

  // Add guest form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<GuestCategory>("Reguler");
  const [tableNumber, setTableNumber] = useState("");
  const [maxPax, setMaxPax] = useState(2);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "checked-in" | "pending"
  >("all");
  const [categoryFilter, setCategoryFilter] = useState<GuestCategory | "all">(
    "all"
  );
  const [guestPage, setGuestPage] = useState(1);
  const [guestPageSize, setGuestPageSize] = useState(15);
  const [logPage, setLogPage] = useState(1);
  const LOG_PAGE_SIZE = 15;

  // Scanner & Check-in state
  const [manualQuery, setManualQuery] = useState("");
  const [operatorName, setOperatorName] = useState("Meja Registrasi 1");
  const [scanPax, setScanPax] = useState(2);
  const [autoSouvenir, setAutoSouvenir] = useState(false);
  const [lastCheckInResult, setLastCheckInResult] = useState<{
    type: "success" | "already" | "error";
    message: string;
    guest?: ClientGuestItem | null;
  } | null>(null);

  // Walk-in form
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInCategory, setWalkInCategory] =
    useState<GuestCategory>("Reguler");
  const [walkInTable, setWalkInTable] = useState("");
  const [walkInPax, setWalkInPax] = useState(1);

  // Modals: QR Ticket, Bulk CSV Import, Fullscreen TV Welcome Display
  const [ticketModalGuest, setTicketModalGuest] =
    useState<ClientGuestItem | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRawText, setImportRawText] = useState("");
  const [tvOverlayOpen, setTvOverlayOpen] = useState(false);
  const [tvPreviewGuest, setTvPreviewGuest] =
    useState<ClientGuestItem | null>(null);
  const [tvGuestKey, setTvGuestKey] = useState<string>("");
  const [tvQueue, setTvQueue] = useState<
    { guest: ClientGuestItem; eventId: string }[]
  >([]);

  const defaultCouplePhoto =
    typeof submission.photos?.[0]?.url === "string" &&
    submission.photos[0].url.trim()
      ? submission.photos[0].url
      : "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg";

  // Welcome Screen Customization Config
  const [welcomeConfig, setWelcomeConfig] = useState<WelcomeScreenConfig>(() =>
    getDefaultWelcomeConfig(
      submission.client_label,
      "invitation",
      defaultCouplePhoto
    )
  );

  useEffect(() => {
    const id = window.setTimeout(() => {
      setWelcomeConfig(
        loadWelcomeConfig(
          submission.token,
          submission.client_label,
          defaultCouplePhoto
        )
      );
    }, 0);
    return () => window.clearTimeout(id);
  }, [submission.token, submission.client_label, defaultCouplePhoto]);

  const handleUpdateWelcomeConfig = useCallback(
    (next: WelcomeScreenConfig) => {
      setWelcomeConfig(next);
      saveWelcomeConfig(submission.token, next);
    },
    [submission.token]
  );

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Poll live sync every 4.5s in real client mode so multi-operator scans appear live
  useEffect(() => {
    if (mode !== "client") return;
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/guestbook/${submission.token}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          guests?: ClientGuestItem[];
        };
        if (json.ok && Array.isArray(json.guests)) {
          setGuests(ensureGuestTicketFields(json.guests));
        }
      } catch {
        // Ignore network hiccups
      }
    }, 4500);
    return () => window.clearInterval(id);
  }, [mode, submission.token]);

  const persistGuests = useCallback(
    (nextRaw: ClientGuestItem[], successNote?: string) => {
      const normalized = ensureGuestTicketFields(nextRaw);
      setGuests(normalized);
      if (mode === "demo") {
        if (successNote) notify(successNote);
        return;
      }
      startTransition(async () => {
        const res = await saveClientGuestsAction(submission.token, normalized);
        if (res.ok && successNote) notify(successNote);
      });
    },
    [mode, notify, submission.token]
  );

  // KPI Metrics
  const stats = useMemo(() => {
    const total = guests.length;
    const checked = guests.filter((g) => g.checkedIn);
    const checkedCount = checked.length;
    const totalPaxIn = checked.reduce(
      (acc, g) => acc + (g.paxCheckedIn ?? 1),
      0
    );
    const vipTotal = guests.filter((g) => g.category === "VIP").length;
    const vipIn = checked.filter((g) => g.category === "VIP").length;
    const souvenirIn = guests.filter((g) => g.souvenirClaimed).length;
    const pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;
    return {
      total,
      checkedCount,
      pendingCount: Math.max(0, total - checkedCount),
      totalPaxIn,
      vipTotal,
      vipIn,
      souvenirIn,
      pct,
    };
  }, [guests]);

  const getInvitationUrl = useCallback(
    (guest: ClientGuestItem) => {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      if (mode === "demo") {
        return `${origin}/demo/dayak-modern?to=${encodeURIComponent(
          guest.name
        )}`;
      }
      const path = submission.client_slug
        ? `/${submission.client_slug}`
        : `/client/${submission.token}`;
      return `${origin}${path}?to=${encodeURIComponent(
        guest.name
      )}&gid=${encodeURIComponent(guest.id)}`;
    },
    [mode, submission.client_slug, submission.token]
  );

  const publicEventCode = useMemo(
    () => derivePublicEventCode(submission.id),
    [submission.id]
  );
  const operatorAccessKey = useMemo(
    () =>
      mode === "demo"
        ? submission.token
        : deriveOperatorAccessKey(submission.id, submission.token),
    [mode, submission.id, submission.token]
  );

  const getTicketUrl = useCallback(
    (guest: ClientGuestItem) => {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      if (mode === "demo") {
        return `${origin}/demo/${
          isPro ? "dashboard-tamu-pro" : "qr-checkin"
        }?ticket=${encodeURIComponent(guest.qrCode ?? guest.id)}`;
      }
      return `${origin}/tiket/${publicEventCode}/${encodeURIComponent(
        guest.qrCode || guest.id
      )}`;
    },
    [isPro, mode, publicEventCode]
  );

  const getQrEncodeValue = useCallback((guest: ClientGuestItem) => {
    return guest.qrCode || guest.id;
  }, []);

  const copyToClipboard = async (key: string, text: string, label: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    notify(`${label} berhasil disalin.`);
    window.setTimeout(() => {
      setCopiedKey((c) => (c === key ? null : c));
    }, 2000);
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    if (guests.length >= maxQuota) {
      notify(
        `Kuota paket (${maxQuota} tamu) sudah penuh. Hubungi admin untuk upgrade kapasitas.`
      );
      return;
    }
    const id = `gst-${crypto.randomUUID()}`;
    const newGuest: ClientGuestItem = {
      id,
      name: cleanName,
      phone: phone.trim(),
      sent: false,
      qrCode: makeTicketCodeFromSeed(`${id}-${cleanName}`),
      category: isPro ? category : "Reguler",
      tableNumber: isPro ? tableNumber.trim() : "",
      maxPax,
    };
    setName("");
    setPhone("");
    setTableNumber("");
    persistGuests([newGuest, ...guests], `Tiket QR untuk ${cleanName} dibuat.`);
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
      notify(
        "Fitur pilih kontak tersedia di Chrome Android. Gunakan form tambah atau Import CSV."
      );
      return;
    }
    try {
      const picked = await nav.contacts.select(["name", "tel"], {
        multiple: true,
      });
      if (!picked || picked.length === 0) return;
      const slotsLeft = Math.max(0, maxQuota - guests.length);
      const added: ClientGuestItem[] = picked
        .slice(0, slotsLeft)
        .map((c) => {
          const gName = (c.name?.[0] ?? "").trim();
          const id = `gst-${crypto.randomUUID()}`;
          return {
            id,
            name: gName,
            phone: (c.tel?.[0] ?? "").replace(/[^\d+]/g, ""),
            sent: false,
            qrCode: makeTicketCodeFromSeed(`${id}-${gName}`),
            category: (isPro ? category : "Reguler") as GuestCategory,
            tableNumber: isPro ? tableNumber.trim() : "",
            maxPax,
          };
        })
        .filter((c) => c.name);
      if (added.length > 0) {
        persistGuests(
          [...added, ...guests],
          `${added.length} kontak ditambahkan ke kategori ${
            isPro ? category : "Reguler"
          }.`
        );
      }
    } catch {
      // Cancelled
    }
  };

  const handleBulkImport = () => {
    const lines = importRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      notify("Masukkan minimal 1 baris data tamu.");
      return;
    }
    const slotsLeft = Math.max(0, maxQuota - guests.length);
    const parsedItems: ClientGuestItem[] = [];

    for (const line of lines) {
      if (parsedItems.length >= slotsLeft) break;
      const cols = line.split(/[,\t;]/).map((c) => c.trim());
      const gName = cols[0] ?? "";
      if (!gName || /^(nama|name|no\b)/i.test(gName)) {
        continue;
      }
      const gPhone = (cols[1] ?? "").replace(/[^\d+]/g, "");
      const rawCat = (cols[2] ?? "").toUpperCase();
      const gCat: GuestCategory =
        rawCat === "VIP"
          ? "VIP"
          : rawCat === "KELUARGA"
          ? "Keluarga"
          : rawCat === "SAHABAT"
          ? "Sahabat"
          : "Reguler";
      const gTable = cols[3] ?? "";
      const gPax = Math.min(
        10,
        Math.max(1, Number.parseInt(cols[4] ?? "2", 10) || 2)
      );
      const id = `gst-${crypto.randomUUID()}`;
      parsedItems.push({
        id,
        name: gName,
        phone: gPhone,
        qrCode: makeTicketCodeFromSeed(`${id}-${gName}`),
        category: gCat,
        tableNumber: gTable,
        maxPax: gPax,
        sent: false,
      });
    }

    if (parsedItems.length === 0) {
      notify(
        "Format baris tidak terbaca. Gunakan format: Nama, NoWA, Kategori, Meja, Pax"
      );
      return;
    }

    setImportRawText("");
    setImportModalOpen(false);
    persistGuests(
      [...parsedItems, ...guests],
      `${parsedItems.length} tamu berhasil di-import beserta QR unik.`
    );
  };

  const handleCsvFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const text = await file.text();
    setImportRawText(text);
  };

  const openTvFullscreen = useCallback((guest: ClientGuestItem | null) => {
    setTvQueue([]);
    setTvPreviewGuest(guest);
    if (guest) {
      setTvGuestKey(`${Date.now()}-${guest.id}`);
    }
    setTvOverlayOpen(true);
  }, []);

  const handleAdvanceTvQueue = useCallback(() => {
    setTvQueue((prev) => {
      if (prev.length === 0) {
        setTvPreviewGuest(null);
        return prev;
      }
      const [next, ...rest] = prev;
      setTvPreviewGuest(next.guest);
      setTvGuestKey(next.eventId);
      playCheckInChime(next.guest.category === "VIP" ? "vip" : "success");
      return rest;
    });
  }, []);

  const handleSimulateTvGuest = useCallback(() => {
    const pool = guests.length > 0 ? guests : [];
    if (pool.length === 0) return;
    const pick =
      pool.find((g) => g.id !== tvPreviewGuest?.id && g.category === "VIP") ??
      pool[0];
    setTvPreviewGuest(pick);
    setTvGuestKey(`${Date.now()}-${pick.id}`);
  }, [guests, tvPreviewGuest?.id]);

  // Broadcast checked-in guest to any open Layar Sapaan tab/window/browser (same browser + cross-browser!)
  const broadcastCheckInToTv = useCallback(
    (guest: ClientGuestItem) => {
      if (mode !== "demo") return;
      const eventId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      // 1) Instant same-browser sync via BroadcastChannel
      try {
        const ch = new BroadcastChannel(`elve_guest_tv_${submission.token}`);
        ch.postMessage({ guest, eventId });
        ch.close();
      } catch {
        // ignore if unsupported
      }
      // 2) Cross-browser sync (e.g. Firefox scanner -> Chrome TV screen) via demo-sync event queue API
      void fetch("/api/guestbook/demo-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: submission.token, guest, eventId }),
      }).catch(() => {});
    },
    [mode, submission.token]
  );

  // Listen for check-in event queue when this window has Layar Sapaan open in Demo mode
  useEffect(() => {
    if (mode !== "demo" || !tvOverlayOpen) return;
    const seenEventIds = new Set<string>();
    let lastSeq = 0;
    let initialized = false;

    const enqueueIncoming = (guest: ClientGuestItem, eventId: string) => {
      if (!guest || !eventId || seenEventIds.has(eventId)) return;
      seenEventIds.add(eventId);
      setTvPreviewGuest((curr) => {
        if (!curr) {
          // Idle right now -> show immediately!
          setTvGuestKey(eventId);
          playCheckInChime(guest.category === "VIP" ? "vip" : "success");
          return guest;
        }
        // Someone is already on screen -> queue so zero guests get skipped!
        setTvQueue((q) =>
          q.some((item) => item.eventId === eventId)
            ? q
            : [...q, { guest, eventId }]
        );
        return curr;
      });
    };

    // Fetch current cursor so past check-ins don't replay when opening the TV screen
    void fetch(
      `/api/guestbook/demo-sync?token=${encodeURIComponent(submission.token)}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((json: { ok?: boolean; latestSeq?: number }) => {
        if (typeof json?.latestSeq === "number") {
          lastSeq = json.latestSeq;
        }
        initialized = true;
      })
      .catch(() => {
        initialized = true;
      });

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(`elve_guest_tv_${submission.token}`);
      ch.onmessage = (
        ev: MessageEvent<{ guest?: ClientGuestItem; eventId?: string }>
      ) => {
        if (ev.data?.guest && ev.data?.eventId) {
          enqueueIncoming(ev.data.guest, ev.data.eventId);
        }
      };
    } catch {
      ch = null;
    }

    const pollId = window.setInterval(async () => {
      if (!initialized) return;
      try {
        const res = await fetch(
          `/api/guestbook/demo-sync?token=${encodeURIComponent(
            submission.token
          )}&since=${lastSeq}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          latestSeq?: number;
          events?: { guest: ClientGuestItem; seq: number; eventId: string }[];
        };
        if (typeof json.latestSeq === "number" && json.latestSeq > lastSeq) {
          lastSeq = json.latestSeq;
        }
        if (json.ok && Array.isArray(json.events)) {
          for (const ev of json.events) {
            if (ev.guest && ev.eventId) {
              enqueueIncoming(ev.guest, ev.eventId);
            }
          }
        }
      } catch {
        // ignore transient network errors
      }
    }, 1000);

    return () => {
      ch?.close();
      window.clearInterval(pollId);
    };
  }, [mode, submission.token, tvOverlayOpen]);

  const performCheckIn = useCallback(
    (
      rawQuery: string,
      opts?: { pax?: number; showTvInDemo?: boolean }
    ) => {
      const q = rawQuery.trim();
      if (!q) return;

      let normalizedCode = q.toUpperCase();
      const elvMatch = q.match(/ELV-[A-Z0-9]{4,10}/i);
      if (elvMatch) normalizedCode = elvMatch[0].toUpperCase();

      const matchIdx = guests.findIndex(
        (g) =>
          g.id === q ||
          (g.qrCode && g.qrCode.toUpperCase() === normalizedCode) ||
          g.name.toLowerCase() === q.toLowerCase()
      );

      if (matchIdx < 0) {
        playCheckInChime("warn");
        setLastCheckInResult({
          type: "error",
          message: `Kode / nama "${q}" tidak ditemukan di daftar tamu.`,
        });
        return;
      }

      const target = guests[matchIdx];
      const wasChecked = Boolean(target.checkedIn);
      const now = new Date().toISOString();
      const resolvedPax = opts?.pax ?? target.maxPax ?? 2;

      const updatedGuest: ClientGuestItem = {
        ...target,
        checkedIn: true,
        checkedInAt: target.checkedInAt || now,
        paxCheckedIn: resolvedPax,
        checkedInBy: operatorName || "Meja Registrasi 1",
        souvenirClaimed: autoSouvenir ? true : Boolean(target.souvenirClaimed),
      };

      const nextList = [...guests];
      nextList[matchIdx] = updatedGuest;
      setGuests(nextList);

      playCheckInChime(updatedGuest.category === "VIP" ? "vip" : "success");
      setLastCheckInResult({
        type: wasChecked ? "already" : "success",
        message: wasChecked
          ? `${updatedGuest.name} sudah check-in sebelumnya (${formatCheckInTime(
              target.checkedInAt
            )}).`
          : `Check-in berhasil — Selamat datang, ${updatedGuest.name}.`,
        guest: updatedGuest,
      });

      // Always broadcast check-in to any open Layar Sapaan window (same browser or different browser!)
      broadcastCheckInToTv(updatedGuest);

      if (isPro && opts?.showTvInDemo && tvOverlayOpen) {
        setTvPreviewGuest(updatedGuest);
        setTvGuestKey(`${Date.now()}-${updatedGuest.id}`);
      }

      if (mode === "client") {
        startTransition(async () => {
          await checkInGuestAction(submission.token, {
            query: updatedGuest.qrCode || updatedGuest.id,
            paxCheckedIn: resolvedPax,
            operatorName,
            claimSouvenir: autoSouvenir,
          });
        });
      }
    },
    [
      autoSouvenir,
      broadcastCheckInToTv,
      guests,
      isPro,
      mode,
      operatorName,
      submission.token,
      tvOverlayOpen,
    ]
  );

  const handleSimulateDemoScan = () => {
    const nextPending =
      guests.find((g) => !g.checkedIn && g.category === "VIP") ??
      guests.find((g) => !g.checkedIn) ??
      guests[0];
    if (!nextPending) {
      notify("Tambahkan minimal 1 tamu terlebih dahulu.");
      return;
    }
    setActiveTab("scanner");
    performCheckIn(nextPending.qrCode || nextPending.id, {
      pax: nextPending.maxPax ?? 2,
    });
    notify(`Scan disimulasikan & dikirim ke Layar Sapaan: ${nextPending.name}`);
  };

  const handleToggleSouvenir = (guest: ClientGuestItem) => {
    const nextVal = !guest.souvenirClaimed;
    const nextList = guests.map((g) =>
      g.id === guest.id ? { ...g, souvenirClaimed: nextVal } : g
    );
    setGuests(nextList);
    if (mode === "client") {
      startTransition(async () => {
        await toggleGuestSouvenirAction(submission.token, guest.id, nextVal);
      });
    }
  };

  const handleChangeGuestCategory = (
    guest: ClientGuestItem,
    nextCategory: GuestCategory
  ) => {
    const nextList = guests.map((g) =>
      g.id === guest.id ? { ...g, category: nextCategory } : g
    );
    persistGuests(
      nextList,
      `${guest.name} dipindahkan ke kategori ${nextCategory}.`
    );
  };

  const handleChangeGuestTable = (
    guest: ClientGuestItem,
    nextTable: string
  ) => {
    const cleaned = nextTable.trim();
    if (cleaned === (guest.tableNumber ?? "")) return;
    const nextList = guests.map((g) =>
      g.id === guest.id ? { ...g, tableNumber: cleaned } : g
    );
    persistGuests(
      nextList,
      cleaned
        ? `Meja ${guest.name} diubah ke ${cleaned}.`
        : `Nomor meja ${guest.name} dikosongkan.`
    );
  };

  const handleUndoCheckIn = (guest: ClientGuestItem) => {
    const nextList = guests.map((g) =>
      g.id === guest.id
        ? {
            ...g,
            checkedIn: false,
            checkedInAt: null,
            paxCheckedIn: undefined,
            checkedInBy: undefined,
          }
        : g
    );
    setGuests(nextList);
    notify(`Status check-in ${guest.name} dibatalkan.`);
    if (mode === "client") {
      startTransition(async () => {
        await resetGuestCheckInAction(submission.token, guest.id);
      });
    }
  };

  const handleAddWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = walkInName.trim();
    if (!clean) return;
    const now = new Date().toISOString();
    const id = `gst-${crypto.randomUUID()}`;
    const newGuest: ClientGuestItem = {
      id,
      name: clean,
      phone: "",
      qrCode: makeTicketCodeFromSeed(`${id}-${clean}`),
      category: isPro ? walkInCategory : "Reguler",
      tableNumber: isPro ? walkInTable.trim() : "",
      maxPax: walkInPax,
      checkedIn: true,
      checkedInAt: now,
      paxCheckedIn: walkInPax,
      checkedInBy: operatorName || "Walk-In Desk",
      notes: "Tamu Walk-In",
    };
    setWalkInName("");
    setWalkInTable("");
    setWalkInOpen(false);
    setGuests([newGuest, ...guests]);
    playCheckInChime("success");
    setLastCheckInResult({
      type: "success",
      message: `Tamu walk-in "${clean}" berhasil dicatat hadir.`,
      guest: newGuest,
    });
    if (mode === "client") {
      startTransition(async () => {
        await addWalkInGuestAction(submission.token, {
          name: clean,
          category: isPro ? walkInCategory : "Reguler",
          tableNumber: isPro ? walkInTable.trim() : "",
          pax: walkInPax,
          operatorName,
        });
      });
    }
  };

  // Fixed WhatsApp message: pure ASCII/standard UTF-8 without non-BMP emojis that render as '?' on some clients
  const handleSendWaWithQr = (item: ClientGuestItem) => {
    const invUrl = getInvitationUrl(item);
    const ticketUrl = getTicketUrl(item);
    const seatNote =
      isPro && item.tableNumber ? `\nNomor Meja: *${item.tableNumber}*` : "";
    const messageLines = isStandaloneDashboard
      ? [
          `Kepada Yth. *${item.name}*,`,
          ``,
          `Dengan hormat, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara *${submission.client_label}*.`,
          ``,
          `*E-Ticket QR Check-In (${item.qrCode}):*`,
          `${ticketUrl}${seatNote}`,
          `_(Mohon tunjukkan QR Code ini di meja penerima tamu)_`,
          ``,
          `Terima kasih atas kehadirannya.`,
        ]
      : [
          `Kepada Yth. *${item.name}*,`,
          ``,
          `Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan *${submission.client_label}*.`,
          ``,
          `*Buka Undangan Digital:*`,
          invUrl,
          ``,
          `*E-Ticket QR Check-In (${item.qrCode}):*`,
          `${ticketUrl}${seatNote}`,
          `_(Mohon tunjukkan QR Code ini di meja penerima tamu)_`,
          ``,
          `Terima kasih atas kehadiran dan doa restunya.`,
        ];
    const messageText = messageLines.join("\n");

    const msg = encodeURIComponent(messageText);
    const digits = item.phone.replace(/\D/g, "");
    const normalized = digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits;
    const waUrl = normalized
      ? `https://wa.me/${normalized}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    const next = guests.map((g) =>
      g.id === item.id ? { ...g, sent: true } : g
    );
    persistGuests(next);
  };

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = guests.filter((g) => {
      if (statusFilter === "checked-in" && !g.checkedIn) return false;
      if (statusFilter === "pending" && g.checkedIn) return false;
      if (isPro && categoryFilter !== "all" && g.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.phone.toLowerCase().includes(q) ||
        (g.qrCode ?? "").toLowerCase().includes(q) ||
        (g.tableNumber ?? "").toLowerCase().includes(q)
      );
    });

    if (statusFilter === "checked-in") {
      return [...list].sort(
        (a, b) =>
          new Date(b.checkedInAt || 0).getTime() -
          new Date(a.checkedInAt || 0).getTime()
      );
    }

    // Keep newly added / prepended guests at the top on "all" & "pending"
    return list;
  }, [categoryFilter, guests, isPro, search, statusFilter]);

  const checkedInLog = useMemo(() => {
    return [...guests]
      .filter((g) => g.checkedIn)
      .sort(
        (a, b) =>
          new Date(b.checkedInAt || 0).getTime() -
          new Date(a.checkedInAt || 0).getTime()
      );
  }, [guests]);

  const totalGuestPages = Math.max(
    1,
    Math.ceil(filteredGuests.length / guestPageSize)
  );
  const safeGuestPage = Math.min(guestPage, totalGuestPages);
  const paginatedGuests = useMemo(() => {
    const start = (safeGuestPage - 1) * guestPageSize;
    return filteredGuests.slice(start, start + guestPageSize);
  }, [filteredGuests, guestPageSize, safeGuestPage]);

  const totalLogPages = Math.max(
    1,
    Math.ceil(checkedInLog.length / LOG_PAGE_SIZE)
  );
  const safeLogPage = Math.min(logPage, totalLogPages);
  const paginatedLog = useMemo(() => {
    const start = (safeLogPage - 1) * LOG_PAGE_SIZE;
    return checkedInLog.slice(start, start + LOG_PAGE_SIZE);
  }, [checkedInLog, safeLogPage]);

  const operatorDeskUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/checkin/${operatorAccessKey}`
      : `/checkin/${operatorAccessKey}`;
  const tvScreenUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/checkin/${operatorAccessKey}/layar`
      : `/checkin/${operatorAccessKey}/layar`;

  return (
    <div className="min-h-screen bg-[#EFE9DF] text-[#092119]">
      {/* DEMO TOP BAR — clean, quiet, editorial */}
      {mode === "demo" && (
        <div className="sticky top-0 z-40 border-b border-[#092119]/10 bg-[#092119] text-[#E7DCCC]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/catalog?tab=guestbook"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E7DCCC]/80 transition hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Katalog
              </Link>
              <span className="hidden h-3.5 w-px bg-white/20 sm:inline-block" />
              <div className="inline-flex rounded-lg border border-white/15 bg-white/5 p-0.5 text-xs">
                <Link
                  href="/demo/qr-checkin"
                  className={`rounded-md px-3 py-1 font-medium transition ${
                    !isPro
                      ? "bg-[#E7DCCC] text-[#092119]"
                      : "text-[#E7DCCC]/75 hover:text-white"
                  }`}
                >
                  QR Check-In
                </Link>
                <Link
                  href="/demo/dashboard-tamu-pro"
                  className={`rounded-md px-3 py-1 font-medium transition ${
                    isPro
                      ? "bg-[#E7DCCC] text-[#092119]"
                      : "text-[#E7DCCC]/75 hover:text-white"
                  }`}
                >
                  Dashboard Tamu Pro
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSimulateDemoScan}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <ScanLine className="h-3.5 w-3.5" />
                Simulasi Scan
              </button>
              {whatsappOrderUrl && (
                <a
                  href={whatsappOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#A27A41] px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-[#b58a4d]"
                >
                  Pesan Paket
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* HEADER */}
        <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="space-y-1.5">
            {mode === "client" ? (
              isStandaloneDashboard ? (
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E6932]">
                  Dashboard Tamu Khusus · {isPro ? "Pro" : "QR Check-In"}
                </p>
              ) : (
                <Link
                  href={`/client/${submission.token}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6B58] transition hover:text-[#092119]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke Editor Undangan
                </Link>
              )
            ) : (
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E6932]">
                Simulasi Interaktif · {isPro ? "Rp550rb / Acara" : "Rp250rb / Acara"}
              </p>
            )}

            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-serif text-3xl font-medium tracking-tight text-[#092119] sm:text-4xl">
                {submission.client_label}
              </h1>
              <span className="rounded-md border border-[#D8D1C6] bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5B6B58]">
                {isPro ? "Dashboard Tamu Pro" : "QR Check-In"}
              </span>
            </div>

            <p className="max-w-2xl text-xs leading-relaxed text-[#5B6B58] sm:text-sm">
              {isPro
                ? "Manajemen daftar tamu hingga 1.000 undangan dengan kategori VIP, nomor meja, multi-operator WO, dan layar sapaan TV."
                : "Daftar tamu dengan E-Ticket QR unik hingga 300 undangan, scanner kamera HP, dan rekap kehadiran Excel."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportGuestsToCsv(guests, submission.client_label, isPro)
              }
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#D8D1C6] bg-white px-3.5 py-2 text-xs font-medium text-[#092119] transition hover:border-[#092119]/40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#5B6B58]" />
              Export CSV
            </button>
            {isPro && (
              <button
                type="button"
                onClick={() => openTvFullscreen(null)}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#092119] px-4 py-2 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#1C4D3C]"
              >
                <MonitorPlay className="h-3.5 w-3.5 text-[#D4B483]" />
                Buka Layar Sapaan
              </button>
            )}
          </div>
        </header>

        {/* KPI OVERVIEW — Solid Elve palette cards with crisp contrast */}
        <section
          className={`grid grid-cols-2 gap-3 sm:gap-4 ${
            isPro ? "lg:grid-cols-5" : "lg:grid-cols-4"
          }`}
        >
          <div className="rounded-xl bg-[#092119] p-4 text-[#F7F3EC] shadow-xs sm:p-5">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#D4B483]">
              Total Undangan
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-white tabular-nums sm:text-3xl">
              {stats.total}
              <span className="ml-1 font-sans text-xs font-normal text-[#E7DCCC]/75">
                / {maxQuota}
              </span>
            </p>
          </div>

          <div className="rounded-xl bg-[#1C4D3C] p-4 text-white shadow-xs sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#D6E6DE]">
                Sudah Hadir
              </p>
              <span className="font-mono text-[10px] font-semibold text-[#F7E7C4] tabular-nums">
                {stats.pct}%
              </span>
            </div>
            <p className="mt-2 font-serif text-2xl font-medium text-white tabular-nums sm:text-3xl">
              {stats.checkedCount}
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#D4B483] transition-all duration-300"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#D4CBB9] bg-[#FBF9F5] p-4 text-[#092119] shadow-xs sm:p-5">
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5B6B58]">
              {isPro ? "Total Pax Masuk" : "Belum Hadir"}
            </p>
            <p className="mt-2 font-serif text-2xl font-medium text-[#092119] tabular-nums sm:text-3xl">
              {isPro ? stats.totalPaxIn : stats.pendingCount}
              <span className="ml-1 font-sans text-xs font-normal text-[#5B6B58]">
                {isPro ? "org" : "tamu"}
              </span>
            </p>
          </div>

          {isPro ? (
            <>
              <div className="rounded-xl bg-[#8E6932] p-4 text-white shadow-xs sm:p-5">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#F7E7C4]">
                  VIP Hadir
                </p>
                <p className="mt-2 font-serif text-2xl font-medium text-white tabular-nums sm:text-3xl">
                  {stats.vipIn}
                  <span className="ml-1 font-sans text-xs font-normal text-white/80">
                    / {stats.vipTotal}
                  </span>
                </p>
              </div>
              <div className="col-span-2 rounded-xl border border-[#C9BEA9] bg-[#E2D6C3] p-4 text-[#092119] shadow-xs sm:p-5 lg:col-span-1">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#4B4437]">
                  Suvenir Diambil
                </p>
                <p className="mt-2 font-serif text-2xl font-medium text-[#092119] tabular-nums sm:text-3xl">
                  {stats.souvenirIn}
                  <span className="ml-1 font-sans text-xs font-normal text-[#4B4437]">
                    pcs
                  </span>
                </p>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[#C9BEA9] bg-[#E2D6C3] p-4 text-[#092119] shadow-xs sm:p-5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#4B4437]">
                Total Pax Masuk
              </p>
              <p className="mt-2 font-serif text-2xl font-medium text-[#092119] tabular-nums sm:text-3xl">
                {stats.totalPaxIn}
                <span className="ml-1 font-sans text-xs font-normal text-[#4B4437]">
                  org
                </span>
              </p>
            </div>
          )}
        </section>

        {/* NAVIGATION TABS — Full-width balanced segmented cards (zero awkward trailing gap) */}
        <nav
          className={`grid gap-2 ${
            isPro
              ? "grid-cols-2 lg:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-3"
          }`}
        >
          {[
            {
              id: "guests" as const,
              label: "Daftar Tamu & QR",
              hint: "Kelola & kirim undangan",
              count: guests.length,
              icon: QrCode,
            },
            {
              id: "scanner" as const,
              label: "Scanner Check-In",
              hint: "Kamera & input manual",
              count: null,
              icon: ScanLine,
            },
            {
              id: "log" as const,
              label: "Buku Tamu Hadir",
              hint: "Riwayat real-time",
              count: stats.checkedCount,
              icon: FileSpreadsheet,
            },
            ...(isPro
              ? [
                  {
                    id: "pro-hub" as const,
                    label: "Operator & Layar TV",
                    hint: "Multi-HP & sapaan",
                    count: null,
                    icon: MonitorPlay,
                  },
                ]
              : []),
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition ${
                  active
                    ? "border-[#092119] bg-[#092119] text-[#F7F3EC] shadow-xs"
                    : "border-[#D4CBB9] bg-[#FBF9F5] text-[#092119] hover:border-[#1C4D3C] hover:bg-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                      active
                        ? "bg-white/10 text-[#D4B483]"
                        : "bg-[#EFE9DF] text-[#1C4D3C] group-hover:bg-[#E7DCCC]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold sm:text-sm">
                      {t.label}
                    </p>
                    <p
                      className={`truncate text-[11px] ${
                        active ? "text-[#E7DCCC]/75" : "text-[#5B6B58]"
                      }`}
                    >
                      {t.hint}
                    </p>
                  </div>
                </div>
                {t.count !== null && (
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? "bg-[#A27A41] text-white"
                        : "bg-[#E7DCCC] text-[#092119]"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* ==================== TAB 1: DAFTAR TAMU & QR ==================== */}
        {activeTab === "guests" && (
          <div className="space-y-6">
            {/* Add Guest Form */}
            <form
              onSubmit={handleAddGuest}
              className="overflow-hidden rounded-xl border border-[#D4CBB9] bg-[#FBF9F5] shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#092119] px-5 py-3 text-[#F7F3EC]">
                <h2 className="text-sm font-semibold">
                  Tambah Tamu Baru
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePickContacts()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    Kontak HP
                  </button>
                  {isPro && (
                    <button
                      type="button"
                      onClick={() => setImportModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#A27A41] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#b58a4d]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import CSV / Excel
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 p-5 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap tamu"
                  className={`${
                    isPro ? "sm:col-span-4" : "sm:col-span-5"
                  } min-h-[40px] rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 px-3 text-sm focus:border-[#092119] focus:bg-white focus:outline-none`}
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="No. WhatsApp"
                  className={`${
                    isPro ? "sm:col-span-2" : "sm:col-span-3"
                  } min-h-[40px] rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 px-3 text-sm focus:border-[#092119] focus:bg-white focus:outline-none`}
                />
                {isPro ? (
                  <>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as GuestCategory)
                      }
                      aria-label="Kategori tamu"
                      className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#DFD8CC] bg-white px-2.5 text-sm focus:border-[#092119] focus:outline-none"
                    >
                      {GUEST_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="Meja (VIP-01)"
                      className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 px-3 text-sm focus:border-[#092119] focus:bg-white focus:outline-none"
                    />
                  </>
                ) : (
                  <select
                    value={maxPax}
                    onChange={(e) => setMaxPax(Number(e.target.value))}
                    aria-label="Kuota orang"
                    className="sm:col-span-2 min-h-[40px] rounded-lg border border-[#DFD8CC] bg-white px-2.5 text-sm focus:border-[#092119] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} Pax
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="submit"
                  disabled={pending}
                  className="sm:col-span-2 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#092119] px-4 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#1C4D3C]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </button>
              </div>
            </form>

            {/* Filter + Guest List Table */}
            <div className="overflow-hidden rounded-xl border border-[#D4CBB9] bg-[#FBF9F5] shadow-xs">
              <div className="space-y-3 bg-[#1C4D3C] p-4 text-white">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#092119]/60" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setGuestPage(1);
                      }}
                      placeholder="Cari nama, kode QR, nomor WA, atau meja..."
                      className="min-h-[38px] w-full rounded-lg border border-transparent bg-white pl-9 pr-3 text-sm text-[#092119] placeholder:text-[#5B6B58] focus:border-[#D4B483] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: "all", label: "Semua" },
                        { id: "checked-in", label: "Hadir" },
                        { id: "pending", label: "Belum Hadir" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setStatusFilter(f.id);
                          setGuestPage(1);
                        }}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                          statusFilter === f.id
                            ? "bg-[#E7DCCC] text-[#092119]"
                            : "bg-white/10 text-white/90 hover:bg-white/20"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {isPro && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["all", ...GUEST_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(cat);
                          setGuestPage(1);
                        }}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                          categoryFilter === cat
                            ? "border-[#D4B483] bg-[#A27A41] text-white"
                            : "border-white/20 bg-white/5 text-white/85 hover:bg-white/15"
                        }`}
                      >
                        {cat === "all" ? "Semua Kategori" : cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredGuests.length === 0 ? (
                <p className="py-12 text-center text-xs text-[#6D766B]">
                  Tidak ada tamu yang cocok dengan pencarian atau filter.
                </p>
              ) : (
                <>
                  <div className="divide-y divide-[#EAE4D9]">
                    {paginatedGuests.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 px-4 py-3.5 transition hover:bg-[#FAF8F4]/70 lg:flex-row lg:items-center"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-[#092119]">
                              {item.name}
                            </span>
                            <span className="font-mono text-[11px] text-[#6D766B]">
                              {item.qrCode}
                            </span>
                            {isPro && (
                              <select
                                value={item.category ?? "Reguler"}
                                onChange={(e) =>
                                  handleChangeGuestCategory(
                                    item,
                                    e.target.value as GuestCategory
                                  )
                                }
                                aria-label={`Kategori ${item.name}`}
                                className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold focus:outline-none ${
                                  CATEGORY_BADGE_STYLE[item.category ?? "Reguler"]
                                }`}
                              >
                                {GUEST_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                            )}
                            {isPro && (
                              <input
                                type="text"
                                defaultValue={item.tableNumber ?? ""}
                                key={`${item.id}-${item.tableNumber ?? ""}`}
                                onBlur={(e) =>
                                  handleChangeGuestTable(item, e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.currentTarget.blur();
                                  }
                                }}
                                placeholder="Meja..."
                                title="Klik untuk edit nomor meja (tekan Enter untuk simpan)"
                                aria-label={`Nomor meja ${item.name}`}
                                className="w-20 rounded-md border border-[#EAE4D9] bg-[#FAF8F4] px-2 py-0.5 font-mono text-[10px] text-[#092119] placeholder:text-[#9AA198] transition hover:border-[#A27A41] focus:border-[#092119] focus:bg-white focus:outline-none"
                              />
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D766B]">
                            <span>{item.phone || "Tanpa No. WA"}</span>
                            <span>·</span>
                            <span>Kuota {item.maxPax ?? 2} pax</span>
                            {item.sent && (
                              <>
                                <span>·</span>
                                <span>WA terkirim</span>
                              </>
                            )}
                            {item.checkedIn && (
                              <>
                                <span>·</span>
                                <span className="font-medium text-[#1C4D3C]">
                                  Hadir {formatCheckInTime(item.checkedInAt)} (
                                  {item.paxCheckedIn ?? 1} pax)
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isPro && (
                            <button
                              type="button"
                              onClick={() => handleToggleSouvenir(item)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                                item.souvenirClaimed
                                  ? "border-[#A27A41]/50 bg-[#FBF6EC] text-[#7D5B2B]"
                                  : "border-[#DFD8CC] bg-white text-[#5B6B58] hover:border-[#092119]/30"
                              }`}
                            >
                              {item.souvenirClaimed && (
                                <Check className="h-3 w-3" />
                              )}
                              Suvenir
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setTicketModalGuest(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD8CC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#092119] transition hover:border-[#092119]/40"
                          >
                            <QrCode className="h-3.5 w-3.5 text-[#5B6B58]" />
                            QR
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWaWithQr(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C4D3C] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#092119]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            Kirim WA
                          </button>

                          {item.checkedIn ? (
                            <button
                              type="button"
                              onClick={() => handleUndoCheckIn(item)}
                              className="inline-flex items-center rounded-lg border border-[#DFD8CC] p-1.5 text-[#6D766B] transition hover:bg-[#FAF8F4] hover:text-[#092119]"
                              title="Batalkan check-in"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                performCheckIn(item.qrCode || item.id, {
                                  pax: item.maxPax ?? 2,
                                  showTvInDemo: isPro && mode === "demo",
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#1C4D3C]/30 bg-[#F2F6F4] px-2.5 py-1.5 text-xs font-medium text-[#1C4D3C] transition hover:bg-[#E2ECE7]"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Check-In
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              persistGuests(
                                guests.filter((g) => g.id !== item.id),
                                "Tamu dihapus."
                              )
                            }
                            className="rounded-lg p-1.5 text-[#848C82] transition hover:bg-rose-50 hover:text-rose-700"
                            title="Hapus tamu"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD8CC] bg-[#EFE9DF]/60 px-4 py-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2 text-[#5B6B58]">
                      <span>
                        Menampilkan{" "}
                        <strong className="font-semibold text-[#092119]">
                          {(safeGuestPage - 1) * guestPageSize + 1}–
                          {Math.min(
                            safeGuestPage * guestPageSize,
                            filteredGuests.length
                          )}
                        </strong>{" "}
                        dari{" "}
                        <strong className="font-semibold text-[#092119]">
                          {filteredGuests.length}
                        </strong>{" "}
                        tamu
                      </span>
                      <select
                        value={guestPageSize}
                        onChange={(e) => {
                          setGuestPageSize(Number(e.target.value));
                          setGuestPage(1);
                        }}
                        aria-label="Jumlah tamu per halaman"
                        className="rounded-md border border-[#D4CBB9] bg-white px-2 py-1 text-[11px] font-medium text-[#092119]"
                      >
                        {[10, 15, 25, 50].map((sz) => (
                          <option key={sz} value={sz}>
                            {sz} / hal
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeGuestPage <= 1}
                        onClick={() =>
                          setGuestPage((p) => Math.max(1, p - 1))
                        }
                        className="rounded-md border border-[#D4CBB9] bg-white px-3 py-1.5 font-medium text-[#092119] transition hover:border-[#092119] disabled:pointer-events-none disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="px-2 font-mono text-[11px] font-semibold text-[#092119] tabular-nums">
                        {safeGuestPage} / {totalGuestPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeGuestPage >= totalGuestPages}
                        onClick={() =>
                          setGuestPage((p) =>
                            Math.min(totalGuestPages, p + 1)
                          )
                        }
                        className="rounded-md border border-[#D4CBB9] bg-white px-3 py-1.5 font-medium text-[#092119] transition hover:border-[#092119] disabled:pointer-events-none disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: SCANNER KAMERA & CHECK-IN ==================== */}
        {activeTab === "scanner" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <GuestCameraScanner
                onDetectCode={(code) =>
                  performCheckIn(code, {
                    pax: scanPax,
                    showTvInDemo: isPro && mode === "demo",
                  })
                }
              />
            </div>

            <div className="space-y-4 lg:col-span-6">
              {lastCheckInResult && (
                <div
                  className={`rounded-xl border p-5 ${
                    lastCheckInResult.type === "success"
                      ? "border-[#1C4D3C]/30 bg-[#F2F6F4] text-[#092119]"
                      : lastCheckInResult.type === "already"
                      ? "border-[#A27A41]/40 bg-[#FBF6EC] text-[#5C421C]"
                      : "border-rose-200 bg-rose-50 text-rose-950"
                  }`}
                >
                  <p className="font-mono text-[10px] font-medium uppercase tracking-widest opacity-80">
                    {lastCheckInResult.type === "success"
                      ? "Check-In Berhasil"
                      : lastCheckInResult.type === "already"
                      ? "Sudah Check-In Sebelumnya"
                      : "Tidak Ditemukan"}
                  </p>
                  <p className="mt-1 font-serif text-2xl font-medium">
                    {lastCheckInResult.guest?.name || lastCheckInResult.message}
                  </p>
                  {lastCheckInResult.guest && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md border border-black/10 bg-white/80 px-2.5 py-1 font-mono">
                        {lastCheckInResult.guest.qrCode}
                      </span>
                      {isPro && lastCheckInResult.guest.category && (
                        <span className="rounded-md bg-[#092119] px-2.5 py-1 font-medium text-[#FAF8F4]">
                          {lastCheckInResult.guest.category}
                        </span>
                      )}
                      {isPro && lastCheckInResult.guest.tableNumber && (
                        <span className="rounded-md border border-[#A27A41]/40 bg-white/80 px-2.5 py-1 font-medium text-[#7D5B2B]">
                          Meja {lastCheckInResult.guest.tableNumber}
                        </span>
                      )}
                      <span className="rounded-md bg-white/70 px-2.5 py-1">
                        {lastCheckInResult.guest.paxCheckedIn ?? 1} pax
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4 rounded-xl border border-[#DFD8CC] bg-white p-5">
                <h2 className="text-sm font-semibold text-[#092119]">
                  Input Manual &amp; Pengaturan Meja
                </h2>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6D766B]">
                      Nama Meja / Operator
                    </label>
                    <input
                      type="text"
                      value={operatorName}
                      onChange={(e) => setOperatorName(e.target.value)}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 px-3 text-xs focus:border-[#092119] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[#6D766B]">
                      Default Pax Masuk
                    </label>
                    <select
                      value={scanPax}
                      onChange={(e) => setScanPax(Number(e.target.value))}
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-[#DFD8CC] bg-white px-3 text-xs focus:border-[#092119] focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {isPro && (
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#092119]">
                    <input
                      type="checkbox"
                      checked={autoSouvenir}
                      onChange={(e) => setAutoSouvenir(e.target.checked)}
                      className="h-4 w-4 accent-[#092119]"
                    />
                    Otomatis tandai suvenir saat check-in
                  </label>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    performCheckIn(manualQuery, {
                      pax: scanPax,
                      showTvInDemo: isPro && mode === "demo",
                    });
                    setManualQuery("");
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Ketik kode ELV-... atau nama tamu"
                    className="min-h-[40px] flex-1 rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 px-3 text-sm focus:border-[#092119] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#092119] px-4 text-xs font-medium text-[#FAF8F4] transition hover:bg-[#1C4D3C]"
                  >
                    Check-In
                  </button>
                </form>

                {manualQuery.trim().length > 0 &&
                  (() => {
                    const q = manualQuery.trim().toLowerCase();
                    const matches = guests
                      .filter(
                        (g) =>
                          !g.checkedIn &&
                          (g.name.toLowerCase().includes(q) ||
                            (g.qrCode ?? "").toLowerCase().includes(q))
                      )
                      .slice(0, 6);
                    if (matches.length === 0) return null;
                    return (
                      <div className="max-h-44 divide-y divide-[#EAE4D9] overflow-y-auto rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]">
                        {matches.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => {
                              performCheckIn(g.qrCode || g.id, {
                                pax: scanPax,
                                showTvInDemo: isPro && mode === "demo",
                              });
                              setManualQuery("");
                            }}
                            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs transition hover:bg-white"
                          >
                            <span>
                              <strong className="font-medium">{g.name}</strong>{" "}
                              ·{" "}
                              <span className="font-mono text-[#6D766B]">
                                {g.qrCode}
                              </span>
                              {isPro && g.tableNumber
                                ? ` · ${g.tableNumber}`
                                : ""}
                            </span>
                            <span className="font-medium text-[#1C4D3C]">
                              Pilih
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })()}

                <div className="border-t border-[#EAE4D9] pt-3">
                  <button
                    type="button"
                    onClick={() => setWalkInOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C4D3C] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah tamu walk-in
                  </button>

                  {walkInOpen && (
                    <form
                      onSubmit={handleAddWalkIn}
                      className="mt-3 grid grid-cols-1 gap-2.5 rounded-lg border border-[#DFD8CC] bg-[#FAF8F4] p-3.5 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        required
                        value={walkInName}
                        onChange={(e) => setWalkInName(e.target.value)}
                        placeholder="Nama tamu walk-in"
                        className="sm:col-span-5 min-h-[36px] rounded-md border border-[#DFD8CC] bg-white px-3 text-xs"
                      />
                      {isPro && (
                        <>
                          <select
                            value={walkInCategory}
                            onChange={(e) =>
                              setWalkInCategory(e.target.value as GuestCategory)
                            }
                            className="sm:col-span-3 min-h-[36px] rounded-md border border-[#DFD8CC] bg-white px-2 text-xs"
                          >
                            {GUEST_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={walkInTable}
                            onChange={(e) => setWalkInTable(e.target.value)}
                            placeholder="Meja"
                            className="sm:col-span-2 min-h-[36px] rounded-md border border-[#DFD8CC] bg-white px-2.5 text-xs"
                          />
                        </>
                      )}
                      <select
                        value={walkInPax}
                        onChange={(e) => setWalkInPax(Number(e.target.value))}
                        className={`${
                          isPro ? "sm:col-span-2" : "sm:col-span-4"
                        } min-h-[36px] rounded-md border border-[#DFD8CC] bg-white px-2 text-xs`}
                      >
                        {[1, 2, 3, 4].map((n) => (
                          <option key={n} value={n}>
                            {n} Pax
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="sm:col-span-12 min-h-[36px] rounded-md bg-[#092119] text-xs font-medium text-[#FAF8F4]"
                      >
                        Catat Masuk Walk-In
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: BUKU TAMU HADIR ==================== */}
        {activeTab === "log" && (
          <div className="overflow-hidden rounded-xl border border-[#DFD8CC] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE4D9] p-5">
              <div>
                <h2 className="text-sm font-semibold text-[#092119]">
                  Rekap Kehadiran Real-Time
                </h2>
                <p className="mt-0.5 text-xs text-[#6D766B]">
                  {checkedInLog.length} tamu hadir, diurutkan dari waktu check-in terbaru.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportGuestsToCsv(guests, submission.client_label, isPro)
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFD8CC] bg-[#FAF8F4] px-3.5 py-2 text-xs font-medium text-[#092119] transition hover:border-[#092119]/40"
              >
                <Download className="h-3.5 w-3.5 text-[#5B6B58]" />
                Unduh Excel (.CSV)
              </button>
            </div>

            {checkedInLog.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#6D766B]">
                Belum ada tamu yang tercatat check-in.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EAE4D9] bg-[#FAF8F4] font-mono text-[10px] uppercase tracking-wider text-[#6D766B]">
                      <th className="px-4 py-3 font-medium">Jam</th>
                      <th className="px-4 py-3 font-medium">Nama Tamu</th>
                      <th className="px-4 py-3 font-medium">Kode QR</th>
                      {isPro && (
                        <th className="px-4 py-3 font-medium">Kategori &amp; Meja</th>
                      )}
                      <th className="px-4 py-3 font-medium">Pax</th>
                      {isPro && (
                        <th className="px-4 py-3 font-medium">Operator</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4D9]">
                    {paginatedLog.map((g) => (
                      <tr key={g.id} className="hover:bg-[#FAF8F4]/50">
                        <td className="px-4 py-3 font-mono font-medium text-[#1C4D3C] tabular-nums">
                          {formatCheckInTime(g.checkedInAt)}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#092119]">
                          {g.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#6D766B]">
                          {g.qrCode}
                        </td>
                        {isPro && (
                          <td className="px-4 py-3">
                            <span>{g.category ?? "Reguler"}</span>
                            {g.tableNumber ? (
                              <span className="text-[#6D766B]">
                                {" "}
                                · {g.tableNumber}
                              </span>
                            ) : null}
                          </td>
                        )}
                        <td className="px-4 py-3 tabular-nums">
                          {g.paxCheckedIn ?? 1} org
                        </td>
                        {isPro && (
                          <td className="px-4 py-3 text-[#6D766B]">
                            {g.checkedInBy || "Meja Registrasi"}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {totalLogPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD8CC] bg-[#EFE9DF]/60 px-4 py-3 text-xs">
                    <span className="text-[#5B6B58]">
                      Halaman {safeLogPage} dari {totalLogPages} (
                      {checkedInLog.length} tamu hadir)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeLogPage <= 1}
                        onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                        className="rounded-md border border-[#D4CBB9] bg-white px-3 py-1.5 font-medium text-[#092119] disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={safeLogPage >= totalLogPages}
                        onClick={() =>
                          setLogPage((p) => Math.min(totalLogPages, p + 1))
                        }
                        className="rounded-md border border-[#D4CBB9] bg-white px-3 py-1.5 font-medium text-[#092119] disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 4: MULTI-OPERATOR & LAYAR TV (PRO) ==================== */}
        {activeTab === "pro-hub" && isPro && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Multi-Operator Scanner Link */}
            <div className="flex flex-col justify-between space-y-5 rounded-xl bg-[#1C4D3C] p-6 text-white shadow-xs">
              <div className="space-y-2">
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#D6E6DE]">
                  Multi-Operator WO
                </p>
                <h3 className="font-serif text-2xl font-medium text-white">
                  Link Operator Meja Registrasi
                </h3>
                <p className="text-xs leading-relaxed text-white/85">
                  Bagikan link khusus ke tim penerima tamu atau Wedding Organizer
                  (2–5 HP sekaligus). Operator dapat melakukan scan QR, melihat
                  nomor meja, dan validasi suvenir tanpa akses ke editor undangan.
                </p>
              </div>

              {mode === "client" ? (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      void copyToClipboard(
                        "op-link",
                        operatorDeskUrl,
                        "Link Operator WO"
                      )
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    {copiedKey === "op-link" ? (
                      <Check className="h-3.5 w-3.5 text-[#F7E7C4]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Salin Link Operator
                  </button>
                  <Link
                    href={`/checkin/${operatorAccessKey}`}
                    target="_blank"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E7DCCC] px-4 py-2 text-xs font-semibold text-[#092119] hover:bg-white"
                  >
                    Buka Mode Operator <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("scanner")}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E7DCCC] px-4 py-2 text-xs font-semibold text-[#092119] hover:bg-white"
                  >
                    Buka Scanner Operator
                  </button>
                </div>
              )}
            </div>

            {/* Live TV Welcome Screen + Mode Selector */}
            <div className="flex flex-col justify-between space-y-5 rounded-xl bg-[#092119] p-6 text-[#F7F3EC] shadow-xs">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#D4B483]">
                    Layar Sapaan Fullscreen TV / Proyektor
                  </p>
                  <h3 className="font-serif text-2xl font-medium text-white">
                    Sapaan Otomatis &amp; Mode Idle
                  </h3>
                  <p className="text-xs leading-relaxed text-[#E7DCCC]/85">
                    Menampilkan foto &amp; nama pengantin saat idle. Ketika ada
                    scan QR, nama tamu tampil selama{" "}
                    {welcomeConfig.guestDisplaySeconds} detik lalu kembali ke
                    idle otomatis.
                  </p>
                </div>

                {/* Inline Mode Selector */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateWelcomeConfig({
                        ...getDefaultWelcomeConfig(
                          submission.client_label,
                          "invitation",
                          defaultCouplePhoto
                        ),
                        theme: welcomeConfig.theme,
                      })
                    }
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      welcomeConfig.sourceMode === "invitation"
                        ? "border-[#D4B483] bg-[#A27A41]/25 text-white"
                        : "border-white/15 bg-white/5 text-[#E7DCCC]/80 hover:bg-white/10"
                    }`}
                  >
                    <p className="font-semibold">Terhubung Undangan</p>
                    <p className="mt-0.5 text-[10px] opacity-80">
                      Otomatis data mempelai
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateWelcomeConfig({
                        ...getDefaultWelcomeConfig(
                          submission.client_label,
                          "wo-custom",
                          defaultCouplePhoto
                        ),
                        theme: welcomeConfig.theme,
                      })
                    }
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      welcomeConfig.sourceMode === "wo-custom"
                        ? "border-[#D4B483] bg-[#A27A41]/25 text-white"
                        : "border-white/15 bg-white/5 text-[#E7DCCC]/80 hover:bg-white/10"
                    }`}
                  >
                    <p className="font-semibold">Mode WO / Custom</p>
                    <p className="mt-0.5 text-[10px] opacity-80">
                      Atur judul &amp; kredit sendiri
                    </p>
                  </button>
                </div>

                {/* Theme Swatches */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#D4B483]">
                    Tema:
                  </span>
                  {(Object.keys(WELCOME_THEMES) as WelcomeThemeId[]).map(
                    (id) => {
                      const t = WELCOME_THEMES[id];
                      const active = welcomeConfig.theme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            handleUpdateWelcomeConfig({
                              ...welcomeConfig,
                              theme: id,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? "border-[#D4B483] bg-white/15 text-white"
                              : "border-white/15 text-[#E7DCCC]/80 hover:bg-white/10"
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full border border-white/30 ${t.bgClass}`}
                          />
                          {t.label.split(" ")[0]}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {mode === "client" ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(
                          "tv-link",
                          tvScreenUrl,
                          "Link Layar Sapaan TV"
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      {copiedKey === "tv-link" ? (
                        <Check className="h-3.5 w-3.5 text-[#D4B483]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Salin Link TV
                    </button>
                    <Link
                      href={`/checkin/${operatorAccessKey}/layar`}
                      target="_blank"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#A27A41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b58a4d]"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" />
                      Buka Fullscreen TV
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => openTvFullscreen(null)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#A27A41] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b58a4d]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Buka &amp; Kustomisasi Layar TV
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== MODAL: E-TICKET QR TAMU ==================== */}
      {ticketModalGuest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setTicketModalGuest(null)}
        >
          <div
            className="w-full max-w-sm overflow-hidden rounded-2xl border border-[#DFD8CC] bg-[#FAF8F4] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#092119] px-5 py-4 text-[#E7DCCC]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#C59B5F]">
                  E-Ticket QR Check-In
                </p>
                <p className="font-serif text-lg font-medium text-white">
                  {submission.client_label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTicketModalGuest(null)}
                className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-center p-6 text-center">
              <div className="rounded-xl border border-[#DFD8CC] bg-white p-4">
                <QrCodeSvg
                  value={getQrEncodeValue(ticketModalGuest)}
                  size={200}
                />
              </div>

              <p className="mt-4 font-mono text-xs font-medium tracking-widest text-[#5B6B58]">
                {ticketModalGuest.qrCode}
              </p>
              <p className="mt-1 font-serif text-xl font-medium text-[#092119]">
                {ticketModalGuest.name}
              </p>

              <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 text-xs">
                {isPro && ticketModalGuest.category && (
                  <span className="rounded-md bg-[#092119] px-2.5 py-0.5 text-[11px] font-medium text-[#FAF8F4]">
                    {ticketModalGuest.category}
                  </span>
                )}
                {isPro && ticketModalGuest.tableNumber && (
                  <span className="rounded-md border border-[#A27A41]/40 bg-[#FBF6EC] px-2.5 py-0.5 text-[11px] font-medium text-[#7D5B2B]">
                    Meja {ticketModalGuest.tableNumber}
                  </span>
                )}
                <span className="rounded-md border border-[#DFD8CC] bg-white px-2.5 py-0.5 text-[11px] text-[#5B6B58]">
                  Maks. {ticketModalGuest.maxPax ?? 2} pax
                </span>
              </div>

              <div className="mt-6 grid w-full grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadQrTicketPng({
                      qrValue: getQrEncodeValue(ticketModalGuest),
                      guestName: ticketModalGuest.name,
                      coupleLabel: submission.client_label,
                      code: ticketModalGuest.qrCode ?? ticketModalGuest.id,
                      metaLine:
                        isPro && ticketModalGuest.tableNumber
                          ? `${ticketModalGuest.category ?? "Tamu"} · Meja ${
                              ticketModalGuest.tableNumber
                            }`
                          : undefined,
                    })
                  }
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[#092119] px-3 text-xs font-medium text-[#FAF8F4] hover:bg-[#1C4D3C]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Simpan PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyToClipboard(
                      "ticket-url",
                      getTicketUrl(ticketModalGuest),
                      "Link E-Ticket QR"
                    )
                  }
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#DFD8CC] bg-white px-3 text-xs font-medium text-[#092119] hover:border-[#092119]/40"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: BULK IMPORT EXCEL / CSV (PRO) ==================== */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="w-full max-w-lg space-y-4 rounded-2xl border border-[#DFD8CC] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-medium text-[#092119]">
                Import Daftar Tamu (CSV / Excel)
              </h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded-lg p-1.5 text-[#5B6B58] hover:bg-[#FAF8F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#5B6B58]">
              Upload file <code>.csv</code> atau tempel baris dari Excel /
              Google Sheets dengan urutan kolom:{" "}
              <strong>
                Nama, NoWA, Kategori (VIP/Keluarga/Sahabat/Reguler), Meja, Pax
              </strong>
              .
            </p>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#DFD8CC] bg-[#FAF8F4] px-3.5 py-2 text-xs font-medium text-[#092119] hover:border-[#092119]/40">
              <Upload className="h-3.5 w-3.5 text-[#5B6B58]" />
              Pilih File .CSV
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                onChange={(e) => void handleCsvFileUpload(e)}
                className="sr-only"
              />
            </label>

            <textarea
              rows={6}
              value={importRawText}
              onChange={(e) => setImportRawText(e.target.value)}
              placeholder={
                "Bpk. Hendrawan & Ibu, 08123456789, VIP, VIP-01, 2\nDr. Pramudya Santoso, 08198765432, Keluarga, Meja 03, 4\nSiska Halim, 08134567890, Sahabat, Meja 08, 2"
              }
              className="w-full rounded-lg border border-[#DFD8CC] bg-[#FAF8F4]/50 p-3 font-mono text-xs focus:border-[#092119] focus:bg-white focus:outline-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded-lg border border-[#DFD8CC] px-4 py-2 text-xs font-medium"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                className="rounded-lg bg-[#092119] px-4 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#1C4D3C]"
              >
                Import &amp; Buat QR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FULLSCREEN: LIVE TV WELCOME SCREEN (PRO) ==================== */}
      {tvOverlayOpen && (
        <WelcomeScreenView
          isOverlay
          clientLabel={submission.client_label}
          activeGuest={tvPreviewGuest}
          activeGuestKey={tvGuestKey}
          activeDurationSeconds={
            tvQueue.length > 0 ? 3.5 : welcomeConfig.guestDisplaySeconds
          }
          queueCount={tvQueue.length}
          onIdle={handleAdvanceTvQueue}
          onSimulateScan={handleSimulateTvGuest}
          defaultPhotoUrl={defaultCouplePhoto}
          config={welcomeConfig}
          onChangeConfig={handleUpdateWelcomeConfig}
          onClose={() => {
            setTvQueue([]);
            setTvOverlayOpen(false);
          }}
        />
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg border border-white/10 bg-[#092119] px-4 py-2.5 text-xs font-medium text-[#FAF8F4] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
