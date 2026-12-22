"use client";

import "./admin.css";
import {
  ChevronDown,
  ExternalLink,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  logoutAdminAction,
  publishAllChangesAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import type { AdminSession } from "@/lib/auth/session";
import { isProductPromoActive } from "@/lib/catalog-logic";
import type {
  AdminLogItem,
  AnalyticsCounts,
  ClientSubmission,
  FaqItem,
  FeaturedProductEntry,
  PortfolioItem,
  Product,
  ReviewItem,
  SiteSettings,
} from "@/lib/types";
import { AdminOverviewView } from "./AdminOverviewView";
import { CatalogManagerPanel } from "./CatalogManagerPanel";
import { getClientLifecycleStatus } from "./client-lifecycle";
import { ClientLinksPanel } from "./ClientLinksPanel";
import { CommandPalette } from "./CommandPalette";
import { FaqManagerPanel, ReviewManagerPanel } from "./FaqReviewManager";
import { PortfolioManagerPanel } from "./PortfolioManagerPanel";
import { SettingsPanels } from "./SettingsPanels";
import { Button, ConfirmDialog, Drawer, PageHeader, Toast } from "./ui";

export type AdminTab =
  | "overview"
  | "clients"
  | "client-tracking"
  | "catalog"
  | "portfolios"
  | "reviews"
  | "hero"
  | "keunggulan"
  | "faq"
  | "cta"
  | "footer"
  | "brand";

interface AdminDashboardShellProps {
  session: AdminSession;
  settings: SiteSettings;
  products: Product[];
  featured: { items: FeaturedProductEntry[]; hasActivePromo: boolean };
  reviews: ReviewItem[];
  faqs: FaqItem[];
  logs: AdminLogItem[];
  analytics: AnalyticsCounts;
  clientSubmissions: ClientSubmission[];
  clientSubmissionsError?: string | null;
  portfolios?: PortfolioItem[];
  referenceTime?: string;
  storageMode: string;
}

interface NavGroup {
  id: string;
  label: string;
  items: { id: AdminTab; label: string; description: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "beranda",
    label: "Beranda",
    items: [
      {
        id: "overview",
        label: "Ringkasan",
        description: "Hal yang perlu ditindak, statistik singkat, dan aktivitas terbaru.",
      },
    ],
  },
  {
    id: "klien",
    label: "Klien",
    items: [
      {
        id: "clients",
        label: "Buat Link Klien",
        description: "Siapkan link pengisian data dan foto untuk pasangan baru.",
      },
      {
        id: "client-tracking",
        label: "Tracking Klien",
        description: "Pantau status pengisian, revisi, masa aktif, dan URL undangan.",
      },
    ],
  },
  {
    id: "katalog",
    label: "Katalog",
    items: [
      {
        id: "catalog",
        label: "Katalog & Promo",
        description: "Kelola daftar desain, harga, promo terjadwal, dan status tayang.",
      },
      {
        id: "portfolios",
        label: "Portofolio Web & GB",
        description: "Atur contoh website dan dashboard guestbook yang ditampilkan.",
      },
      {
        id: "reviews",
        label: "Review Klien",
        description: "Kelola testimoni pasangan yang tampil di beranda.",
      },
    ],
  },
  {
    id: "konten",
    label: "Konten Website",
    items: [
      {
        id: "hero",
        label: "Hero",
        description: "Atur media layar penuh, judul utama, dan tombol scroll.",
      },
      {
        id: "keunggulan",
        label: "Keunggulan",
        description: "Sesuaikan 4 poin keunggulan utama layanan Amerta.",
      },
      {
        id: "faq",
        label: "FAQ",
        description: "Tambah, ubah, dan urutkan pertanyaan yang sering diajukan.",
      },
      {
        id: "cta",
        label: "CTA & WhatsApp",
        description: "Atur nomor WhatsApp, teks tombol, dan template pesan otomatis.",
      },
      {
        id: "footer",
        label: "Footer & Kontak",
        description: "Ubah tagline, ajakan akhir, media sosial, dan jam layanan.",
      },
    ],
  },
  {
    id: "pengaturan",
    label: "Pengaturan",
    items: [
      {
        id: "brand",
        label: "Brand & Warna",
        description: "Atur nama brand, logo, favicon, dan warna aksen utama.",
      },
    ],
  },
];

const ALL_TABS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label }))
);

export function AdminDashboardShell({
  session,
  settings,
  products,
  featured,
  reviews,
  faqs,
  logs,
  analytics,
  clientSubmissions,
  clientSubmissionsError = null,
  portfolios = [],
  referenceTime,
}: AdminDashboardShellProps) {
  const [activeTab, setActiveTabState] = useState<AdminTab>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [publishState, setPublishState] = useState<
    "idle" | "saving" | "success" | "error"
  >("idle");
  const [publishing, startPublishTransition] = useTransition();
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingTab, setPendingTab] = useState<AdminTab | null>(null);
  const [focusClientId, setFocusClientId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as AdminTab | null;
    if (tabParam && ALL_TABS.some((t) => t.id === tabParam)) {
      window.setTimeout(() => setActiveTabState(tabParam), 0);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((curr) => !curr);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const commitTab = useCallback((tab: AdminTab) => {
    setActiveTabState(tab);
    setHasUnsavedChanges(false);
    setMobileDrawerOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  }, []);

  const requestTabChange = useCallback(
    (tab: AdminTab) => {
      if (tab === activeTab) {
        setMobileDrawerOpen(false);
        return;
      }
      if (hasUnsavedChanges) {
        setPendingTab(tab);
        return;
      }
      commitTab(tab);
    },
    [activeTab, hasUnsavedChanges, commitTab]
  );

  const handleNotify = useCallback((res: ActionResult) => {
    setNotice(res);
    window.setTimeout(() => {
      setNotice((curr) => (curr === res ? null : curr));
    }, 5000);
  }, []);

  const handlePublish = () => {
    setPublishState("saving");
    startPublishTransition(async () => {
      const res = await publishAllChangesAction();
      handleNotify(res);
      setPublishState(res.ok ? "success" : "error");
      window.setTimeout(() => setPublishState("idle"), 3000);
    });
  };

  const handleCopyClientLink = useCallback(
    async (token: string) => {
      const url = `${window.location.origin}/client/${token}`;
      await navigator.clipboard.writeText(url).catch(() => {});
      handleNotify({ ok: true, message: "Link pengisian klien disalin." });
    },
    [handleNotify]
  );

  const readyCount = useMemo(
    () =>
      clientSubmissions.filter(
        (c) => getClientLifecycleStatus(c, referenceTime) === "ready"
      ).length,
    [clientSubmissions, referenceTime]
  );

  const brandDisplay = settings.brand_name?.trim() || "Amerta";
  const publishedCount = products.filter((p) => p.status === "published").length;
  const activePromoCount = products.filter((p) =>
    isProductPromoActive(p, referenceTime)
  ).length;
  const activeTabMeta =
    ALL_TABS.find((t) => t.id === activeTab) ?? ALL_TABS[0];

  const publishLabel =
    publishState === "saving"
      ? "Memproses..."
      : publishState === "success"
        ? "Terpublish"
        : publishState === "error"
          ? "Gagal, coba lagi"
          : "Publish";

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderNavGroups = (onPick: (tab: AdminTab) => void) => (
    <div className="space-y-4">
      {NAV_GROUPS.map((group) => {
        const isCollapsed = Boolean(collapsedGroups[group.id]);
        return (
          <div key={group.id}>
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={!isCollapsed}
              className="flex w-full items-center justify-between px-3 py-1.5 text-[12px] font-medium text-[var(--adm-sidebar-muted)] transition-colors duration-150 hover:text-[var(--adm-text)] focus-visible:outline-2 focus-visible:outline-[var(--adm-primary)]"
            >
              <span>{group.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  isCollapsed ? "-rotate-90" : "rotate-0"
                }`}
                aria-hidden="true"
              />
            </button>

            {!isCollapsed ? (
              <nav className="mt-1 space-y-0.5" aria-label={group.label}>
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  const showBadge =
                    item.id === "client-tracking" && readyCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => onPick(item.id)}
                      className={`relative flex h-9 w-full items-center justify-between rounded-[10px] px-3 text-left text-[13.5px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--adm-primary)] ${
                        active
                          ? "border border-[#cfe0d7] bg-[var(--adm-tint-emerald)] font-semibold text-[#0d241c] shadow-[var(--adm-shadow-sm)]"
                          : "border border-transparent font-medium text-[var(--adm-sidebar-text)] hover:bg-[var(--adm-sidebar-hover)] hover:text-[var(--adm-text)]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {active ? (
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full bg-[var(--adm-primary)] ring-2 ring-[var(--adm-accent-gold)]/40"
                          />
                        ) : null}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showBadge ? (
                        <span
                          aria-label={`${readyCount} klien perlu diproses`}
                          className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[var(--adm-accent-gold)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white tabular-nums"
                        >
                          {readyCount}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="amerta-admin flex min-h-screen">
      {/* Desktop Light Airy Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-[var(--adm-border)] bg-[var(--adm-sidebar)] text-[var(--adm-text)] transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto ${
          sidebarCollapsed ? "lg:w-0 lg:overflow-hidden lg:border-r-0 lg:p-0" : "lg:w-[244px] lg:p-4"
        }`}
      >
        <div className={sidebarCollapsed ? "hidden" : "flex flex-1 flex-col justify-between"}>
          <div>
            <div className="flex items-center gap-2.5 px-3 pt-1 pb-5">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--adm-primary)] font-serif text-[16px] font-semibold text-white ring-2 ring-[var(--adm-accent-gold)]/30">
                {brandDisplay.charAt(0)}
              </span>
              <div className="min-w-0">
                <span className="block truncate font-serif text-[19px] font-semibold leading-none text-[var(--adm-text)]">
                  {brandDisplay}
                </span>
                <p className="mt-0.5 text-[11px] text-[var(--adm-sidebar-muted)]">
                  Panel Studio
                </p>
              </div>
            </div>

            <div className="mt-1">{renderNavGroups(requestTabChange)}</div>
          </div>

          <div className="mt-6 space-y-2 border-t border-[var(--adm-border)] pt-4">
            <p className="truncate px-3 text-[12px] text-[var(--adm-sidebar-muted)]">
              {session.email}
            </p>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="flex h-9 w-full items-center rounded-[10px] px-3 text-left text-[13px] font-medium text-[var(--adm-danger)] transition-colors duration-150 hover:bg-[var(--adm-danger-bg)] focus-visible:outline-2 focus-visible:outline-[var(--adm-primary)]"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={brandDisplay}
        subtitle="Panel Studio"
        side="left"
        widthClass="max-w-[290px]"
      >
        <div className="-mx-5 -my-5 flex h-full flex-col justify-between bg-[var(--adm-sidebar)] p-4 text-[var(--adm-text)]">
          <div className="overflow-y-auto">{renderNavGroups(requestTabChange)}</div>
          <div className="mt-6 space-y-2 border-t border-[var(--adm-border)] pt-4">
            <p className="truncate px-3 text-[12px] text-[var(--adm-sidebar-muted)]">
              {session.email}
            </p>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="flex h-9 w-full items-center rounded-[10px] px-3 text-left text-[13px] font-medium text-[var(--adm-danger)] hover:bg-[var(--adm-danger-bg)]"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </Drawer>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#dde5e0] bg-[var(--adm-surface)]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer toggle */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Desktop sidebar collapse toggle */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={
                sidebarCollapsed ? "Tampilkan sidebar" : "Ciutkan sidebar"
              }
              title={sidebarCollapsed ? "Tampilkan sidebar" : "Ciutkan sidebar"}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] transition-colors hover:bg-[var(--adm-surface-subtle)] hover:text-[var(--adm-text)] lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <span className="truncate text-[13px] font-medium text-[var(--adm-text-muted)] sm:hidden">
              {activeTabMeta.label}
            </span>
            <span className="hidden truncate text-[13px] text-[var(--adm-text-muted)] sm:inline">
              {activeTabMeta.group} /{" "}
              <span className="font-medium text-[var(--adm-text)]">
                {activeTabMeta.label}
              </span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Cari halaman atau klien (Ctrl+K)"
              title="Cari cepat (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--adm-border)] bg-[var(--adm-input-bg)] px-3 text-[13px] text-[var(--adm-text-muted)] transition-colors hover:border-[var(--adm-border-strong)] hover:bg-[var(--adm-surface)] hover:text-[var(--adm-text)] sm:min-w-[190px] sm:justify-between"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Cari cepat...</span>
              </span>
              <span className="hidden rounded-[5px] border border-[var(--adm-border)] bg-[var(--adm-surface)] px-1.5 py-0.5 text-[10px] leading-none md:inline">
                ⌘K
              </span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[13px] font-medium text-[var(--adm-text)] transition-colors hover:bg-[var(--adm-surface-subtle)]"
            >
              <span className="hidden sm:inline">Lihat Website</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <Button
              variant={publishState === "error" ? "danger" : "primary"}
              size="sm"
              loading={publishing}
              onClick={handlePublish}
            >
              {publishLabel}
            </Button>
          </div>
        </header>

        {/* Main Content Container (left-aligned, max 1200px) */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="w-full max-w-[1200px] space-y-6">
            <PageHeader
              title={activeTabMeta.label}
              description={activeTabMeta.description}
            />

            {activeTab === "overview" ? (
              <AdminOverviewView
                products={products}
                publishedCount={publishedCount}
                activePromoCount={activePromoCount}
                featured={featured}
                analytics={analytics}
                logs={logs}
                clientSubmissions={clientSubmissions}
                referenceTime={referenceTime}
                onGoCatalog={() => requestTabChange("catalog")}
                onGoTracking={(clientId) => {
                  if (clientId) setFocusClientId(clientId);
                  requestTabChange("client-tracking");
                }}
                onCopyClientLink={(token) => void handleCopyClientLink(token)}
              />
            ) : activeTab === "portfolios" ? (
              <PortfolioManagerPanel
                portfolios={portfolios}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            ) : activeTab === "catalog" ? (
              <CatalogManagerPanel
                products={products}
                settings={settings}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            ) : activeTab === "clients" ? (
              <ClientLinksPanel
                view="create"
                submissions={clientSubmissions}
                loadError={clientSubmissionsError}
                products={products}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                onNavigateTracking={() => requestTabChange("client-tracking")}
              />
            ) : activeTab === "client-tracking" ? (
              <ClientLinksPanel
                view="tracking"
                submissions={clientSubmissions}
                loadError={clientSubmissionsError}
                products={products}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                initialDetailId={focusClientId}
                onConsumeInitialDetailId={() => setFocusClientId(null)}
              />
            ) : activeTab === "faq" ? (
              <FaqManagerPanel
                faqs={faqs}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            ) : activeTab === "reviews" ? (
              <ReviewManagerPanel
                reviews={reviews}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            ) : (
              <SettingsPanels
                key={`${activeTab}-${settings.updated_at}`}
                settings={settings}
                section={activeTab}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            )}
          </div>
        </main>
      </div>

      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        pages={ALL_TABS.map((t) => ({ id: t.id, label: t.label, group: t.group }))}
        clients={clientSubmissions}
        referenceTime={referenceTime}
        onSelectPage={(id) => requestTabChange(id as AdminTab)}
        onSelectClient={(clientId) => {
          setFocusClientId(clientId);
          requestTabChange("client-tracking");
        }}
      />

      {/* Unsaved Changes Confirmation Dialog */}
      <ConfirmDialog
        open={pendingTab !== null}
        onClose={() => setPendingTab(null)}
        onConfirm={() => {
          const target = pendingTab;
          setPendingTab(null);
          if (target) commitTab(target);
        }}
        title="Perubahan belum disimpan"
        description="Jika Anda pindah halaman sekarang, perubahan yang belum disimpan akan hilang."
        confirmLabel="Tinggalkan halaman"
        cancelLabel="Tetap di sini"
      />

      {/* Toast Notification */}
      <Toast notice={notice} onClose={() => setNotice(null)} />
    </div>
  );
}
