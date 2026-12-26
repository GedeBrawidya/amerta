"use client";

import {
  Check,
  Loader2,
  Lock,
  Music,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  deleteDemoMusicTrackAction,
  saveDemoMusicTrackAction,
  type ActionResult,
} from "@/app/gerbang-elve/panel/actions";
import {
  getAssignedDemoMusicStyleMap,
  getDemoMusicStyleLabel,
  getDemoMusicStyleSlots,
} from "@/lib/demo-music";
import type { DemoMusicTrack, ProductStyleItem } from "@/lib/types";
import {
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  Input,
} from "./ui";

interface DemoMusicManagerPanelProps {
  tracks: DemoMusicTrack[];
  catalogStyles?: ProductStyleItem[];
  onNotify: (res: ActionResult) => void;
}

interface TrackFormState {
  id?: string;
  title: string;
  audio_url: string;
  style_keys: string[];
}

export function DemoMusicManagerPanel({
  tracks,
  catalogStyles,
  onNotify,
}: DemoMusicManagerPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DemoMusicTrack | null>(null);
  const [form, setForm] = useState<TrackFormState>({
    title: "",
    audio_url: "",
    style_keys: [],
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const styleSlots = useMemo(
    () => getDemoMusicStyleSlots(catalogStyles),
    [catalogStyles]
  );

  // Map every style key -> owning track across ALL tracks (for overview strip)
  const globalAssignedMap = useMemo(
    () => getAssignedDemoMusicStyleMap(tracks),
    [tracks]
  );

  // Map every style key -> owning track EXCLUDING the one currently being edited
  const editAssignedMap = useMemo(
    () => getAssignedDemoMusicStyleMap(tracks, form.id),
    [tracks, form.id]
  );

  const unassignedSlotsCount = useMemo(
    () => styleSlots.filter((slot) => !globalAssignedMap.has(slot.key)).length,
    [styleSlots, globalAssignedMap]
  );

  function openCreateDialog() {
    setForm({
      title: "",
      audio_url: "",
      style_keys: [],
    });
    setDialogOpen(true);
  }

  function openEditDialog(track: DemoMusicTrack) {
    setForm({
      id: track.id,
      title: track.title,
      audio_url: track.audio_url,
      style_keys: [...track.style_keys],
    });
    setDialogOpen(true);
  }

  function toggleStyleKey(key: string) {
    if (editAssignedMap.has(key)) return;
    setForm((prev) => {
      const exists = prev.style_keys.includes(key);
      return {
        ...prev,
        style_keys: exists
          ? prev.style_keys.filter((k) => k !== key)
          : [...prev.style_keys, key],
      };
    });
  }

  async function handleAudioUpload(file: File | null) {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", "demo");
      body.append("kind", "audio");

      const res = await fetch("/api/upload", {
        method: "POST",
        body,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "Gagal mengunggah file lagu.");
      }

      const defaultTitle = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim()
        .slice(0, 80);

      setForm((prev) => ({
        ...prev,
        audio_url: json.url as string,
        title: prev.title.trim() ? prev.title : defaultTitle,
      }));
      onNotify({
        ok: true,
        message: "File lagu berhasil diunggah. Pilih style lalu klik Simpan.",
      });
    } catch (err) {
      onNotify({
        ok: false,
        message:
          err instanceof Error ? err.message : "Gagal mengunggah file lagu.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleSave() {
    if (!form.title.trim()) {
      onNotify({ ok: false, message: "Judul lagu wajib diisi." });
      return;
    }
    if (!form.audio_url.trim()) {
      onNotify({
        ok: false,
        message: "Upload file lagu atau masukkan URL audio terlebih dahulu.",
      });
      return;
    }
    if (form.style_keys.length === 0) {
      onNotify({
        ok: false,
        message: "Pilih minimal satu style untuk lagu ini.",
      });
      return;
    }

    startTransition(async () => {
      const res = await saveDemoMusicTrackAction({
        id: form.id,
        title: form.title.trim(),
        audio_url: form.audio_url.trim(),
        style_keys: form.style_keys,
      });
      onNotify(res);
      if (res.ok) {
        setDialogOpen(false);
      }
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setDeleteTarget(null);
    startTransition(async () => {
      const res = await deleteDemoMusicTrackAction(targetId);
      onNotify(res);
    });
  }

  return (
    <div className="space-y-6">
      {/* Header strip + add CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-deep/10 bg-white p-5 shadow-xs">
        <div className="max-w-2xl">
          <h2 className="font-serif text-lg font-semibold text-midnight">
            Lagu Demo per Style
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-deep/70 sm:text-sm">
            Upload backsound demo berdasarkan style undangan. Gaya{" "}
            <strong>Luxury</strong> dan <strong>Clean</strong> otomatis
            digabung menjadi satu slot (<strong>Luxury &amp; Clean</strong>).
            Satu lagu bisa dipakai untuk satu atau beberapa style sekaligus, dan
            style yang sudah dipilih akan otomatis terkunci.
          </p>
        </div>
        <Button
          onClick={openCreateDialog}
          disabled={isPending || unassignedSlotsCount === 0}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Lagu Demo</span>
        </Button>
      </div>

      {/* Style coverage overview */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {styleSlots.map((slot) => {
          const owner = globalAssignedMap.get(slot.key);
          return (
            <div
              key={slot.key}
              className={`rounded-2xl border p-4 transition-colors ${
                owner
                  ? "border-emerald-200 bg-emerald-50/50"
                  : "border-dashed border-deep/20 bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-midnight">
                  {slot.label}
                </p>
                {owner ? (
                  <Badge tone="success">Aktif</Badge>
                ) : (
                  <Badge tone="neutral">Default</Badge>
                )}
              </div>
              <p className="mt-1.5 truncate text-xs text-deep/70">
                {owner ? owner.title : "Memakai audio bawaan template"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Track list */}
      {tracks.length === 0 ? (
        <div className="rounded-2xl border border-deep/10 bg-white p-6">
          <EmptyState
            title="Belum ada lagu demo kustom"
            description="Saat ini seluruh live demo menggunakan backsound bawaan template. Upload lagu pertama untuk mengganti musik demo per style."
            action={
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Upload Lagu Demo</span>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {tracks.map((track) => (
            <div
              key={track.id}
              className="flex flex-col gap-4 rounded-2xl border border-deep/10 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-deep/5 text-deep">
                    <Music className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="truncate font-serif text-base font-semibold text-midnight">
                    {track.title}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {track.style_keys.map((key) => (
                    <Badge key={key} tone="gold">
                      {getDemoMusicStyleLabel(key, styleSlots)}
                    </Badge>
                  ))}
                </div>

                <audio
                  controls
                  preload="none"
                  src={track.audio_url}
                  className="h-9 w-full max-w-md"
                />
              </div>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  onClick={() => openEditDialog(track)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setDeleteTarget(track)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => !uploading && !isPending && setDialogOpen(false)}
        title={form.id ? "Edit Lagu Demo" : "Tambah Lagu Demo Baru"}
        description="Pilih file audio dan tentukan style katalog yang memakai lagu ini."
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              disabled={uploading || isPending}
              onClick={() => setDialogOpen(false)}
            >
              Batal
            </Button>
            <Button
              disabled={
                uploading ||
                isPending ||
                !form.title.trim() ||
                !form.audio_url.trim() ||
                form.style_keys.length === 0
              }
              onClick={handleSave}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>Simpan Lagu</span>
              )}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <Field label="Judul Lagu" required>
            <Input
              value={form.title}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Contoh: Rindik Ubud Instrument"
              maxLength={80}
            />
          </Field>

          <Field
            label="File Audio (.mp3 / .m4a / .aac / .wav / .ogg)"
            required
          >
            <div className="space-y-3">
              <p className="text-[11px] text-deep/60">
                Maksimal 15 MB. File terverifikasi aman dan langsung tersimpan ke media server.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg"
                  className="hidden"
                  onChange={(e) =>
                    void handleAudioUpload(e.target.files?.[0] ?? null)
                  }
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Mengunggah...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {form.audio_url ? "Ganti File Lagu" : "Upload File Lagu"}
                      </span>
                    </>
                  )}
                </Button>
              </div>

              <Input
                value={form.audio_url}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, audio_url: e.target.value }))
                }
                placeholder="Atau tempel URL langsung: https://.../lagu.mp3"
              />

              {form.audio_url ? (
                <audio
                  controls
                  preload="metadata"
                  src={form.audio_url}
                  className="h-9 w-full"
                />
              ) : null}
            </div>
          </Field>

          <Field
            label="Pilih Style untuk Lagu Ini"
            required
          >
            <p className="mb-2 text-[11px] text-deep/60">
              Bisa pilih 1 atau beberapa style sekaligus. Style yang sudah dipakai lagu lain otomatis terkunci.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {styleSlots.map((slot) => {
                const lockedBy = editAssignedMap.get(slot.key);
                const selected = form.style_keys.includes(slot.key);
                const disabled = Boolean(lockedBy);

                return (
                  <button
                    key={slot.key}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleStyleKey(slot.key)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                      disabled
                        ? "cursor-not-allowed border-deep/10 bg-deep/[0.03] opacity-60"
                        : selected
                        ? "border-accent bg-accent/10 text-midnight"
                        : "border-deep/15 bg-white text-deep hover:border-deep/35"
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        disabled
                          ? "border-deep/20 bg-deep/10 text-deep/50"
                          : selected
                          ? "border-accent bg-accent text-white"
                          : "border-deep/30 bg-white"
                      }`}
                    >
                      {disabled ? (
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                      ) : selected ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold">{slot.label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-deep/65">
                        {lockedBy
                          ? `Sudah dipakai: "${lockedBy.title}"`
                          : slot.description ?? slot.key}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Field>
        </div>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus lagu demo?"
        description={
          deleteTarget
            ? `Lagu "${deleteTarget.title}" akan dihapus. Style yang tadinya memakai lagu ini akan kembali ke audio bawaan template dan bisa dipilih ulang.`
            : ""
        }
        confirmLabel="Hapus Lagu"
        danger
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
