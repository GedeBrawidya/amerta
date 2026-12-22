"use client";

import {
  Award,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Palette,
  RefreshCw,
  Tag,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  logoutAdminAction,
  publishAllChangesAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import type { AdminSession } from "@/lib/auth/session";
import { getEffectivePrice, isProductPromoActive } from "@/lib/catalog-logic";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import type {
  AdminLogItem,
  AnalyticsCounts,
  ClientSubmission,
  FaqItem,
  PortfolioItem,
  FeaturedProductEntry,
  Product,
  ReviewItem,
  SiteSettings,
} from "@/lib/types";
import { formatRupiah } from "@/lib/whatsapp";
import { CatalogManagerPanel } from "./CatalogManagerPanel";
import { ClientLinksPanel } from "./ClientLinksPanel";
import { PortfolioManagerPanel } from "./PortfolioManagerPanel";
import { FaqManagerPanel, ReviewManagerPanel } from "./FaqReviewManager";
import { SettingsPanels } from "./SettingsPanels";

type AdminTab =
  | "overview"
  | "catalog"
  | "clients"
  | "client-tracking"
  | "portfolios"
  | "brand"
  | "hero"
  | "cta"
  | "keunggulan"
  | "faq"
  | "reviews"
  | "footer";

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

const TABS: {
  id: AdminTab;
  label: string;
  group: "content" | "appearance";
  icon: typeof LayoutDashboard;
}[] = [
  { id: "overview", label: "Ringkasan", group: "content", icon: LayoutDashboard },
  { id: "catalog", label: "Katalog & Promo", group: "content", icon: Tag },
  { id: "clients", label: "Buat Link Klien", group: "content", icon: Link2 },
  { id: "client-tracking", label: "Tracking Klien", group: "content", icon: Users },
  { id: "portfolios", label: "Portofolio Web & GB", group: "content", icon: LayoutGrid },
  { id: "faq", label: "FAQ", group: "content", icon: HelpCircle },
  { id: "reviews", label: "Review Klien", group: "content", icon: MessageSquareQuote },
  { id: "brand", label: "Brand & Warna", group: "appearance", icon: Palette },
  { id: "hero", label: "Hero", group: "appearance", icon: ImageIcon },
  { id: "cta", label: "CTA & WhatsApp", group: "appearance", icon: Megaphone },
  { id: "keunggulan", label: "Keunggulan", group: "appearance", icon: Award },
  { id: "footer", label: "Footer & Kontak", group: "appearance", icon: LayoutGrid },
];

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
  storageMode,
}: AdminDashboardShellProps) {
  const [activeTab, setActiveTabState] = useState<AdminTab>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notice, setNotice] = useState<ActionResult | null>(null);
  const [publishing, startPublishTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as AdminTab | null;
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      window.setTimeout(() => setActiveTabState(tabParam), 0);
    }
  }, []);

  const setActiveTab = (tab: AdminTab) => {
    setActiveTabState(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  };

  const handleNotify = (res: ActionResult) => {
    setNotice(res);
    window.setTimeout(() => {
      setNotice((curr) => (curr === res ? null : curr));
    }, 5000);
  };

  const brandDisplay = settings.brand_name?.trim() || "Amerta";
  const publishedCount = products.filter((p) => p.status === "published").length;
  const activePromoCount = products.filter((p) =>
    isProductPromoActive(p, referenceTime)
  ).length;
  const contentTabs = TABS.filter((t) => t.group === "content");
  const appearanceTabs = TABS.filter((t) => t.group === "appearance");

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ice/20 bg-midnight px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Menu Admin"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-ice/25"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <span className="font-serif text-xl font-semibold">
            {brandDisplay} Admin
          </span>
        </div>

        <button
          type="button"
          disabled={publishing}
          onClick={() =>
            startPublishTransition(async () => {
              const res = await publishAllChangesAction();
              handleNotify(res);
            })
          }
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${publishing ? "animate-spin" : ""}`}
          />
          <span>Publish</span>
        </button>
      </header>

      {/* Mobile Nav Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 top-[65px] z-20 overflow-y-auto overscroll-contain bg-midnight p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white lg:hidden">
          <nav className="space-y-1.5">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-4 text-sm font-medium ${
                    active ? "bg-accent text-white" : "text-ice/80 hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-6 border-t border-ice/15 pt-4 space-y-2">
            <Link
              href="/"
              target="_blank"
              className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm text-ice"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Lihat Website Publik</span>
            </Link>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-4 text-sm text-red-300"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar ({session.email})</span>
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Desktop Sticky Sidebar (stays fixed while main content scrolls) */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:overflow-y-auto lg:border-r lg:border-ice/15 lg:bg-midnight lg:p-5 lg:text-white">
        <div>
          <div className="border-b border-ice/15 px-2 pt-1 pb-5">
            <span className="font-serif text-2xl font-semibold tracking-tight text-white">
              {brandDisplay}
            </span>
            <p className="mt-0.5 text-[11px] text-ice/65">
              Studio Admin Console
            </p>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <p className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ice/50">
                Konten Utama
              </p>
              <nav className="mt-2 space-y-1">
                {contentTabs.map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-accent text-white shadow-sm"
                          : "text-ice/80 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div>
              <p className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ice/50">
                Tampilan &amp; Pengaturan
              </p>
              <nav className="mt-2 space-y-1">
                {appearanceTabs.map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-accent text-white shadow-sm"
                          : "text-ice/80 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-ice/15 pt-4 text-xs">
          <div className="px-2 text-ice/70">
            <p className="font-semibold text-white truncate">{session.email}</p>
            <p className="mt-0.5">
              Storage: {storageMode} · Auth: {session.provider}
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            className="flex min-h-[40px] items-center justify-between rounded-xl border border-ice/20 px-3.5 text-ice hover:bg-white/5"
          >
            <span>Lihat Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <form action={logoutAdminAction}>
            <button
              type="submit"
              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-3.5 text-red-300 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        {/* Sticky Desktop Top Action Bar */}
        <div className="sticky top-0 z-20 hidden items-center justify-between border-b border-hairline bg-white/90 px-6 py-4 backdrop-blur-md lg:flex lg:px-8">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
              Panel Admin {brandDisplay}
            </p>
            <h1 className="font-serif text-2xl font-semibold text-midnight">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-hairline bg-white px-4 py-2 text-xs font-semibold text-midnight transition-colors hover:bg-paper"
            >
              <span>Buka Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              disabled={publishing}
              onClick={() =>
                startPublishTransition(async () => {
                  const res = await publishAllChangesAction();
                  handleNotify(res);
                })
              }
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-deep px-5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-midnight disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${publishing ? "animate-spin" : ""}`}
              />
              <span>Publish &amp; Revalidasi</span>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1480px] space-y-6">

        {/* Save/Error Notification Toast */}
        {notice ? (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xs ${
              notice.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs opacity-70 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        ) : null}

        {/* Tab Views */}
        {activeTab === "overview" ? (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                  Desain Published
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-midnight tabular-nums">
                  {publishedCount}{" "}
                  <span className="text-sm font-normal text-sage">
                    / {products.length}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                  Promo Aktif Saat Ini
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-deep tabular-nums">
                  {activePromoCount}
                </p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                  Klik CTA WhatsApp
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-midnight tabular-nums">
                  {analytics.wa_clicks}
                </p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5 shadow-xs">
                <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                  Klik See Detail / Demo
                </p>
                <p className="mt-2 font-serif text-3xl font-semibold text-midnight tabular-nums">
                  {analytics.detail_clicks}{" "}
                  <span className="text-sm font-normal text-sage">
                    / {analytics.demo_clicks}
                  </span>
                </p>
              </div>
            </div>

            {/* Active 4-card Featured Showcase rule status */}
            <div className="rounded-2xl border border-ice bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-midnight">
                    Susunan Otomatis 4 Kartu Katalog Pilihan
                  </h2>
                  <p className="text-xs text-midnight/70">
                    Mode aktif saat ini:{" "}
                    <strong>
                      {featured.hasActivePromo
                        ? "2 Best Seller · 2 Promo"
                        : "4 Best Seller (Tidak ada promo aktif)"}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("catalog")}
                  className="text-xs font-semibold text-accent hover:text-deep"
                >
                  Atur di Katalog &amp; Promo →
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {featured.items.map((entry) => {
                  const hasTpl = hasTemplateInCode(
                    entry.product.slug,
                    entry.product.id
                  );
                  return (
                    <div
                      key={entry.product.id}
                      className={`rounded-xl border p-3.5 ${
                        hasTpl
                          ? "border-ice bg-surface-soft"
                          : "border-amber-300 bg-amber-50/70"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            entry.badgeType === "promo"
                              ? "bg-accent text-white"
                              : "bg-midnight text-ice"
                          }`}
                        >
                          {entry.badgeType === "promo" ? "Promo" : "Best Seller"}
                        </span>
                        {!hasTpl ? (
                          <span className="inline-block rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-950">
                            Template Hilang
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 font-serif text-base font-semibold text-midnight">
                        {entry.product.nama}
                      </p>
                      <p className="text-xs font-semibold text-deep">
                        {formatRupiah(
                          getEffectivePrice(entry.product, referenceTime)
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Analytics & Recent Logs */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-ice bg-white p-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-accent" />
                  <h2 className="font-serif text-xl font-semibold text-midnight">
                    Desain Paling Sering Dilihat
                  </h2>
                </div>
                {analytics.top_products.length > 0 ? (
                  <ul className="mt-4 space-y-2.5 text-sm">
                    {analytics.top_products.map((tp) => (
                      <li
                        key={tp.product_id}
                        className="flex items-center justify-between rounded-xl bg-surface-soft px-4 py-2.5"
                      >
                        <span className="font-medium text-midnight">
                          {tp.product_name}
                        </span>
                        <span className="text-xs font-semibold text-deep">
                          {tp.count} interaksi
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-xs text-midnight/65">
                    Belum ada interaksi tercatat. Statistik akan bertambah otomatis saat pengunjung membuka detail, demo, atau menekan CTA WhatsApp.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-ice bg-white p-6">
                <h2 className="font-serif text-xl font-semibold text-midnight">
                  Riwayat Perubahan Terbaru
                </h2>
                <ul className="mt-4 space-y-2.5 text-xs">
                  {logs.slice(0, 6).map((log) => (
                    <li
                      key={log.id}
                      className="flex items-start justify-between gap-3 border-b border-ice/50 pb-2.5 last:border-0"
                    >
                      <div>
                        <span className="font-semibold text-deep">
                          [{log.action}]
                        </span>{" "}
                        <span className="text-midnight">{log.entity_label}</span>
                        <p className="mt-0.5 text-[11px] text-midnight/55">
                          oleh {log.actor_email}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] text-midnight/55">
                        {new Date(log.created_at).toLocaleDateString("id-ID")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : activeTab === "portfolios" ? (
          <PortfolioManagerPanel
            portfolios={portfolios}
            onNotify={handleNotify}
          />
        ) : activeTab === "catalog" ? (
          <CatalogManagerPanel
            products={products}
            settings={settings}
            referenceTime={referenceTime}
            onNotify={handleNotify}
          />
        ) : activeTab === "clients" ? (
          <ClientLinksPanel
            view="create"
            submissions={clientSubmissions}
            loadError={clientSubmissionsError}
            products={products}
            referenceTime={referenceTime}
            onNotify={handleNotify}
            onNavigateTracking={() => setActiveTab("client-tracking")}
          />
        ) : activeTab === "client-tracking" ? (
          <ClientLinksPanel
            view="tracking"
            submissions={clientSubmissions}
            loadError={clientSubmissionsError}
            products={products}
            referenceTime={referenceTime}
            onNotify={handleNotify}
          />
        ) : activeTab === "faq" ? (
          <FaqManagerPanel faqs={faqs} onNotify={handleNotify} />
        ) : activeTab === "reviews" ? (
          <ReviewManagerPanel reviews={reviews} onNotify={handleNotify} />
        ) : (
          <SettingsPanels
            key={`${activeTab}-${settings.updated_at}`}
            settings={settings}
            section={activeTab}
            onNotify={handleNotify}
          />
        )}
          </div>
        </div>
      </main>
    </div>
  );
}
