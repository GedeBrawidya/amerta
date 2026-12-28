"use client";

import "./admin.css";
import {
  Award,
  ChevronDown,
  Contact,
  ExternalLink,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareQuote,
  MonitorSmartphone,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Search,
  Sparkles,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  logoutAdminAction,
  publishAllChangesAction,
  type ActionResult,
} from "@/app/gerbang-elve/panel/actions";
import type { AdminSession } from "@/lib/auth/session";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { isProductPromoActive } from "@/lib/catalog-logic";
import type {
  AdminLogItem,
  AnalyticsCounts,
  ClientSubmission,
  DemoMusicTrack,
  FaqItem,
  FeaturedProductEntry,
  PortfolioItem,
  Product,
  ProductStyleItem,
  PromoCoupon,
  ReviewItem,
  SiteSettings,
} from "@/lib/types";
import { AdminOverviewView } from "./AdminOverviewView";
import { CatalogManagerPanel } from "./CatalogManagerPanel";
import { getClientLifecycleStatus } from "./client-lifecycle";
import { ClientLinksPanel } from "./ClientLinksPanel";
import { CommandPalette } from "./CommandPalette";
import { DemoMusicManagerPanel } from "./DemoMusicManagerPanel";
import { FaqManagerPanel, ReviewManagerPanel } from "./FaqReviewManager";
import { PortfolioManagerPanel } from "./PortfolioManagerPanel";
import { PromoCouponManagerPanel } from "./PromoCouponManagerPanel";
import { SettingsPanels } from "./SettingsPanels";
import { Button, ConfirmDialog, Drawer, PageHeader, Toast } from "./ui";

export type AdminTab =
  | "overview"
  | "clients"
  | "clients-dashboard"
  | "client-tracking"
  | "catalog"
  | "promos"
  | "demo-music"
  | "portfolios"
  | "reviews"
  | "hero"
  | "keunggulan"
  | "faq"
  | "cta"
  | "footer";

interface AdminDashboardShellProps {
  session: AdminSession;
  settings: SiteSettings;
  products: Product[];
  catalogStyles?: ProductStyleItem[];
  demoMusicTracks?: DemoMusicTrack[];
  promoCoupons?: PromoCoupon[];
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
        id: "clients-dashboard",
        label: "Buat Link Dashboard",
        description: "Buat link khusus QR Check-In atau Dashboard Tamu Pro tanpa undangan digital.",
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
        id: "promos",
        label: "Kupon Promo",
        description: "Kelola 1 kupon promo aktif (diskon/potongan, target style/paket, dan masa berlaku).",
      },
      {
        id: "demo-music",
        label: "Lagu Demo",
        description: "Upload dan atur backsound demo katalog per style undangan.",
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
        description: "Sesuaikan 4 poin keunggulan utama layanan Elve.",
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
];

const TAB_ICONS: Record<AdminTab, LucideIcon> = {
  overview: LayoutDashboard,
  clients: Link2,
  "clients-dashboard": QrCode,
  "client-tracking": Users,
  catalog: LayoutGrid,
  promos: TicketPercent,
  "demo-music": Music,
  portfolios: MonitorSmartphone,
  reviews: MessageSquareQuote,
  hero: Sparkles,
  keunggulan: Award,
  faq: HelpCircle,
  cta: MessageCircle,
  footer: Contact,
};

const ALL_TABS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, group: g.label }))
);

export function AdminDashboardShell({
  session,
  settings,
  products,
  catalogStyles,
  demoMusicTracks = [],
  promoCoupons = [],
  featured,
  reviews,
  faqs,
  logs,
  analytics,
  clientSubmissions,
  clientSubmissionsError = null,
  portfolios = [],
  referenceTime,
  storageMode,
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
  const [recentCreatedClients, setRecentCreatedClients] = useState<
    ClientSubmission[]
  >([]);

  const mergedClientSubmissions = useMemo(() => {
    const byId = new Map<string, ClientSubmission>();
    for (const item of clientSubmissions) {
      byId.set(item.id, item);
    }
    for (const item of recentCreatedClients) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return [...byId.values()].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [clientSubmissions, recentCreatedClients]);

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
      mergedClientSubmissions.filter(
        (c) => getClientLifecycleStatus(c, referenceTime) === "ready"
      ).length,
    [mergedClientSubmissions, referenceTime]
  );

  const brandDisplay = BRAND_NAME;
  const publishedCount = products.filter((p) => p.status === "published").length;
  const activePromoCount = products.filter((p) =>
    isProductPromoActive(p, referenceTime)
  ).length;
  const activeTabMeta =
    ALL_TABS.find((t) => t.id === activeTab) ?? ALL_TABS[0];
  const ActiveTabIcon = TAB_ICONS[activeTab];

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
              className="flex w-full items-center justify-between px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--adm-sidebar-muted)] transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-[var(--adm-accent-gold)]"
            >
              <span>{group.label}</span>
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-150 ${
                  isCollapsed ? "-rotate-90" : "rotate-0"
                }`}
                aria-hidden="true"
              />
            </button>

            {!isCollapsed ? (
              <nav className="mt-1 space-y-0.5" aria-label={group.label}>
                {group.items.map((item) => {
                  const active = activeTab === item.id;
                  const Icon = TAB_ICONS[item.id];
                  const showBadge =
                    item.id === "client-tracking" && readyCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => onPick(item.id)}
                      className={`relative flex h-9 w-full items-center justify-between rounded-[10px] px-3 text-left text-[13px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--adm-accent-gold)] ${
                        active
                          ? "border border-white/25 bg-[var(--adm-sidebar-active)] font-semibold text-white shadow-sm"
                          : "border border-transparent font-normal text-[var(--adm-sidebar-text)] hover:bg-[var(--adm-sidebar-hover)] hover:text-white"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? "text-white" : "text-white/60"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {showBadge ? (
                        <span
                          aria-label={`${readyCount} klien perlu diproses`}
                          className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#A27A41] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[#E7DCCC] tabular-nums"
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
      {/* Desktop Floating Wide Emerald Amerta Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col justify-between bg-[var(--adm-sidebar)] text-white transition-all duration-200 lg:sticky lg:top-3 lg:my-3 lg:ml-3 lg:flex lg:h-[calc(100vh-1.5rem)] lg:overflow-y-auto lg:rounded-[16px] lg:border lg:border-[#1c4d3c]/40 lg:shadow-[var(--adm-shadow-md)] ${
          sidebarCollapsed
            ? "lg:m-0 lg:w-0 lg:overflow-hidden lg:border-0 lg:p-0 lg:shadow-none"
            : "lg:w-[272px] lg:p-5"
        }`}
      >
        <div className={sidebarCollapsed ? "hidden" : "flex flex-1 flex-col justify-between"}>
          <div>
            <div className="flex items-center gap-2.5 border-b border-[#e7dccc]/15 px-3 pt-1 pb-4">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#1c4d3c] ring-1 ring-[var(--adm-accent-gold)]/60">
                <Image
                  src={BRAND_LOGOS.darkSquare}
                  alt={brandDisplay}
                  fill
                  sizes="32px"
                  className="object-cover"
                />
              </span>
              <div className="min-w-0">
                <span className="block truncate font-serif text-[19px] font-semibold leading-none text-white">
                  {brandDisplay}
                </span>
                <p className="mt-0.5 text-[11px] text-[var(--adm-sidebar-muted)]">
                  Panel Studio
                </p>
              </div>
            </div>

            <div className="mt-4">{renderNavGroups(requestTabChange)}</div>
          </div>

          <div className="mt-6 space-y-2 border-t border-white/10 pt-3.5">
            <Link
              href="/"
              target="_blank"
              className="flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-[13px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Globe className="h-4 w-4 shrink-0 text-white/65" aria-hidden="true" />
              <span>Halaman Publik</span>
            </Link>

            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-white/10 bg-white/5 px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#A27A41] text-[11px] font-bold uppercase text-[#E7DCCC]">
                  {(session.email || "A").charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold text-white">
                    Admin Utama
                  </p>
                  <p className="truncate text-[10.5px] text-white/55">
                    {session.email}
                  </p>
                </div>
              </div>
              <form action={logoutAdminAction}>
                <button
                  type="submit"
                  title="Keluar"
                  aria-label="Keluar"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/65 transition hover:bg-white/10 hover:text-[#fca5a5]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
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
        <div className="-mx-5 -my-5 flex h-full flex-col justify-between bg-[var(--adm-sidebar)] p-4 text-white">
          <div className="overflow-y-auto">{renderNavGroups(requestTabChange)}</div>
          <div className="mt-6 space-y-2 border-t border-[#e7dccc]/15 pt-4">
            <p className="truncate px-3 text-[12px] text-[#e7dccc]/70">
              {session.email}
            </p>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="flex h-9 w-full items-center rounded-[10px] px-3 text-left text-[13px] font-medium text-[#fca5a5] hover:bg-white/5"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </Drawer>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Main Content Container (left-aligned, max 1200px) */}
        <main className="min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-5 lg:px-7 lg:py-4">
          <div className="w-full max-w-[1200px] space-y-5">
            {/* Unified Dark Emerald Hero Header on every admin tab */}
            <header className="rounded-[18px] bg-[#092119] px-5 py-5 text-[#E7DCCC] shadow-[var(--adm-shadow-md)] sm:px-7 sm:py-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    aria-label="Buka menu navigasi"
                    className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 text-[#E7DCCC] transition hover:bg-[#E7DCCC]/20 lg:hidden"
                  >
                    <Menu className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarCollapsed((c) => !c)}
                    aria-label={
                      sidebarCollapsed ? "Tampilkan sidebar" : "Ciutkan sidebar"
                    }
                    title={
                      sidebarCollapsed ? "Tampilkan sidebar" : "Ciutkan sidebar"
                    }
                    className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 text-[#E7DCCC]/80 transition hover:bg-[#E7DCCC]/20 hover:text-white lg:inline-flex"
                  >
                    {sidebarCollapsed ? (
                      <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#E7DCCC]">
                        <ActiveTabIcon className="h-3 w-3" aria-hidden="true" />
                        <span>{activeTabMeta.group}</span>
                      </span>
                      <span className="inline-flex items-center rounded-full bg-[#A27A41] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#092119]">
                        {brandDisplay} Admin
                      </span>
                    </div>
                    <h1 className="text-[22px] font-bold tracking-[-0.025em] text-white sm:text-[26px]">
                      {activeTab === "overview"
                        ? "Ringkasan Operasional"
                        : activeTabMeta.label}
                    </h1>
                    <p className="max-w-xl text-[12.5px] leading-relaxed text-[#E7DCCC]/75 sm:text-[13px]">
                      {activeTabMeta.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 lg:pl-0">
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    aria-label="Cari halaman atau klien (Ctrl+K)"
                    title="Cari cepat (Ctrl+K)"
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 px-3.5 text-[12.5px] font-medium text-[#E7DCCC] transition hover:bg-[#E7DCCC]/20"
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Cari</span>
                    <span className="hidden rounded-full border border-[#E7DCCC]/25 px-1.5 py-0.5 text-[10px] leading-none text-[#E7DCCC]/80 md:inline">
                      ⌘K
                    </span>
                  </button>

                  <Link
                    href="/"
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 px-3.5 text-[12.5px] font-medium text-[#E7DCCC] transition hover:bg-[#E7DCCC]/20"
                  >
                    <span>Lihat Website</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handlePublish}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold transition disabled:opacity-60 ${
                      publishState === "error"
                        ? "bg-[#b42318] text-white hover:opacity-90"
                        : "bg-[#E7DCCC] text-[#092119] hover:bg-white"
                    }`}
                  >
                    <span>{publishLabel}</span>
                  </button>
                </div>
              </div>
            </header>

            {(settings.whatsapp_number === "6281234567890" ||
              !settings.whatsapp_number?.trim() ||
              storageMode === "local-json") && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-xs text-amber-950">
                <div className="space-y-0.5">
                  <p className="font-semibold">
                    Checklist Sebelum Launch Publik:
                  </p>
                  <ul className="list-inside list-disc text-[12px] text-amber-900">
                    {(settings.whatsapp_number === "6281234567890" ||
                      !settings.whatsapp_number?.trim()) && (
                      <li>
                        Nomor WhatsApp admin masih menggunakan nomor contoh (
                        <code>6281234567890</code>). Ganti ke nomor bisnis resmi
                        Anda agar tombol pemesanan mengarah ke WhatsApp yang
                        benar.
                      </li>
                    )}
                    {storageMode === "local-json" && (
                      <li>
                        Database masih berjalan pada mode berkas lokal (
                        <code>local-json</code>). Hubungkan{" "}
                        <code>DATABASE_URL</code> PostgreSQL/Supabase untuk
                        penggunaan produksi massal.
                      </li>
                    )}
                  </ul>
                </div>
                {(settings.whatsapp_number === "6281234567890" ||
                  !settings.whatsapp_number?.trim()) && (
                  <button
                    type="button"
                    onClick={() => requestTabChange("cta")}
                    className="shrink-0 rounded-full bg-amber-900 px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-amber-950"
                  >
                    Atur Nomor WhatsApp
                  </button>
                )}
              </div>
            )}

            {activeTab === "overview" ? (
              <AdminOverviewView
                brandName={brandDisplay}
                products={products}
                publishedCount={publishedCount}
                activePromoCount={activePromoCount}
                featured={featured}
                analytics={analytics}
                logs={logs}
                clientSubmissions={clientSubmissions}
                referenceTime={referenceTime}
                onGoCatalog={() => requestTabChange("catalog")}
                onGoCreateClient={() => requestTabChange("clients")}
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
                catalogStyles={catalogStyles}
                settings={settings}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                onDirtyChange={setHasUnsavedChanges}
              />
            ) : activeTab === "promos" ? (
              <PromoCouponManagerPanel
                coupons={promoCoupons}
                catalogStyles={catalogStyles}
                referenceTime={referenceTime}
                onResult={(res) => handleNotify(res)}
              />
            ) : activeTab === "demo-music" ? (
              <DemoMusicManagerPanel
                tracks={demoMusicTracks}
                catalogStyles={catalogStyles}
                onNotify={handleNotify}
              />
            ) : activeTab === "clients" ? (
              <ClientLinksPanel
                view="create"
                submissions={mergedClientSubmissions}
                loadError={clientSubmissionsError}
                products={products}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                onNavigateTracking={(created) => {
                  if (created) {
                    setRecentCreatedClients((prev) => [
                      created,
                      ...prev.filter((c) => c.id !== created.id),
                    ]);
                  }
                  requestTabChange("client-tracking");
                }}
              />
            ) : activeTab === "clients-dashboard" ? (
              <ClientLinksPanel
                view="create-dashboard"
                submissions={mergedClientSubmissions}
                loadError={clientSubmissionsError}
                products={products}
                referenceTime={referenceTime}
                onNotify={handleNotify}
                onNavigateTracking={(created) => {
                  if (created) {
                    setRecentCreatedClients((prev) => [
                      created,
                      ...prev.filter((c) => c.id !== created.id),
                    ]);
                  }
                  requestTabChange("client-tracking");
                }}
              />
            ) : activeTab === "client-tracking" ? (
              <ClientLinksPanel
                view="tracking"
                submissions={mergedClientSubmissions}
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
