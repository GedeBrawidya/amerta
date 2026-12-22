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

  return (
    <div className="space-y-8">
      {/* 1. Perlu ditindak */}
      <section aria-labelledby="sec-action-needed" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="sec-action-needed"
            className="text-[16px] font-semibold text-[var(--adm-text)]"
          >
            Perlu ditindak{" "}
            <span className="font-normal text-[var(--adm-text-muted)] tabular-nums">
              ({actionItems.length})
            </span>
          </h2>
          {actionItems.length > 0 ? (
            <button
              type="button"
              onClick={() => onGoTracking()}
              className="text-[13px] font-medium text-[var(--adm-primary)] hover:underline"
            >
              Lihat semua di Tracking Klien
            </button>
          ) : null}
        </div>

        {actionItems.length === 0 ? (
          <EmptyState
            title="Tidak ada tindakan tertunda"
            description="Semua klien saat ini dalam kondisi aman. Link baru atau data yang masuk akan muncul di sini."
          />
        ) : (
          <div className="divide-y divide-[var(--adm-border)] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
            {actionItems.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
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
                    variant={item.primaryAction === "open" ? "primary" : "ghost"}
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

      {/* 2. Statistik satu baris ringkas */}
      <section aria-labelledby="sec-stats" className="space-y-3 border-t border-[var(--adm-border)] pt-6">
        <h2
          id="sec-stats"
          className="text-[16px] font-semibold text-[var(--adm-text)]"
        >
          Statistik ringkas
        </h2>
        <div className="grid grid-cols-2 divide-y divide-[var(--adm-border)] border-y border-[var(--adm-border)] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <div className="py-4 sm:px-4 sm:first:pl-0">
            <p className="text-[22px] font-semibold text-[var(--adm-text)] tabular-nums">
              {publishedCount}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
              Desain tampil (dari {products.length} total)
            </p>
          </div>
          <div className="py-4 sm:px-4">
            <p className="text-[22px] font-semibold text-[var(--adm-text)] tabular-nums">
              {activePromoCount}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
              Promo sedang aktif
            </p>
          </div>
          <div className="py-4 sm:px-4">
            <p className="text-[22px] font-semibold text-[var(--adm-text)] tabular-nums">
              {analytics.detail_clicks}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
              Klik lihat detail desain
            </p>
          </div>
          <div className="py-4 sm:px-4">
            <p className="text-[22px] font-semibold text-[var(--adm-text)] tabular-nums">
              {analytics.demo_clicks}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
              Klik coba demo
            </p>
          </div>
          <div className="col-span-2 py-4 sm:col-span-1 sm:px-4 sm:last:pr-0">
            <p className="text-[22px] font-semibold text-[var(--adm-text)] tabular-nums">
              {analytics.wa_clicks}
            </p>
            <p className="mt-0.5 text-[12px] text-[var(--adm-text-muted)]">
              Klik tombol WhatsApp
            </p>
          </div>
        </div>
      </section>

      {/* 3. Katalog Pilihan (4 slot) */}
      <section aria-labelledby="sec-featured" className="space-y-3 border-t border-[var(--adm-border)] pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="sec-featured"
              className="text-[16px] font-semibold text-[var(--adm-text)]"
            >
              Katalog pilihan di beranda
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--adm-text-muted)]">
              Mode aktif:{" "}
              {featured.hasActivePromo
                ? "2 Best Seller dan 2 Promo"
                : "4 Best Seller (belum ada promo aktif)"}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoCatalog}
            className="text-[13px] font-medium text-[var(--adm-primary)] hover:underline"
          >
            Atur di Katalog &amp; Promo
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {slots.map((entry, idx) => {
            if (!entry) {
              return (
                <div
                  key={`empty-slot-${idx}`}
                  className="flex min-h-[210px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--adm-border-strong)] bg-[var(--adm-surface-subtle)]/70 p-5 text-center"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                      Slot {idx + 1} kosong
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[var(--adm-text-muted)]">
                      Tambahkan desain published atau aktifkan promo untuk mengisi slot ini.
                    </p>
                  </div>
                  <div className="mt-3.5">
                    <Button variant="secondary" size="sm" onClick={onGoCatalog}>
                      Atur katalog
                    </Button>
                  </div>
                </div>
              );
            }

            const hasTpl = hasTemplateInCode(
              entry.product.slug,
              entry.product.id
            );
            const thumb =
              entry.product.media.find((m) => m.type === "image")?.url ??
              "/images/catalog-ivory-clean.jpg";
            return (
              <div
                key={entry.product.id}
                className="overflow-hidden rounded-[12px] border border-[var(--adm-border)] bg-[var(--adm-surface)] shadow-[var(--adm-shadow-sm)] transition-all duration-150 hover:border-[var(--adm-border-strong)]"
              >
                <div className="relative aspect-[16/10] w-full bg-[var(--adm-surface-subtle)]">
                  <Image
                    src={thumb}
                    alt={entry.product.nama}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                    <Badge tone={entry.badgeType === "promo" ? "gold" : "neutral"}>
                      {entry.badgeType === "promo" ? "Promo" : "Best Seller"}
                    </Badge>
                    {!hasTpl ? (
                      <Badge tone="warning">Template hilang</Badge>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-1 p-3.5">
                  <p className="truncate text-[14px] font-semibold tracking-[-0.01em] text-[var(--adm-text)]">
                    {entry.product.nama}
                  </p>
                  <p className="text-[13px] font-medium text-[var(--adm-primary)] tabular-nums">
                    {formatRupiah(getEffectivePrice(entry.product, referenceTime))}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Desain paling dilihat & Riwayat */}
      <div className="grid grid-cols-1 gap-8 border-t border-[var(--adm-border)] pt-6 lg:grid-cols-2">
        <section aria-labelledby="sec-top-designs" className="space-y-3">
          <h2
            id="sec-top-designs"
            className="text-[16px] font-semibold text-[var(--adm-text)]"
          >
            Desain paling sering dilihat
          </h2>
          {analytics.top_products.length > 0 ? (
            <ul className="divide-y divide-[var(--adm-border)] border-y border-[var(--adm-border)]">
              {analytics.top_products.map((tp) => (
                <li
                  key={tp.product_id}
                  className="flex items-center justify-between gap-3 py-2.5 text-[14px]"
                >
                  <span className="truncate font-medium text-[var(--adm-text)]">
                    {tp.product_name}
                  </span>
                  <span className="shrink-0 text-[13px] text-[var(--adm-text-muted)] tabular-nums">
                    {tp.count} interaksi
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--adm-text-muted)]">
              Belum ada interaksi tercatat. Data bertambah otomatis saat pengunjung membuka detail, demo, atau tombol WhatsApp.
            </p>
          )}
        </section>

        <section aria-labelledby="sec-recent-logs" className="space-y-3">
          <h2
            id="sec-recent-logs"
            className="text-[16px] font-semibold text-[var(--adm-text)]"
          >
            Riwayat perubahan terbaru
          </h2>
          {groupedLogs.length > 0 ? (
            <ul className="divide-y divide-[var(--adm-border)] border-y border-[var(--adm-border)]">
              {groupedLogs.map((log) => (
                <li
                  key={log.key}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <p className="min-w-0 text-[13px] leading-snug text-[var(--adm-text)]">
                    {log.count > 1 ? `${log.count} kali: ` : ""}
                    {log.text}
                  </p>
                  <span className="shrink-0 whitespace-nowrap text-[12px] text-[var(--adm-text-muted)] tabular-nums">
                    {log.time}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--adm-text-muted)]">
              Belum ada riwayat perubahan.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
