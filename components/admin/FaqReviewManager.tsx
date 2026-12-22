"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Save, Star, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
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

type FaqFormInput = z.input<typeof faqFormSchema>;
type FaqFormOutput = z.output<typeof faqFormSchema>;
type ReviewFormInput = z.input<typeof reviewFormSchema>;
type ReviewFormOutput = z.output<typeof reviewFormSchema>;

interface FaqManagerProps {
  faqs: FaqItem[];
  onNotify: (res: ActionResult) => void;
}

export function FaqManagerPanel({ faqs, onNotify }: FaqManagerProps) {
  const [editingOpen, setEditingOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const ordered = [...faqs].sort((a, b) => a.urutan - b.urutan);

  const form = useForm<FaqFormInput, unknown, FaqFormOutput>({
    resolver: zodResolver(faqFormSchema),
    defaultValues: {
      urutan: ordered.length + 1,
      pertanyaan: "",
      jawaban: "",
      is_published: true,
    },
  });

  const openCreate = () => {
    setEditingId(null);
    form.reset({
      id: undefined,
      urutan: ordered.length + 1,
      pertanyaan: "",
      jawaban: "",
      is_published: true,
    });
    setEditingOpen(true);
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
    setEditingOpen(true);
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await saveFaqAction(values);
      onNotify(res);
      if (res.ok) setEditingOpen(false);
    });
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-midnight">
            Modul FAQ
          </h2>
          <p className="text-sm text-midnight/70">
            Tambah, edit, hapus, dan atur urutan pertanyaan (01, 02, 03…).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-deep"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah FAQ</span>
        </button>
      </div>

      {editingOpen ? (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-accent/40 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-midnight">
              {editingId ? "Edit FAQ" : "Tambah FAQ Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingOpen(false)}
              className="rounded-full p-2 hover:bg-surface-soft"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-deep">
                Urutan
              </label>
              <input
                type="number"
                min={1}
                {...form.register("urutan")}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ice px-3 text-sm"
              />
              {form.formState.errors.urutan ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.urutan.message}
                </p>
              ) : null}
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold uppercase text-deep">
                Pertanyaan
              </label>
              <input
                type="text"
                {...form.register("pertanyaan")}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ice px-3 text-sm"
              />
              {form.formState.errors.pertanyaan ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.pertanyaan.message}
                </p>
              ) : null}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-deep">
              Jawaban
            </label>
            <textarea
              rows={3}
              {...form.register("jawaban")}
              className="mt-1 w-full rounded-xl border border-ice p-3 text-sm"
            />
            {form.formState.errors.jawaban ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.jawaban.message}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-deep">
              <input
                type="checkbox"
                {...form.register("is_published")}
                className="h-4 w-4 accent-accent"
              />
              <span>Tampilkan di website publik</span>
            </label>
            <button
              type="submit"
              disabled={pending || !form.formState.isDirty}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{pending ? "Menyimpan..." : "Simpan FAQ"}</span>
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {ordered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-ice bg-white p-4 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-bold text-accent">
                  {String(item.urutan).padStart(2, "0")}
                </span>
                <h3 className="font-semibold text-midnight">
                  {item.pertanyaan}
                </h3>
                {!item.is_published ? (
                  <span className="rounded-full bg-ice/60 px-2 py-0.5 text-[10px] font-semibold">
                    Tersembunyi
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-midnight/70">
                {item.jawaban}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-ice bg-surface-soft px-3 text-xs font-semibold text-deep"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              {confirmId === item.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await deleteFaqAction(item.id);
                        setConfirmId(null);
                        onNotify(res);
                      })
                    }
                    className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="min-h-[38px] rounded-xl border border-ice bg-white px-2.5 text-xs font-semibold text-midnight"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(item.id)}
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-red-200 bg-red-50 px-3 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ReviewManagerProps {
  reviews: ReviewItem[];
  onNotify: (res: ActionResult) => void;
}

export function ReviewManagerPanel({ reviews, onNotify }: ReviewManagerProps) {
  const [editingOpen, setEditingOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const ordered = [...reviews].sort((a, b) => a.urutan - b.urutan);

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

  const watchedFotoUrl = useWatch({
    control: form.control,
    name: "foto_url",
  });

  const openCreate = () => {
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
    setEditingOpen(true);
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
    setEditingOpen(true);
  };

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const res = await saveReviewAction({
        ...values,
        foto_url: values.foto_url || null,
      });
      onNotify(res);
      if (res.ok) setEditingOpen(false);
    });
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-midnight">
            Modul Review Klien
          </h2>
          <p className="text-sm text-midnight/70">
            Kelola testimoni pasangan yang tampil pada slider premium di halaman Home.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-deep"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Review</span>
        </button>
      </div>

      {editingOpen ? (
        <form
          onSubmit={onSubmit}
          className="space-y-4 rounded-2xl border border-accent/40 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-midnight">
              {editingId ? "Edit Review" : "Tambah Review Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingOpen(false)}
              className="rounded-full p-2 hover:bg-surface-soft"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-deep">
                Nama Pasangan
              </label>
              <input
                type="text"
                {...form.register("nama_pasangan")}
                placeholder="Nadia & Raka"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ice px-3 text-sm"
              />
              {form.formState.errors.nama_pasangan ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.nama_pasangan.message}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-deep">
                Kota
              </label>
              <input
                type="text"
                {...form.register("kota")}
                placeholder="Jakarta"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ice px-3 text-sm"
              />
              {form.formState.errors.kota ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.kota.message}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-deep">
                Tanggal Acara
              </label>
              <input
                type="text"
                {...form.register("tanggal_acara")}
                placeholder="14 November 2026"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-ice px-3 text-sm"
              />
              {form.formState.errors.tanggal_acara ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.tanggal_acara.message}
                </p>
              ) : null}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-deep">
                Rating &amp; Urutan
              </label>
              <div className="mt-1 flex gap-2">
                <select
                  {...form.register("rating")}
                  className="min-h-[42px] flex-1 rounded-xl border border-ice px-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Bintang
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  {...form.register("urutan")}
                  className="min-h-[42px] w-16 rounded-xl border border-ice px-2 text-center text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-deep">
              Kutipan Review
            </label>
            <textarea
              rows={3}
              {...form.register("teks")}
              className="mt-1 w-full rounded-xl border border-ice p-3 text-sm"
            />
            {form.formState.errors.teks ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.teks.message}
              </p>
            ) : null}
          </div>

          <ImageUploadField
            label="Foto Pasangan (Opsional)"
            value={watchedFotoUrl ?? ""}
            onChange={(url) =>
              form.setValue("foto_url", url, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            folder="reviews"
            placeholder="Kosongkan untuk monogram inisial otomatis"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-deep">
              <input
                type="checkbox"
                {...form.register("is_published")}
                className="h-4 w-4 accent-accent"
              />
              <span>Tampilkan di website publik</span>
            </label>
            <button
              type="submit"
              disabled={pending || !form.formState.isDirty}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{pending ? "Menyimpan..." : "Simpan Review"}</span>
            </button>
          </div>
        </form>
      ) : null}

      <div className="space-y-3">
        {ordered.map((rev) => (
          <div
            key={rev.id}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-ice bg-white p-4 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-accent">
                  #{String(rev.urutan).padStart(2, "0")}
                </span>
                <h3 className="font-serif text-lg font-semibold text-midnight">
                  {rev.nama_pasangan}
                </h3>
                <span className="text-xs text-midnight/60">
                  {rev.kota} · {rev.tanggal_acara}
                </span>
                <span className="inline-flex items-center gap-0.5 text-amber-500">
                  <Star className="h-3.5 w-3.5 fill-amber-500" />
                  <span className="text-xs font-semibold">{rev.rating}</span>
                </span>
                {!rev.is_published ? (
                  <span className="rounded-full bg-ice/60 px-2 py-0.5 text-[10px] font-semibold text-midnight">
                    Tersembunyi
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-midnight/75">
                &ldquo;{rev.teks}&rdquo;
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(rev)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-ice bg-surface-soft px-3 text-xs font-semibold text-deep"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              {confirmId === rev.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await deleteReviewAction(rev.id);
                        setConfirmId(null);
                        onNotify(res);
                      })
                    }
                    className="min-h-[38px] rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="min-h-[38px] rounded-xl border border-ice bg-white px-2.5 text-xs font-semibold text-midnight"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(rev.id)}
                  className="inline-flex min-h-[38px] items-center rounded-xl border border-red-200 bg-red-50 px-3 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
