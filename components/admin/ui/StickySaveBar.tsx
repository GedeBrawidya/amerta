"use client";

import { Button } from "./Button";

export function StickySaveBar({
  dirty,
  saving = false,
  canSave = true,
  onReset,
  onSubmit,
  message = "Ada perubahan yang belum disimpan.",
  saveLabel = "Simpan",
}: {
  dirty: boolean;
  saving?: boolean;
  canSave?: boolean;
  onReset: () => void;
  onSubmit?: () => void;
  message?: string;
  saveLabel?: string;
}) {
  if (!dirty) return null;

  return (
    <div
      role="region"
      aria-label="Simpan perubahan"
      className="sticky bottom-3 z-20 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--adm-border-strong)] bg-[var(--adm-surface)] px-4 py-3 shadow-lg"
    >
      <p className="text-[13px] font-medium text-[var(--adm-text)]">
        {message}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={saving}
          onClick={onReset}
        >
          Batalkan
        </Button>
        <Button
          variant="primary"
          size="sm"
          type={onSubmit ? "button" : "submit"}
          loading={saving}
          disabled={!canSave}
          onClick={onSubmit}
        >
          {saving ? "Menyimpan..." : saveLabel}
        </Button>
      </div>
    </div>
  );
}
