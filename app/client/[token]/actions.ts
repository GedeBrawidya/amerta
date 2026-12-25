"use server";

import { revalidatePath } from "next/cache";
import {
  addWalkInClientGuestByToken,
  checkInClientGuestByToken,
  ensureSubmissionGuestTokens,
  getClientSubmissionByToken,
  resetClientGuestCheckInByToken,
  saveClientGuestsByToken,
  submitClientDataByToken,
  toggleClientGuestSouvenirByToken,
  updateClientPrivacySettingsByToken,
} from "@/lib/db/repository";
import {
  collectCloudinaryUrls,
  deleteRemovedCloudinaryUrls,
} from "@/lib/storage/cloudinary";
import type {
  ClientGuestItem,
  ClientPhotoItem,
  GuestCategory,
} from "@/lib/types";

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
  revalidatePath(`/checkin/${token}`);
  revalidatePath(`/checkin/${token}/layar`);
  if (updated.client_slug) {
    revalidatePath(`/${updated.client_slug}`);
  }
  revalidatePath("/");
  return { ok: true, message: "Daftar tamu berhasil disimpan." };
}

export async function checkInGuestAction(
  token: string,
  input: {
    query: string;
    paxCheckedIn?: number;
    operatorName?: string;
    claimSouvenir?: boolean;
  }
): Promise<{
  ok: boolean;
  status: "ok" | "already_checked_in" | "not_found";
  message: string;
  guest: ClientGuestItem | null;
}> {
  const res = await checkInClientGuestByToken(token, input);
  if (res.status === "not_found" || !res.guest) {
    return {
      ok: false,
      status: "not_found",
      message: "Kode QR atau data tamu tidak ditemukan dalam daftar.",
      guest: null,
    };
  }
  revalidatePath(`/client/${token}/tamu`);
  revalidatePath(`/checkin/${token}`);
  revalidatePath(`/checkin/${token}/layar`);
  return {
    ok: true,
    status: res.status,
    message:
      res.status === "already_checked_in"
        ? `${res.guest.name} sudah tercatat check-in sebelumnya (data diperbarui).`
        : `Selamat datang, ${res.guest.name}! Check-in berhasil dicatat.`,
    guest: res.guest,
  };
}

export async function toggleGuestSouvenirAction(
  token: string,
  guestId: string,
  claimed: boolean
): Promise<{ ok: boolean; message: string }> {
  const updated = await toggleClientGuestSouvenirByToken(token, guestId, claimed);
  if (!updated) {
    return { ok: false, message: "Link acara tidak ditemukan." };
  }
  revalidatePath(`/client/${token}/tamu`);
  revalidatePath(`/checkin/${token}`);
  return {
    ok: true,
    message: claimed ? "Pengambilan suvenir tercatat." : "Status suvenir dibatalkan.",
  };
}

export async function resetGuestCheckInAction(
  token: string,
  guestId: string
): Promise<{ ok: boolean; message: string }> {
  const updated = await resetClientGuestCheckInByToken(token, guestId);
  if (!updated) {
    return { ok: false, message: "Link acara tidak ditemukan." };
  }
  revalidatePath(`/client/${token}/tamu`);
  revalidatePath(`/checkin/${token}`);
  revalidatePath(`/checkin/${token}/layar`);
  return { ok: true, message: "Status check-in tamu dikembalikan ke Belum Hadir." };
}

export async function addWalkInGuestAction(
  token: string,
  input: {
    name: string;
    phone?: string;
    category?: GuestCategory;
    tableNumber?: string;
    pax?: number;
    operatorName?: string;
  }
): Promise<{ ok: boolean; message: string; guest: ClientGuestItem | null }> {
  const { guest } = await addWalkInClientGuestByToken(token, input);
  if (!guest) {
    return { ok: false, message: "Gagal menambahkan tamu walk-in.", guest: null };
  }
  revalidatePath(`/client/${token}/tamu`);
  revalidatePath(`/checkin/${token}`);
  revalidatePath(`/checkin/${token}/layar`);
  return {
    ok: true,
    message: `Tamu walk-in "${guest.name}" berhasil ditambahkan & langsung check-in.`,
    guest,
  };
}

export async function updateClientPrivacySettingsAction(
  token: string,
  input: {
    is_private_link?: boolean;
    allow_access_requests?: boolean;
    wa_invite_template?: string;
    whatsapp_number?: string;
  }
): Promise<{ ok: boolean; message: string; guests?: ClientGuestItem[] }> {
  const updated = await updateClientPrivacySettingsByToken(token, input);
  if (!updated) {
    return { ok: false, message: "Link klien tidak ditemukan." };
  }
  revalidatePath(`/client/${token}/tamu`);
  if (updated.client_slug) {
    revalidatePath(`/${updated.client_slug}`);
  }
  return {
    ok: true,
    message: "Pengaturan sebar undangan berhasil disimpan.",
    guests: updated.guests ?? [],
  };
}

export async function ensureGuestAccessTokensAction(
  token: string
): Promise<{ ok: boolean; guests: ClientGuestItem[] }> {
  const guests = await ensureSubmissionGuestTokens(token);
  if (!guests) return { ok: false, guests: [] };
  revalidatePath(`/client/${token}/tamu`);
  return { ok: true, guests };
}
