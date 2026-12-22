"use client";

import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  ImageIcon,
  Link2,
  Lock,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Unlock,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  createClientLinkAction,
  deleteClientLinkAction,
  saveClientPublishedUrlAction,
  toggleClientUnlockAction,
  toggleClientUrlPausedAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import {
  getPackageTierLabel,
  getStyleLabel,
  slugifyDesignName,
} from "@/lib/catalog-logic";
import type { ClientSubmission, Product } from "@/lib/types";

interface ClientLinksPanelProps {
  view?: "create" | "tracking";
  submissions: ClientSubmission[];
  loadError?: string | null;
  products: Product[];
  referenceTime?: string;
  onNotify: (res: ActionResult) => void;
  onNavigateTracking?: () => void;
}

type ClientLifecycleStatus = "ready" | "pending" | "paused" | "live" | "expired";
type TrackingFilter = "all" | ClientLifecycleStatus;

const PRIORITY_ORDER: Record<ClientLifecycleStatus, number> = {
  ready: 0,
  pending: 1,
  paused: 2,
  live: 3,
  expired: 4,
};

const STATUS_META: Record<
  ClientLifecycleStatus,
  { label: string; badgeClass: string }
> = {
  ready: {
    label: "Perlu Diproses",
    badgeClass: "bg-blue-100 text-blue-800 border border-blue-200",
  },
  pending: {
    label: "Belum Mengisi",
    badgeClass: "bg-amber-100 text-amber-800 border border-amber-200",
  },
  paused: {
    label: "Dijeda",
    badgeClass: "bg-rose-100 text-rose-800 border border-rose-200",
  },
  live: {
    label: "Live",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  },
  expired: {
    label: "Expired",
    badgeClass: "bg-stone-200 text-stone-700 border border-stone-300",
  },
};

const TRACKING_PAGE_SIZE = 10;

function getClientLifecycleStatus(
  item: ClientSubmission,
  referenceTime?: string
): ClientLifecycleStatus {
  const nowMs = referenceTime ? new Date(referenceTime).getTime() : NaN;
  if (item.expires_at && !Number.isNaN(nowMs)) {
    const expMs = new Date(item.expires_at).getTime();
    if (!Number.isNaN(expMs) && expMs <= nowMs) {
      return "expired";
    }
  }
  const hasPublished = Boolean(item.published_url || item.client_slug);
  if (hasPublished) {
    return item.is_paused ? "paused" : "live";
  }
  return item.status === "submitted" ? "ready" : "pending";
}

const PACKAGE_OPTIONS = [
  {
    id: "classic-text",
    tier: "Amerta Classic",
    shortLabel: "Classic — Teks Saja",
    meta: "4 Bln · 0 Foto · 1× Revisi",
  },
  {
    id: "classic-photo",
    tier: "Amerta Classic",
    shortLabel: "Classic — Dengan Foto",
    meta: "4 Bln · 9 Foto · 1× Revisi",
  },
  {
    id: "premium",
    tier: "Amerta Premium",
    shortLabel: "Premium — Lengkap",
    meta: "6 Bln · 20 Foto · 2× Revisi",
  },
  {
    id: "custom",
    tier: "Amerta Custom",
    shortLabel: "Custom — Eksklusif",
    meta: "12 Bln · 30 Foto · 5× Revisi",
  },
] as const;

function formatCountdown(
  expiresAt: string | null,
  referenceTime?: string
): string | null {
  if (!expiresAt) return null;
  const nowMs = referenceTime ? new Date(referenceTime).getTime() : NaN;
  if (Number.isNaN(nowMs)) return null;
  const diff = new Date(expiresAt).getTime() - nowMs;
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return "Kadaluarsa";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  return `Aktif: ${days}h ${hours}j tersisa`;
}

export function ClientLinksPanel({
  view = "create",
  submissions,
  loadError = null,
  products,
  referenceTime,
  onNotify,
  onNavigateTracking,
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

  const displayedSubmissions = useMemo(() => {
    const byId = new Map<string, ClientSubmission>();
    for (const item of submissions) {
      if (!deletedIds.includes(item.id)) {
        byId.set(item.id, item);
      }
    }
    for (const item of Object.values(localOverrides)) {
      if (!deletedIds.includes(item.id)) {
        byId.set(item.id, item);
      }
    }
    return [...byId.values()].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [submissions, localOverrides, deletedIds]);

  const trackingStats = useMemo(() => {
    const counts: Record<ClientLifecycleStatus, number> = {
      ready: 0,
      pending: 0,
      paused: 0,
      live: 0,
      expired: 0,
    };
    let totalOpens = 0;
    for (const item of displayedSubmissions) {
      const status = getClientLifecycleStatus(item, referenceTime);
      counts[status] += 1;
      totalOpens += item.open_count ?? 0;
    }
    return {
      total: displayedSubmissions.length,
      ...counts,
      totalOpens,
    };
  }, [displayedSubmissions, referenceTime]);

  const filteredTrackingItems = useMemo(() => {
    const q = trackingSearch.trim().toLowerCase();
    return displayedSubmissions
      .filter((item) => {
        const status = getClientLifecycleStatus(item, referenceTime);
        if (trackingFilter !== "all" && status !== trackingFilter) {
          return false;
        }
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
  const visibleItems =
    view === "create"
      ? displayedSubmissions.slice(0, 5)
      : filteredTrackingItems.slice(
          (safePage - 1) * TRACKING_PAGE_SIZE,
          safePage * TRACKING_PAGE_SIZE
        );

  const upsertLocalSubmission = (next: ClientSubmission) => {
    setDeletedIds((prev) => prev.filter((id) => id !== next.id));
    setLocalOverrides((prev) => ({
      ...prev,
      [next.id]: next,
    }));
  };

  const [clientLabel, setClientLabel] = useState("");
  const [clientWhatsapp, setClientWhatsapp] = useState("");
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

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [slugDrafts, setSlugDrafts] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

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
        if (!effectiveShowAll && getPackageTierLabel(p.gaya) !== selectedPkg.tier) {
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
        // Active code templates first, published before draft, then order
        const aReady = hasTemplateInCode(a.slug, a.id) ? 1 : 0;
        const bReady = hasTemplateInCode(b.slug, b.id) ? 1 : 0;
        if (aReady !== bReady) return bReady - aReady;
        if (a.status !== b.status) return a.status === "published" ? -1 : 1;
        return a.urutan - b.urutan;
      });
  }, [products, effectiveShowAll, selectedPkg.tier, templateSearch]);

  // Ensure the effective selection always belongs to the visible template list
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
      // Automatically expose all templates so admin is never stuck with an empty picker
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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      onNotify({
        ok: false,
        message: "Pilih template yang tersedia terlebih dahulu.",
      });
      return;
    }

    startTransition(async () => {
      const res = await createClientLinkAction({
        client_label: clientLabel,
        product_id: selectedProduct.id,
        product_name: selectedProduct.nama,
        package_id: selectedPackageId,
        package_name: selectedPkg.shortLabel,
        whatsapp_number: clientWhatsapp,
      });
      onNotify(res);
      if (res.ok) {
        if (res.submission) {
          upsertLocalSubmission(res.submission);
        }
        setClientLabel("");
        setClientWhatsapp("");
      }
    });
  };

  const handleCopyLink = async (id: string, token: string) => {
    const url = `${window.location.origin}/client/${token}`;
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deleteClientLinkAction(id);
      setConfirmDeleteId(null);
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
      if (res.ok && res.submission) {
        upsertLocalSubmission(res.submission);
      }
      onNotify(res);
    });
  };

  const getFullPublishedUrl = (item: ClientSubmission) => {
    if (!item.published_url) return "";
    if (item.published_url.startsWith("http")) return item.published_url;
    if (typeof window !== "undefined") {
      return `${window.location.origin}${item.published_url}`;
    }
    return item.published_url;
  };

  return (
    <div className="space-y-6">
      {/* Create Client Link Card (only on "create" tab) */}
      {view === "create" ? (
      <form
        onSubmit={handleCreate}
        className="space-y-5 rounded-2xl border border-hairline bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-accent" />
              <h2 className="font-serif text-xl font-semibold text-midnight">
                Buat Link Pengisian Data &amp; Foto Klien
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Pilih paket, lalu klik tema undangan yang dipesan klien. Link unik akan langsung siap dibagikan.
            </p>
          </div>
        </div>

        {/* Step 1: Client Name, WhatsApp & Package */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              1. Nama Pasangan / Klien
            </label>
            <input
              type="text"
              required
              value={clientLabel}
              onChange={(e) => setClientLabel(e.target.value)}
              placeholder="Contoh: Nadia & Raka"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              2. No. WhatsApp Klien
            </label>
            <input
              type="tel"
              value={clientWhatsapp}
              onChange={(e) => setClientWhatsapp(e.target.value)}
              placeholder="081234567890 (opsional)"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              3. Paket Undangan
            </label>
            <select
              value={selectedPackageId}
              onChange={(e) => handlePackageChange(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
            >
              {PACKAGE_OPTIONS.map((pkg) => {
                const cnt = tierCountMap[pkg.tier] ?? 0;
                return (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.shortLabel} ({pkg.meta})
                    {cnt > 0 ? ` — ${cnt} tema` : " — pakai tema bebas"}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Step 2: Visual Theme Picker */}
        <div className="space-y-3 rounded-2xl border border-hairline bg-paper/60 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-deep">
                3. Pilih Tema Undangan ({filteredTemplates.length})
              </p>
              {selectedTierCount === 0 ? (
                <p className="mt-0.5 text-[11px] text-amber-800">
                  Belum ada katalog khusus bertier {selectedPkg.tier}. Menampilkan semua tema yang tersedia agar tetap bisa dipilih.
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedTierCount > 0 ? (
                <div className="inline-flex rounded-full border border-hairline bg-white p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setShowAllTiers(false)}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      !showAllTiers
                        ? "bg-deep text-white"
                        : "text-ink-muted hover:text-midnight"
                    }`}
                  >
                    {selectedPkg.tier}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllTiers(true)}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      showAllTiers
                        ? "bg-deep text-white"
                        : "text-ink-muted hover:text-midnight"
                    }`}
                  >
                    Semua ({products.length})
                  </button>
                </div>
              ) : null}

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sage" />
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Cari nama / gaya..."
                  className="min-h-[36px] w-full rounded-full border border-hairline bg-white pl-8 pr-3 text-xs focus:border-accent focus:outline-none sm:w-48"
                />
              </div>
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-sage/45 bg-white p-6 text-center text-xs text-ink-muted">
              Tidak ada tema yang cocok dengan pencarian &ldquo;{templateSearch}&rdquo;.
              <button
                type="button"
                onClick={() => {
                  setTemplateSearch("");
                  setShowAllTiers(true);
                }}
                className="ml-2 font-semibold text-accent underline"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTemplates.map((p) => {
                const isSelected = selectedProduct?.id === p.id;
                const hasTemplate = hasTemplateInCode(p.slug, p.id);
                const thumb =
                  p.media.find((m) => m.type === "image")?.url ??
                  "/images/catalog-ivory-clean.jpg";
                const tier = getPackageTierLabel(p.gaya);

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProductId(p.id)}
                    aria-pressed={isSelected}
                    className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? "border-deep bg-white ring-2 ring-deep/20 shadow-xs"
                        : !hasTemplate
                          ? "border-amber-300 bg-amber-50/50 hover:border-amber-400"
                          : "border-hairline bg-white hover:border-accent/60"
                    }`}
                  >
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-hairline bg-paper-alt">
                      <Image
                        src={thumb}
                        alt={p.nama}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-serif text-base font-semibold text-midnight">
                          {p.nama}
                        </p>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-deep bg-deep text-white"
                              : "border-hairline bg-paper"
                          }`}
                        >
                          {isSelected ? <Check className="h-3 w-3" /> : null}
                        </span>
                      </div>

                      <p className="mt-0.5 truncate font-mono text-[10px] text-ink-muted">
                        {p.slug}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-paper-alt px-2 py-0.5 text-[10px] font-semibold text-deep">
                          {tier.replace("Amerta ", "")}
                        </span>
                        {p.status !== "published" ? (
                          <span className="rounded-full bg-ice px-2 py-0.5 text-[10px] font-semibold text-midnight">
                            Draft
                          </span>
                        ) : null}
                        {hasTemplate ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Siap
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Hilang
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {selectedProduct && !selectedHasTemplate ? (
            <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>
                Template <strong>{selectedProduct.nama}</strong> ({selectedProduct.slug})
                belum tersedia di kode. Saat dibuka, halaman akan menampilkan
                pesan &ldquo;Template Tidak Tersedia&rdquo; dengan tombol ke
                katalog.
              </span>
            </p>
          ) : null}
        </div>

        {/* Summary & Submit */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">
            {selectedProduct ? (
              <>
                Dipilih:{" "}
                <strong className="text-midnight">{selectedProduct.nama}</strong>{" "}
                · Paket{" "}
                <strong className="text-deep">{selectedPkg.shortLabel}</strong>{" "}
                ({selectedPkg.meta})
              </>
            ) : (
              "Pilih tema undangan di atas untuk membuat link."
            )}
          </p>

          <button
            type="submit"
            disabled={pending || !selectedProduct || !clientLabel.trim()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-deep px-6 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-midnight disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>{pending ? "Membuat..." : "Buat Link Klien"}</span>
          </button>
        </div>
      </form>
      ) : (
        /* Tracking Analytics & Filters */
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-2xl border border-hairline bg-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Total Klien
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-midnight">
                {trackingStats.total}
              </p>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-800">
                Perlu Diproses
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-blue-900">
                {trackingStats.ready}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                Belum Mengisi
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-amber-900">
                {trackingStats.pending}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
                Live
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-emerald-900">
                {trackingStats.live}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-stone-100/80 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-700">
                Expired / Dijeda
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-stone-800">
                {trackingStats.expired + trackingStats.paused}
              </p>
            </div>
            <div className="rounded-2xl border border-hairline bg-white p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-deep">
                Total Dibuka
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-deep">
                {trackingStats.totalOpens}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `Semua (${trackingStats.total})` },
                  { id: "ready", label: `Perlu Diproses (${trackingStats.ready})` },
                  { id: "pending", label: `Belum Mengisi (${trackingStats.pending})` },
                  { id: "live", label: `Live (${trackingStats.live})` },
                  { id: "paused", label: `Dijeda (${trackingStats.paused})` },
                  { id: "expired", label: `Expired (${trackingStats.expired})` },
                ] as { id: TrackingFilter; label: string }[]
              ).map((chip) => {
                const active = trackingFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => {
                      setTrackingFilter(chip.id);
                      setCurrentPage(1);
                    }}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? "bg-deep text-white"
                        : "border border-hairline bg-paper text-ink-muted hover:text-midnight"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sage" />
                <input
                  type="text"
                  value={trackingSearch}
                  onChange={(e) => {
                    setTrackingSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari klien / slug / WA..."
                  className="min-h-[38px] w-full rounded-full border border-hairline bg-paper-alt/60 pl-8 pr-3 text-xs focus:border-accent focus:bg-white focus:outline-none sm:w-52"
                />
              </div>
              <select
                value={trackingSort}
                onChange={(e) => {
                  setTrackingSort(e.target.value as "priority" | "newest");
                  setCurrentPage(1);
                }}
                aria-label="Urutkan daftar klien"
                className="min-h-[38px] rounded-full border border-hairline bg-paper-alt/60 px-3 text-xs font-medium text-midnight focus:border-accent focus:bg-white focus:outline-none"
              >
                <option value="priority">Skala Prioritas</option>
                <option value="newest">Terbaru Dibuat</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Existing Client Links List */}
      <div className="space-y-3">
        {view === "create" ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold text-midnight">
              Link Terbaru Dibuat ({Math.min(displayedSubmissions.length, 5)} dari {displayedSubmissions.length})
            </h3>
            {onNavigateTracking ? (
              <button
                type="button"
                onClick={onNavigateTracking}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-deep/25 bg-white px-3.5 text-xs font-semibold text-deep hover:bg-paper"
              >
                <span>Buka Tracking Klien →</span>
              </button>
            ) : null}
          </div>
        ) : null}
        {loadError ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  Daftar link klien gagal dimuat dari database.
                </p>
                <p className="mt-0.5 text-amber-900/80">
                  Data tidak hilang — coba muat ulang. ({loadError})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-amber-400 bg-white px-4 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        ) : null}

        {visibleItems.length === 0 ? (
          loadError ? null : (
            <div className="rounded-2xl border border-dashed border-sage/45 bg-white p-10 text-center text-sm text-ink-muted">
              {view === "create"
                ? "Belum ada link klien. Buat link di atas untuk dibagikan ke klien."
                : "Tidak ada data klien yang cocok dengan filter ini."}
            </div>
          )
        ) : (
          visibleItems.map((item) => {
            const expanded = expandedId === item.id;
            const isSubmitted = item.status === "submitted";
            const lifecycleStatus = getClientLifecycleStatus(
              item,
              referenceTime
            );
            const lifecycleMeta = STATUS_META[lifecycleStatus];
            const matchedProduct = products.find((p) => p.id === item.product_id);
            const itemHasTemplate = hasTemplateInCode(
              matchedProduct?.slug,
              item.product_id
            );
            const computedDefaultSlug =
              item.published_url ||
              item.client_slug ||
              slugifyDesignName(item.client_label);
            const currentSlugDraft = slugDrafts[item.id] ?? computedDefaultSlug;
            const savedComparable = item.published_url || item.client_slug || "";
            const canSavePublishedUrl =
              currentSlugDraft.trim().length > 0 &&
              currentSlugDraft.trim() !== savedComparable;
            const countdown = formatCountdown(item.expires_at, referenceTime);

            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                  itemHasTemplate ? "border-hairline" : "border-amber-300 bg-amber-50/20"
                }`}
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-semibold text-midnight">
                        {item.client_label}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${lifecycleMeta.badgeClass}`}
                      >
                        {lifecycleMeta.label}
                      </span>
                      {(item.open_count ?? 0) > 0 ? (
                        <span className="rounded-full bg-paper-alt px-2.5 py-0.5 text-[11px] font-medium text-deep">
                          {item.open_count}x dibuka
                        </span>
                      ) : null}
                      <span className="rounded-full bg-paper-alt px-2.5 py-0.5 text-[11px] font-medium text-deep">
                        Template: {item.product_name}
                      </span>
                      {item.is_paused ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                          <PauseCircle className="h-3 w-3" />
                          URL Dijeda
                        </span>
                      ) : null}
                      {!itemHasTemplate ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          <AlertTriangle className="h-3 w-3" />
                          Template Hilang
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 break-words font-mono text-xs text-ink-muted">
                      /client/{item.token}
                      {item.package_name ? ` · ${item.package_name}` : ""} ·{" "}
                      {item.photos.length}/{item.max_photos ?? 20} foto · Revisi{" "}
                      {item.revisions_used ?? 0}/{item.revisions_allowed ?? 1}x · Aktif{" "}
                      {item.active_months ?? 4} bln
                      {item.published_url ? (
                        <span className="ml-2 font-semibold text-emerald-700">
                          · Jadi: {item.published_url}
                          {countdown ? ` (${countdown})` : ""}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await toggleClientUnlockAction(
                            item.id,
                            !item.is_unlocked
                          );
                          if (res.ok && res.submission) {
                            upsertLocalSubmission(res.submission);
                          }
                          onNotify(res);
                        });
                      }}
                      title={
                        item.is_unlocked
                          ? "Kunci kembali fitur ubah data"
                          : "Unlock fitur ubah data untuk klien"
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                        item.is_unlocked
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      }`}
                    >
                      {item.is_unlocked ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          Unlocked
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Unlock Edit
                        </>
                      )}
                    </button>
                    {item.published_url ? (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await toggleClientUrlPausedAction(
                              item.id,
                              !item.is_paused
                            );
                            if (res.ok && res.submission) {
                              upsertLocalSubmission(res.submission);
                            }
                            onNotify(res);
                          });
                        }}
                        title={
                          item.is_paused
                            ? "Aktifkan kembali URL undangan"
                            : "Jeda sementara URL undangan (misal untuk preview/revisi)"
                        }
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                          item.is_paused
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {item.is_paused ? (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" />
                            <span>Aktifkan URL</span>
                          </>
                        ) : (
                          <>
                            <PauseCircle className="h-3.5 w-3.5" />
                            <span>Jeda URL</span>
                          </>
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => handleCopyLink(item.id, item.token)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-hairline bg-white px-3.5 text-xs font-semibold text-midnight hover:bg-paper"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`/client/${item.token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-hairline bg-white px-3.5 text-xs font-semibold text-deep hover:bg-paper"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Buka</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : item.id)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-paper-alt px-3.5 text-xs font-semibold text-midnight hover:bg-ice/60"
                    >
                      <span>Detail</span>
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDelete(item.id)}
                          className="inline-flex min-h-[38px] items-center rounded-full bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="inline-flex min-h-[38px] items-center rounded-full border border-hairline bg-white px-3 text-xs font-semibold text-midnight"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Hapus ${item.client_label}`}
                        className="inline-flex min-h-[38px] items-center rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {expanded ? (
                  <div className="mt-5 border-t border-hairline/70 pt-5 text-sm">
                    {!isSubmitted ? (
                      <p className="text-xs text-ink-muted">
                        Klien belum mengisi form. Bagikan link `/client/{item.token}` kepada klien.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-7">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl bg-paper p-3">
                              <p className="text-[11px] font-semibold uppercase text-sage">
                                Mempelai Pria
                              </p>
                              <p className="mt-0.5 font-medium text-midnight">
                                {item.groom_name || "-"}
                              </p>
                              {item.groom_parents ? (
                                <p className="mt-1 text-xs text-ink-muted">
                                  Ortu: {item.groom_parents}
                                </p>
                              ) : null}
                            </div>
                            <div className="rounded-xl bg-paper p-3">
                              <p className="text-[11px] font-semibold uppercase text-sage">
                                Mempelai Wanita
                              </p>
                              <p className="mt-0.5 font-medium text-midnight">
                                {item.bride_name || "-"}
                              </p>
                              {item.bride_parents ? (
                                <p className="mt-1 text-xs text-ink-muted">
                                  Ortu: {item.bride_parents}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="space-y-2 rounded-xl bg-paper p-3 text-xs">
                            <p>
                              <strong>Akad:</strong> {item.akad_info || "-"}
                            </p>
                            <p>
                              <strong>Resepsi:</strong> {item.resepsi_info || "-"}
                            </p>
                            <p>
                              <strong>Google Maps:</strong>{" "}
                              {item.maps_url ? (
                                <a
                                  href={item.maps_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all text-accent underline"
                                >
                                  {item.maps_url}
                                </a>
                              ) : (
                                "-"
                              )}
                            </p>
                            <p>
                              <strong>Musik:</strong> {item.music_note || "-"}
                            </p>
                            <p>
                              <strong>WA Pengantin (Konfirmasi Gift):</strong>{" "}
                              {item.whatsapp_number || "-"}
                            </p>
                          </div>

                          <div className="space-y-2 rounded-xl bg-paper p-3 text-xs">
                            <p>
                              <strong>Kata Pembuka / Quote:</strong>{" "}
                              {item.opening_quote || "-"}
                            </p>
                            <p>
                              <strong>Love Story:</strong> {item.love_story || "-"}
                            </p>
                            <p>
                              <strong>Catatan Tambahan:</strong>{" "}
                              {item.extra_notes || "-"}
                            </p>
                          </div>
                        </div>

                        <div className="lg:col-span-5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-ink-muted">
                            <ImageIcon className="h-3.5 w-3.5" />
                            <span>Foto Terupload ({item.photos.length})</span>
                          </div>
                          {item.photos.length > 0 ? (
                            <div className="mt-3 grid grid-cols-3 gap-2">
                              {item.photos.map((photo, idx) => (
                                <a
                                  key={`${photo.url}-${idx}`}
                                  href={photo.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="relative aspect-square overflow-hidden rounded-lg border border-hairline bg-paper-alt"
                                >
                                  <Image
                                    src={photo.url}
                                    alt={
                                      photo.caption ||
                                      `Foto ${item.client_label} ${idx + 1}`
                                    }
                                    fill
                                    sizes="120px"
                                    className="object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-sage">
                              Belum ada foto diunggah.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Developer Final URL Builder (/nama-client) */}
                    <div className="mt-5 rounded-2xl border border-ice bg-paper-alt/80 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-deep">
                        URL Undangan Jadi (`/nama-client`)
                      </p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Setelah data klien selesai diinput ke web, isi slug atau URL jadi di bawah ini agar link undangan aktif dan bisa dikirim ke klien.
                      </p>

                      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={currentSlugDraft}
                          onChange={(e) =>
                            setSlugDrafts((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Contoh: nadia-raka atau https://..."
                          className="min-h-[42px] flex-1 rounded-xl border border-hairline bg-white px-3.5 font-mono text-xs focus:border-accent focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={pending || !canSavePublishedUrl}
                          onClick={() => handleSavePublishedUrl(item)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-deep px-4 text-xs font-semibold text-white hover:bg-midnight disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Simpan URL Jadi</span>
                        </button>
                      </div>

                      {item.published_url ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <a
                            href={item.published_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Buka {item.published_url}</span>
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              const full = getFullPublishedUrl(item);
                              await navigator.clipboard
                                .writeText(full)
                                .catch(() => {});
                              setCopiedId(`final-${item.id}`);
                              window.setTimeout(() => {
                                setCopiedId((c) =>
                                  c === `final-${item.id}` ? null : c
                                );
                              }, 2000);
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-hairline bg-white px-3.5 text-xs font-semibold text-midnight hover:bg-paper"
                          >
                            {copiedId === `final-${item.id}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span>URL Jadi Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy URL Jadi</span>
                              </>
                            )}
                          </button>
                          <a
                            href={`https://wa.me/${(() => {
                              const raw = (item.whatsapp_number || "").replace(/[^\d]/g, "");
                              return raw.startsWith("0") ? `62${raw.slice(1)}` : raw;
                            })()}?text=${encodeURIComponent(
                              `Halo ${item.client_label}, undangan digital Amerta kalian sudah jadi! Silakan cek di link berikut: ${getFullPublishedUrl(item)}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-accent px-3.5 text-xs font-semibold text-white hover:bg-deep"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Kirim ke Klien (WA)</span>
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}

        {view === "tracking" && filteredTrackingItems.length > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 text-xs text-ink-muted sm:flex-row">
            <p>
              Menampilkan{" "}
              <strong className="text-midnight">
                {(safePage - 1) * TRACKING_PAGE_SIZE + 1}–
                {Math.min(
                  safePage * TRACKING_PAGE_SIZE,
                  filteredTrackingItems.length
                )}
              </strong>{" "}
              dari{" "}
              <strong className="text-midnight">
                {filteredTrackingItems.length}
              </strong>{" "}
              klien
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="min-h-[34px] rounded-full border border-hairline bg-white px-3.5 font-semibold text-midnight hover:bg-paper disabled:cursor-not-allowed disabled:opacity-45"
              >
                Sebelumnya
              </button>
              <span className="px-2 font-mono text-[11px] text-deep">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="min-h-[34px] rounded-full border border-hairline bg-white px-3.5 font-semibold text-midnight hover:bg-paper disabled:cursor-not-allowed disabled:opacity-45"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
