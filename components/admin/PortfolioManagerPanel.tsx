"use client";

import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import {
  deletePortfolioAction,
  savePortfolioAction,
  type ActionResult,
} from "@/app/gerbang-amerta/panel/actions";
import type { PortfolioItem } from "@/lib/types";
import { ImageUploadField } from "./ImageUploadField";

interface PortfolioManagerPanelProps {
  portfolios: PortfolioItem[];
  onNotify: (res: ActionResult) => void;
}

export function PortfolioManagerPanel({
  portfolios,
  onNotify,
}: PortfolioManagerPanelProps) {
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<"guestbook-dashboard" | "website">(
    "website"
  );
  const [title, setTitle] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [description, setDescription] = useState("");
  const [urutan, setUrutan] = useState(portfolios.length + 1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const resetForm = () => {
    setEditingId(undefined);
    setCategory("website");
    setTitle("");
    setCoverUrl("");
    setLinkUrl("");
    setDescription("");
    setUrutan(portfolios.length + 1);
  };

  const handleEdit = (item: PortfolioItem) => {
    setEditingId(item.id);
    setCategory(item.category);
    setTitle(item.title);
    setCoverUrl(item.cover_url);
    setLinkUrl(item.link_url);
    setDescription(item.description);
    setUrutan(item.urutan);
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

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deletePortfolioAction(id);
      setConfirmDeleteId(null);
      onNotify(res);
      if (editingId === id) resetForm();
    });
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-hairline bg-white p-6 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-midnight">
            {editingId ? "Edit Portofolio" : "Tambah Portofolio Website & GuestBook"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-ink-muted hover:text-midnight"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Kategori Produk
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value as "guestbook-dashboard" | "website"
                )
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm"
            >
              <option value="website">Website</option>
              <option value="guestbook-dashboard">GuestBook Dashboard</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Judul Proyek
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Studio Arsitektur Senopati"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Link URL Proyek
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://contoh-website.com"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
              Urutan Tampil
            </label>
            <input
              type="number"
              value={urutan}
              onChange={(e) => setUrutan(Number(e.target.value) || 0)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-hairline bg-paper-alt/70 px-3.5 text-sm"
            />
          </div>
        </div>

        <ImageUploadField
          label="Cover Portofolio"
          folder="catalog"
          value={coverUrl}
          onChange={setCoverUrl}
        />

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-deep">
            Deskripsi Singkat
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan fitur atau konsep proyek ini..."
            className="mt-1.5 w-full rounded-xl border border-hairline bg-paper-alt/70 p-3.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {editingId ? "Simpan Perubahan" : "Tambah Portofolio"}
        </button>
      </form>

      {/* List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {portfolios.map((item) => (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-xs"
          >
            {item.cover_url && (
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-alt">
                <Image
                  src={item.cover_url}
                  alt={item.title}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-4 space-y-2">
              <span className="inline-block rounded-full bg-paper-alt px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-deep">
                {item.category === "website" ? "Website" : "GuestBook Dashboard"}
              </span>
              <h3 className="font-serif text-lg font-semibold text-midnight">
                {item.title}
              </h3>
              <p className="text-xs text-ink-muted line-clamp-2">
                {item.description}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-hairline/70">
                {item.link_url ? (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                  >
                    Lihat <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-xs text-sage">Tanpa link</span>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="rounded-lg p-1.5 text-ink-muted hover:bg-paper-alt"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleDelete(item.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-hairline px-2 py-1 text-[11px] font-semibold text-midnight"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
