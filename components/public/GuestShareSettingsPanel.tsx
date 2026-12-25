"use client";

import { AlertTriangle, Lock, MessageSquareText, Save, X } from "lucide-react";
import { useState, useTransition } from "react";
import { updateClientPrivacySettingsAction } from "@/app/client/[token]/actions";
import { DEFAULT_WA_INVITE_TEMPLATE } from "@/lib/private-link";
import type { ClientGuestItem } from "@/lib/types";

interface GuestShareSettingsPanelProps {
  token: string;
  initialIsPrivate: boolean;
  initialTemplate?: string;
  onSettingsSaved: (next: {
    isPrivateLink: boolean;
    waInviteTemplate: string;
    guests?: ClientGuestItem[];
  }) => void;
}

export function GuestShareSettingsPanel({
  token,
  initialIsPrivate,
  initialTemplate,
  onSettingsSaved,
}: GuestShareSettingsPanelProps) {
  const [isPrivate, setIsPrivate] = useState(initialIsPrivate);
  const [template, setTemplate] = useState(
    initialTemplate?.trim() || DEFAULT_WA_INVITE_TEMPLATE
  );
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const applyPrivacyChange = (nextVal: boolean) => {
    setIsPrivate(nextVal);
    setConfirmModalOpen(false);
    setMessage(null);
    startTransition(async () => {
      const res = await updateClientPrivacySettingsAction(token, {
        is_private_link: nextVal,
      });
      if (res.ok) {
        onSettingsSaved({
          isPrivateLink: nextVal,
          waInviteTemplate: template,
          guests: res.guests,
        });
        setMessage(
          nextVal
            ? "Private Link aktif. Setiap tamu sekarang menggunakan token unik (?p=...)."
            : "Private Link dinonaktifkan. Link umum dapat dibuka kembali."
        );
      } else {
        setIsPrivate(!nextVal);
        setMessage(res.message);
      }
    });
  };

  const handleToggleClick = () => {
    if (!isPrivate) {
      // Show confirmation warning modal when enabling Private Link
      setConfirmModalOpen(true);
    } else {
      applyPrivacyChange(false);
    }
  };

  const handleSaveTemplate = () => {
    setMessage(null);
    startTransition(async () => {
      const res = await updateClientPrivacySettingsAction(token, {
        wa_invite_template: template,
      });
      if (res.ok) {
        onSettingsSaved({
          isPrivateLink: isPrivate,
          waInviteTemplate: template,
          guests: res.guests,
        });
        setMessage("Template pesan WhatsApp berhasil disimpan.");
      } else {
        setMessage(res.message);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Private Link Card */}
      <div className="rounded-2xl border border-hairline bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="flex items-center gap-2 text-sm font-bold text-midnight">
              <Lock className="h-4 w-4 text-[#1C4D3C]" />
              Aktifkan Private Link Undangan
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Saat aktif, undangan hanya bisa dibuka menggunakan link pribadi
              bertanda token unik (<code>?p=[access_token]</code>) dan otomatis
              terikat ke perangkat pertama tamu. Orang luar tanpa token hanya
              akan melihat halaman cover privat.
            </p>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleToggleClick}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
              isPrivate ? "bg-[#1C4D3C]" : "bg-slate-300"
            }`}
            aria-pressed={isPrivate}
            aria-label="Toggle private link"
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                isPrivate ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs ${
            isPrivate
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-slate-200 bg-paper text-ink-muted"
          }`}
        >
          Status saat ini:{" "}
          <strong>
            {isPrivate
              ? "Privat (Wajib Token + Device Binding)"
              : "Publik (Link biasa ?to= masih dapat dibuka)"}
          </strong>
        </div>
      </div>

      {/* WA Template Editor */}
      <div className="rounded-2xl border border-hairline bg-white p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-midnight">
          <MessageSquareText className="h-4 w-4 text-[#1C4D3C]" />
          Template Pesan WhatsApp
        </h2>
        <p className="text-xs text-ink-muted">
          Gunakan placeholder <code>{"{nama}"}</code>,{" "}
          <code>{"{pasangan}"}</code>, dan <code>{"{link}"}</code>.
        </p>
        <textarea
          rows={7}
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          className="w-full rounded-xl border border-hairline p-3 text-sm leading-relaxed"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTemplate(DEFAULT_WA_INVITE_TEMPLATE)}
            className="text-xs font-medium text-ink-muted hover:text-midnight underline"
          >
            Reset ke template bawaan
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={handleSaveTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C4D3C] px-4 py-2 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Template
          </button>
        </div>
      </div>

      {message && (
        <p className="rounded-xl border border-[#1C4D3C]/20 bg-[#F2F6F4] px-4 py-2.5 text-xs font-medium text-[#1C4D3C]">
          {message}
        </p>
      )}

      {/* Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-amber-700">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="font-serif text-lg font-bold text-midnight">
                  Aktifkan Private Link?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-lg p-1 text-ink-muted hover:bg-paper"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Setelah <strong>Private Link</strong> diaktifkan,{" "}
              <strong>
                link lama tanpa token (<code>?to=...</code>) tidak akan bisa
                membuka isi undangan
              </strong>
              . Pastikan Anda membagikan link pribadi baru (
              <code>?p=[token]</code>) dari daftar tamu.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-xl border border-hairline px-4 py-2 text-xs font-semibold hover:bg-paper"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => applyPrivacyChange(true)}
                className="rounded-xl bg-[#1C4D3C] px-4 py-2 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119]"
              >
                Ya, Aktifkan Private Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
