"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import {
  deleteFaqAction,
  deleteReviewAction,
  saveFaqAction,
  saveReviewAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import type { FaqItem, ReviewItem } from "@/lib/types";
import { faqFormSchema, reviewFormSchema } from "@/lib/validations/schemas";
import { ImageUploadField } from "./ImageUploadField";
import {
  ActionMenu,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Select,
  StickySaveBar,
  Tabs,
  Textarea,
} from "./ui";

type FaqFormInput = z.input<typeof faqFormSchema>;
type FaqFormOutput = z.output<typeof faqFormSchema>;
type ReviewFormInput = z.input<typeof reviewFormSchema>;
type ReviewFormOutput = z.output<typeof reviewFormSchema>;

interface FaqManagerProps {
  faqs: FaqItem[];
  onNotify: (res: ActionResult) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function FaqManagerPanel({
  faqs,
  onNotify,
  onDirtyChange,
}: FaqManagerProps) {
  const ordered = useMemo(
    () => [...faqs].sort((a, b) => a.urutan - b.urutan),
    [faqs]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null);
  const [mobilePane, setMobilePane] = useState<"form" | "preview">("form");
  const [pending, startTransition] = useTransition();

  const form = useForm<FaqFormInput, unknown, FaqFormOutput>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: {
      urutan: ordered.length + 1,
      pertanyaan: "",
      jawaban: "",
      is_published: true,
    },
  });

  const isDirty = form.formState.isDirty;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const resetForm = () => {
    setEditingId(null);
    form.reset({
      id: undefined,
      urutan: ordered.length + 1,
      pertanyaan: "",
      jawaban: "",
      is_published: true,
    });
  };

  const openEdit = (item: FaqItem) => {
    setEditingId(item.id);
    form.reset({
      id: item.id,
      urutan: item.urutan,
      pertanyaan: item.pertanyaan,
      jawaban: item.jawaban,
      is_published: item.is_published,
    });
    setMobilePane("form");
  };

  const handleMove = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= ordered.length) return;
    const curr = ordered[idx];
    const swap = ordered[targetIdx];
    startTransition(async () => {
      await Promise.all([
        saveFaqAction({ ...curr, urutan: swap.urutan }),
        saveFaqAction({ ...swap, urutan: curr.urutan }),
      ]);
      onNotify({ ok: true, message: "Urutan FAQ diperbarui." });
    });
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await saveFaqAction(values);
      onNotify(res);
      if (res.ok) resetForm();
    });
  });

  const watchedQ = useWatch({ control: form.control, name: "pertanyaan" });
  const watchedA = useWatch({ control: form.control, name: "jawaban" });

  return (
    <div className="space-y-6">
      <div className="lg:hidden">
        <Tabs
          items={[
            { id: "form", label: "Form" },
            { id: "preview", label: "Preview" },
          ]}
          value={mobilePane}
          onChange={setMobilePane}
          ariaLabel="Tampilan FAQ"
        />
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div
            className={`space-y-6 lg:col-span-7 ${
              mobilePane === "preview" ? "hidden lg:block" : ""
            }`}
          >
            <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                  {editingId ? "Edit pertanyaan" : "Tambah pertanyaan baru"}
                </h2>
                {editingId ? (
                  <Button variant="ghost" size="sm" onClick={resetForm}>
                    Batal edit
                  </Button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field
                  label="Urutan"
                  error={form.formState.errors.urutan?.message}
                >
                  <Input type="number" min={1} {...form.register("urutan")} />
                </Field>
                <div className="sm:col-span-3">
                  <Field
                    label="Pertanyaan"
                    required
                    error={form.formState.errors.pertanyaan?.message}
                  >
                    <Input
                      type="text"
                      placeholder="Contoh: Berapa lama proses pengerjaan?"
                      {...form.register("pertanyaan")}
                    />
                  </Field>
                </div>
              </div>

              <Field
                label="Jawaban"
                required
                error={form.formState.errors.jawaban?.message}
              >
                <Textarea
                  rows={3}
                  placeholder="Tulis jawaban yang singkat dan jelas..."
                  {...form.register("jawaban")}
                />
              </Field>

              <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-[var(--adm-text)]">
                <input
                  type="checkbox"
                  {...form.register("is_published")}
                  className="h-4 w-4 accent-[var(--adm-primary)]"
                />
                <span>Tampilkan di website publik</span>
              </label>
            </section>

            <section className="space-y-3 border-t border-[var(--adm-border)] pt-6">
              <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                Daftar FAQ ({ordered.length})
              </h2>
              {ordered.length === 0 ? (
                <EmptyState
                  title="Belum ada FAQ"
                  description="Tambahkan pertanyaan yang sering ditanyakan klien."
                />
              ) : (
                <div className="divide-y divide-[var(--adm-border)] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                  {ordered.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[12px] font-semibold text-[var(--adm-accent-gold)] tabular-nums">
                            {String(item.urutan).padStart(2, "0")}
                          </span>
                          <p className="text-[14px] font-medium text-[var(--adm-text)]">
                            {item.pertanyaan}
                          </p>
                          {!item.is_published ? (
                            <Badge>Tersembunyi</Badge>
                          ) : null}
                        </div>
                        <p className="text-[13px] text-[var(--adm-text-muted)]">
                          {item.jawaban}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={pending || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label="Geser ke atas"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={pending || idx === ordered.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label="Geser ke bawah"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </Button>
                        <ActionMenu
                          disabled={pending}
                          items={[
                            {
                              label: "Hapus",
                              danger: true,
                              onClick: () => setDeleteTarget(item),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div
            className={`lg:col-span-5 ${
              mobilePane === "form" ? "hidden lg:block" : ""
            }`}
          >
            <div className="amerta-admin-card sticky top-20 space-y-3 p-5">
              <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                Preview FAQ
              </p>
              <div className="divide-y divide-[var(--adm-border)] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                {watchedQ || watchedA ? (
                  <div className="p-4">
                    <p className="text-[14px] font-semibold text-[var(--adm-text)]">
                      {watchedQ || "Pertanyaan baru"}
                    </p>
                    <p className="mt-1 text-[13px] text-[var(--adm-text-muted)]">
                      {watchedA || "Jawaban akan tampil di sini."}
                    </p>
                  </div>
                ) : null}
                {ordered
                  .filter((f) => f.is_published)
                  .slice(0, 4)
                  .map((f) => (
                    <div key={f.id} className="p-4">
                      <p className="text-[14px] font-medium text-[var(--adm-text)]">
                        {f.pertanyaan}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--adm-text-muted)]">
                        {f.jawaban}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        <StickySaveBar
          dirty={isDirty}
          saving={pending}
          onReset={resetForm}
          saveLabel={editingId ? "Simpan perubahan" : "Tambah FAQ"}
        />
      </form>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        loading={pending}
        title="Hapus pertanyaan FAQ?"
        description={
          deleteTarget ? `FAQ "${deleteTarget.pertanyaan}" akan dihapus.` : ""
        }
        confirmLabel="Ya, hapus"
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteFaqAction(id);
            setDeleteTarget(null);
            onNotify(res);
          });
        }}
      />
    </div>
  );
}

interface ReviewManagerProps {
  reviews: ReviewItem[];
  onNotify: (res: ActionResult) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function ReviewManagerPanel({
  reviews,
  onNotify,
  onDirtyChange,
}: ReviewManagerProps) {
  const ordered = useMemo(
    () => [...reviews].sort((a, b) => a.urutan - b.urutan),
    [reviews]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ReviewItem | null>(null);
  const [mobilePane, setMobilePane] = useState<"form" | "preview">("form");
  const [pending, startTransition] = useTransition();

  const form = useForm<ReviewFormInput, unknown, ReviewFormOutput>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      nama_pasangan: "",
      kota: "",
      tanggal_acara: "",
      rating: 5,
      teks: "",
      foto_url: "",
      urutan: ordered.length + 1,
      is_published: true,
    },
  });

  const isDirty = form.formState.isDirty;

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const watchedFotoUrl = useWatch({ control: form.control, name: "foto_url" });
  const watchedNama = useWatch({
    control: form.control,
    name: "nama_pasangan",
  });
  const watchedKota = useWatch({ control: form.control, name: "kota" });
  const watchedTeks = useWatch({ control: form.control, name: "teks" });
  const watchedRating = useWatch({ control: form.control, name: "rating" });

  const resetForm = () => {
    setEditingId(null);
    form.reset({
      id: undefined,
      nama_pasangan: "",
      kota: "",
      tanggal_acara: "",
      rating: 5,
      teks: "",
      foto_url: "",
      urutan: ordered.length + 1,
      is_published: true,
    });
  };

  const openEdit = (rev: ReviewItem) => {
    setEditingId(rev.id);
    form.reset({
      id: rev.id,
      nama_pasangan: rev.nama_pasangan,
      kota: rev.kota,
      tanggal_acara: rev.tanggal_acara,
      rating: rev.rating,
      teks: rev.teks,
      foto_url: rev.foto_url ?? "",
      urutan: rev.urutan,
      is_published: rev.is_published,
    });
    setMobilePane("form");
  };

  const handleMove = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= ordered.length) return;
    const curr = ordered[idx];
    const swap = ordered[targetIdx];
    startTransition(async () => {
      await Promise.all([
        saveReviewAction({ ...curr, urutan: swap.urutan }),
        saveReviewAction({ ...swap, urutan: curr.urutan }),
      ]);
      onNotify({ ok: true, message: "Urutan review diperbarui." });
    });
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await saveReviewAction({
        ...values,
        foto_url: values.foto_url || null,
      });
      onNotify(res);
      if (res.ok) resetForm();
    });
  });

  return (
    <div className="space-y-6">
      <div className="lg:hidden">
        <Tabs
          items={[
            { id: "form", label: "Form" },
            { id: "preview", label: "Preview" },
          ]}
          value={mobilePane}
          onChange={setMobilePane}
          ariaLabel="Tampilan review"
        />
      </div>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div
            className={`space-y-6 lg:col-span-7 ${
              mobilePane === "preview" ? "hidden lg:block" : ""
            }`}
          >
            <section className="amerta-admin-card space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                  {editingId ? "Edit review" : "Tambah review baru"}
                </h2>
                {editingId ? (
                  <Button variant="ghost" size="sm" onClick={resetForm}>
                    Batal edit
                  </Button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="Nama pasangan"
                  required
                  error={form.formState.errors.nama_pasangan?.message}
                >
                  <Input
                    type="text"
                    placeholder="Contoh: Nadia & Raka"
                    {...form.register("nama_pasangan")}
                  />
                </Field>
                <Field
                  label="Kota"
                  required
                  error={form.formState.errors.kota?.message}
                >
                  <Input
                    type="text"
                    placeholder="Contoh: Jakarta"
                    {...form.register("kota")}
                  />
                </Field>
                <Field
                  label="Tanggal acara"
                  required
                  error={form.formState.errors.tanggal_acara?.message}
                >
                  <Input
                    type="text"
                    placeholder="Contoh: 14 November 2026"
                    {...form.register("tanggal_acara")}
                  />
                </Field>
                <Field label="Rating & urutan">
                  <div className="flex gap-2">
                    <Select
                      value={String(watchedRating ?? 5)}
                      onChange={(e) =>
                        form.setValue("rating", Number(e.target.value), {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5
                        </option>
                      ))}
                    </Select>
                    <Input
                      type="number"
                      min={0}
                      {...form.register("urutan")}
                      className="w-20 text-center"
                      aria-label="Urutan tampil"
                    />
                  </div>
                </Field>
              </div>

              <Field
                label="Kutipan review"
                required
                error={form.formState.errors.teks?.message}
              >
                <Textarea
                  rows={3}
                  placeholder="Tulis pengalaman pasangan menggunakan Amerta..."
                  {...form.register("teks")}
                />
              </Field>

              <ImageUploadField
                label="Foto pasangan (opsional)"
                helper="Kosongkan untuk menampilkan monogram inisial."
                value={watchedFotoUrl ?? ""}
                onChange={(url) =>
                  form.setValue("foto_url", url, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                folder="reviews"
              />

              <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] text-[var(--adm-text)]">
                <input
                  type="checkbox"
                  {...form.register("is_published")}
                  className="h-4 w-4 accent-[var(--adm-primary)]"
                />
                <span>Tampilkan di website publik</span>
              </label>
            </section>

            <section className="space-y-3 border-t border-[var(--adm-border)] pt-6">
              <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                Daftar review ({ordered.length})
              </h2>
              {ordered.length === 0 ? (
                <EmptyState
                  title="Belum ada review"
                  description="Tambahkan testimoni klien untuk ditampilkan di beranda."
                />
              ) : (
                <div className="divide-y divide-[var(--adm-border)] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                  {ordered.map((rev, idx) => (
                    <div
                      key={rev.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-medium text-[var(--adm-text)]">
                            {rev.nama_pasangan}
                          </span>
                          <span className="text-[12px] text-[var(--adm-text-muted)]">
                            {rev.kota}, {rev.tanggal_acara}
                          </span>
                          <Badge tone="gold">{rev.rating}/5</Badge>
                          {!rev.is_published ? (
                            <Badge>Tersembunyi</Badge>
                          ) : null}
                        </div>
                        <p className="text-[13px] text-[var(--adm-text-muted)]">
                          &ldquo;{rev.teks}&rdquo;
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={pending || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label="Geser ke atas"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={pending || idx === ordered.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label="Geser ke bawah"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => openEdit(rev)}
                        >
                          Edit
                        </Button>
                        <ActionMenu
                          disabled={pending}
                          items={[
                            {
                              label: "Hapus",
                              danger: true,
                              onClick: () => setDeleteTarget(rev),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div
            className={`lg:col-span-5 ${
              mobilePane === "form" ? "hidden lg:block" : ""
            }`}
          >
            <div className="amerta-admin-card sticky top-20 space-y-3 p-5">
              <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                Preview review
              </p>
              <div className="space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)] p-5">
                <p className="text-[12px] font-medium text-[var(--adm-accent-gold)]">
                  Rating {String(watchedRating ?? 5)} dari 5
                </p>
                <p className="text-[14px] leading-relaxed text-[var(--adm-text)]">
                  &ldquo;{watchedTeks || "Kutipan testimoni pasangan akan tampil di sini."}&rdquo;
                </p>
                <div className="border-t border-[var(--adm-border)] pt-3">
                  <p className="text-[14px] font-semibold text-[var(--adm-text)]">
                    {watchedNama || "Nama pasangan"}
                  </p>
                  <p className="text-[12px] text-[var(--adm-text-muted)]">
                    {watchedKota || "Kota"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <StickySaveBar
          dirty={isDirty}
          saving={pending}
          onReset={resetForm}
          saveLabel={editingId ? "Simpan perubahan" : "Tambah review"}
        />
      </form>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        loading={pending}
        title="Hapus review?"
        description={
          deleteTarget
            ? `Review dari "${deleteTarget.nama_pasangan}" akan dihapus.`
            : ""
        }
        confirmLabel="Ya, hapus"
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deleteReviewAction(id);
            setDeleteTarget(null);
            onNotify(res);
          });
        }}
      />
    </div>
  );
}
