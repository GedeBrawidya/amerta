"use client";

import { Check, Plus, RotateCcw, Search, Tags, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  deleteCatalogStyleAction,
  deleteProductAction,
  duplicateProductAction,
  resetAllProductPricesAction,
  saveCatalogStyleAction,
  saveProductAction,
  toggleProductStatusAction,
  type ActionResult,
} from "@/app/gerbang-elve/panel/actions";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import {
  getEffectivePrice,
  getPackageTierLabel,
  getStyleLabel,
  inferPackageId,
  isProductPromoActive,
  productNeedsPriceReset,
  slugifyDesignName,
} from "@/lib/catalog-logic";
import {
  INVITATION_PACKAGE_PRESETS,
  getInvitationPackageFeatures,
  getInvitationPackagePreset,
  type InvitationPackageId,
} from "@/lib/packages-data";
import {
  PRODUCT_STYLES,
  type Product,
  type ProductMedia,
  type ProductStyle,
  type ProductStyleItem,
  type SiteSettings,
} from "@/lib/types";
import { formatRupiah } from "@/lib/whatsapp";
import {
  getTemplatePreviewImage,
  hasTemplatePreview,
  isMissingProductImage,
} from "@/lib/template-previews";
import { ElveLogoPlaceholder } from "@/components/public/ElveLogoPlaceholder";
import {
  ActionMenu,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  Input,
  Select,
  StickySaveBar,
  TableWrapper,
  Tabs,
  Td,
  Textarea,
  Th,
} from "./ui";

interface CatalogManagerPanelProps {
  products: Product[];
  catalogStyles?: ProductStyleItem[];
  settings: SiteSettings;
  referenceTime?: string;
  onNotify: (res: ActionResult) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface ProductDraftForm {
  id?: string;
  nama: string;
  slug: string;
  packageId: InvitationPackageId;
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
  fitur: string[];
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
  const packageId = inferPackageId(p);
  return {
    id: p.id,
    nama: p.nama,
    slug: p.slug,
    packageId,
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
    media: p.media.length ? p.media : [{ type: "image", url: "" }],
    deskripsi: p.deskripsi,
    fitur: p.fitur.length ? p.fitur : getInvitationPackageFeatures(packageId),
    link_demo: p.link_demo === "/demo/" ? `/demo/${p.slug}` : p.link_demo,
    status: p.status,
    urutan: p.urutan,
  };
}

function createEmptyDraft(nextOrder: number): ProductDraftForm {
  const defaultPkg = getInvitationPackagePreset("classic-photo");
  return {
    nama: "",
    slug: "",
    packageId: defaultPkg.id,
    gaya: ["clean"],
    harga: String(defaultPkg.price),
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
    fitur: [...defaultPkg.features],
    link_demo: "",
    status: "published",
    urutan: nextOrder,
  };
}

function FeatureListInput({
  items,
  onChange,
  required,
}: {
  items: string[];
  onChange: (next: string[]) => void;
  required?: boolean;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const pendingFocusIdx = useRef<number | null>(null);
  const rows = items.length ? items : [""];
  const hasAnyValue = rows.some((r) => r.trim().length > 0);

  useEffect(() => {
    if (pendingFocusIdx.current === null) return;
    const idx = pendingFocusIdx.current;
    pendingFocusIdx.current = null;
    inputRefs.current[idx]?.focus();
  });

  const updateRow = (idx: number, value: string) => {
    onChange(rows.map((item, i) => (i === idx ? value : item)));
  };

  const addRowAfter = (idx: number) => {
    const next = [...rows.slice(0, idx + 1), "", ...rows.slice(idx + 1)];
    pendingFocusIdx.current = idx + 1;
    onChange(next);
  };

  const removeRow = (idx: number) => {
    if (rows.length === 1) {
      onChange([""]);
      pendingFocusIdx.current = 0;
      return;
    }
    const next = rows.filter((_, i) => i !== idx);
    pendingFocusIdx.current = Math.max(0, idx - 1);
    onChange(next);
  };

  const handlePaste = (
    idx: number,
    e: React.ClipboardEvent<HTMLInputElement>
  ) => {
    const raw = e.clipboardData.getData("text");
    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, "").trim())
      .filter(Boolean);

    if (lines.length <= 1) return;

    e.preventDefault();
    const before = rows.slice(0, idx);
    const after = rows.slice(idx + 1);
    const next = [...before, ...lines, ...after];
    pendingFocusIdx.current = before.length + lines.length - 1;
    onChange(next);
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addRowAfter(idx);
    } else if (e.key === "Backspace" && rows[idx] === "" && rows.length > 1) {
      e.preventDefault();
      removeRow(idx);
    }
  };

  return (
    <div className="space-y-2">
      {rows.map((value, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <span className="w-5 shrink-0 text-right text-[12px] font-medium tabular-nums text-[var(--adm-text-muted)]">
            {idx + 1}.
          </span>
          <input
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            spellCheck={false}
            required={required && !hasAnyValue && idx === 0}
            value={value}
            onChange={(e) => updateRow(idx, e.target.value)}
            onPaste={(e) => handlePaste(idx, e)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            placeholder={
              idx === 0
                ? "Tulis fitur atau paste banyak baris sekaligus..."
                : "Tulis fitur lainnya..."
            }
            aria-label={`Fitur ${idx + 1}`}
            className="h-10 w-full rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-input-bg)] px-3.5 text-[14px] text-[var(--adm-text)] placeholder:text-[#8c9488] transition-all duration-150 hover:border-[var(--adm-border-strong)] focus:border-[var(--adm-primary)] focus:bg-[var(--adm-surface)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--adm-primary)]/12"
          />
          <button
            type="button"
            onClick={() => removeRow(idx)}
            disabled={rows.length === 1 && !value}
            aria-label={`Hapus fitur ${idx + 1}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-text-muted)] transition-colors hover:border-[var(--adm-danger-border)] hover:bg-[var(--adm-danger-bg)] hover:text-[var(--adm-danger)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
      <div className="pl-7 pt-0.5">
        <button
          type="button"
          onClick={() => addRowAfter(rows.length - 1)}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--adm-text)] transition-colors hover:bg-[var(--adm-surface-subtle)]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah fitur</span>
        </button>
      </div>
    </div>
  );
}

export function CatalogManagerPanel({
  products,
  catalogStyles,
  settings,
  referenceTime,
  onNotify,
  onDirtyChange,
}: CatalogManagerPanelProps) {
  const availableStyles = useMemo(
    () =>
      catalogStyles && catalogStyles.length > 0
        ? catalogStyles
        : PRODUCT_STYLES,
    [catalogStyles]
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft" | "missing-template"
  >("all");
  const [packageFilter, setPackageFilter] = useState<
    "all" | "Elve Classic" | "Elve Premium" | "Elve Custom"
  >("all");
  const [styleFilter, setStyleFilter] = useState<"all" | ProductStyle>("all");
  const [sortBy, setSortBy] = useState<"urutan" | "terlaris" | "harga">("urutan");
  const [draft, setDraft] = useState<ProductDraftForm | null>(null);
  const [initialDraft, setInitialDraft] = useState<ProductDraftForm | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [confirmResetPrices, setConfirmResetPrices] = useState(false);
  const [stylesDialogOpen, setStylesDialogOpen] = useState(false);
  const [newStyleLabel, setNewStyleLabel] = useState("");
  const [newStyleValue, setNewStyleValue] = useState("");
  const [newStyleGroup, setNewStyleGroup] = useState("");
  const [previewMode, setPreviewMode] = useState<"card" | "modal">("card");
  const [mobilePane, setMobilePane] = useState<"form" | "preview">("form");
  const [editFiturManual, setEditFiturManual] = useState(false);
  const [pending, startTransition] = useTransition();

  const isDraftDirty =
    draft !== null && JSON.stringify(draft) !== JSON.stringify(initialDraft);

  useEffect(() => {
    onDirtyChange?.(isDraftDirty);
    return () => onDirtyChange?.(false);
  }, [isDraftDirty, onDirtyChange]);

  const safeHarga = (raw: string) => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const closeDraft = () => {
    setDraft(null);
    setInitialDraft(null);
    setEditFiturManual(false);
    setMobilePane("form");
  };

  const missingTemplateProducts = useMemo(
    () => products.filter((p) => !hasTemplateInCode(p.slug, p.id)),
    [products]
  );

  const productsNeedingPriceReset = useMemo(
    () => products.filter((p) => productNeedsPriceReset(p)),
    [products]
  );

  const styleUsageCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      for (const s of p.gaya) {
        counts.set(s, (counts.get(s) ?? 0) + 1);
      }
    }
    return counts;
  }, [products]);

  const handleAddStyle = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newStyleLabel.trim();
    const value = (newStyleValue.trim() || slugifyDesignName(label)).toLowerCase();
    if (!label || !value) return;
    startTransition(async () => {
      const res = await saveCatalogStyleAction({
        label,
        value,
        group: newStyleGroup.trim() || undefined,
      });
      onNotify(res);
      if (res.ok) {
        setNewStyleLabel("");
        setNewStyleValue("");
        setNewStyleGroup("");
      }
    });
  };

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
        if (
          q &&
          !p.nama.toLowerCase().includes(q) &&
          !p.slug.toLowerCase().includes(q)
        ) {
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

    const fiturList = draft.fitur.map((s) => s.trim()).filter(Boolean);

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
      media: hasTemplatePreview(draft.slug)
        ? [
            {
              type: "image" as const,
              url: getTemplatePreviewImage(draft.slug, "mobile", ""),
              alt: `Preview mobile ${draft.nama || draft.slug}`,
            },
            {
              type: "image" as const,
              url: getTemplatePreviewImage(draft.slug, "desktop", ""),
              alt: `Preview desktop ${draft.nama || draft.slug}`,
            },
          ]
        : draft.media.filter((m) => m.url.trim().length > 0),
      deskripsi: draft.deskripsi,
      fitur: fiturList,
      link_demo: draft.link_demo,
      status: draft.status,
      urutan: Number(draft.urutan),
    };

    startTransition(async () => {
      const res = await saveProductAction(payload);
      onNotify(res);
      if (res.ok) closeDraft();
    });
  };

  if (draft) {
    const previewPrice =
      draft.promo_aktif && safeHarga(draft.harga_promo) > 0
        ? safeHarga(draft.harga_promo)
        : safeHarga(draft.harga);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
              {draft.id ? `Edit katalog: ${draft.nama}` : "Tambah katalog baru"}
            </h2>
            <p className="text-[13px] text-[var(--adm-text-muted)]">
              Atur nama tampil, harga, promo, deskripsi, dan media pratinjau.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={closeDraft}>
            Kembali ke daftar
          </Button>
        </div>

        <div className="lg:hidden">
          <Tabs
            items={[
              { id: "form", label: "Form" },
              { id: "preview", label: "Preview" },
            ]}
            value={mobilePane}
            onChange={setMobilePane}
            ariaLabel="Tampilan editor"
          />
        </div>

        <form onSubmit={handleSaveDraft}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Form */}
            <div
              className={`amerta-admin-card space-y-5 p-5 sm:p-6 lg:col-span-7 ${
                mobilePane === "preview" ? "hidden lg:block" : ""
              }`}
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Nama desain" required>
                  <Input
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
                  />
                </Field>

                <Field
                  label="Slug URL"
                  error={
                    draft.slug && !hasTemplateInCode(draft.slug, draft.id)
                      ? "Template belum tersedia di kode."
                      : undefined
                  }
                >
                  <div className="flex gap-2">
                    <Input type="text" readOnly value={draft.slug} disabled />
                    {draft.id ? (
                      <Button
                        variant="secondary"
                        disabled={
                          !draft.nama.trim() ||
                          slugifyDesignName(draft.nama) === draft.slug
                        }
                        onClick={() => {
                          const slug = slugifyDesignName(draft.nama);
                          setDraft((current) =>
                            current
                              ? {
                                  ...current,
                                  slug,
                                  link_demo: slug ? `/demo/${slug}` : "",
                                }
                              : current
                          );
                        }}
                      >
                        Perbarui
                      </Button>
                    ) : null}
                  </div>
                </Field>
              </div>

              <Field
                label="Paket undangan"
                helper="Daftar fitur otomatis mengikuti paket yang dipilih."
              >
                <div className="flex flex-wrap gap-2">
                  {INVITATION_PACKAGE_PRESETS.map((pkg) => {
                    const active = draft.packageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setEditFiturManual(false);
                          setDraft((d) => {
                            if (!d) return d;
                            let nextGaya: ProductStyle[];
                            if (
                              pkg.id === "classic-text" ||
                              pkg.id === "classic-photo"
                            ) {
                              nextGaya = ["clean"];
                            } else if (pkg.id === "custom") {
                              nextGaya = d.gaya.includes("custom")
                                ? d.gaya
                                : [...d.gaya, "custom"];
                            } else {
                              const withoutCustom = d.gaya.filter(
                                (g) => g !== "custom"
                              );
                              const hasPremiumStyle = withoutCustom.some(
                                (g) =>
                                  g === "luxury" ||
                                  g === "jawa" ||
                                  g === "bali"
                              );
                              nextGaya = hasPremiumStyle
                                ? withoutCustom
                                : ["luxury", ...withoutCustom];
                            }
                            return {
                              ...d,
                              packageId: pkg.id,
                              gaya: nextGaya,
                              harga: String(pkg.price),
                              fitur: [...pkg.features],
                            };
                          });
                        }}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${
                          active
                            ? "border-[var(--adm-primary)] bg-[var(--adm-primary)] text-white"
                            : "border-[var(--adm-border-strong)] bg-[var(--adm-surface)] text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                        }`}
                      >
                        <span>{pkg.shortLabel}</span>
                        <span
                          className={`text-[11px] ${
                            active
                              ? "text-white/75"
                              : "text-[var(--adm-text-muted)]"
                          }`}
                        >
                          ({pkg.hint})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Field>

              <Field label="Gaya atau kategori">
                <div className="flex flex-wrap gap-2">
                  {availableStyles.map((st) => {
                    const active = draft.gaya.includes(st.value);
                    return (
                      <button
                        key={st.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraft((d) => {
                            if (!d) return d;
                            const exists = d.gaya.includes(st.value);
                            const next = exists
                              ? d.gaya.filter((g) => g !== st.value)
                              : [...d.gaya, st.value];
                            return { ...d, gaya: next.length ? next : [st.value] };
                          })
                        }
                        className={`h-8 rounded-[6px] border px-3 text-[13px] font-medium transition-colors ${
                          active
                            ? "border-[var(--adm-primary)] bg-[var(--adm-primary)] text-white"
                            : "border-[var(--adm-border-strong)] bg-[var(--adm-surface)] text-[var(--adm-text)] hover:bg-[var(--adm-surface-subtle)]"
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setStylesDialogOpen(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-dashed border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-3 text-[12px] font-medium text-[var(--adm-text-muted)] transition-colors hover:border-[var(--adm-primary)] hover:text-[var(--adm-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambah gaya</span>
                  </button>
                </div>
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Harga normal (Rp)"
                  required
                  helper={`Otomatis mengikuti paket ${
                    getInvitationPackagePreset(draft.packageId).shortLabel
                  } (${formatRupiah(
                    getInvitationPackagePreset(draft.packageId).price
                  )}).`}
                >
                  <Input
                    type="number"
                    min={1000}
                    required
                    value={draft.harga}
                    onChange={(e) =>
                      setDraft((d) => (d ? { ...d, harga: e.target.value } : d))
                    }
                  />
                </Field>
                <Field label="Status">
                  <Select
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
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </Select>
                </Field>
              </div>

              <div className="space-y-4 border-y border-[var(--adm-border)] py-4">
                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-[var(--adm-text)]">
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
                      className="h-4 w-4 accent-[var(--adm-primary)]"
                    />
                    <span>Tandai sebagai Best Seller</span>
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-[var(--adm-text)]">
                    <input
                      type="checkbox"
                      checked={draft.promo_aktif}
                      onChange={(e) =>
                        setDraft((d) =>
                          d ? { ...d, promo_aktif: e.target.checked } : d
                        )
                      }
                      className="h-4 w-4 accent-[var(--adm-primary)]"
                    />
                    <span>Aktifkan promo</span>
                  </label>
                </div>

                {draft.promo_aktif ? (
                  <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                    <Field label="Harga promo (Rp)" required>
                      <Input
                        type="number"
                        min={1000}
                        required={draft.promo_aktif}
                        value={draft.harga_promo}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, harga_promo: e.target.value } : d
                          )
                        }
                        placeholder="Contoh: 79000"
                      />
                    </Field>
                    <Field label="Label promo">
                      <Input
                        type="text"
                        value={draft.label_promo}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, label_promo: e.target.value } : d
                          )
                        }
                        placeholder="Contoh: Diskon Akhir Tahun"
                      />
                    </Field>
                    <Field label="Tanggal mulai (opsional)">
                      <Input
                        type="date"
                        value={draft.promo_mulai}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, promo_mulai: e.target.value } : d
                          )
                        }
                      />
                    </Field>
                    <Field label="Tanggal berakhir (opsional)">
                      <Input
                        type="date"
                        value={draft.promo_selesai}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, promo_selesai: e.target.value } : d
                          )
                        }
                      />
                    </Field>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--adm-text-muted)] sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={draft.featured_promo}
                        onChange={(e) =>
                          setDraft((d) =>
                            d ? { ...d, featured_promo: e.target.checked } : d
                          )
                        }
                        className="h-4 w-4 accent-[var(--adm-primary)]"
                      />
                      <span>Prioritaskan di slot Promo pada Katalog Pilihan beranda</span>
                    </label>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-medium text-[var(--adm-text)]">
                    Preview Template Otomatis
                  </p>
                  {hasTemplatePreview(draft.slug) ? (
                    <Badge tone="success">Preview otomatis siap</Badge>
                  ) : (
                    <Badge tone="warning">Belum di-capture</Badge>
                  )}
                </div>

                {hasTemplatePreview(draft.slug) ? (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1">
                      <p className="text-[11px] font-medium text-[var(--adm-text-muted)]">
                        Desktop (Laptop Frame)
                      </p>
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-[var(--adm-border)] bg-[#092119]">
                        <Image
                          src={getTemplatePreviewImage(
                            draft.slug,
                            "desktop",
                            "/images/catalog-ivory-clean.jpg"
                          )}
                          alt={`Preview desktop ${draft.nama || draft.slug}`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-[var(--adm-text-muted)]">
                        Mobile (Kartu)
                      </p>
                      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[6px] border border-[var(--adm-border)] bg-[#092119]">
                        <Image
                          src={getTemplatePreviewImage(
                            draft.slug,
                            "mobile",
                            "/images/catalog-ivory-clean.jpg"
                          )}
                          alt={`Preview mobile ${draft.nama || draft.slug}`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[var(--adm-text-muted)]">
                    <p>
                      Upload gambar manual sudah dinonaktifkan. Preview desktop
                      &amp; mobile akan otomatis diambil setelah menjalankan
                      script auto-capture:
                    </p>
                    <pre className="overflow-x-auto rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)] px-3 py-2 font-mono text-[11.5px] text-[var(--adm-text)]">
                      npm run capture:previews -- --slugs=
                      {draft.slug?.trim() || "slug-template-baru"}
                    </pre>
                    {draft.media.some(
                      (m) => m.type === "image" && m.url.trim().length > 0
                    ) ? (
                      <p className="text-[12px]">
                        Sementara memakai gambar fallback lama hingga preview
                        otomatis di-capture.
                      </p>
                    ) : null}
                  </div>
                )}
              </div>

              <Field label="Deskripsi desain" required>
                <Textarea
                  rows={3}
                  required
                  value={draft.deskripsi}
                  onChange={(e) =>
                    setDraft((d) => (d ? { ...d, deskripsi: e.target.value } : d))
                  }
                />
              </Field>

              {(() => {
                const activePreset = getInvitationPackagePreset(draft.packageId);
                const cleanCurrent = draft.fitur
                  .map((f) => f.trim())
                  .filter(Boolean);
                const isCustomFitur =
                  JSON.stringify(cleanCurrent) !==
                  JSON.stringify(activePreset.features);

                return (
                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="text-[13px] font-medium text-[var(--adm-text)]">
                            Daftar fitur
                          </label>
                          <Badge tone={isCustomFitur ? "gold" : "success"}>
                            {isCustomFitur
                              ? `Custom · ${cleanCurrent.length} fitur`
                              : `Otomatis: ${activePreset.shortLabel} · ${cleanCurrent.length} fitur`}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {isCustomFitur ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDraft((d) =>
                                  d
                                    ? { ...d, fitur: [...activePreset.features] }
                                    : d
                                );
                                setEditFiturManual(false);
                              }}
                              className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--adm-text-muted)] transition-colors hover:bg-[var(--adm-surface-subtle)] hover:text-[var(--adm-text)]"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Reset ke paket</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setEditFiturManual((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--adm-text)] transition-colors hover:bg-[var(--adm-surface-subtle)]"
                          >
                            {editFiturManual ? "Selesai ubah" : "Ubah manual"}
                          </button>
                        </div>
                      </div>

                      {editFiturManual ? (
                        <div className="space-y-2 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-3.5">
                          <FeatureListInput
                            items={draft.fitur}
                            required
                            onChange={(next) =>
                              setDraft((d) => (d ? { ...d, fitur: next } : d))
                            }
                          />
                          <p className="text-[12px] text-[var(--adm-text-muted)]">
                            1 baris = 1 fitur. Paste banyak baris sekaligus di
                            baris pertama untuk memecah otomatis.
                          </p>
                        </div>
                      ) : (
                        <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-input-bg)] p-3.5 sm:grid-cols-2">
                          {cleanCurrent.map((feat, idx) => (
                            <li
                              key={`${feat}-${idx}`}
                              className="flex items-start gap-2 text-[13px] text-[var(--adm-text)]"
                            >
                              <Check
                                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--adm-primary)]"
                                aria-hidden="true"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <Field label="Link demo">
                      <Input type="text" readOnly disabled value={draft.link_demo} />
                    </Field>
                  </div>
                );
              })()}
            </div>

            {/* Right: Preview */}
            <div
              className={`lg:col-span-5 ${
                mobilePane === "form" ? "hidden lg:block" : ""
              }`}
            >
              <div className="amerta-admin-card sticky top-20 space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                    Preview
                  </p>
                  <div className="inline-flex rounded-[6px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] p-0.5">
                    {(["card", "modal"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPreviewMode(mode)}
                        className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                          previewMode === mode
                            ? "bg-[var(--adm-primary)] text-white"
                            : "text-[var(--adm-text-muted)] hover:text-[var(--adm-text)]"
                        }`}
                      >
                        {mode === "card" ? "Kartu" : "Detail"}
                      </button>
                    ))}
                  </div>
                </div>

                {previewMode === "card" ? (
                  <div className="mx-auto max-w-[260px] overflow-hidden rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                    <div className="relative aspect-[4/5] w-full bg-[#092119]">
                      {(() => {
                        const previewUrl = getTemplatePreviewImage(
                          draft.slug,
                          "mobile",
                          draft.media.find((m) => m.type === "image")?.url || ""
                        );
                        return isMissingProductImage(previewUrl) ? (
                          <ElveLogoPlaceholder
                            variant="dark"
                            label="Preview segera hadir"
                          />
                        ) : (
                          <Image
                            src={previewUrl}
                            alt={draft.nama || "Preview"}
                            fill
                            unoptimized
                            sizes="260px"
                            className="object-cover"
                          />
                        );
                      })()}
                      {draft.promo_aktif ? (
                        <span className="absolute top-3 left-3 rounded-[6px] bg-[var(--adm-accent-gold)] px-2 py-0.5 text-[12px] font-medium text-white">
                          {draft.label_promo || "Promo"}
                        </span>
                      ) : draft.override_best_seller ? (
                        <span className="absolute top-3 left-3 rounded-[6px] bg-[#092119] px-2 py-0.5 text-[12px] font-medium text-white">
                          Best Seller
                        </span>
                      ) : null}
                    </div>
                    <div className="space-y-1.5 p-4">
                      <p className="text-[12px] text-[var(--adm-text-muted)]">
                        {draft.gaya
                          .map((st) => getStyleLabel(st, availableStyles))
                          .join(", ")}
                      </p>
                      <h4 className="font-serif text-[18px] font-semibold text-[var(--adm-text)]">
                        {draft.nama || "Nama desain"}
                      </h4>
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-[14px] font-semibold text-[var(--adm-primary)]">
                          {formatRupiah(previewPrice)}
                        </span>
                        {draft.promo_aktif ? (
                          <span className="text-[12px] text-[var(--adm-text-muted)] line-through">
                            {formatRupiah(safeHarga(draft.harga))}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5">
                    <h4 className="font-serif text-[20px] font-semibold text-[var(--adm-text)]">
                      {draft.nama || "Nama desain"}
                    </h4>
                    <div className="flex items-baseline gap-2 tabular-nums">
                      <span className="text-[18px] font-semibold text-[var(--adm-primary)]">
                        {formatRupiah(previewPrice)}
                      </span>
                      {draft.promo_aktif ? (
                        <span className="text-[13px] text-[var(--adm-text-muted)] line-through">
                          {formatRupiah(safeHarga(draft.harga))}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--adm-text-muted)]">
                      {draft.deskripsi || "Deskripsi desain akan tampil di sini."}
                    </p>
                    <ul className="space-y-1 text-[13px] text-[var(--adm-text)]">
                      {draft.fitur
                        .map((f) => f.trim())
                        .filter(Boolean)
                        .slice(0, 5)
                        .map((f, i) => (
                          <li key={i}>- {f}</li>
                        ))}
                    </ul>
                    <div className="flex gap-2 pt-2">
                      <span className="flex-1 rounded-[6px] bg-[var(--adm-primary)] py-2 text-center text-[13px] font-medium text-white">
                        {settings.cta_modal_text}
                      </span>
                      <span className="rounded-[6px] border border-[var(--adm-border-strong)] px-4 py-2 text-[13px] font-medium text-[var(--adm-text)]">
                        Demo
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <StickySaveBar
            dirty={isDraftDirty}
            saving={pending}
            onReset={() => {
              if (initialDraft) setDraft(initialDraft);
            }}
            saveLabel={
              draft.status === "published" ? "Simpan & tampilkan" : "Simpan draft"
            }
          />
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[var(--adm-text-muted)]">
          Menampilkan {filtered.length} dari {products.length} desain.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={pending}
            onClick={() => setStylesDialogOpen(true)}
          >
            <Tags className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kelola gaya ({availableStyles.length})</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={pending || productsNeedingPriceReset.length === 0}
            title={
              productsNeedingPriceReset.length === 0
                ? "Semua harga sudah sesuai paket dan tanpa promo"
                : "Hapus semua promo & kembalikan harga awal ke harga paket"
            }
            onClick={() => setConfirmResetPrices(true)}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Refresh harga
              {productsNeedingPriceReset.length > 0
                ? ` (${productsNeedingPriceReset.length})`
                : ""}
            </span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              const nextDraft = createEmptyDraft(products.length + 1);
              setInitialDraft(nextDraft);
              setDraft(nextDraft);
            }}
          >
            Tambah katalog
          </Button>
        </div>
      </div>

      {missingTemplateProducts.length > 0 ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[8px] border border-[var(--adm-warning-border)] bg-[var(--adm-warning-bg)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 text-[13px] text-[var(--adm-warning)]">
            <p className="font-semibold">
              {missingTemplateProducts.length} desain belum memiliki file template di kode
            </p>
            <p className="mt-0.5 break-words">
              {missingTemplateProducts.map((p) => p.nama).join(", ")}. Sebaiknya sembunyikan atau hapus dari katalog.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setStatusFilter((curr) =>
                curr === "missing-template" ? "all" : "missing-template"
              )
            }
          >
            {statusFilter === "missing-template"
              ? "Tampilkan semua"
              : "Filter terdampak"}
          </Button>
        </div>
      ) : null}

      {/* Filters */}
      <div className="amerta-admin-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--adm-text-muted)]"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau slug..."
            aria-label="Cari katalog"
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          aria-label="Filter status"
          onChange={(e) =>
            setStatusFilter(
              e.target.value as
                | "all"
                | "published"
                | "draft"
                | "missing-template"
            )
          }
        >
          <option value="all">Semua status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          {missingTemplateProducts.length > 0 ? (
            <option value="missing-template">
              Template hilang ({missingTemplateProducts.length})
            </option>
          ) : null}
        </Select>
        <Select
          value={packageFilter}
          aria-label="Filter paket"
          onChange={(e) =>
            setPackageFilter(
              e.target.value as
                | "all"
                | "Elve Classic"
                | "Elve Premium"
                | "Elve Custom"
            )
          }
        >
          <option value="all">Semua paket</option>
          <option value="Elve Classic">Elve Classic</option>
          <option value="Elve Premium">Elve Premium</option>
          <option value="Elve Custom">Elve Custom</option>
        </Select>
        <Select
          value={styleFilter}
          aria-label="Filter gaya"
          onChange={(e) =>
            setStyleFilter(e.target.value as "all" | ProductStyle)
          }
        >
          <option value="all">Semua gaya</option>
          {availableStyles.map((s) => (
            <option key={s.value} value={s.value}>
              {s.group ? `${s.group}: ${s.label}` : s.label}
            </option>
          ))}
        </Select>
        <Select
          value={sortBy}
          aria-label="Urutkan katalog"
          onChange={(e) =>
            setSortBy(e.target.value as "urutan" | "terlaris" | "harga")
          }
        >
          <option value="urutan">Urutan tampil</option>
          <option value="terlaris">Terjual terbanyak</option>
          <option value="harga">Harga terendah</option>
        </Select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada desain yang cocok"
          description="Coba ubah filter atau kata kunci pencarian."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPackageFilter("all");
                setStyleFilter("all");
              }}
            >
              Reset filter
            </Button>
          }
        />
      ) : (
        <TableWrapper>
          <thead>
            <tr>
              <Th>Foto</Th>
              <Th>Nama &amp; slug</Th>
              <Th>Paket</Th>
              <Th>Harga</Th>
              <Th align="right">Terjual</Th>
              <Th>Status</Th>
              <Th align="right">Aksi</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const promoActive = isProductPromoActive(item, referenceTime);
              const hasTemplate = hasTemplateInCode(item.slug, item.id);
              const thumb = getTemplatePreviewImage(
                item.slug,
                "mobile",
                item.media.find((m) => m.type === "image")?.url ?? ""
              );
              const thumbMissing = isMissingProductImage(thumb);

              // Maximum 2 badges per row
              const secondaryBadge = !hasTemplate ? (
                <Badge tone="warning">Template hilang</Badge>
              ) : promoActive ? (
                <Badge tone="gold">{item.label_promo || "Promo"}</Badge>
              ) : item.override_best_seller ? (
                <Badge tone="neutral">Best Seller</Badge>
              ) : null;

              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-[var(--adm-surface-subtle)]/60"
                >
                  <Td>
                    <div className="relative h-12 w-10 overflow-hidden rounded-[4px] border border-[var(--adm-border)] bg-[#092119]">
                      {thumbMissing ? (
                        <ElveLogoPlaceholder variant="dark" compact className="!p-1" />
                      ) : (
                        <Image
                          src={thumb}
                          alt={item.nama}
                          fill
                          unoptimized
                          sizes="40px"
                          className="object-cover"
                        />
                      )}
                    </div>
                  </Td>
                  <Td className="max-w-[260px]">
                    <p className="truncate font-medium text-[var(--adm-text)]">
                      {item.nama}
                    </p>
                    <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                      {item.slug}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap text-[13px] text-[var(--adm-text-muted)]">
                    {getPackageTierLabel(item.gaya).replace("Elve ", "")}
                  </Td>
                  <Td className="whitespace-nowrap tabular-nums">
                    <p className="font-medium text-[var(--adm-text)]">
                      {formatRupiah(getEffectivePrice(item, referenceTime))}
                    </p>
                    {promoActive ? (
                      <p className="text-[12px] text-[var(--adm-text-muted)] line-through">
                        {formatRupiah(item.harga)}
                      </p>
                    ) : null}
                  </Td>
                  <Td align="right" className="tabular-nums text-[var(--adm-text-muted)]">
                    {item.jumlah_terjual}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={item.status === "published" ? "success" : "neutral"}
                      >
                        {item.status === "published" ? "Published" : "Draft"}
                      </Badge>
                      {secondaryBadge}
                    </div>
                  </Td>
                  <Td align="right">
                    <div className="inline-flex flex-nowrap items-center justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pending}
                        onClick={() => {
                          const nextDraft = productToDraft(item);
                          setInitialDraft({
                            ...nextDraft,
                            link_demo: item.link_demo,
                          });
                          setDraft(nextDraft);
                        }}
                      >
                        Edit
                      </Button>
                      <ActionMenu
                        disabled={pending}
                        items={[
                          {
                            label: "Duplikasi",
                            onClick: () =>
                              startTransition(async () => {
                                const res = await duplicateProductAction(item.id);
                                onNotify(res);
                              }),
                          },
                          {
                            label:
                              item.status === "published"
                                ? "Jadikan Draft"
                                : "Publish",
                            onClick: () =>
                              startTransition(async () => {
                                const res = await toggleProductStatusAction(
                                  item.id
                                );
                                onNotify(res);
                              }),
                          },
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

      <Dialog
        open={stylesDialogOpen}
        onClose={() => setStylesDialogOpen(false)}
        title="Kelola gaya & kategori katalog"
        description="Tambah atau hapus gaya yang bisa dipilih saat mengedit desain dan tampil di filter katalog publik."
        maxWidthClass="max-w-[520px]"
      >
        <div className="space-y-5">
          <form onSubmit={handleAddStyle} className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-input-bg)] p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nama gaya" required>
                <Input
                  type="text"
                  required
                  value={newStyleLabel}
                  onChange={(e) => {
                    const label = e.target.value;
                    setNewStyleLabel(label);
                    setNewStyleValue(slugifyDesignName(label));
                  }}
                  placeholder="Contoh: Style Sunda"
                />
              </Field>
              <Field label="Kode/slug" required>
                <Input
                  type="text"
                  required
                  value={newStyleValue}
                  onChange={(e) =>
                    setNewStyleValue(slugifyDesignName(e.target.value))
                  }
                  placeholder="style-sunda"
                />
              </Field>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Field label="Grup (opsional)">
                  <Input
                    type="text"
                    value={newStyleGroup}
                    onChange={(e) => setNewStyleGroup(e.target.value)}
                    placeholder="Contoh: Daerah"
                  />
                </Field>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={pending}
                disabled={!newStyleLabel.trim() || !newStyleValue.trim()}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah gaya</span>
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            <p className="text-[12px] font-medium text-[var(--adm-text-muted)]">
              Daftar gaya saat ini ({availableStyles.length})
            </p>
            <ul className="max-h-[260px] divide-y divide-[var(--adm-border)] overflow-y-auto rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
              {availableStyles.map((st) => {
                const count = styleUsageCounts.get(st.value) ?? 0;
                const canDelete = availableStyles.length > 1 && count === 0;
                return (
                  <li
                    key={st.value}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-[var(--adm-text)]">
                          {st.label}
                        </span>
                        {st.group ? (
                          <Badge tone="neutral">{st.group}</Badge>
                        ) : null}
                      </div>
                      <p className="text-[12px] text-[var(--adm-text-muted)]">
                        {st.value} · {count} desain
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={pending || !canDelete}
                      title={
                        count > 0
                          ? `Masih dipakai oleh ${count} desain`
                          : availableStyles.length <= 1
                            ? "Minimal harus ada 1 gaya"
                            : `Hapus gaya ${st.label}`
                      }
                      aria-label={`Hapus gaya ${st.label}`}
                      onClick={() =>
                        startTransition(async () => {
                          const res = await deleteCatalogStyleAction(st.value);
                          onNotify(res);
                        })
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-[var(--adm-border)] bg-[var(--adm-surface)] text-[var(--adm-text-muted)] transition-colors hover:border-[var(--adm-danger-border)] hover:bg-[var(--adm-danger-bg)] hover:text-[var(--adm-danger)] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={confirmResetPrices}
        onClose={() => setConfirmResetPrices(false)}
        loading={pending}
        danger={false}
        title="Refresh semua harga ke harga paket?"
        description={`Semua promo pada ${productsNeedingPriceReset.length} desain akan dinonaktifkan/dihapus, dan harga awal akan disesuaikan ke harga paket: Classic Teks Rp69.000, Classic Foto Rp129.000, Premium Rp159.000, Custom Rp350.000.`}
        confirmLabel="Ya, refresh harga"
        onConfirm={() => {
          startTransition(async () => {
            const res = await resetAllProductPricesAction();
            setConfirmResetPrices(false);
            onNotify(res);
          });
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        loading={pending}
        title="Hapus desain katalog?"
        description={
          deleteTarget
            ? `Desain "${deleteTarget.nama}" akan dihapus permanen dari katalog.`
            : ""
        }
        confirmLabel="Ya, hapus"
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteProductAction(id);
            setDeleteTarget(null);
            onNotify(res);
          });
        }}
      />
    </div>
  );
}
