"use client";

import {
  ArrowRight,
  Clock,
  LayoutGrid,
  Link2,
  MessageCircle,
  Sparkles,
  Tag,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import Image from "next/image";
import { useMemo } from "react";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import { getEffectivePrice } from "@/lib/catalog-logic";
import type {
  AdminLogItem,
  AnalyticsCounts,
  ClientSubmission,
  FeaturedProductEntry,
  Product,
} from "@/lib/types";
import { formatRupiah } from "@/lib/whatsapp";
import {
  formatRemainingDuration,
  getClientLifecycleStatus,
  isExpiringSoon,
  isRevisionOverQuota,
} from "./client-lifecycle";
import { Badge, Button, EmptyState } from "./ui";

interface AdminOverviewViewProps {
  brandName?: string;
  products: Product[];
  publishedCount: number;
  activePromoCount: number;
  featured: { items: FeaturedProductEntry[]; hasActivePromo: boolean };
  analytics: AnalyticsCounts;
  logs: AdminLogItem[];
  clientSubmissions: ClientSubmission[];
  referenceTime?: string;
  onGoCatalog: () => void;
  onGoCreateClient?: () => void;
  onGoTracking: (focusClientId?: string) => void;
  onCopyClientLink: (token: string) => void;
}

interface ActionItem {
  id: string;
  client: ClientSubmission;
  label: string;
  tone: "warning" | "danger" | "gold";
  reason: string;
  primaryAction: "open" | "copy";
}

function humanizeLog(log: AdminLogItem): string {
  const actor = log.actor_email.split("@")[0] || log.actor_email;
  const actionMap: Record<string, string> = {
    CREATE: "Menambahkan",
    UPDATE: "Memperbarui",
    DELETE: "Menghapus",
    PUBLISH: "Mempublikasikan",
    SEED: "Menyiapkan data awal",
  };
  const verb = actionMap[log.action.toUpperCase()] ?? log.action;
  if (log.action.toUpperCase() === "SEED") {
    return `${log.entity_label} oleh ${actor}`;
  }
  return `${verb} ${log.entity_label} oleh ${actor}`;
}

function formatLogTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function groupLogs(logs: AdminLogItem[]): {
  key: string;
  text: string;
  time: string;
  count: number;
}[] {
  const result: { key: string; text: string; time: string; count: number }[] =
    [];
  for (const log of logs) {
    const text = humanizeLog(log);
    const prev = result[result.length - 1];
    if (prev && prev.text === text) {
      prev.count += 1;
    } else {
      result.push({
        key: log.id,
        text,
        time: formatLogTime(log.created_at),
        count: 1,
      });
    }
  }
  return result.slice(0, 5);
}

/** Build a smooth cubic SVG path through points */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function AdminOverviewView({
  brandName = "Elve",
  products,
  publishedCount,
  activePromoCount,
  featured,
  analytics,
  logs,
  clientSubmissions,
  referenceTime,
  onGoCatalog,
  onGoCreateClient,
  onGoTracking,
  onCopyClientLink,
}: AdminOverviewViewProps) {
  const actionItems = useMemo<ActionItem[]>(() => {
    const items: ActionItem[] = [];
    for (const c of clientSubmissions) {
      const status = getClientLifecycleStatus(c, referenceTime);
      if (isRevisionOverQuota(c)) {
        items.push({
          id: `${c.id}-rev`,
          client: c,
          label: `Revisi ${c.revisions_used ?? 0}/${c.revisions_allowed ?? 1}`,
          tone: "danger",
          reason: "Revisi melebihi kuota paket",
          primaryAction: "open",
        });
      } else if (status === "ready") {
        items.push({
          id: `${c.id}-ready`,
          client: c,
          label: "Perlu diproses",
          tone: "gold",
          reason: "Data klien sudah masuk, URL undangan belum dibuat",
          primaryAction: "open",
        });
      } else if (isExpiringSoon(c, referenceTime, 14)) {
        items.push({
          id: `${c.id}-exp`,
          client: c,
          label: "Hampir expired",
          tone: "warning",
          reason: `Sisa masa aktif ${formatRemainingDuration(c.expires_at, referenceTime)}`,
          primaryAction: "open",
        });
      } else if (status === "pending") {
        items.push({
          id: `${c.id}-pending`,
          client: c,
          label: "Belum mengisi",
          tone: "warning",
          reason: "Menunggu klien melengkapi data & foto",
          primaryAction: "copy",
        });
      }
    }
    const order = { danger: 0, gold: 1, warning: 2 };
    return items.sort((a, b) => order[a.tone] - order[b.tone]);
  }, [clientSubmissions, referenceTime]);

  const groupedLogs = useMemo(() => groupLogs(logs), [logs]);

  const slots = useMemo(() => {
    const list: (FeaturedProductEntry | null)[] = featured.items.slice(0, 4);
    while (list.length < 4) list.push(null);
    return list;
  }, [featured.items]);

  // Daily website visits (last 7 days) for the main area curve chart
  const chartData = useMemo(() => {
    if (analytics.daily_visits && analytics.daily_visits.length > 0) {
      return analytics.daily_visits.map((dv) => ({
        label: dv.label,
        value: dv.count,
      }));
    }
    return [{ label: "Hari ini", value: analytics.website_visits ?? 0 }];
  }, [analytics.daily_visits, analytics.website_visits]);

  const total7DaysVisits = useMemo(
    () => chartData.reduce((acc, item) => acc + item.value, 0),
    [chartData]
  );

  const avgDailyVisits =
    chartData.length > 0 ? Math.round(total7DaysVisits / chartData.length) : 0;

  const monthlyTopProducts = useMemo(() => {
    if (
      analytics.monthly_top_products &&
      analytics.monthly_top_products.length > 0
    ) {
      return analytics.monthly_top_products;
    }
    return analytics.top_products;
  }, [analytics.monthly_top_products, analytics.top_products]);

  const isMonthlyScoped = Boolean(
    analytics.monthly_top_products && analytics.monthly_top_products.length > 0
  );

  const maxMonthlyCount = Math.max(
    1,
    ...monthlyTopProducts.map((tp) => tp.count)
  );

  const currentMonthLabel = useMemo(() => {
    const dt = referenceTime ? new Date(referenceTime) : new Date();
    if (Number.isNaN(dt.getTime())) return "Bulan Ini";
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      month: "long",
      year: "numeric",
    }).format(dt);
  }, [referenceTime]);

  const chartLayout = useMemo(() => {
    const width = 680;
    const height = 210;
    const padX = 48;
    const padTop = 44;
    const padBottom = 38;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const maxVal = Math.max(1, ...chartData.map((d) => d.value));

    const pts = chartData.map((d, i) => {
      const x =
        chartData.length === 1
          ? width / 2
          : padX + (innerW / (chartData.length - 1)) * i;
      const y = padTop + innerH - (d.value / maxVal) * (innerH * 0.78);
      return { ...d, x, y };
    });

    const linePath = buildSmoothPath(pts);
    const baselineY = height - padBottom;
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x} ${baselineY} L ${pts[0].x} ${baselineY} Z`
        : "";

    return { width, height, pts, linePath, areaPath, baselineY };
  }, [chartData]);

  return (
    <div className="space-y-5">
      {/* 1. Top Dark Emerald Hero Banner */}
      <section className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-[#1C4D3C] via-[#12382B] to-[#092119] px-6 py-6 text-[#E7DCCC] shadow-[var(--adm-shadow-md)] sm:px-8 sm:py-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#A27A41]/25 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 px-3 py-1 text-[11px] font-medium text-[#E7DCCC]">
                <LayoutGrid className="h-3 w-3" aria-hidden="true" />
                <span>Dasbor Operasional</span>
              </span>
              <span className="inline-flex items-center rounded-full bg-[#A27A41] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#092119]">
                {brandName} Admin
              </span>
            </div>
            <h2 className="text-[24px] font-bold tracking-[-0.025em] text-white sm:text-[28px]">
              Ringkasan Operasional
            </h2>
            <p className="text-[13px] leading-relaxed text-[#E7DCCC]/80">
              Pantau performa katalog undangan, promo aktif, link klien, serta
              aktivitas pengunjung website secara real-time.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoCatalog}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E7DCCC]/30 bg-[#E7DCCC]/10 px-4 text-[13px] font-medium text-[#E7DCCC] transition hover:bg-[#E7DCCC]/20"
            >
              <span>Kelola Katalog</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => (onGoCreateClient ? onGoCreateClient() : onGoTracking())}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E7DCCC] px-4 text-[13px] font-semibold text-[#092119] shadow-sm transition hover:bg-white"
            >
              <span>Buat Link Klien</span>
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. 4-Column Metric KPI Strip */}
      <section
        aria-label="Statistik utama"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* Desain Tayang */}
        <div className="amerta-admin-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] font-medium text-[#768772]">
                  Desain Tayang
                </span>
                <span className="rounded-full bg-[#1C4D3C]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1C4D3C]">
                  Publik
                </span>
              </div>
              <p className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#092119] tabular-nums">
                {publishedCount}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1C4D3C]/10 text-[#1C4D3C]">
              <LayoutGrid className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-[12px] text-[#768772]">
            Dari {products.length} total desain di katalog
          </p>
        </div>

        {/* Promo Aktif */}
        <div className="amerta-admin-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] font-medium text-[#768772]">
                  Promo Aktif
                </span>
                <span className="rounded-full bg-[#A27A41]/15 px-2 py-0.5 text-[10px] font-semibold text-[#A27A41]">
                  {activePromoCount > 0 ? "Berjalan" : "Kosong"}
                </span>
              </div>
              <p className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#092119] tabular-nums">
                {activePromoCount}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A27A41]/15 text-[#A27A41]">
              <Tag className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <button
            type="button"
            onClick={onGoCatalog}
            className="mt-3 inline-flex w-fit items-center gap-1 text-[12px] font-medium text-[#1C4D3C] hover:underline"
          >
            <span>Atur promo</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {/* Link Klien */}
        <div className="amerta-admin-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] font-medium text-[#768772]">
                  Tracking Klien
                </span>
                <span className="rounded-full bg-[#768772]/15 px-2 py-0.5 text-[10px] font-semibold text-[#1C4D3C]">
                  Link Aktif
                </span>
              </div>
              <p className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#092119] tabular-nums">
                {clientSubmissions.length}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#768772]/15 text-[#1C4D3C]">
              <Link2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <button
            type="button"
            onClick={() => onGoTracking()}
            className="mt-3 inline-flex w-fit items-center gap-1 text-[12px] font-medium text-[#1C4D3C] hover:underline"
          >
            <span>Lihat semua klien</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        {/* Klik WhatsApp */}
        <div className="amerta-admin-card flex flex-col justify-between p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] font-medium text-[#768772]">
                  Klik WhatsApp
                </span>
                <span className="rounded-full bg-[#E7DCCC] px-2 py-0.5 text-[10px] font-semibold text-[#092119]">
                  Konversi
                </span>
              </div>
              <p className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-[#092119] tabular-nums">
                {analytics.wa_clicks}
              </p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E7DCCC] text-[#092119]">
              <MessageCircle className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-[12px] text-[#768772] tabular-nums">
            {analytics.detail_clicks} detail · {analytics.demo_clicks} demo
          </p>
        </div>
      </section>

      {/* 3. Main Analytics Split (8 cols Area Chart + 4 cols Dark Emerald Highlight Cards) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Smooth Area Curve Chart */}
        <section
          aria-labelledby="sec-top-designs"
          className="amerta-admin-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#092119] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#E7DCCC]">
                  Statistik Pengunjung
                </span>
                <span className="text-[12px] text-[#768772]">
                  7 Hari Terakhir
                </span>
              </div>
              <h2
                id="sec-top-designs"
                className="text-[18px] font-bold tracking-[-0.02em] text-[#092119]"
              >
                Tren Harian Pengunjung Website
              </h2>
            </div>

            <div className="rounded-xl bg-[#1C4D3C] px-4 py-2.5 text-right text-[#E7DCCC]">
              <p className="text-[22px] font-bold leading-none text-white tabular-nums">
                {total7DaysVisits}
              </p>
              <p className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[#E7DCCC]/80">
                Kunjungan 7 Hari
              </p>
            </div>
          </div>

          {/* Smooth SVG Area Curve */}
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartLayout.width} ${chartLayout.height}`}
              className="h-auto w-full min-w-[440px]"
              role="img"
              aria-label="Grafik tren interaksi website"
            >
              <defs>
                <linearGradient id="adm-area-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1c4d3c" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#1c4d3c" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Soft horizontal grid lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = chartLayout.baselineY - frac * (chartLayout.baselineY - 44);
                return (
                  <line
                    key={frac}
                    x1={24}
                    y1={y}
                    x2={chartLayout.width - 24}
                    y2={y}
                    stroke="#e5eae6"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Gradient fill */}
              {chartLayout.areaPath ? (
                <path d={chartLayout.areaPath} fill="url(#adm-area-grad)" />
              ) : null}

              {/* Smooth emerald stroke */}
              {chartLayout.linePath ? (
                <path
                  d={chartLayout.linePath}
                  fill="none"
                  stroke="#1c4d3c"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Data points + dark pill value badges */}
              {chartLayout.pts.map((pt, idx) => (
                <g key={`${pt.label}-${idx}`}>
                  <rect
                    x={pt.x - 19}
                    y={pt.y - 31}
                    width={38}
                    height={20}
                    rx={6}
                    fill="#092119"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 17}
                    textAnchor="middle"
                    fill="#E7DCCC"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {pt.value}
                  </text>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={5.5}
                    fill="#ffffff"
                    stroke="#1C4D3C"
                    strokeWidth="3"
                  />
                  <text
                    x={pt.x}
                    y={chartLayout.height - 12}
                    textAnchor="middle"
                    fill="#768772"
                    fontSize="11"
                    fontWeight="500"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--adm-border)] pt-3 text-[12px]">
            <span className="text-[var(--adm-text-muted)]">
              Rata-rata:{" "}
              <strong className="font-semibold text-[var(--adm-text)] tabular-nums">
                {avgDailyVisits} Kunjungan / Hari
              </strong>{" "}
              · Total keseluruhan:{" "}
              <strong className="font-semibold text-[var(--adm-text)] tabular-nums">
                {analytics.website_visits ?? 0}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#A27A41]">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Data Real-time</span>
            </span>
          </div>
        </section>

        {/* Right: 2 Stacked Dark Emerald Action Cards */}
        <div className="flex flex-col gap-5 lg:col-span-4">
          <div className="flex flex-1 flex-col justify-between rounded-[16px] bg-gradient-to-br from-[#1C4D3C] to-[#092119] p-6 text-[#E7DCCC] shadow-[var(--adm-shadow-sm)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#E7DCCC]/70">
                  Perlu Ditindak
                </p>
                <p className="mt-1.5 text-[34px] font-bold leading-none text-white tabular-nums">
                  {actionItems.length}
                </p>
                <p className="mt-2 text-[12.5px] text-[#E7DCCC]/75">
                  {actionItems.length > 0
                    ? "Klien menunggu proses atau konfirmasi"
                    : "Semua klien dalam kondisi aman"}
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E7DCCC]/20 bg-[#E7DCCC]/10 text-[#A27A41]">
                <Users className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>

            <button
              type="button"
              onClick={() => onGoTracking()}
              className="mt-6 inline-flex w-fit items-center gap-1 text-[12.5px] font-semibold text-[#A27A41] transition hover:text-[#E7DCCC]"
            >
              <span>Kelola Tracking Klien</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between rounded-[16px] bg-gradient-to-br from-[#143B2E] to-[#092119] p-6 text-[#E7DCCC] shadow-[var(--adm-shadow-sm)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#E7DCCC]/70">
                  Status Katalog
                </p>
                <p className="mt-2 text-[20px] font-bold leading-snug text-[#A27A41]">
                  {featured.hasActivePromo
                    ? "Promo & Best Seller"
                    : "Best Seller Aktif"}
                </p>
                <p className="mt-1.5 text-[12.5px] text-[#E7DCCC]/75">
                  {publishedCount} desain tayang siap dipilih pengunjung
                </p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E7DCCC]/20 bg-[#E7DCCC]/10 text-[#E7DCCC]">
                <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>

            <button
              type="button"
              onClick={onGoCatalog}
              className="mt-6 inline-flex w-fit items-center gap-1 text-[12.5px] font-semibold text-[#A27A41] transition hover:text-[#E7DCCC]"
            >
              <span>Kelola Katalog & Promo</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Bottom Spread Strip ("Sebaran Data & Aktivitas Portal" style) */}
      <section className="amerta-admin-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--adm-border)] pb-4">
          <div>
            <h2 className="text-[16px] font-bold tracking-[-0.015em] text-[var(--adm-text)]">
              Sebaran Data & Aktivitas Studio
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[var(--adm-text-muted)]">
              Ringkasan statistik operasional seluruh modul {brandName}
            </p>
          </div>
          <span className="rounded-full border border-[var(--adm-border)] bg-[var(--adm-input-bg)] px-3 py-1 text-[11.5px] font-medium text-[var(--adm-text)]">
            Update Real-time
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#1C4D3C]">
              Desain Aktif
            </p>
            <p className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-[22px] font-bold text-[#092119]">
                {publishedCount}
              </span>
              <span className="text-[12px] text-[#768772]">
                / {products.length} Desain
              </span>
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#768772]">
              Klik Detail
            </p>
            <p className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-[22px] font-bold text-[#092119]">
                {analytics.detail_clicks}
              </span>
              <span className="text-[12px] text-[#768772]">
                Interaksi
              </span>
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#A27A41]">
              Klik Demo
            </p>
            <p className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-[22px] font-bold text-[#092119]">
                {analytics.demo_clicks}
              </span>
              <span className="text-[12px] text-[#768772]">
                Pratinjau
              </span>
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#092119]">
              Klik WhatsApp
            </p>
            <p className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-[22px] font-bold text-[#092119]">
                {analytics.wa_clicks}
              </span>
              <span className="text-[12px] text-[#768772]">
                Pesan
              </span>
            </p>
          </div>
        </div>

        {/* Statistik Bulanan: Katalog Paling Sering Dilihat */}
        <div className="mt-5 border-t border-[var(--adm-border)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-[#092119]">
                Statistik Bulanan — Katalog Paling Sering Dilihat
              </h3>
              <p className="mt-0.5 text-[12px] text-[#768772]">
                {isMonthlyScoped
                  ? `Akumulasi klik detail, demo, & WhatsApp selama ${currentMonthLabel}`
                  : "Akumulasi interaksi katalog (belum ada interaksi bulan ini)"}
              </p>
            </div>
            <span className="rounded-full bg-[#E7DCCC] px-3 py-1 text-[11px] font-semibold text-[#092119]">
              {isMonthlyScoped ? currentMonthLabel : "Semua Waktu"}
            </span>
          </div>

          {monthlyTopProducts.length > 0 ? (
            <div className="mt-4 space-y-3">
              {monthlyTopProducts.map((tp, idx) => {
                const pct = Math.max(
                  8,
                  Math.round((tp.count / maxMonthlyCount) * 100)
                );
                return (
                  <div key={tp.product_id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10.5px] font-bold tabular-nums ${
                            idx === 0
                              ? "bg-[#1C4D3C] text-[#E7DCCC]"
                              : idx === 1
                                ? "bg-[#A27A41] text-[#092119]"
                                : "bg-[#E7DCCC] text-[#092119]"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate font-medium text-[#092119]">
                          {tp.product_name}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-semibold text-[#092119] tabular-nums">
                        {tp.count}{" "}
                        <span className="font-normal text-[#768772]">
                          kali dilihat
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E7DCCC]/60">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            idx === 0
                              ? "#1C4D3C"
                              : idx === 1
                                ? "#A27A41"
                                : "#768772",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--adm-text-muted)]">
              Belum ada interaksi katalog tercatat.
            </p>
          )}
        </div>
      </section>

      {/* 5. Secondary Operational Details: Action Queue + Featured 2x2 + Recent Logs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Perlu Ditindak Queue */}
        <section
          aria-labelledby="sec-action-needed"
          className="amerta-admin-card overflow-hidden lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--adm-border)] px-5 py-4 sm:px-6">
            <h2
              id="sec-action-needed"
              className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
            >
              <Clock className="h-4 w-4 text-[#a27a41]" aria-hidden="true" />
              <span>
                Daftar Tindak Lanjut{" "}
                <span className="font-normal text-[var(--adm-text-muted)] tabular-nums">
                  ({actionItems.length})
                </span>
              </span>
            </h2>
            {actionItems.length > 0 ? (
              <button
                type="button"
                onClick={() => onGoTracking()}
                className="text-[12.5px] font-medium text-[var(--adm-primary)] hover:underline"
              >
                Lihat semua
              </button>
            ) : null}
          </div>

          {actionItems.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState
                title="Tidak ada tindakan tertunda"
                description="Semua klien saat ini dalam kondisi aman."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--adm-border)]">
              {actionItems.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--adm-bg)]/60 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14px] font-semibold text-[var(--adm-text)]">
                        {item.client.client_label}
                      </span>
                      <Badge tone={item.tone}>{item.label}</Badge>
                    </div>
                    <p className="text-[12.5px] text-[var(--adm-text-muted)]">
                      {item.reason} — {item.client.product_name}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {item.primaryAction === "copy" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onCopyClientLink(item.client.token)}
                      >
                        Salin link
                      </Button>
                    ) : null}
                    <Button
                      variant={
                        item.primaryAction === "open" ? "primary" : "ghost"
                      }
                      size="sm"
                      onClick={() => onGoTracking(item.client.id)}
                    >
                      Buka
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Featured 2x2 + Recent Logs */}
        <div className="space-y-5 lg:col-span-5">
          <section
            aria-labelledby="sec-featured"
            className="amerta-admin-card p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2
                  id="sec-featured"
                  className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
                >
                  Katalog Pilihan
                </h2>
                <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
                  {featured.hasActivePromo
                    ? "2 Best Seller · 2 Promo"
                    : "4 Best Seller aktif"}
                </p>
              </div>
              <button
                type="button"
                onClick={onGoCatalog}
                className="text-[12px] font-medium text-[var(--adm-primary)] hover:underline"
              >
                Atur
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {slots.map((entry, idx) => {
                if (!entry) {
                  return (
                    <button
                      key={`empty-slot-${idx}`}
                      type="button"
                      onClick={onGoCatalog}
                      className="flex aspect-[4/3] flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--adm-border-strong)] bg-[var(--adm-input-bg)] p-2 text-center transition-colors hover:border-[var(--adm-primary)]"
                    >
                      <span className="text-[12px] font-medium text-[var(--adm-text-muted)]">
                        Slot {idx + 1} kosong
                      </span>
                    </button>
                  );
                }
                const thumb =
                  entry.product.media.find((m) => m.type === "image")?.url ??
                  "/images/catalog-ivory-clean.jpg";
                const hasTpl = hasTemplateInCode(
                  entry.product.slug,
                  entry.product.id
                );
                return (
                  <div key={entry.product.id} className="space-y-1.5">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)]">
                      <Image
                        src={thumb}
                        alt={entry.product.nama}
                        fill
                        unoptimized
                        sizes="160px"
                        className="object-cover"
                      />
                      <div className="absolute top-1.5 left-1.5">
                        <Badge
                          tone={
                            !hasTpl
                              ? "warning"
                              : entry.badgeType === "promo"
                                ? "gold"
                                : "neutral"
                          }
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {!hasTpl
                            ? "Hilang"
                            : entry.badgeType === "promo"
                              ? "Promo"
                              : "Best"}
                        </Badge>
                      </div>
                    </div>
                    <p className="truncate text-[12px] font-semibold text-[var(--adm-text)]">
                      {entry.product.nama}
                    </p>
                    <p className="text-[11px] text-[var(--adm-text-muted)] tabular-nums">
                      {formatRupiah(
                        getEffectivePrice(entry.product, referenceTime)
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="sec-recent-logs"
            className="amerta-admin-card p-5"
          >
            <h2
              id="sec-recent-logs"
              className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
            >
              Aktivitas Terbaru
            </h2>
            {groupedLogs.length > 0 ? (
              <ul className="mt-3.5 divide-y divide-[var(--adm-border)]">
                {groupedLogs.map((log) => (
                  <li key={log.key} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-[12.5px] leading-snug text-[var(--adm-text)]">
                      {log.count > 1 ? `${log.count} kali: ` : ""}
                      {log.text}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--adm-text-muted)] tabular-nums">
                      {log.time}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] text-[var(--adm-text-muted)]">
                Belum ada riwayat perubahan.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
