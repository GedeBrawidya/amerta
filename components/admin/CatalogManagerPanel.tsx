"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Lock,
  Plus,
  Pencil,
  Search,
  Tag,
  Trash2,
  Video,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState, useTransition } from "react";
import {
  deleteProductAction,
  duplicateProductAction,
  saveProductAction,
  toggleProductStatusAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import {
  getEffectivePrice,
  getPackageTierLabel,
  getStyleLabel,
  isProductPromoActive,
  slugifyDesignName,
} from "@/lib/catalog-logic";
import {
  PRODUCT_STYLES,
  type Product,
  type ProductMedia,
  type ProductStyle,
  type SiteSettings,
} from "@/lib/types";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import { formatRupiah } from "@/lib/whatsapp";
import { ImageUploadField } from "./ImageUploadField";

interface CatalogManagerPanelProps {
  products: Product[];
  settings: SiteSettings;
  referenceTime?: string;
  onNotify: (res: ActionResult) => void;
}

interface ProductDraftForm {
  id?: string;
  nama: string;
  slug: string;
  gaya: ProductStyle[];
  harga: string;
  promo_aktif: boolean;
  harga_promo: string;
  promo_mulai: string;
  promo_selesai: string;
  label_promo: string;
  featured_promo: boolean;
  jumlah_terjual: string;
  override_best_seller: boolean;
  media: ProductMedia[];
  deskripsi: string;
  fiturText: string;
  link_demo: string;
  status: "draft" | "published";
  urutan: number;
}

function toLocalDateInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateInputToIso(date: string, endOfDay = false): string | null {
  if (!date) return null;
  const time = endOfDay ? "23:59:59.999" : "00:00:00";
  const value = new Date(`${date}T${time}`);
  return Number.isNaN(value.getTime()) ? null : value.toISOString();
}

function productToDraft(p: Product): ProductDraftForm {
  return {
    id: p.id,
    nama: p.nama,
    slug: p.slug,
    gaya: p.gaya,
    harga: String(p.harga),
    promo_aktif: p.promo_aktif,
    harga_promo: p.harga_promo ? String(p.harga_promo) : "",
    promo_mulai: toLocalDateInput(p.promo_mulai),
    promo_selesai: toLocalDateInput(p.promo_selesai),
    label_promo: p.label_promo ?? "",
    featured_promo: p.featured_promo,
    jumlah_terjual: String(p.jumlah_terjual),
    override_best_seller: p.override_best_seller,
    media: p.media.length
      ? p.media
      : [{ type: "image", url: "/images/catalog-ivory-clean.jpg" }],
    deskripsi: p.deskripsi,
    fiturText: p.fitur.join("\n"),
    link_demo:
      p.link_demo === "/demo/" ? `/demo/${p.slug}` : p.link_demo,
    status: p.status,
    urutan: p.urutan,
  };
}

function createEmptyDraft(nextOrder: number): ProductDraftForm {
  return {
    nama: "",
    slug: "",
    gaya: ["jawa"],
    harga: "1000",
    promo_aktif: false,
    harga_promo: "",
    promo_mulai: "",
    promo_selesai: "",
    label_promo: "",
    featured_promo: false,
    jumlah_terjual: "0",
    override_best_seller: false,
    media: [{ type: "image", url: "" }],
    deskripsi: "",
    fiturText: "",
    link_demo: "",
    status: "draft",
    urutan: nextOrder,
  };
}

export function CatalogManagerPanel({
  products,
  settings,
  referenceTime,
  onNotify,
}: CatalogManagerPanelProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft" | "missing-template"
  >("all");
  const [packageFilter, setPackageFilter] = useState<
    "all" | "Amerta Classic" | "Amerta Premium" | "Amerta Custom"
  >("all");
  const [styleFilter, setStyleFilter] = useState<"all" | ProductStyle>("all");
  const [sortBy, setSortBy] = useState<"urutan" | "terlaris" | "harga">("urutan");
  const [draft, setDraft] = useState<ProductDraftForm | null>(null);
  const [initialDraft, setInitialDraft] = useState<ProductDraftForm | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"card" | "modal">("card");
  const [pending, startTransition] = useTransition();
  const isDraftDirty =
    draft !== null && JSON.stringify(draft) !== JSON.stringify(initialDraft);

  const safeHarga = (raw: string) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const closeDraft = () => {
    setDraft(null);
    setInitialDraft(null);
  };

  const missingTemplateProducts = useMemo(
    () => products.filter((p) => !hasTemplateInCode(p.slug, p.id)),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...products]
      .filter((p) => {
        if (statusFilter === "missing-template") {
          if (hasTemplateInCode(p.slug, p.id)) return false;
        } else if (statusFilter !== "all" && p.status !== statusFilter) {
          return false;
        }
        if (
          packageFilter !== "all" &&
          getPackageTierLabel(p.gaya) !== packageFilter
        ) {
          return false;
        }
        if (styleFilter !== "all" && !p.gaya.includes(styleFilter)) return false;
        if (q && !p.nama.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "terlaris") return b.jumlah_terjual - a.jumlah_terjual;
        if (sortBy === "harga") {
          return (
            getEffectivePrice(a, referenceTime) -
            getEffectivePrice(b, referenceTime)
          );
        }
        return a.urutan - b.urutan;
      });
  }, [
    products,
    search,
    statusFilter,
    packageFilter,
    styleFilter,
    sortBy,
    referenceTime,
  ]);

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !isDraftDirty) return;

    const fiturList = draft.fiturText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      id: draft.id,
      nama: draft.nama,
      slug: draft.slug || slugifyDesignName(draft.nama),
      gaya: draft.gaya,
      harga: Number(draft.harga),
      promo_aktif: draft.promo_aktif,
      harga_promo:
        draft.promo_aktif && draft.harga_promo
          ? Number(draft.harga_promo)
          : null,
      promo_mulai:
        draft.promo_aktif && draft.promo_mulai
          ? dateInputToIso(draft.promo_mulai)
          : null,
      promo_selesai:
        draft.promo_aktif && draft.promo_selesai
          ? dateInputToIso(draft.promo_selesai, true)
          : null,
      label_promo: draft.promo_aktif ? draft.label_promo || null : null,
      featured_promo: draft.promo_aktif ? draft.featured_promo : false,
      jumlah_terjual: Number(draft.jumlah_terjual),
      override_best_seller: draft.override_best_seller,
      media: draft.media.filter((m) => m.url.trim().length > 0),
      deskripsi: draft.deskripsi,
      fitur: fiturList,
      link_demo: draft.link_demo,
      status: draft.status,
      urutan: Number(draft.urutan),
    };

    startTransition(async () => {
      const res = await saveProductAction(payload);
      onNotify(res);
      if (res.ok) {
        setDraft(null);
        setInitialDraft(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      {!draft ? (
        <>
          {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-midnight">
            Manajemen Katalog &amp; Promo
          </h2>
          <p className="text-sm text-midnight/70">
            Atur harga, promo terjadwal, deskripsi, dan status tampil template undangan. Layout template dikelola oleh developer.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            const nextDraft = createEmptyDraft(products.length + 1);
            setInitialDraft(nextDraft);
            setDraft(nextDraft);
          }}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-midnight px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Katalog</span>
        </button>
      </div>

      {/* Missing template warning banner */}
      {missingTemplateProducts.length > 0 ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
              aria-hidden="true"
            />
            <div className="min-w-0 text-xs sm:text-sm">
              <p className="font-semibold">
                {missingTemplateProducts.length} produk katalog tidak memiliki
                file template di kode
              </p>
              <p className="mt-0.5 break-words text-xs text-amber-900/80">
                Produk:{" "}
                <strong>
                  {missingTemplateProducts
                    .map((p) => `${p.nama} (${p.slug})`)
                    .join(", ")}
                </strong>
                . Saat dibuka, undangan akan menampilkan halaman &ldquo;Template
                Tidak Tersedia&rdquo; dengan tombol kembali ke katalog. Sebaiknya
                sembunyikan (draft) atau hapus dari database.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setStatusFilter((curr) =>
                curr === "missing-template" ? "all" : "missing-template"
              )
            }
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl border border-amber-400 bg-white px-3.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
          >
            {statusFilter === "missing-template"
              ? "Tampilkan Semua"
              : "Lihat Produk Terdampak"}
          </button>
        </div>
      ) : null}

      {/* Filters bar */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-ice bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-midnight/45" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau slug..."
            className="min-h-[42px] w-full rounded-xl border border-ice bg-surface-soft pl-10 pr-3 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as
                | "all"
                | "published"
                | "draft"
                | "missing-template"
            )
          }
          className="min-h-[42px] rounded-xl border border-ice bg-surface-soft px-3 text-sm focus:border-accent focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          {missingTemplateProducts.length > 0 ? (
            <option value="missing-template">
              Template Hilang ({missingTemplateProducts.length})
            </option>
          ) : null}
        </select>

        <select
          value={packageFilter}
          onChange={(e) =>
            setPackageFilter(
              e.target.value as
                | "all"
                | "Amerta Classic"
                | "Amerta Premium"
                | "Amerta Custom"
            )
          }
          className="min-h-[42px] rounded-xl border border-ice bg-surface-soft px-3 text-sm focus:border-accent focus:outline-none"
        >
          <option value="all">Semua Paket</option>
          <option value="Amerta Classic">Amerta Classic</option>
          <option value="Amerta Premium">Amerta Premium</option>
          <option value="Amerta Custom">Amerta Custom</option>
        </select>

        <select
          value={styleFilter}
          onChange={(e) =>
            setStyleFilter(e.target.value as "all" | ProductStyle)
          }
          className="min-h-[42px] rounded-xl border border-ice bg-surface-soft px-3 text-sm focus:border-accent focus:outline-none"
        >
          <option value="all">Semua Gaya</option>
          {PRODUCT_STYLES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "urutan" | "terlaris" | "harga")
          }
          className="min-h-[42px] rounded-xl border border-ice bg-surface-soft px-3 text-sm focus:border-accent focus:outline-none"
        >
          <option value="urutan">Urutan Tampil</option>
          <option value="terlaris">Terjual Terbanyak</option>
          <option value="harga">Harga Terendah</option>
        </select>
      </div>

      {/* Product List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sage/45 bg-white p-8 text-center text-sm text-ink-muted">
            Tidak ada produk katalog yang cocok dengan filter saat ini.
          </div>
        ) : null}
        {filtered.map((item) => {
          const promoActive = isProductPromoActive(item, referenceTime);
          const hasTemplate = hasTemplateInCode(item.slug, item.id);
          const thumb =
            item.media.find((m) => m.type === "image")?.url ??
            "/images/catalog-ivory-clean.jpg";

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 shadow-xs sm:flex-row sm:items-center ${
                hasTemplate ? "border-ice" : "border-amber-300 bg-amber-50/30"
              }`}
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-ice bg-surface-soft">
                  <Image
                    src={thumb}
                    alt={item.nama}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-semibold text-midnight">
                      {item.nama}
                    </h3>
                    {!hasTemplate ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Template Tidak Ada di Kode
                      </span>
                    ) : null}
                    <span className="rounded-full border border-ice bg-surface-soft px-2.5 py-0.5 text-[11px] font-semibold text-midnight">
                      {getPackageTierLabel(item.gaya)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.status === "published"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-ice/60 text-deep"
                      }`}
                    >
                      {item.status}
                    </span>
                    {promoActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Tag className="h-3 w-3" />
                        {item.label_promo || "Promo"}
                      </span>
                    ) : null}
                    {item.override_best_seller ? (
                      <span className="inline-flex items-center rounded-full bg-midnight px-2.5 py-0.5 text-[11px] font-semibold text-ice">
                        Best Seller
                      </span>
                    ) : null}
                  </div>

                  <p className="mt-1 text-xs text-midnight/65">
                    {item.gaya.map(getStyleLabel).join(", ")} · Terjual{" "}
                    <strong>{item.jumlah_terjual}</strong> ·{" "}
                    <span className="font-mono text-[11px] text-midnight/55">
                      slug: {item.slug}
                    </span>
                  </p>

                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-sm font-bold text-deep">
                      {formatRupiah(getEffectivePrice(item, referenceTime))}
                    </span>
                    {promoActive ? (
                      <span className="text-xs text-midnight/45 line-through">
                        {formatRupiah(item.harga)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    const nextDraft = productToDraft(item);
                    setInitialDraft({ ...nextDraft, link_demo: item.link_demo });
                    setDraft(nextDraft);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ice bg-surface-soft px-3 py-2 text-xs font-semibold text-deep hover:bg-ice/60"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await toggleProductStatusAction(item.id);
                      onNotify(res);
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ice bg-white px-3 py-2 text-xs font-semibold text-midnight hover:bg-surface-soft"
                >
                  {item.status === "published" ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Sembunyikan</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Publish</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={pending}
                  title="Duplikasi sebagai draft"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await duplicateProductAction(item.id);
                      onNotify(res);
                    })
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ice bg-white px-3 py-2 text-xs font-semibold text-deep hover:bg-surface-soft disabled:opacity-50"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Duplikasi</span>
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteProductAction(item.id);
                          setConfirmDeleteId(null);
                          onNotify(res);
                        })
                      }
                      className="min-h-[40px] rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      Ya, Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[40px] rounded-xl border border-ice bg-white px-3 text-xs font-semibold text-midnight"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`Hapus ${item.nama}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
        </>
      ) : null}

      {/* Full-Page Add / Edit View with Live Card & Modal Preview */}
      {draft ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={closeDraft}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-ice bg-white px-4 py-2 text-xs font-semibold text-midnight shadow-xs transition-colors hover:bg-surface-soft"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali</span>
              </button>
              <div>
                <h2 className="font-serif text-2xl font-semibold text-midnight">
                  {draft.id
                    ? `Edit Info & Promo: ${draft.nama}`
                    : "Tambah Katalog Baru"}
                </h2>
                <p className="text-xs text-midnight/65">
                  {draft.id
                    ? "Atur nama tampilan, harga, promo, deskripsi, dan media pratinjau. Struktur layout & kode template dikelola developer."
                    : "Isi detail produk, harga, media, dan fitur. Katalog baru akan disimpan sebagai draft; struktur layout & kode template dikelola developer."}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-ice bg-white shadow-sm">
            <form
              onSubmit={handleSaveDraft}
              className="grid grid-cols-1 lg:grid-cols-12"
            >
              {/* Left: Form fields */}
              <div className="space-y-5 p-5 sm:p-7 lg:col-span-7">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                      Nama Desain
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.nama}
                      onChange={(e) => {
                        const nama = e.target.value;
                        setDraft((d) => {
                          if (!d) return d;
                          const slug = d.id ? d.slug : slugifyDesignName(nama);
                          return {
                            ...d,
                            nama,
                            slug,
                            link_demo: d.id
                              ? d.link_demo
                              : slug
                                ? `/demo/${slug}`
                                : "",
                          };
                        });
                      }}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-deep">
                        <span>Slug URL (ID Template)</span>
                        <Lock className="h-3 w-3 text-midnight/45" aria-hidden="true" />
                      </label>
                      {draft.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            const slug = slugifyDesignName(draft.nama);
                            setDraft((current) =>
                              current
                                ? {
                                    ...current,
                                    slug,
                                    link_demo: slug ? `/demo/${slug}` : "",
                                  }
                                : current,
                            );
                          }}
                          disabled={!draft.nama.trim() || slugifyDesignName(draft.nama) === draft.slug}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-ice bg-white px-3 text-[11px] font-semibold text-deep transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Update URL dari judul
                        </button>
                      ) : null}
                    </div>
                    <input
                      type="text"
                      readOnly
                      value={draft.slug}
                      className="mt-1.5 min-h-[44px] w-full cursor-not-allowed rounded-xl border border-ice bg-surface-soft px-3.5 font-mono text-xs text-midnight/65 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-midnight/55">
                      Klik tombol untuk mengganti slug dan link demo mengikuti judul. URL lama tidak lagi membuka katalog ini setelah disimpan.
                    </p>
                    {!hasTemplateInCode(draft.slug, draft.id) ? (
                      <p className="mt-2 flex items-start gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                        <AlertTriangle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                          aria-hidden="true"
                        />
                        <span>
                          Slug <strong>{draft.slug || "(kosong)"}</strong> belum
                          memiliki file template di kode. Saat dibuka, halaman
                          akan menampilkan pesan &ldquo;Template Tidak
                          Tersedia&rdquo; dengan tombol ke katalog.
                        </span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Multi-select styles */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                    Gaya / Kategori (boleh lebih dari satu)
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PRODUCT_STYLES.map((st) => {
                      const active = draft.gaya.includes(st.value);
                      return (
                        <button
                          key={st.value}
                          type="button"
                          onClick={() =>
                            setDraft((d) => {
                              if (!d) return d;
                              const exists = d.gaya.includes(st.value);
                              const next = exists
                                ? d.gaya.filter((g) => g !== st.value)
                                : [...d.gaya, st.value];
                              return {
                                ...d,
                                gaya: next.length ? next : [st.value],
                              };
                            })
                          }
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold ${
                            active
                              ? "border-accent bg-accent text-white"
                              : "border-ice bg-surface-soft text-deep"
                          }`}
                        >
                          {active ? <Check className="h-3.5 w-3.5" /> : null}
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                      Harga Normal (Rp)
                    </label>
                    <input
                      type="number"
                      min={1000}
                      required
                      value={draft.harga}
                      onChange={(e) =>
                        setDraft((d) => (d ? { ...d, harga: e.target.value } : d))
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                      Jumlah Terjual
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.jumlah_terjual}
                      onChange={(e) =>
                        setDraft((d) =>
                          d ? { ...d, jumlah_terjual: e.target.value } : d
                        )
                      }
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-ice px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                      Status &amp; Urutan
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  status: e.target.value as "draft" | "published",
                                }
                              : d
                          )
                        }
                        className="min-h-[44px] flex-1 rounded-xl border border-ice px-3 text-sm"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={draft.urutan}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, urutan: Number(e.target.value) } : d
                          )
                        }
                        className="min-h-[44px] w-16 rounded-xl border border-ice px-2 text-center text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Override Best Seller & Promo Toggle */}
                <div className="rounded-2xl border border-ice bg-surface-soft p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-midnight">
                      <input
                        type="checkbox"
                        checked={draft.override_best_seller}
                        onChange={(e) =>
                          setDraft((d) =>
                            d
                              ? { ...d, override_best_seller: e.target.checked }
                              : d
                          )
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>Override sebagai Best Seller</span>
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-deep">
                      <input
                        type="checkbox"
                        checked={draft.promo_aktif}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, promo_aktif: e.target.checked } : d
                          )
                        }
                        className="h-4 w-4 accent-accent"
                      />
                      <span>Jadikan Promo</span>
                    </label>
                  </div>

                  {draft.promo_aktif ? (
                    <div className="grid grid-cols-1 gap-3 border-t border-ice pt-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-deep">
                          Harga Promo (Rp)
                        </label>
                        <input
                          type="number"
                          min={1000}
                          required={draft.promo_aktif}
                          value={draft.harga_promo}
                          onChange={(e) =>
                            setDraft((d) =>
                              d ? { ...d, harga_promo: e.target.value } : d
                            )
                          }
                          placeholder="cth: 79000"
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-deep">
                          Label Promo (opsional)
                        </label>
                        <input
                          type="text"
                          value={draft.label_promo}
                          onChange={(e) =>
                            setDraft((d) =>
                              d ? { ...d, label_promo: e.target.value } : d
                            )
                          }
                          placeholder="cth: Diskon Akhir Tahun"
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-deep">
                          Mulai Promo (opsional)
                        </label>
                        <input
                          type="date"
                          value={draft.promo_mulai}
                          onChange={(e) =>
                            setDraft((d) =>
                              d ? { ...d, promo_mulai: e.target.value } : d
                            )
                          }
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-deep">
                          Berakhir Otomatis (opsional)
                        </label>
                        <input
                          type="date"
                          value={draft.promo_selesai}
                          onChange={(e) =>
                            setDraft((d) =>
                              d ? { ...d, promo_selesai: e.target.value } : d
                            )
                          }
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-xs"
                        />
                      </div>
                      <label className="sm:col-span-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-deep">
                        <input
                          type="checkbox"
                          checked={draft.featured_promo}
                          onChange={(e) =>
                            setDraft((d) =>
                              d ? { ...d, featured_promo: e.target.checked } : d
                            )
                          }
                          className="h-4 w-4 accent-accent"
                        />
                        <span>
                          Prioritaskan tampil di 2 kartu Promo pada Katalog Pilihan
                        </span>
                      </label>
                    </div>
                  ) : null}
                </div>

                {/* Media Gallery */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-deep">
                      Galeri Media (Gambar / Video Embed)
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  media: [
                                    ...d.media,
                                    { type: "image", url: "" },
                                  ],
                                }
                              : d
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-ice bg-white px-3 text-[11px] font-semibold text-deep transition-colors hover:border-accent hover:bg-surface-soft"
                      >
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Gambar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) =>
                            d
                              ? {
                                  ...d,
                                  media: [
                                    ...d.media,
                                    { type: "video", url: "" },
                                  ],
                                }
                              : d
                          )
                        }
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-ice bg-white px-3 text-[11px] font-semibold text-deep transition-colors hover:border-accent hover:bg-surface-soft"
                      >
                        <Video className="h-3.5 w-3.5" aria-hidden="true" />
                        Tambah Video
                      </button>
                    </div>
                  </div>

                  {draft.media.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-ice/70 bg-surface-soft p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-deep">
                          Media {idx + 1} · {m.type === "image" ? "Gambar" : "Video"}
                        </span>
                        {draft.media.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((d) =>
                                d
                                  ? {
                                      ...d,
                                      media: d.media.filter((_, i) => i !== idx),
                                    }
                                  : d
                              )
                            }
                            className="text-xs text-red-600"
                          >
                            Hapus
                          </button>
                        ) : null}
                      </div>

                      {m.type === "image" ? (
                        <ImageUploadField
                          label="URL / Upload Gambar"
                          value={m.url}
                          folder="catalog"
                          onChange={(url) =>
                            setDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    media: d.media.map((item, i) =>
                                      i === idx ? { ...item, url } : item
                                    ),
                                  }
                                : d
                            )
                          }
                        />
                      ) : (
                        <input
                          type="url"
                          value={m.url}
                          onChange={(e) =>
                            setDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    media: d.media.map((item, i) =>
                                      i === idx
                                        ? { ...item, url: e.target.value }
                                        : item
                                    ),
                                  }
                                : d
                            )
                          }
                          placeholder="https://youtube.com/watch?v=... atau Vimeo/MP4"
                          className="min-h-[42px] w-full rounded-xl border border-ice bg-white px-3 text-sm"
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                    Deskripsi Desain
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={draft.deskripsi}
                    onChange={(e) =>
                      setDraft((d) =>
                        d ? { ...d, deskripsi: e.target.value } : d
                      )
                    }
                    className="mt-1.5 w-full rounded-xl border border-ice p-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
                      Daftar Fitur (1 per baris)
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={draft.fiturText}
                      onChange={(e) =>
                        setDraft((d) =>
                          d ? { ...d, fiturText: e.target.value } : d
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border border-ice p-3 text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-deep">
                      <span>Link Demo Undangan</span>
                      <Lock className="h-3 w-3 text-midnight/45" aria-hidden="true" />
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={draft.link_demo}
                      className="mt-1.5 min-h-[44px] w-full cursor-not-allowed rounded-xl border border-ice bg-surface-soft px-3.5 font-mono text-xs text-midnight/65 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-midnight/55">
                      Rute demo bawaan dari developer.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Live Preview (Card & Modal) before saving (PRD 16.3) */}
              <div className="border-t border-ice bg-surface-soft p-5 sm:p-6 lg:col-span-5 lg:border-t-0 lg:border-l">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-deep">
                    Live Preview
                  </span>
                  <div className="inline-flex rounded-full border border-ice bg-white p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode("card")}
                      className={`rounded-full px-3 py-1 font-semibold ${
                        previewMode === "card"
                          ? "bg-accent text-white"
                          : "text-deep"
                      }`}
                    >
                      Kartu
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode("modal")}
                      className={`rounded-full px-3 py-1 font-semibold ${
                        previewMode === "modal"
                          ? "bg-accent text-white"
                          : "text-deep"
                      }`}
                    >
                      Modal
                    </button>
                  </div>
                </div>

                {previewMode === "card" ? (
                  <div className="mx-auto mt-5 max-w-[270px] overflow-hidden rounded-2xl border border-ice bg-white shadow-md">
                    <div className="relative aspect-[4/5] w-full bg-midnight">
                      <Image
                        src={
                          draft.media.find((m) => m.type === "image")?.url ||
                          "/images/catalog-ivory-clean.jpg"
                        }
                        alt={draft.nama || "Preview"}
                        fill
                        sizes="270px"
                        className="object-cover"
                      />
                      {draft.promo_aktif ? (
                        <span className="absolute top-3 left-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-white">
                          {draft.label_promo || "Promo"}
                        </span>
                      ) : draft.override_best_seller ? (
                        <span className="absolute top-3 left-3 rounded-full bg-midnight px-2.5 py-1 text-[11px] font-semibold text-ice">
                          Best Seller
                        </span>
                      ) : null}
                    </div>
                    <div className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {draft.gaya.map((g) => (
                          <span
                            key={g}
                            className="rounded-full bg-ice/50 px-2 py-0.5 text-[10px] font-semibold uppercase text-deep"
                          >
                            {getStyleLabel(g)}
                          </span>
                        ))}
                      </div>
                      <h4 className="mt-2 font-serif text-lg font-semibold text-midnight">
                        {draft.nama || "Nama Desain"}
                      </h4>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-semibold text-deep">
                          {formatRupiah(
                            draft.promo_aktif && safeHarga(draft.harga_promo) > 0
                              ? safeHarga(draft.harga_promo)
                              : safeHarga(draft.harga)
                          )}
                        </span>
                        {draft.promo_aktif ? (
                          <span className="text-xs text-midnight/45 line-through">
                            {formatRupiah(safeHarga(draft.harga))}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-ice bg-white p-5 shadow-md space-y-3">
                    <h4 className="font-serif text-2xl font-semibold text-midnight">
                      {draft.nama || "Nama Desain"}
                    </h4>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-bold text-deep">
                        {formatRupiah(
                          draft.promo_aktif && safeHarga(draft.harga_promo) > 0
                            ? safeHarga(draft.harga_promo)
                            : safeHarga(draft.harga)
                        )}
                      </span>
                      {draft.promo_aktif ? (
                        <span className="text-sm text-midnight/45 line-through">
                          {formatRupiah(safeHarga(draft.harga))}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-midnight/75">
                      {draft.deskripsi || "Deskripsi desain akan tampil di sini."}
                    </p>
                    <ul className="space-y-1 text-xs text-midnight/80">
                      {draft.fiturText
                        .split("\n")
                        .filter(Boolean)
                        .slice(0, 5)
                        .map((f, i) => (
                          <li key={i}>✓ {f}</li>
                        ))}
                    </ul>
                    <div className="flex gap-2 pt-2">
                      <span className="flex-1 rounded-full bg-accent py-2 text-center text-xs font-semibold text-white">
                        {settings.cta_modal_text}
                      </span>
                      <span className="rounded-full border border-deep/25 px-4 py-2 text-xs font-semibold text-deep">
                        Demo
                      </span>
                    </div>
                  </div>
                )}

                <div className="mt-8 flex items-center justify-end gap-3 border-t border-ice pt-5">
                  <button
                    type="button"
                    onClick={closeDraft}
                    className="min-h-[44px] rounded-full border border-deep/20 bg-white px-5 py-2 text-sm font-semibold text-deep"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={pending || !isDraftDirty}
                    className="min-h-[44px] rounded-full bg-accent px-6 py-2 text-sm font-semibold text-white shadow-md transition-colors hover:bg-deep disabled:cursor-not-allowed disabled:bg-ice disabled:text-ink-muted disabled:shadow-none"
                  >
                    {pending
                      ? "Menyimpan..."
                      : !isDraftDirty
                        ? "Tidak ada perubahan"
                      : draft.status === "published"
                        ? "Simpan & Publish"
                        : "Simpan Draft"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
