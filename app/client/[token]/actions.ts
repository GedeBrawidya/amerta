"use server";

import { revalidatePath } from "next/cache";
import {
  getClientSubmissionByToken,
  saveClientGuestsByToken,
  submitClientDataByToken,
} from "@/lib/db/repository";
import {
  collectCloudinaryUrls,
  deleteRemovedCloudinaryUrls,
} from "@/lib/storage/cloudinary";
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

  const previous = await getClientSubmissionByToken(token);
  const previousUrls = previous
    ? collectCloudinaryUrls([previous.photos, previous.invitation_data])
    : [];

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
        "Kesempatan perbaikan data untuk paket ini sudah habis. Hubungi tim Elve via WhatsApp jika butuh revisi tambahan.",
    };
  }

  const nextUrls = collectCloudinaryUrls([
    submission.photos,
    submission.invitation_data,
  ]);
  void deleteRemovedCloudinaryUrls(previousUrls, nextUrls);

  revalidatePath(`/client/${token}`);
  if (submission.client_slug) {
    revalidatePath(`/${submission.client_slug}`);
  }
  revalidatePath("/gerbang-elve/panel");

  return {
    ok: true,
    message:
      submission.revisions_used > 0
        ? "Perbaikan data undangan berhasil disimpan! Tim Elve telah menerima pembaruan Anda."
        : "Data & foto undangan berhasil dikirim! Tim Elve akan segera memproses undanganmu.",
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
