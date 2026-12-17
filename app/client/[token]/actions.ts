"use server";

import { revalidatePath } from "next/cache";
import {
  saveClientGuestsByToken,
  submitClientDataByToken,
} from "@/lib/db/repository";
import type { ClientGuestItem, ClientPhotoItem } from "@/lib/types";

export async function submitClientPortalAction(
  token: string,
  input: {
    groom_name: string;
    bride_name: string;
    groom_parents: string;
    bride_parents: string;
    akad_info: string;
    resepsi_info: string;
    maps_url: string;
    opening_quote: string;
    love_story: string;
    music_note: string;
    extra_notes: string;
    whatsapp_number?: string;
    photos: ClientPhotoItem[];
    invitation_data?: Record<string, unknown>;
  }
): Promise<{ ok: boolean; message: string }> {
  if (!input.groom_name.trim() || !input.bride_name.trim()) {
    return {
      ok: false,
      message: "Nama mempelai pria dan wanita wajib diisi.",
    };
  }

  const { submission, limitReached } = await submitClientDataByToken(token, {
    groom_name: input.groom_name.trim(),
    bride_name: input.bride_name.trim(),
    groom_parents: input.groom_parents.trim(),
    bride_parents: input.bride_parents.trim(),
    akad_info: input.akad_info.trim(),
    resepsi_info: input.resepsi_info.trim(),
    maps_url: input.maps_url.trim(),
    opening_quote: input.opening_quote.trim(),
    love_story: input.love_story.trim(),
    music_note: input.music_note.trim(),
    extra_notes: input.extra_notes.trim(),
    whatsapp_number: (input.whatsapp_number ?? "").trim(),
    photos: input.photos,
    invitation_data: input.invitation_data,
  });

  if (!submission) {
    return { ok: false, message: "Link pengisian tidak ditemukan." };
  }

  if (limitReached) {
    return {
      ok: false,
      message:
        "Kesempatan perbaikan data untuk paket ini sudah habis. Hubungi tim Amerta via WhatsApp jika butuh revisi tambahan.",
    };
  }

  revalidatePath(`/client/${token}`);
  if (submission.client_slug) {
    revalidatePath(`/${submission.client_slug}`);
  }
  revalidatePath("/gerbang-amerta/panel");

  return {
    ok: true,
    message:
      submission.revisions_used > 0
        ? "Perbaikan data undangan berhasil disimpan! Tim Amerta telah menerima pembaruan Anda."
        : "Data & foto undangan berhasil dikirim! Tim Amerta akan segera memproses undanganmu.",
  };
}

export async function saveClientGuestsAction(
  token: string,
  guests: ClientGuestItem[]
): Promise<{ ok: boolean; message: string }> {
  const updated = await saveClientGuestsByToken(token, guests);
  if (!updated) {
    return { ok: false, message: "Link klien tidak ditemukan." };
  }
  revalidatePath(`/client/${token}/tamu`);
  revalidatePath("/");
  return { ok: true, message: "Daftar tamu berhasil disimpan." };
}
