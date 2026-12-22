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
  Plus,
  Search,
  Send,
  Trash2,
  Unlock,
} from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import {
  createClientLinkAction,
  deleteClientLinkAction,
  saveClientPublishedUrlAction,
  toggleClientUnlockAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import { getPackageTierLabel, slugifyDesignName } from "@/lib/catalog-logic";
import type { ClientSubmission, Product } from "@/lib/types";

interface ClientLinksPanelProps {
  submissions: ClientSubmission[];
  products: Product[];
  onNotify: (res: ActionResult) => void;
}

const PACKAGE_OPTIONS = [
  { id: "classic-text", tier: "Amerta Classic", name: "Classic — Teks Saja (4 Bln, 0 Foto, 1x Revisi)" },
  { id: "classic-photo", tier: "Amerta Classic", name: "Classic — Dengan Foto (4 Bln, 9 Foto, 1x Revisi)" },
  { id: "premium", tier: "Amerta Premium", name: "Premium — Lengkap (6 Bln, 20 Foto, 2x Revisi)" },
  { id: "custom", tier: "Amerta Custom", name: "Custom — Eksklusif (12 Bln, 30 Foto, 5x Revisi)" },
];

function formatCountdown(expiresAt: string | null): string | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return "Kadaluarsa";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  return `Aktif: ${days}h ${hours}j tersisa`;
}

export function ClientLinksPanel({
  submissions,
  products,
  onNotify,
}: ClientLinksPanelProps) {
  const [clientLabel, setClientLabel] = useState("");
  const defaultPackage =
    PACKAGE_OPTIONS.find((pkg) =>
      products.some((p) => getPackageTierLabel(p.gaya) === pkg.tier)
    ) ?? PACKAGE_OPTIONS[0];
  const [selectedPackageId, setSelectedPackageId] = useState(defaultPackage.id);
  const [templateSearch, setTemplateSearch] = useState("");
  const selectedPkgTier =
    PACKAGE_OPTIONS.find((p) => p.id === selectedPackageId)?.tier ?? "Amerta Classic";
  const filteredTemplates = products.filter((p) => {
    const matchesTier = getPackageTierLabel(p.gaya) === selectedPkgTier;
    const matchesSearch =
      !templateSearch.trim() ||
      p.nama.toLowerCase().includes(templateSearch.trim().toLowerCase());
    return matchesTier && matchesSearch;
  });
  const [selectedProductId, setSelectedProductId] = useState(
    products.find((p) => getPackageTierLabel(p.gaya) === defaultPackage.tier)?.id ??
      products[0]?.id ??
      ""
  );
  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const selectedHasTemplate = selectedProduct
    ? hasTemplateInCode(selectedProduct.slug, selectedProduct.id)
    : true;
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [slugDrafts, setSlugDrafts] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === selectedProductId);
    if (!product) return;

    startTransition(async () => {
      const pkg = PACKAGE_OPTIONS.find((p) => p.id === selectedPackageId);
      const res = await createClientLinkAction({
        client_label: clientLabel,
        product_id: product.id,
        product_name: product.nama,
        package_id: selectedPackageId,
        package_name: pkg?.name.split(" (")[0] ?? "Paket Standar",
      });
      onNotify(res);
      if (res.ok) {
        setClientLabel("");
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
      onNotify(res);
    });
  };

  const handleSavePublishedUrl = (item: ClientSubmission) => {
    const draftSlug =
      slugDrafts[item.id] ??
      (item.published_url || item.client_slug || slugifyDesignName(item.client_label));
    startTransition(async () => {
      const res = await saveClientPublishedUrlAction({
        id: item.id,
        client_slug: draftSlug,
      });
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
      {/* Create Client Link Card */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-hairline bg-white p-6 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-accent" />
          <h2 className="font-serif text-xl font-semibold text-midnight">
            Buat Link Pengisian Data &amp; Foto Klien
          </h2>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          Pilih template yang dipesan klien, lalu bagikan URL unik agar klien bisa langsung upload foto dan mengisi kata-kata undangan.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Nama Pasangan / Klien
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

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              1. Paket Undangan
            </label>
            <select
              value={selectedPackageId}
              onChange={(e) => {
                const nextPkgId = e.target.value;
                setSelectedPackageId(nextPkgId);
                const nextTier =
                  PACKAGE_OPTIONS.find((p) => p.id === nextPkgId)?.tier ??
                  "Amerta Classic";
                const firstMatch = products.find(
                  (p) => getPackageTierLabel(p.gaya) === nextTier
                );
                if (firstMatch) setSelectedProductId(firstMatch.id);
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
            >
              {PACKAGE_OPTIONS.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              2. Cari &amp; Pilih Template ({filteredTemplates.length})
            </label>
            <div className="mt-1.5 space-y-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sage" />
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder={`Cari template ${selectedPkgTier}...`}
                  className="min-h-[38px] w-full rounded-xl border border-hairline bg-paper-alt/70 pl-8 pr-3 text-xs focus:border-accent focus:bg-white focus:outline-none"
                />
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm focus:border-accent focus:bg-white focus:outline-none"
              >
                {filteredTemplates.length === 0 ? (
                  <option value="">Tidak ada template cocok</option>
                ) : (
                  filteredTemplates.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                      {!hasTemplateInCode(p.slug, p.id)
                        ? " (Template belum ada di kode)"
                        : ""}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={pending || !selectedProductId || !clientLabel.trim()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-deep px-5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-midnight disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{pending ? "Membuat..." : "Buat Link"}</span>
            </button>
          </div>
        </div>
        {!selectedHasTemplate && selectedProduct ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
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
      </form>

      {/* Existing Client Links List */}
      <div className="space-y-3">
        {submissions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sage/45 bg-white p-10 text-center text-sm text-ink-muted">
            Belum ada link klien. Buat link di atas untuk dibagikan ke klien.
          </div>
        ) : (
          submissions.map((item) => {
            const expanded = expandedId === item.id;
            const isSubmitted = item.status === "submitted";

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-hairline bg-white p-5 shadow-xs"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-lg font-semibold text-midnight">
                        {item.client_label}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isSubmitted
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {isSubmitted ? "Sudah Mengisi" : "Menunggu Klien"}
                      </span>
                      <span className="rounded-full bg-paper-alt px-2.5 py-0.5 text-[11px] font-medium text-deep">
                        Template: {item.product_name}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-ink-muted">
                      /client/{item.token}
                      {item.package_name ? ` · ${item.package_name}` : ""} · {item.photos.length}/
                      {item.max_photos ?? 20} foto · Revisi{" "}
                      {item.revisions_used ?? 0}/{item.revisions_allowed ?? 1}x · Aktif{" "}
                      {item.active_months ?? 4} bln
                      {item.published_url ? (
                        <span className="ml-2 font-semibold text-emerald-700">
                          · Jadi: {item.published_url}
                          {item.expires_at
                            ? ` (${formatCountdown(item.expires_at) ?? new Date(item.expires_at).toLocaleDateString("id-ID")})`
                            : ""}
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
                      onClick={() =>
                        setExpandedId(expanded ? null : item.id)
                      }
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-paper-alt px-3.5 text-xs font-semibold text-midnight hover:bg-ice/60"
                    >
                      <span>Detail</span>
                      {expanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleDelete(item.id)}
                      aria-label={`Hapus ${item.client_label}`}
                      className="inline-flex min-h-[38px] items-center rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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

                          <div className="rounded-xl bg-paper p-3 space-y-2 text-xs">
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
                                  className="text-accent underline"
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

                          <div className="rounded-xl bg-paper p-3 space-y-2 text-xs">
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
                          value={
                            slugDrafts[item.id] ??
                            (item.published_url ||
                              item.client_slug ||
                              slugifyDesignName(item.client_label))
                          }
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
                          disabled={
                            pending ||
                            (slugDrafts[item.id] ??
                              (item.published_url ||
                                item.client_slug ||
                                slugifyDesignName(item.client_label))) ===
                              (item.published_url ||
                                item.client_slug ||
                                slugifyDesignName(item.client_label))
                          }
                          onClick={() => handleSavePublishedUrl(item)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full bg-deep px-4 text-xs font-semibold text-white hover:bg-midnight disabled:opacity-50"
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
                            href={`https://wa.me/?text=${encodeURIComponent(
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
      </div>
    </div>
  );
}
