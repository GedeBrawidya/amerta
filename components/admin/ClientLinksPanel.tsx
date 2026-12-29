"use client";

import { Check, ExternalLink, Search } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  createClientLinkAction,
  createGuestDashboardClientAction,
  deleteClientLinkAction,
  saveClientPublishedUrlAction,
  toggleClientUnlockAction,
  toggleClientUrlPausedAction,
  updateClientGuestSystemAction,
  type ActionResult,
} from "@/app/gerbang-elve/panel/actions";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import {
  getPackageTierLabel,
  getStyleLabel,
  slugifyDesignName,
} from "@/lib/catalog-logic";
import { deriveOperatorAccessKey } from "@/lib/guest-ticket";
import type { ClientSubmission, GuestSystemTier, Product } from "@/lib/types";
import {
  formatRemainingDuration,
  getClientLifecycleStatus,
  isRevisionOverQuota,
  PRIORITY_ORDER,
  STATUS_LABELS,
  type ClientLifecycleStatus,
} from "./client-lifecycle";
import {
  ActionMenu,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Field,
  Input,
  Select,
  TableWrapper,
  Tabs,
  Td,
  Th,
  type BadgeTone,
  type TabItem,
} from "./ui";

interface ClientLinksPanelProps {
  view?: "create" | "create-dashboard" | "tracking";
  submissions: ClientSubmission[];
  loadError?: string | null;
  products: Product[];
  referenceTime?: string;
  onNotify: (res: ActionResult) => void;
  onNavigateTracking?: (created?: ClientSubmission) => void;
  initialDetailId?: string | null;
  onConsumeInitialDetailId?: () => void;
}

type TrackingFilter = "all" | ClientLifecycleStatus;

const PACKAGE_OPTIONS = [
  {
    id: "classic-text",
    tier: "Elve Classic",
    shortLabel: "Classic — Teks Saja",
    meta: "4 bulan, 0 foto, 1 kali revisi",
  },
  {
    id: "classic-photo",
    tier: "Elve Classic",
    shortLabel: "Classic — Dengan Foto",
    meta: "4 bulan, 9 foto, 1 kali revisi",
  },
  {
    id: "premium",
    tier: "Elve Premium",
    shortLabel: "Premium — Lengkap",
    meta: "6 bulan, 20 foto, 2 kali revisi",
  },
  {
    id: "custom",
    tier: "Elve Custom",
    shortLabel: "Custom — Eksklusif",
    meta: "12 bulan, 30 foto, 5 kali revisi",
  },
] as const;

const GUEST_SYSTEM_OPTIONS: readonly {
  id: GuestSystemTier;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    id: "default",
    label: "Default — Daftar Tamu & Share WA (Bawaan Undangan)",
    shortLabel: "Tamu Standar",
    desc: "Tambah daftar tamu, ambil kontak HP, & share link personal ?to=Nama ke WA.",
  },
  {
    id: "qr-checkin",
    label: "Paket QR Check-In (+Rp250rb · Maks. 300 Tamu)",
    shortLabel: "QR Check-In",
    desc: "Generate QR unik otomatis per tamu, scanner kamera HP, buku tamu hadir & export Excel.",
  },
  {
    id: "dashboard-pro",
    label: "Paket Dashboard Tamu Pro (+Rp550rb · Maks. 1.000 Tamu)",
    shortLabel: "Dashboard Pro",
    desc: "Semua fitur QR + Tag VIP & Nomor Meja, Import Excel, Multi-Operator WO & Layar Sapaan TV.",
  },
];

const STATUS_TONE: Record<ClientLifecycleStatus, BadgeTone> = {
  ready: "gold",
  pending: "warning",
  paused: "danger",
  live: "success",
  expired: "neutral",
};

const TRACKING_PAGE_SIZE = 10;

function normalizeWa(raw: string | undefined): string {
  const digits = (raw ?? "").replace(/[^\d]/g, "");
  if (!digits) return "";
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

export function ClientLinksPanel({
  view = "create",
  submissions,
  loadError = null,
  products,
  referenceTime,
  onNotify,
  onNavigateTracking,
  initialDetailId = null,
  onConsumeInitialDetailId,
}: ClientLinksPanelProps) {
  const router = useRouter();
  const [localOverrides, setLocalOverrides] = useState<
    Record<string, ClientSubmission>
  >({});
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [trackingFilter, setTrackingFilter] = useState<TrackingFilter>("all");
  const [trackingSearch, setTrackingSearch] = useState("");
  const [trackingSort, setTrackingSort] = useState<"priority" | "newest">(
    "priority"
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [detailClientId, setDetailClientId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientSubmission | null>(
    null
  );
  const [createdResult, setCreatedResult] = useState<ClientSubmission | null>(
    null
  );
  const [slugDrafts, setSlugDrafts] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (view === "tracking" && initialDetailId) {
      const t = window.setTimeout(() => {
        setDetailClientId(initialDetailId);
        onConsumeInitialDetailId?.();
      }, 0);
      return () => window.clearTimeout(t);
    }
  }, [view, initialDetailId, onConsumeInitialDetailId]);

  const displayedSubmissions = useMemo(() => {
    const byId = new Map<string, ClientSubmission>();
    for (const item of submissions) {
      if (!deletedIds.includes(item.id)) byId.set(item.id, item);
    }
    for (const item of Object.values(localOverrides)) {
      if (!deletedIds.includes(item.id)) byId.set(item.id, item);
    }
    return [...byId.values()].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [submissions, localOverrides, deletedIds]);

  const upsertLocalSubmission = (next: ClientSubmission) => {
    setDeletedIds((prev) => prev.filter((id) => id !== next.id));
    setLocalOverrides((prev) => ({ ...prev, [next.id]: next }));
  };

  // --- Create Form State ---
  const [clientLabel, setClientLabel] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
  const [clientPromoCode, setClientPromoCode] = useState("");
  const [dashboardTier, setDashboardTier] = useState<
    "qr-checkin" | "dashboard-pro"
  >("dashboard-pro");
  const [dashboardActiveMonths, setDashboardActiveMonths] = useState<number>(6);
  const defaultPackage =
    PACKAGE_OPTIONS.find((pkg) =>
      products.some(
        (p) =>
          getPackageTierLabel(p.gaya) === pkg.tier &&
          hasTemplateInCode(p.slug, p.id)
      )
    ) ??
    PACKAGE_OPTIONS.find((pkg) =>
      products.some((p) => getPackageTierLabel(p.gaya) === pkg.tier)
    ) ??
    PACKAGE_OPTIONS[0];

  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    defaultPackage.id
  );
  const [selectedGuestTier, setSelectedGuestTier] =
    useState<GuestSystemTier>("default");
  const [showAllTiers, setShowAllTiers] = useState(false);
  const [templateSearch, setTemplateSearch] = useState("");
  const [selectedProductId, setSelectedProductId] = useState<string>(() => {
    const firstActive = products.find(
      (p) =>
        getPackageTierLabel(p.gaya) === defaultPackage.tier &&
        hasTemplateInCode(p.slug, p.id)
    );
    return firstActive?.id ?? products[0]?.id ?? "";
  });

  const selectedPkg =
    PACKAGE_OPTIONS.find((p) => p.id === selectedPackageId) ??
    PACKAGE_OPTIONS[0];

  const tierCountMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      const tier = getPackageTierLabel(p.gaya);
      counts[tier] = (counts[tier] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const selectedTierCount = tierCountMap[selectedPkg.tier] ?? 0;
  const effectiveShowAll = showAllTiers || selectedTierCount === 0;

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return [...products]
      .filter((p) => {
        if (
          !effectiveShowAll &&
          getPackageTierLabel(p.gaya) !== selectedPkg.tier
        ) {
          return false;
        }
        if (
          q &&
          !p.nama.toLowerCase().includes(q) &&
          !p.slug.toLowerCase().includes(q) &&
          !p.gaya.some((g) => getStyleLabel(g).toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aReady = hasTemplateInCode(a.slug, a.id) ? 1 : 0;
        const bReady = hasTemplateInCode(b.slug, b.id) ? 1 : 0;
        if (aReady !== bReady) return bReady - aReady;
        if (a.status !== b.status) return a.status === "published" ? -1 : 1;
        return a.urutan - b.urutan;
      });
  }, [products, effectiveShowAll, selectedPkg.tier, templateSearch]);

  const selectedProduct = useMemo(
    () => filteredTemplates.find((p) => p.id === selectedProductId) ?? null,
    [filteredTemplates, selectedProductId]
  );

  const selectedHasTemplate = selectedProduct
    ? hasTemplateInCode(selectedProduct.slug, selectedProduct.id)
    : false;

  const handlePackageChange = (nextPkgId: string) => {
    setSelectedPackageId(nextPkgId);
    const nextPkg =
      PACKAGE_OPTIONS.find((p) => p.id === nextPkgId) ?? PACKAGE_OPTIONS[0];
    const hasMatchInTier = products.some(
      (p) => getPackageTierLabel(p.gaya) === nextPkg.tier
    );
    if (!hasMatchInTier) {
      setShowAllTiers(true);
      const firstReady =
        products.find((p) => hasTemplateInCode(p.slug, p.id)) ?? products[0];
      setSelectedProductId(firstReady?.id ?? "");
      return;
    }

    setShowAllTiers(false);
    const firstMatch =
      products.find(
        (p) =>
          getPackageTierLabel(p.gaya) === nextPkg.tier &&
          hasTemplateInCode(p.slug, p.id)
      ) ?? products.find((p) => getPackageTierLabel(p.gaya) === nextPkg.tier);
    setSelectedProductId(firstMatch?.id ?? "");
  };

  const disabledReason =
    clientLabel.trim().length < 2
      ? "Isi nama pasangan minimal 2 karakter untuk membuat link."
      : !selectedProduct
        ? "Pilih salah satu tema undangan pada langkah 3."
        : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || clientLabel.trim().length < 2) return;

    startTransition(async () => {
      const res = await createClientLinkAction({
        client_label: clientLabel,
        product_id: selectedProduct.id,
        product_name: selectedProduct.nama,
        package_id: selectedPackageId,
        package_name: selectedPkg.shortLabel,
        guest_system_tier: selectedGuestTier,
        whatsapp_number: clientWhatsapp,
        promo_code: clientPromoCode.trim() || undefined,
      });
      onNotify(res);
      if (res.ok) {
        if (res.submission) {
          upsertLocalSubmission(res.submission);
          setCreatedResult(res.submission);
        }
        setClientLabel("");
        setClientWhatsapp("");
        setClientPromoCode("");
        onNavigateTracking?.(res.submission);
      }
    });
  };

  const handleCreateDashboardOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (clientLabel.trim().length < 2) return;

    startTransition(async () => {
      const res = await createGuestDashboardClientAction({
        client_label: clientLabel,
        guest_system_tier: dashboardTier,
        active_months: dashboardActiveMonths,
        whatsapp_number: clientWhatsapp,
      });
      onNotify(res);
      if (res.ok) {
        if (res.submission) {
          upsertLocalSubmission(res.submission);
          setCreatedResult(res.submission);
        }
        setClientLabel("");
        setClientWhatsapp("");
        onNavigateTracking?.(res.submission);
      }
    });
  };

  const copyText = async (key: string, text: string, successMsg: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    onNotify({ ok: true, message: successMsg });
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 2000);
  };

  const getFullClientFormUrl = (token: string) =>
    typeof window !== "undefined"
      ? `${window.location.origin}/client/${token}`
      : `/client/${token}`;

  const getFullClientGuestUrl = (token: string) =>
    typeof window !== "undefined"
      ? `${window.location.origin}/client/${token}/tamu`
      : `/client/${token}/tamu`;

  const getFullOperatorScannerUrl = (item: ClientSubmission) => {
    const opKey = deriveOperatorAccessKey(item.id, item.token);
    return typeof window !== "undefined"
      ? `${window.location.origin}/checkin/${opKey}`
      : `/checkin/${opKey}`;
  };

  const getFullTvWelcomeUrl = (item: ClientSubmission) => {
    const opKey = deriveOperatorAccessKey(item.id, item.token);
    return typeof window !== "undefined"
      ? `${window.location.origin}/checkin/${opKey}/layar`
      : `/checkin/${opKey}/layar`;
  };

  const handleChangeGuestSystem = (
    item: ClientSubmission,
    nextTier: GuestSystemTier
  ) => {
    startTransition(async () => {
      const res = await updateClientGuestSystemAction(item.id, nextTier);
      if (res.ok && res.submission) upsertLocalSubmission(res.submission);
      onNotify(res);
    });
  };

  const getFullPublishedUrl = (item: ClientSubmission) => {
    if (!item.published_url) return "";
    if (item.published_url.startsWith("http")) return item.published_url;
    return typeof window !== "undefined"
      ? `${window.location.origin}${item.published_url}`
      : item.published_url;
  };

  const handleToggleUnlock = (item: ClientSubmission) => {
    startTransition(async () => {
      const res = await toggleClientUnlockAction(item.id, !item.is_unlocked);
      if (res.ok && res.submission) upsertLocalSubmission(res.submission);
      onNotify(res);
    });
  };

  const handleTogglePaused = (item: ClientSubmission) => {
    startTransition(async () => {
      const res = await toggleClientUrlPausedAction(item.id, !item.is_paused);
      if (res.ok && res.submission) upsertLocalSubmission(res.submission);
      onNotify(res);
    });
  };

  const handleSavePublishedUrl = (item: ClientSubmission) => {
    const draftSlug =
      slugDrafts[item.id] ??
      (item.published_url ||
        item.client_slug ||
        slugifyDesignName(item.client_label));
    startTransition(async () => {
      const res = await saveClientPublishedUrlAction({
        id: item.id,
        client_slug: draftSlug,
      });
      if (res.ok && res.submission) upsertLocalSubmission(res.submission);
      onNotify(res);
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await deleteClientLinkAction(id);
      setDeleteTarget(null);
      if (detailClientId === id) setDetailClientId(null);
      if (res.ok) {
        setDeletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
        setLocalOverrides((prev) => {
          if (!(id in prev)) return prev;
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
      onNotify(res);
    });
  };

  // --- Tracking Computations ---
  const trackingStats = useMemo(() => {
    const counts: Record<ClientLifecycleStatus, number> = {
      ready: 0,
      pending: 0,
      paused: 0,
      live: 0,
      expired: 0,
    };
    for (const item of displayedSubmissions) {
      counts[getClientLifecycleStatus(item, referenceTime)] += 1;
    }
    return { total: displayedSubmissions.length, ...counts };
  }, [displayedSubmissions, referenceTime]);

  const tabItems: TabItem<TrackingFilter>[] = [
    { id: "all", label: "Semua", count: trackingStats.total },
    { id: "ready", label: "Perlu diproses", count: trackingStats.ready },
    { id: "pending", label: "Belum mengisi", count: trackingStats.pending },
    { id: "live", label: "Live", count: trackingStats.live },
    { id: "paused", label: "Dijeda", count: trackingStats.paused },
    { id: "expired", label: "Expired", count: trackingStats.expired },
  ];

  const filteredTrackingItems = useMemo(() => {
    const q = trackingSearch.trim().toLowerCase();
    return displayedSubmissions
      .filter((item) => {
        const status = getClientLifecycleStatus(item, referenceTime);
        if (trackingFilter !== "all" && status !== trackingFilter) return false;
        if (
          q &&
          !item.client_label.toLowerCase().includes(q) &&
          !item.product_name.toLowerCase().includes(q) &&
          !item.token.toLowerCase().includes(q) &&
          !(item.client_slug || "").toLowerCase().includes(q) &&
          !(item.whatsapp_number || "").toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (trackingSort === "priority") {
          const pa = PRIORITY_ORDER[getClientLifecycleStatus(a, referenceTime)];
          const pb = PRIORITY_ORDER[getClientLifecycleStatus(b, referenceTime)];
          if (pa !== pb) return pa - pb;
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [
    displayedSubmissions,
    trackingFilter,
    trackingSearch,
    trackingSort,
    referenceTime,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTrackingItems.length / TRACKING_PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const pagedItems = filteredTrackingItems.slice(
    (safePage - 1) * TRACKING_PAGE_SIZE,
    safePage * TRACKING_PAGE_SIZE
  );

  const detailItem = useMemo(
    () =>
      detailClientId
        ? displayedSubmissions.find((c) => c.id === detailClientId) ?? null
        : null,
    [detailClientId, displayedSubmissions]
  );

  // ==================== VIEW: CREATE DASHBOARD ONLY ====================
  if (view === "create-dashboard") {
    const isSelectedPro = dashboardTier === "dashboard-pro";
    const isFormReady = clientLabel.trim().length >= 2;
    const activeTierMeta = isSelectedPro
      ? {
          name: "Dashboard Tamu Pro",
          price: "Rp550.000",
          quota: "Maks. 1.000 Tamu",
          features: [
            "E-Ticket QR unik & download PNG",
            "Kategori VIP, Keluarga, Sahabat & Nomor Meja",
            "Import CSV / Excel & checklist suvenir",
            "Multi-Operator WO (2–5 HP scan real-time)",
            "Layar Sapaan TV fullscreen + Mode Idle",
          ],
        }
      : {
          name: "QR Check-In",
          price: "Rp250.000",
          quota: "Maks. 300 Tamu",
          features: [
            "E-Ticket QR unik & download PNG",
            "Scanner kamera HP (semua browser)",
            "Buku tamu hadir real-time",
            "1-klik Export laporan ke Excel (.CSV)",
          ],
        };

    return (
      <div className="space-y-6">
        {createdResult ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1C4D3C]/25 bg-[#F2F6F4] p-5"
          >
            <div className="space-y-1">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1C4D3C]">
                Berhasil Dibuat
              </p>
              <p className="text-sm font-semibold text-[#092119]">
                Link dashboard untuk {createdResult.client_label} siap dibagikan.
              </p>
              <code className="inline-block rounded-lg border border-[#D4CBB9] bg-white px-3 py-1 font-mono text-xs text-[#092119]">
                {getFullClientGuestUrl(createdResult.token)}
              </code>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    `dash-${createdResult.id}`,
                    getFullClientGuestUrl(createdResult.token),
                    "Link Dashboard Tamu disalin."
                  )
                }
                className="rounded-xl bg-[#092119] px-4 py-2 text-xs font-semibold text-[#F7F3EC] transition hover:bg-[#1C4D3C]"
              >
                {copiedKey === `dash-${createdResult.id}`
                  ? "Tersalin"
                  : "Salin Link"}
              </button>
              <button
                type="button"
                onClick={() => setCreatedResult(null)}
                className="rounded-xl border border-[#D4CBB9] bg-white px-3.5 py-2 text-xs font-medium text-[#092119] hover:border-[#092119]"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : null}

        <form
          onSubmit={handleCreateDashboardOnly}
          className="grid grid-cols-1 gap-6 xl:grid-cols-12"
        >
          {/* Left Column — Form Inputs */}
          <div className="space-y-6 xl:col-span-8">
            {/* Step 01: Data Klien / Acara */}
            <section className="rounded-2xl border border-[#DFD8CC] bg-white p-6 shadow-2xs">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#092119] font-mono text-[11px] font-semibold text-[#D4B483]">
                  01
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#092119]">
                    Identitas Acara / Klien
                  </h2>
                  <p className="text-xs text-[#5B6B58]">
                    Nama pasangan, event korporat, atau klien Wedding Organizer.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Nama Acara / Pasangan / WO" required>
                  <Input
                    required
                    value={clientLabel}
                    onChange={(e) => setClientLabel(e.target.value)}
                    placeholder="Contoh: Adrian & Clarissa / Gathering PT Artha"
                    className="!bg-[#FAF8F4] !border-[#D4CBB9] focus:!border-[#092119] focus:!bg-white"
                  />
                </Field>
                <Field label="Nomor WhatsApp Klien (Opsional)">
                  <Input
                    value={clientWhatsapp}
                    onChange={(e) => setClientWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="!bg-[#FAF8F4] !border-[#D4CBB9] focus:!border-[#092119] focus:!bg-white"
                  />
                </Field>
              </div>
            </section>

            {/* Step 02: Pilih Paket Sistem Tamu */}
            <section className="rounded-2xl border border-[#DFD8CC] bg-white p-6 shadow-2xs">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#092119] font-mono text-[11px] font-semibold text-[#D4B483]">
                  02
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#092119]">
                    Pilih Paket Sistem Tamu
                  </h2>
                  <p className="text-xs text-[#5B6B58]">
                    Khusus dashboard manajemen tamu tanpa undangan digital.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {(
                  [
                    {
                      id: "qr-checkin" as const,
                      badge: "Starter Event",
                      title: "QR Check-In",
                      price: "Rp250rb",
                      quota: "Maks. 300 Tamu",
                      points: [
                        "E-Ticket QR unik per tamu",
                        "Scanner kamera HP (tanpa aplikasi)",
                        "Buku tamu hadir real-time",
                        "Export laporan Excel (.CSV)",
                      ],
                    },
                    {
                      id: "dashboard-pro" as const,
                      badge: "Rekomendasi WO",
                      title: "Dashboard Tamu Pro",
                      price: "Rp550rb",
                      quota: "Maks. 1.000 Tamu",
                      points: [
                        "Semua fitur QR Check-In",
                        "VIP, nomor meja & checklist suvenir",
                        "Import CSV/Excel & Multi-Operator WO",
                        "Layar Sapaan TV fullscreen + Mode Idle",
                      ],
                    },
                  ] as const
                ).map((opt) => {
                  const active = dashboardTier === opt.id;
                  const isProCard = opt.id === "dashboard-pro";
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDashboardTier(opt.id)}
                      className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-200 ${
                        active
                          ? isProCard
                            ? "border-[#092119] bg-[#092119] text-[#F7F3EC] shadow-md"
                            : "border-[#1C4D3C] bg-[#1C4D3C] text-white shadow-md"
                          : "border-[#D4CBB9] bg-[#FAF8F4] text-[#092119] hover:border-[#092119]/60 hover:bg-[#F3EDE2]"
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p
                              className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${
                                active ? "text-[#D4B483]" : "text-[#8E6932]"
                              }`}
                            >
                              {opt.badge}
                            </p>
                            <h3 className="mt-1 font-serif text-xl font-semibold">
                              {opt.title}
                            </h3>
                          </div>
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                              active
                                ? "border-[#D4B483] bg-[#D4B483] text-[#092119]"
                                : "border-[#B8AEA0] bg-white group-hover:border-[#092119]"
                            }`}
                          >
                            {active ? (
                              <Check className="h-3 w-3 stroke-[3]" />
                            ) : null}
                          </span>
                        </div>

                        <div
                          className={`flex items-baseline justify-between border-y py-2.5 ${
                            active ? "border-white/15" : "border-[#DFD8CC]"
                          }`}
                        >
                          <span className="font-serif text-2xl font-bold">
                            {opt.price}
                          </span>
                          <span
                            className={`font-mono text-[10px] uppercase tracking-wider ${
                              active ? "text-[#E7DCCC]/80" : "text-[#5B6B58]"
                            }`}
                          >
                            {opt.quota}
                          </span>
                        </div>

                        <ul className="space-y-2 text-xs">
                          {opt.points.map((pt) => (
                            <li key={pt} className="flex items-start gap-2">
                              <Check
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                  active ? "text-[#D4B483]" : "text-[#1C4D3C]"
                                }`}
                              />
                              <span
                                className={
                                  active ? "text-[#F7F3EC]/90" : "text-[#3F4A42]"
                                }
                              >
                                {pt}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 03: Masa Aktif Link */}
            <section className="rounded-2xl border border-[#DFD8CC] bg-white p-6 shadow-2xs">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#092119] font-mono text-[11px] font-semibold text-[#D4B483]">
                  03
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#092119]">
                    Masa Aktif Link
                  </h2>
                  <p className="text-xs text-[#5B6B58]">
                    Durasi link dashboard dan scanner dapat diakses klien.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { months: 3, label: "3 Bulan", note: "Event singkat" },
                  { months: 6, label: "6 Bulan", note: "Rekomendasi" },
                  { months: 12, label: "12 Bulan", note: "Jangka panjang" },
                ].map((opt) => {
                  const active = dashboardActiveMonths === opt.months;
                  return (
                    <button
                      key={opt.months}
                      type="button"
                      onClick={() => setDashboardActiveMonths(opt.months)}
                      className={`rounded-xl border px-4 py-3 text-left transition ${
                        active
                          ? "border-[#092119] bg-[#092119] text-[#F7F3EC]"
                          : "border-[#D4CBB9] bg-[#FAF8F4] text-[#092119] hover:border-[#092119]/60 hover:bg-[#F3EDE2]"
                      }`}
                    >
                      <p className="text-sm font-semibold">{opt.label}</p>
                      <p
                        className={`text-[11px] ${
                          active ? "text-[#D4B483]" : "text-[#5B6B58]"
                        }`}
                      >
                        {opt.note}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column — Live Dark Summary Card */}
          <aside className="xl:col-span-4">
            <div className="sticky top-6 space-y-5 rounded-2xl border border-[#A27A41]/35 bg-[#092119] p-6 text-[#F7F3EC] shadow-md">
              <div className="space-y-1 border-b border-white/15 pb-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D4B483]">
                  Ringkasan Link
                </p>
                <h3 className="font-serif text-2xl font-medium text-white">
                  {clientLabel.trim() || "Nama Acara / Klien"}
                </h3>
                <p className="text-xs text-[#E7DCCC]/75">
                  {clientWhatsapp.trim() || "Tanpa nomor WhatsApp"}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-[#E7DCCC]/70">Paket</span>
                  <span className="font-semibold text-white">
                    {activeTierMeta.name}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-[#E7DCCC]/70">Kuota Tamu</span>
                  <span className="font-medium text-white">
                    {activeTierMeta.quota}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span className="text-[#E7DCCC]/70">Masa Aktif</span>
                  <span className="font-medium text-white">
                    {dashboardActiveMonths} Bulan
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[#E7DCCC]/70">Estimasi Harga</span>
                  <span className="font-serif text-xl font-bold text-[#D4B483]">
                    {activeTierMeta.price}
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3.5 text-[11px]">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-widest text-[#D4B483]">
                  Link Otomatis yang Dibuat
                </p>
                <ul className="space-y-1.5 text-[#E7DCCC]/90">
                  <li className="flex items-center gap-2">
                    <Check className="h-3 w-3 shrink-0 text-[#D4B483]" />
                    <span>Dashboard Tamu &amp; QR</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3 w-3 shrink-0 text-[#D4B483]" />
                    <span>Scanner Operator Meja</span>
                  </li>
                  {isSelectedPro && (
                    <li className="flex items-center gap-2">
                      <Check className="h-3 w-3 shrink-0 text-[#D4B483]" />
                      <span>Layar Sapaan Fullscreen TV</span>
                    </li>
                  )}
                </ul>
              </div>

              <button
                type="submit"
                disabled={pending || !isFormReady}
                className="w-full rounded-xl bg-[#A27A41] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#b58a4d] disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/45"
              >
                {pending ? "Membuat Link..." : "Buat Link Dashboard"}
              </button>

              {!isFormReady && (
                <p className="text-center text-[11px] text-[#E7DCCC]/60">
                  Isi nama acara minimal 2 karakter untuk melanjutkan.
                </p>
              )}
            </div>
          </aside>
        </form>
      </div>
    );
  }

  // ==================== VIEW: CREATE LINK ====================
  if (view === "create") {
    return (
      <div className="space-y-8">
        {createdResult ? (
          <div
            role="status"
            className="space-y-3 rounded-[8px] border border-[var(--adm-success-border)] bg-[var(--adm-success-bg)] p-5"
          >
            <div>
              <p className="text-[14px] font-semibold text-[var(--adm-success)]">
                Link berhasil dibuat untuk {createdResult.client_label}
              </p>
              <p className="mt-1 break-all text-[13px] text-[var(--adm-text)]">
                {getFullClientFormUrl(createdResult.token)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  void copyText(
                    `created-${createdResult.id}`,
                    getFullClientFormUrl(createdResult.token),
                    "Link pengisian klien disalin."
                  )
                }
              >
                {copiedKey === `created-${createdResult.id}`
                  ? "Tersalin"
                  : "Salin link"}
              </Button>
              <a
                href={`https://wa.me/${normalizeWa(createdResult.whatsapp_number)}?text=${encodeURIComponent(
                  `Halo Kak ${createdResult.client_label}, terima kasih telah memesan di *Elve* (Desain: *${createdResult.product_name}*${createdResult.package_name ? ` · Paket *${createdResult.package_name}*` : ""}).\n\nSilakan lengkapi data acara & unggah foto melalui Portal Klien berikut:\n${getFullClientFormUrl(createdResult.token)}\n\nJika ada pertanyaan atau butuh bantuan, silakan hubungi kami kapan saja. Terima kasih.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[13px] font-medium text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
              >
                <span>Kirim WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCreatedResult(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleCreate} className="space-y-5">
          {/* 1. Data klien */}
          <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--adm-tint-emerald)] text-[12px] font-semibold text-[var(--adm-primary)]">
                1
              </span>
              <span>Data klien</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Nama pasangan atau klien" required>
                <Input
                  type="text"
                  required
                  value={clientLabel}
                  onChange={(e) => setClientLabel(e.target.value)}
                  placeholder="Contoh: Nadia & Raka"
                />
              </Field>
              <Field label="Nomor WhatsApp klien (opsional)">
                <Input
                  type="tel"
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(e.target.value)}
                  placeholder="081234567890"
                />
              </Field>
              <Field
                label="Kode kupon promo (opsional)"
                helper="Jika diisi, nomor WA klien wajib diisi dan otomatis ditandai sudah memakai kupon ini (1 klien = 1x pakai)."
              >
                <Input
                  type="text"
                  value={clientPromoCode}
                  onChange={(e) =>
                    setClientPromoCode(
                      e.target.value.toUpperCase().replace(/\s+/g, "")
                    )
                  }
                  placeholder="Contoh: NATARUWITHELVE"
                  className="font-mono uppercase tracking-wider"
                />
              </Field>
            </div>
          </section>

          {/* 2. Paket undangan & Sistem Tamu */}
          <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--adm-tint-emerald)] text-[12px] font-semibold text-[var(--adm-primary)]">
                2
              </span>
              <span>Paket undangan &amp; Sistem Buku Tamu</span>
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Pilih paket undangan">
                <Select
                  value={selectedPackageId}
                  onChange={(e) => handlePackageChange(e.target.value)}
                >
                  {PACKAGE_OPTIONS.map((pkg) => {
                    const cnt = tierCountMap[pkg.tier] ?? 0;
                    return (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.shortLabel}
                        {cnt > 0 ? ` (${cnt} tema)` : " (semua tema)"}
                      </option>
                    );
                  })}
                </Select>
              </Field>

              <Field label="Sistem Daftar Tamu & QR Check-In">
                <Select
                  value={selectedGuestTier}
                  onChange={(e) =>
                    setSelectedGuestTier(e.target.value as GuestSystemTier)
                  }
                >
                  {GUEST_SYSTEM_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <p className="text-[12px] text-[var(--adm-text-muted)]">
              {
                GUEST_SYSTEM_OPTIONS.find((o) => o.id === selectedGuestTier)
                  ?.desc
              }
            </p>
          </section>

          {/* 3. Pilih tema */}
          <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--adm-tint-emerald)] text-[12px] font-semibold text-[var(--adm-primary)]">
                    3
                  </span>
                  <span>Pilih tema undangan ({filteredTemplates.length})</span>
                </h2>
                {selectedTierCount === 0 ? (
                  <p className="mt-1 text-[12px] text-[var(--adm-warning)]">
                    Belum ada katalog bertier {selectedPkg.tier}. Menampilkan semua tema yang tersedia.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedTierCount > 0 ? (
                  <div className="inline-flex rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setShowAllTiers(false)}
                      className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                        !showAllTiers
                          ? "bg-[var(--adm-primary)] text-white"
                          : "text-[var(--adm-text-muted)] hover:text-[var(--adm-text)]"
                      }`}
                    >
                      {selectedPkg.tier}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAllTiers(true)}
                      className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                        showAllTiers
                          ? "bg-[var(--adm-primary)] text-white"
                          : "text-[var(--adm-text-muted)] hover:text-[var(--adm-text)]"
                      }`}
                    >
                      Semua ({products.length})
                    </button>
                  </div>
                ) : null}

                <div className="relative w-full sm:w-52">
                  <Search
                    className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--adm-text-muted)]"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Cari tema..."
                    aria-label="Cari tema undangan"
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <EmptyState
                title="Tema tidak ditemukan"
                description={`Tidak ada tema yang cocok dengan "${templateSearch}".`}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTemplateSearch("");
                      setShowAllTiers(true);
                    }}
                  >
                    Reset filter
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTemplates.map((p) => {
                  const isSelected = selectedProduct?.id === p.id;
                  const hasTemplate = hasTemplateInCode(p.slug, p.id);
                  const thumb =
                    p.media.find((m) => m.type === "image")?.url ??
                    "/images/catalog-ivory-clean.jpg";

                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedProductId(p.id)}
                      className={`group flex items-start gap-3.5 rounded-[12px] border p-3 text-left shadow-[var(--adm-shadow-sm)] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[var(--adm-primary)] ${
                        isSelected
                          ? "border-[var(--adm-primary)] bg-[#f4f8f6] ring-1 ring-[var(--adm-primary)]/40"
                          : "border-[var(--adm-border)] bg-[var(--adm-surface)] hover:border-[var(--adm-border-strong)]"
                      }`}
                    >
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)]">
                        <Image
                          src={thumb}
                          alt={p.nama}
                          fill
                          unoptimized
                          sizes="64px"
                          className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
                            {p.nama}
                          </p>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? "border-[var(--adm-primary)] bg-[var(--adm-primary)] text-white"
                                : "border-[var(--adm-border-strong)] bg-[var(--adm-surface)]"
                            }`}
                          >
                            {isSelected ? <Check className="h-3 w-3" /> : null}
                          </span>
                        </div>
                        <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                          Paket {getPackageTierLabel(p.gaya).replace("Elve ", "")}
                        </p>
                        <Badge tone={hasTemplate ? "success" : "warning"}>
                          {hasTemplate ? "Siap" : "Template hilang"}
                        </Badge>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedProduct && !selectedHasTemplate ? (
              <p className="rounded-[6px] border border-[var(--adm-warning-border)] bg-[var(--adm-warning-bg)] px-3.5 py-2.5 text-[13px] text-[var(--adm-warning)]">
                Template {selectedProduct.nama} belum tersedia di kode. Saat dibuka, halaman akan menampilkan pemberitahuan template tidak tersedia.
              </p>
            ) : null}
          </section>

          {/* 4. Ringkasan & Buat Link */}
          <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--adm-tint-gold)] text-[12px] font-semibold text-[#7a5a2b]">
                4
              </span>
              <span>Ringkasan</span>
            </h2>
            <div className="flex flex-col gap-4 rounded-[12px] bg-[var(--adm-input-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-[14px]">
                <p className="text-[var(--adm-text)]">
                  Pasangan:{" "}
                  <strong>{clientLabel.trim() || "Belum diisi"}</strong>
                </p>
                <p className="text-[var(--adm-text-muted)]">
                  Paket {selectedPkg.shortLabel} ({selectedPkg.meta})
                  {selectedProduct ? `, tema ${selectedProduct.nama}` : ""}
                  {selectedGuestTier !== "default"
                    ? ` · + ${
                        GUEST_SYSTEM_OPTIONS.find(
                          (o) => o.id === selectedGuestTier
                        )?.shortLabel
                      }`
                    : " · Daftar Tamu Standar"}
                </p>
                {disabledReason ? (
                  <p className="text-[12px] font-medium text-[var(--adm-warning)]">
                    {disabledReason}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                variant="primary"
                loading={pending}
                disabled={Boolean(disabledReason)}
              >
                {pending ? "Membuat..." : "Buat link klien"}
              </Button>
            </div>
          </section>
        </form>

        {onNavigateTracking ? (
          <div className="border-t border-[var(--adm-border)] pt-5">
            <p className="text-[13px] text-[var(--adm-text-muted)]">
              Daftar lengkap seluruh klien ({displayedSubmissions.length}) dikelola di{" "}
              <button
                type="button"
                onClick={() => onNavigateTracking()}
                className="font-medium text-[var(--adm-primary)] hover:underline"
              >
                Tracking Klien
              </button>
              .
            </p>
          </div>
        ) : null}
      </div>
    );
  }

  // ==================== VIEW: TRACKING KLIEN ====================
  return (
    <div className="space-y-5">
      {loadError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[8px] border border-[var(--adm-warning-border)] bg-[var(--adm-warning-bg)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 text-[13px] text-[var(--adm-warning)]">
            <p className="font-semibold">
              Daftar klien gagal dimuat dari database.
            </p>
            <p className="mt-0.5 break-words">
              Data tidak hilang, coba muat ulang. ({loadError})
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => router.refresh()}
          >
            Coba muat ulang
          </Button>
        </div>
      ) : null}

      {/* Single-row Tabs combining stats + filter */}
      <Tabs
        items={tabItems}
        value={trackingFilter}
        onChange={(next) => {
          setTrackingFilter(next);
          setCurrentPage(1);
        }}
        ariaLabel="Filter status klien"
      />

      {/* Search & Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--adm-text-muted)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={trackingSearch}
            onChange={(e) => {
              setTrackingSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari klien, slug, atau WhatsApp..."
            aria-label="Cari klien"
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            value={trackingSort}
            aria-label="Urutkan klien"
            onChange={(e) => {
              setTrackingSort(e.target.value as "priority" | "newest");
              setCurrentPage(1);
            }}
          >
            <option value="priority">Skala prioritas</option>
            <option value="newest">Terbaru dibuat</option>
          </Select>
        </div>
      </div>

      {/* Table */}
      {pagedItems.length === 0 ? (
        loadError ? null : (
          <EmptyState
            title="Tidak ada data klien"
            description="Coba ubah tab status atau kata kunci pencarian."
            action={
              trackingFilter !== "all" || trackingSearch ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTrackingFilter("all");
                    setTrackingSearch("");
                  }}
                >
                  Reset filter
                </Button>
              ) : undefined
            }
          />
        )
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>Klien</Th>
              <Th>Template</Th>
              <Th>Status</Th>
              <Th align="right">Foto</Th>
              <Th align="right">Revisi</Th>
              <Th>Sisa masa aktif</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {pagedItems.map((item) => {
              const lifecycleStatus = getClientLifecycleStatus(
                item,
                referenceTime
              );
              const remaining = formatRemainingDuration(
                item.expires_at,
                referenceTime
              );
              const openTarget = item.published_url || `/client/${item.token}`;

              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-[var(--adm-surface-subtle)]/60"
                >
                  <Td className="max-w-[240px]">
                    <p className="truncate font-medium text-[var(--adm-text)]">
                      {item.client_label}
                    </p>
                    <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                      {item.published_url
                        ? item.published_url
                        : `/client/${item.token}`}
                    </p>
                  </Td>
                  <Td className="max-w-[180px]">
                    <p className="truncate text-[13px] text-[var(--adm-text)]">
                      {item.product_name}
                    </p>
                    {item.package_name ? (
                      <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                        {item.package_name}
                      </p>
                    ) : null}
                    {item.guest_system_tier &&
                    item.guest_system_tier !== "default" ? (
                      <div className="pt-1">
                        <Badge
                          tone={
                            item.guest_system_tier === "dashboard-pro"
                              ? "gold"
                              : "success"
                          }
                        >
                          {item.guest_system_tier === "dashboard-pro"
                            ? "Dashboard Pro"
                            : "QR Check-In"}
                        </Badge>
                      </div>
                    ) : null}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONE[lifecycleStatus]}>
                      {STATUS_LABELS[lifecycleStatus]}
                    </Badge>
                  </Td>
                  <Td align="right" className="whitespace-nowrap tabular-nums">
                    {item.photos.length}/{item.max_photos ?? 20}
                  </Td>
                  <Td align="right" className="whitespace-nowrap tabular-nums">
                    {item.published_url || item.client_slug ? (
                      <Badge tone={item.is_unlocked ? "gold" : "neutral"}>
                        {item.is_unlocked ? "Dibuka" : "Terkunci"}
                      </Badge>
                    ) : (
                      <span className="text-[12px] text-[var(--adm-text-muted)]">
                        Bebas ({item.revisions_used ?? 0}x)
                      </span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-[13px] text-[var(--adm-text-muted)] tabular-nums">
                    {remaining}
                  </Td>
                  <Td align="right">
                    <div className="inline-flex flex-nowrap items-center justify-end gap-2">
                      <a
                        href={openTarget}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[13px] font-medium text-[var(--adm-text)] transition-colors hover:bg-[var(--adm-surface-subtle)]"
                      >
                        Buka
                      </a>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void copyText(
                            `row-${item.id}`,
                            item.published_url
                              ? getFullPublishedUrl(item)
                              : getFullClientFormUrl(item.token),
                            item.published_url
                              ? "URL undangan disalin."
                              : "Link pengisian klien disalin."
                          )
                        }
                      >
                        {copiedKey === `row-${item.id}`
                          ? "Tersalin"
                          : "Salin link"}
                      </Button>
                      <ActionMenu
                        disabled={pending}
                        items={[
                          {
                            label: "Detail & atur URL",
                            onClick: () => setDetailClientId(item.id),
                          },
                          {
                            label: item.is_unlocked
                              ? "Kunci edit klien"
                              : "Unlock edit klien",
                            onClick: () => handleToggleUnlock(item),
                          },
                          ...(item.published_url
                            ? [
                                {
                                  label: item.is_paused
                                    ? "Aktifkan URL"
                                    : "Jeda URL sementara",
                                  onClick: () => handleTogglePaused(item),
                                },
                              ]
                            : []),
                          {
                            label: "Hapus",
                            danger: true,
                            onClick: () => setDeleteTarget(item),
                          },
                        ]}
                      />
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      )}

      {/* Pagination */}
      {filteredTrackingItems.length > 0 ? (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 text-[13px] text-[var(--adm-text-muted)] sm:flex-row">
          <p className="tabular-nums">
            Menampilkan{" "}
            <strong className="text-[var(--adm-text)]">
              {(safePage - 1) * TRACKING_PAGE_SIZE + 1}–
              {Math.min(
                safePage * TRACKING_PAGE_SIZE,
                filteredTrackingItems.length
              )}
            </strong>{" "}
            dari{" "}
            <strong className="text-[var(--adm-text)]">
              {filteredTrackingItems.length}
            </strong>{" "}
            klien
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Sebelumnya
            </Button>
            <span className="px-2 tabular-nums">
              {safePage} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Berikutnya
            </Button>
          </div>
        </div>
      ) : null}

      {/* Detail Side Drawer */}
      <Drawer
        open={detailItem !== null}
        onClose={() => setDetailClientId(null)}
        title={detailItem?.client_label ?? "Detail klien"}
        subtitle={
          detailItem
            ? `${detailItem.product_name} — ${STATUS_LABELS[getClientLifecycleStatus(detailItem, referenceTime)]}`
            : undefined
        }
      >
        {detailItem
          ? (() => {
              const item = detailItem;
              const computedDefaultSlug =
                item.published_url ||
                item.client_slug ||
                slugifyDesignName(item.client_label);
              const currentSlugDraft =
                slugDrafts[item.id] ?? computedDefaultSlug;
              const savedComparable =
                item.published_url || item.client_slug || "";
              const canSaveUrl =
                currentSlugDraft.trim().length > 0 &&
                currentSlugDraft.trim() !== savedComparable;
              const waDigits = normalizeWa(item.whatsapp_number);
              const overQuota = isRevisionOverQuota(item);

              return (
                <div className="space-y-6">
                  {/* Status & quick actions */}
                  <div className="space-y-3 border-b border-[var(--adm-border)] pb-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          STATUS_TONE[
                            getClientLifecycleStatus(item, referenceTime)
                          ]
                        }
                      >
                        {
                          STATUS_LABELS[
                            getClientLifecycleStatus(item, referenceTime)
                          ]
                        }
                      </Badge>
                      {overQuota ? (
                        <Badge tone="danger">
                          Revisi {item.revisions_used ?? 0}/
                          {item.revisions_allowed ?? 1} (melebihi kuota)
                        </Badge>
                      ) : null}
                      {(item.open_count ?? 0) > 0 ? (
                        <Badge tone="neutral">
                          Dibuka {item.open_count} kali
                        </Badge>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={pending}
                        onClick={() => handleToggleUnlock(item)}
                      >
                        {item.is_unlocked
                          ? "Kunci edit klien"
                          : "Unlock edit klien"}
                      </Button>
                      {item.published_url ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={pending}
                          onClick={() => handleTogglePaused(item)}
                        >
                          {item.is_paused ? "Aktifkan URL" : "Jeda URL"}
                        </Button>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void copyText(
                            `drawer-form-${item.id}`,
                            getFullClientFormUrl(item.token),
                            "Link pengisian klien disalin."
                          )
                        }
                      >
                        Salin link form
                      </Button>
                    </div>
                  </div>

                  {/* Guest System & QR Check-In Connection */}
                  <div className="space-y-3 border-b border-[var(--adm-border)] pb-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[14px] font-semibold text-[var(--adm-text)]">
                        Sistem Buku Tamu &amp; QR Check-In
                      </h3>
                      <Badge
                        tone={
                          item.guest_system_tier === "dashboard-pro"
                            ? "gold"
                            : item.guest_system_tier === "qr-checkin"
                            ? "success"
                            : "neutral"
                        }
                      >
                        {item.guest_system_tier === "dashboard-pro"
                          ? "Dashboard Tamu Pro"
                          : item.guest_system_tier === "qr-checkin"
                          ? "QR Check-In"
                          : "Default Undangan"}
                      </Badge>
                    </div>

                    <Field label="Hubungkan / Ubah Paket Daftar Tamu">
                      <Select
                        value={item.guest_system_tier ?? "default"}
                        disabled={pending}
                        onChange={(e) =>
                          handleChangeGuestSystem(
                            item,
                            e.target.value as GuestSystemTier
                          )
                        }
                      >
                        {GUEST_SYSTEM_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={getFullClientGuestUrl(item.token)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[13px] font-medium text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                      >
                        <span>
                          Dashboard Tamu ({item.guests?.length ?? 0})
                        </span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>

                      {(item.guest_system_tier === "qr-checkin" ||
                        item.guest_system_tier === "dashboard-pro") && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void copyText(
                              `drawer-op-${item.id}`,
                              getFullOperatorScannerUrl(item),
                              "Link Scanner Operator WO disalin."
                            )
                          }
                        >
                          {copiedKey === `drawer-op-${item.id}`
                            ? "Tersalin"
                            : "Salin Link Scanner WO"}
                        </Button>
                      )}

                      {item.guest_system_tier === "dashboard-pro" && (
                        <a
                          href={getFullTvWelcomeUrl(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--adm-primary)] px-3 text-[13px] font-medium text-white hover:bg-[var(--adm-primary-hover)]"
                        >
                          <span>Layar Sapaan TV</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Published URL Builder */}
                  <div className="space-y-3 border-b border-[var(--adm-border)] pb-5">
                    <h3 className="text-[14px] font-semibold text-[var(--adm-text)]">
                      URL undangan jadi
                    </h3>
                    <Field label="Slug atau URL">
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          value={currentSlugDraft}
                          onChange={(e) =>
                            setSlugDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Contoh: nadia-raka"
                        />
                        <Button
                          variant="primary"
                          loading={pending}
                          disabled={!canSaveUrl}
                          onClick={() => handleSavePublishedUrl(item)}
                        >
                          Simpan
                        </Button>
                      </div>
                    </Field>

                    {item.published_url ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <a
                          href={item.published_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[13px] font-medium text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                        >
                          <span>Buka {item.published_url}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void copyText(
                              `drawer-final-${item.id}`,
                              getFullPublishedUrl(item),
                              "URL undangan jadi disalin."
                            )
                          }
                        >
                          Salin URL
                        </Button>
                        <a
                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                            `Halo Kak ${item.client_label}, kabar gembira! Undangan pernikahan digital *Elve* Anda (Desain: *${item.product_name}*) sudah aktif dan siap dibagikan.\n\nLink Undangan:\n${getFullPublishedUrl(item)}\n\nTerima kasih telah mempercayakan momen bahagia Anda bersama Elve.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center rounded-[6px] bg-[var(--adm-primary)] px-3 text-[13px] font-medium text-white hover:bg-[var(--adm-primary-hover)]"
                        >
                          Kirim ke WhatsApp
                        </a>
                      </div>
                    ) : null}
                  </div>

                  {/* Metadata */}
                  <div className="space-y-3 border-b border-[var(--adm-border)] pb-5 text-[13px]">
                    <h3 className="text-[14px] font-semibold text-[var(--adm-text)]">
                      Ringkasan data
                    </h3>
                    <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Masa aktif
                        </dt>
                        <dd className="font-medium text-[var(--adm-text)]">
                          {item.active_months ?? 4} bulan (
                          {formatRemainingDuration(
                            item.expires_at,
                            referenceTime
                          )}
                          )
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          WhatsApp klien
                        </dt>
                        <dd className="font-medium text-[var(--adm-text)]">
                          {item.whatsapp_number || "Belum diisi"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Mempelai pria
                        </dt>
                        <dd className="font-medium text-[var(--adm-text)]">
                          {item.groom_name || "Belum diisi"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Mempelai wanita
                        </dt>
                        <dd className="font-medium text-[var(--adm-text)]">
                          {item.bride_name || "Belum diisi"}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Acara akad
                        </dt>
                        <dd className="text-[var(--adm-text)]">
                          {item.akad_info || "Belum diisi"}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Acara resepsi
                        </dt>
                        <dd className="text-[var(--adm-text)]">
                          {item.resepsi_info || "Belum diisi"}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[12px] text-[var(--adm-text-muted)]">
                          Catatan musik
                        </dt>
                        <dd className="text-[var(--adm-text)]">
                          {item.music_note || "Belum diisi"}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Photos */}
                  <div className="space-y-3">
                    <h3 className="text-[14px] font-semibold text-[var(--adm-text)]">
                      Foto terupload ({item.photos.length}/
                      {item.max_photos ?? 20})
                    </h3>
                    {item.photos.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {item.photos.map((photo, idx) => (
                          <a
                            key={`${photo.url}-${idx}`}
                            href={photo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative aspect-square overflow-hidden rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)]"
                          >
                            <Image
                              src={photo.url}
                              alt={photo.caption || `Foto ${idx + 1}`}
                              fill
                              unoptimized
                              sizes="140px"
                              className="object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--adm-text-muted)]">
                        Belum ada foto diunggah.
                      </p>
                    )}
                  </div>

                  {/* Danger zone */}
                  <div className="border-t border-[var(--adm-border)] pt-5">
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={pending}
                      onClick={() => setDeleteTarget(item)}
                    >
                      Hapus klien
                    </Button>
                  </div>
                </div>
              );
            })()
          : null}
      </Drawer>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        loading={pending}
        title="Hapus data klien?"
        description={
          deleteTarget
            ? `Link dan seluruh data untuk "${deleteTarget.client_label}" akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, hapus"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
