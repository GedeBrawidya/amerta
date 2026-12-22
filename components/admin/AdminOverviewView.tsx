"use client";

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
  products: Product[];
  publishedCount: number;
  activePromoCount: number;
  featured: { items: FeaturedProductEntry[]; hasActivePromo: boolean };
  analytics: AnalyticsCounts;
  logs: AdminLogItem[];
  clientSubmissions: ClientSubmission[];
  referenceTime?: string;
  onGoCatalog: () => void;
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
  return result.slice(0, 6);
}

export function AdminOverviewView({
  products,
  publishedCount,
  activePromoCount,
  featured,
  analytics,
  logs,
  clientSubmissions,
  referenceTime,
  onGoCatalog,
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

  const maxInteraction = Math.max(
    1,
    ...analytics.top_products.map((tp) => tp.count)
  );

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Left Column */}
      <div className="space-y-5 lg:col-span-8">
        {/* 1. Clean Inline Stats Card (reference style) */}
        <section
          aria-label="Statistik ringkas"
          className="amerta-admin-card px-5 py-4 sm:px-6"
        >
          <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 xl:grid-cols-6">
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-primary)]" aria-hidden="true" />
                <span>Kunjungan web</span>
              </p>
              <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--adm-primary)] tabular-nums">
                {analytics.website_visits ?? 0}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#2e6b55]" aria-hidden="true" />
                <span>Desain tampil</span>
              </p>
              <p className="mt-1 flex items-baseline gap-1 tabular-nums">
                <span className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--adm-text)]">
                  {publishedCount}
                </span>
                <span className="text-[12px] text-[var(--adm-text-muted)]">
                  / {products.length}
                </span>
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-accent-gold)]" aria-hidden="true" />
                <span>Promo aktif</span>
              </p>
              <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[#7a5a2b] tabular-nums">
                {activePromoCount}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-sage)]" aria-hidden="true" />
                <span>Klik detail</span>
              </p>
              <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--adm-text)] tabular-nums">
                {analytics.detail_clicks}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#a8b3a4]" aria-hidden="true" />
                <span>Klik demo</span>
              </p>
              <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--adm-text)] tabular-nums">
                {analytics.demo_clicks}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-[12px] text-[var(--adm-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-primary)]" aria-hidden="true" />
                <span>Klik WhatsApp</span>
              </p>
              <p className="mt-1 text-[22px] font-semibold tracking-[-0.02em] text-[var(--adm-primary)] tabular-nums">
                {analytics.wa_clicks}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Top Designs Clean Bar Chart Card */}
        <section
          aria-labelledby="sec-top-designs"
          className="amerta-admin-card p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="sec-top-designs"
              className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
            >
              Desain paling sering dilihat
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-[var(--adm-text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-primary)]" />
                #1
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-accent-gold)]" />
                #2
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--adm-sage)]" />
                Lainnya
              </span>
            </div>
          </div>

          {analytics.top_products.length > 0 ? (
            <div className="mt-5 space-y-3.5">
              {analytics.top_products.map((tp, idx) => {
                const pct = Math.max(8, Math.round((tp.count / maxInteraction) * 100));
                return (
                  <div key={tp.product_id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="truncate font-medium text-[var(--adm-text)]">
                        {tp.product_name}
                      </span>
                      <span className="shrink-0 font-semibold text-[var(--adm-text)] tabular-nums">
                        {tp.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--adm-surface-subtle)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            idx === 0
                              ? "var(--adm-primary)"
                              : idx === 1
                                ? "var(--adm-accent-gold)"
                                : "#768772",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 text-[13px] text-[var(--adm-text-muted)]">
              Belum ada interaksi tercatat. Data bertambah otomatis saat pengunjung membuka detail, demo, atau tombol WhatsApp.
            </p>
          )}
        </section>

        {/* 3. Action Needed Card */}
        <section
          aria-labelledby="sec-action-needed"
          className="amerta-admin-card overflow-hidden"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--adm-border)] bg-[var(--adm-tint-gold)]/55 px-5 py-4 sm:px-6">
            <h2
              id="sec-action-needed"
              className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
            >
              <span
                aria-hidden="true"
                className="h-4 w-1 rounded-full bg-[var(--adm-accent-gold)]"
              />
              <span>
                Perlu ditindak{" "}
                <span className="font-normal text-[var(--adm-text-muted)] tabular-nums">
                  ({actionItems.length})
                </span>
              </span>
            </h2>
            {actionItems.length > 0 ? (
              <button
                type="button"
                onClick={() => onGoTracking()}
                className="text-[13px] font-medium text-[var(--adm-primary)] hover:underline"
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
              {actionItems.slice(0, 6).map((item) => (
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
                    <p className="text-[13px] text-[var(--adm-text-muted)]">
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
      </div>

      {/* Right Summary Rail (reference style) */}
      <div className="space-y-5 lg:col-span-4">
        {/* Featured 2x2 Grid Card ("Top Posts" style) */}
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
                Katalog pilihan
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
                    <span className="mt-0.5 text-[11px] text-[var(--adm-primary)]">
                      Atur katalog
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
                    {formatRupiah(getEffectivePrice(entry.product, referenceTime))}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Activity Card */}
        <section
          aria-labelledby="sec-recent-logs"
          className="amerta-admin-card p-5"
        >
          <h2
            id="sec-recent-logs"
            className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]"
          >
            Aktivitas terbaru
          </h2>
          {groupedLogs.length > 0 ? (
            <ul className="mt-4 divide-y divide-[var(--adm-border)]">
              {groupedLogs.map((log) => (
                <li key={log.key} className="py-2.5 first:pt-0 last:pb-0">
                  <p className="text-[13px] leading-snug text-[var(--adm-text)]">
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
  );
}
