"use client";

import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  deletePortfolioAction,
  savePortfolioAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import type { PortfolioItem } from "@/lib/types";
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

interface PortfolioManagerPanelProps {
  portfolios: PortfolioItem[];
  onNotify: (res: ActionResult) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function PortfolioManagerPanel({
  portfolios,
  onNotify,
  onDirtyChange,
}: PortfolioManagerPanelProps) {
  const ordered = useMemo(
    () => [...portfolios].sort((a, b) => a.urutan - b.urutan),
    [portfolios]
  );

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<"guestbook-dashboard" | "website">(
    "website"
  );
  const [title, setTitle] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [description, setDescription] = useState("");
  const [urutan, setUrutan] = useState(ordered.length + 1);
  const [baseline, setBaseline] = useState("");
  const [mobilePane, setMobilePane] = useState<"form" | "preview">("form");
  const [deleteTarget, setDeleteTarget] = useState<PortfolioItem | null>(null);
  const [pending, startTransition] = useTransition();

  const currentSnap = JSON.stringify({
    editingId,
    category,
    title,
    coverUrl,
    linkUrl,
    description,
    urutan,
  });
  const isDirty = Boolean(
    (title || coverUrl || linkUrl || description) &&
      (baseline === "" || currentSnap !== baseline)
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  const resetForm = () => {
    setEditingId(undefined);
    setCategory("website");
    setTitle("");
    setCoverUrl("");
    setLinkUrl("");
    setDescription("");
    setUrutan(ordered.length + 1);
    setBaseline("");
  };

  const handleEdit = (item: PortfolioItem) => {
    setEditingId(item.id);
    setCategory(item.category);
    setTitle(item.title);
    setCoverUrl(item.cover_url);
    setLinkUrl(item.link_url);
    setDescription(item.description);
    setUrutan(item.urutan);
    setBaseline(
      JSON.stringify({
        editingId: item.id,
        category: item.category,
        title: item.title,
        coverUrl: item.cover_url,
        linkUrl: item.link_url,
        description: item.description,
        urutan: item.urutan,
      })
    );
    setMobilePane("form");
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= ordered.length) return;
    const curr = ordered[index];
    const swap = ordered[targetIdx];
    startTransition(async () => {
      await Promise.all([
        savePortfolioAction({ ...curr, urutan: swap.urutan }),
        savePortfolioAction({ ...swap, urutan: curr.urutan }),
      ]);
      onNotify({ ok: true, message: "Urutan portofolio diperbarui." });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await savePortfolioAction({
        id: editingId,
        category,
        title,
        cover_url: coverUrl,
        link_url: linkUrl,
        description,
        urutan,
      });
      onNotify(res);
      if (res.ok) resetForm();
    });
  };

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
          ariaLabel="Tampilan portofolio"
        />
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Form + Ordered List */}
          <div
            className={`space-y-6 lg:col-span-7 ${
              mobilePane === "preview" ? "hidden lg:block" : ""
            }`}
          >
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                  {editingId ? "Edit portofolio" : "Tambah portofolio"}
                </h2>
                {editingId ? (
                  <Button variant="ghost" size="sm" onClick={resetForm}>
                    Batal edit
                  </Button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Kategori produk">
                  <Select
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as "guestbook-dashboard" | "website"
                      )
                    }
                  >
                    <option value="website">Website</option>
                    <option value="guestbook-dashboard">
                      GuestBook Dashboard
                    </option>
                  </Select>
                </Field>
                <Field label="Judul proyek" required>
                  <Input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Studio Arsitektur Senopati"
                  />
                </Field>
                <Field
                  label="Link URL proyek"
                  helper="Diawali https://, http://, atau /."
                >
                  <Input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://contoh-website.com"
                  />
                </Field>
                <Field label="Urutan tampil">
                  <Input
                    type="number"
                    min={0}
                    value={urutan}
                    onChange={(e) => setUrutan(Number(e.target.value) || 0)}
                  />
                </Field>
              </div>

              <ImageUploadField
                label="Cover portofolio"
                folder="catalog"
                value={coverUrl}
                onChange={setCoverUrl}
              />

              <Field label="Deskripsi singkat">
                <Textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan fitur atau konsep proyek ini..."
                />
              </Field>
            </section>

            <section className="space-y-3 border-t border-[var(--adm-border)] pt-6">
              <h2 className="text-[16px] font-semibold text-[var(--adm-text)]">
                Daftar portofolio ({ordered.length})
              </h2>
              {ordered.length === 0 ? (
                <EmptyState
                  title="Belum ada portofolio"
                  description="Tambahkan contoh website atau dashboard guestbook melalui form di atas."
                />
              ) : (
                <div className="divide-y divide-[var(--adm-border)] rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                  {ordered.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-[4px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)]">
                          {item.cover_url ? (
                            <Image
                              src={item.cover_url}
                              alt={item.title}
                              fill
                              unoptimized
                              sizes="64px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[14px] font-medium text-[var(--adm-text)]">
                              {item.title}
                            </p>
                            <Badge>
                              {item.category === "website"
                                ? "Website"
                                : "GuestBook"}
                            </Badge>
                          </div>
                          <p className="truncate text-[12px] text-[var(--adm-text-muted)]">
                            {item.description || "Tanpa deskripsi"}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={pending || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={`Geser ${item.title} ke atas`}
                          title="Geser ke atas"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={pending || idx === ordered.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={`Geser ${item.title} ke bawah`}
                          title="Geser ke bawah"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--adm-border)] text-[var(--adm-text-muted)] hover:bg-[var(--adm-surface-subtle)] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleEdit(item)}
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

          {/* Right: Preview */}
          <div
            className={`lg:col-span-5 ${
              mobilePane === "form" ? "hidden lg:block" : ""
            }`}
          >
            <div className="sticky top-20 space-y-3 rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface-subtle)] p-5">
              <p className="text-[13px] font-semibold text-[var(--adm-text)]">
                Preview kartu portofolio
              </p>
              <div className="overflow-hidden rounded-[8px] border border-[var(--adm-border)] bg-[var(--adm-surface)]">
                <div className="relative aspect-[4/3] w-full bg-[var(--adm-bg)]">
                  {coverUrl ? (
                    <Image
                      src={coverUrl}
                      alt={title || "Preview"}
                      fill
                      unoptimized
                      sizes="360px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[13px] text-[var(--adm-text-muted)]">
                      Cover belum diunggah
                    </div>
                  )}
                </div>
                <div className="space-y-2 p-4">
                  <Badge>
                    {category === "website" ? "Website" : "GuestBook Dashboard"}
                  </Badge>
                  <h3 className="font-serif text-[18px] font-semibold text-[var(--adm-text)]">
                    {title || "Judul proyek"}
                  </h3>
                  <p className="text-[13px] text-[var(--adm-text-muted)]">
                    {description || "Deskripsi singkat proyek akan tampil di sini."}
                  </p>
                  {linkUrl ? (
                    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--adm-primary)]">
                      Lihat proyek
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <StickySaveBar
          dirty={isDirty}
          saving={pending}
          onReset={resetForm}
          saveLabel={editingId ? "Simpan perubahan" : "Tambah portofolio"}
        />
      </form>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        loading={pending}
        title="Hapus portofolio?"
        description={
          deleteTarget
            ? `Portofolio "${deleteTarget.title}" akan dihapus permanen.`
            : ""
        }
        confirmLabel="Ya, hapus"
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          startTransition(async () => {
            const res = await deletePortfolioAction(id);
            setDeleteTarget(null);
            onNotify(res);
            if (editingId === id) resetForm();
          });
        }}
      />
    </div>
  );
}
