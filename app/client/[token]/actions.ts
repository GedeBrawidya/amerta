"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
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
import { sanitizeSafeHttpUrl } from "@/lib/media";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import {
  collectCloudinaryUrls,
  deleteRemovedCloudinaryUrls,
} from "@/lib/storage/cloudinary";
import type {
  ClientGuestItem,
  ClientPhotoItem,
  GuestCategory,
  GuestSystemTier,
} from "@/lib/types";

const MAX_INVITATION_JSON_BYTES = 96_000;
const DANGEROUS_SCHEME_RE = /^\s*(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/i;

function getTierGuestCap(tier?: GuestSystemTier): number {
  if (tier === "dashboard-pro") return 1500;
  if (tier === "qr-checkin") return 400;
  return 500;
}

function sanitizeNestedInvitationData(value: unknown, depth = 0): unknown {
  if (depth > 6) return null;
  if (typeof value === "string") {
    const trimmed = value.slice(0, 4000);
    if (DANGEROUS_SCHEME_RE.test(trimmed) || trimmed.trimStart().startsWith("//")) {
      return "";
    }
    return trimmed;
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 80).map((item) => sanitizeNestedInvitationData(item, depth + 1));
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      if (k.length > 64) continue;
      out[k] = sanitizeNestedInvitationData(v, depth + 1);
    }
    return out;
  }
  return undefined;
}

async function checkActionRate(namespace: string, token: string, limit: number, windowMs = 60_000) {
  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  return checkRateLimit({
    namespace,
    identifier: `${ip}:${token.slice(0, 24)}`,
    limit,
    windowMs,
  });
}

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
  const rl = await checkActionRate("client-portal-submit", token, 15, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Terlalu banyak percobaan simpan dalam waktu singkat. Tunggu sebentar lalu coba lagi.",
    };
  }

  if (!input.groom_name?.trim() || !input.bride_name?.trim()) {
    return {
      ok: false,
      message: "Nama mempelai pria dan wanita wajib diisi.",
    };
  }

  const previous = await getClientSubmissionByToken(token);
  if (!previous) {
    return { ok: false, message: "Link pengisian tidak ditemukan." };
  }

  const maxPhotos = Math.max(0, previous.max_photos ?? 20);
  const sanitizedPhotos: ClientPhotoItem[] = (Array.isArray(input.photos) ? input.photos : [])
    .slice(0, Math.max(maxPhotos, 35))
    .map((p) => ({
      url: sanitizeSafeHttpUrl(String(p?.url ?? ""), 1000),
      caption: p?.caption ? String(p.caption).trim().slice(0, 240) : undefined,
    }))
    .filter((p) => p.url.length > 0);

  let sanitizedInvData: Record<string, unknown> | undefined;
  if (input.invitation_data && typeof input.invitation_data === "object") {
    const cleaned = sanitizeNestedInvitationData(input.invitation_data) as Record<string, unknown>;
    const serialized = JSON.stringify(cleaned);
    if (serialized.length > MAX_INVITATION_JSON_BYTES) {
      return {
        ok: false,
        message: "Ukuran data undangan terlalu besar. Mohon ringkas teks cerita atau catatan.",
      };
    }
    sanitizedInvData = cleaned;
  }

  const previousUrls = collectCloudinaryUrls([
    previous.photos,
    previous.invitation_data,
  ]);

  const { submission, limitReached } = await submitClientDataByToken(token, {
    groom_name: input.groom_name.trim().slice(0, 160),
    bride_name: input.bride_name.trim().slice(0, 160),
    groom_parents: (input.groom_parents ?? "").trim().slice(0, 300),
    bride_parents: (input.bride_parents ?? "").trim().slice(0, 300),
    akad_info: (input.akad_info ?? "").trim().slice(0, 500),
    resepsi_info: (input.resepsi_info ?? "").trim().slice(0, 500),
    maps_url: sanitizeSafeHttpUrl(input.maps_url ?? "", 1000),
    opening_quote: (input.opening_quote ?? "").trim().slice(0, 1000),
    love_story: (input.love_story ?? "").trim().slice(0, 4000),
    music_note: (input.music_note ?? "").trim().slice(0, 1000),
    extra_notes: (input.extra_notes ?? "").trim().slice(0, 2000),
    whatsapp_number: (input.whatsapp_number ?? "").trim().slice(0, 30),
    photos: sanitizedPhotos,
    invitation_data: sanitizedInvData,
  });

  if (!submission) {
    return { ok: false, message: "Link pengisian tidak ditemukan." };
  }

  if (limitReached) {
    return {
      ok: false,
      message:
        "URL undangan final sudah aktif sehingga fitur ubah data dikunci. Hubungi tim Elve via WhatsApp jika butuh revisi tambahan.",
    };
  }

  // Strictly scope Cloudinary cleanup to THIS client's own upload folder (prevents cross-tenant asset deletion IDOR)
  const clientFolderKey = (previous.client_slug || previous.id)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");
  const allowedFolderPrefix = `elve/clients/${clientFolderKey}/`;
  const nextUrls = collectCloudinaryUrls([
    submission.photos,
    submission.invitation_data,
  ]);
  void deleteRemovedCloudinaryUrls(previousUrls, nextUrls, allowedFolderPrefix);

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
  const rl = await checkActionRate("client-guests-save", token, 25, 60_000);
  if (!rl.allowed) {
    return { ok: false, message: "Terlalu banyak perubahan daftar tamu. Tunggu sebentar." };
  }

  const existing = await getClientSubmissionByToken(token);
  if (!existing) {
    return { ok: false, message: "Link klien tidak ditemukan." };
  }

  const maxGuests = getTierGuestCap(existing.guest_system_tier);
  if (!Array.isArray(guests) || guests.length > maxGuests) {
    return {
      ok: false,
      message: `Jumlah tamu melebihi batas paket (${maxGuests} tamu).`,
    };
  }

  const sanitizedGuests: ClientGuestItem[] = guests
    .map((g) => ({
      ...g,
      id: String(g.id ?? "").trim().slice(0, 64),
      name: String(g.name ?? "").trim().slice(0, 140),
      phone: String(g.phone ?? "").trim().slice(0, 32),
      tableNumber: g.tableNumber ? String(g.tableNumber).trim().slice(0, 32) : undefined,
      session: g.session ? String(g.session).trim().slice(0, 64) : undefined,
      notes: g.notes ? String(g.notes).trim().slice(0, 300) : undefined,
    }))
    .filter((g) => g.name.length > 0);

  const updated = await saveClientGuestsByToken(token, sanitizedGuests);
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
  const rl = await checkActionRate("operator-checkin", token, 180, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      status: "not_found",
      message: "Terlalu banyak pemindaian beruntun. Tunggu beberapa detik.",
      guest: null,
    };
  }

  const res = await checkInClientGuestByToken(token, {
    query: String(input.query ?? "").trim().slice(0, 160),
    paxCheckedIn:
      typeof input.paxCheckedIn === "number"
        ? Math.min(50, Math.max(1, Math.floor(input.paxCheckedIn)))
        : undefined,
    operatorName: input.operatorName ? String(input.operatorName).trim().slice(0, 80) : undefined,
    claimSouvenir: Boolean(input.claimSouvenir),
  });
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
  const rl = await checkActionRate("operator-souvenir", token, 120, 60_000);
  if (!rl.allowed) {
    return { ok: false, message: "Terlalu banyak permintaan. Tunggu sebentar." };
  }
  const updated = await toggleClientGuestSouvenirByToken(
    token,
    String(guestId ?? "").slice(0, 64),
    Boolean(claimed)
  );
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
  const rl = await checkActionRate("operator-reset", token, 60, 60_000);
  if (!rl.allowed) {
    return { ok: false, message: "Terlalu banyak permintaan. Tunggu sebentar." };
  }
  const updated = await resetClientGuestCheckInByToken(
    token,
    String(guestId ?? "").slice(0, 64)
  );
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
  const rl = await checkActionRate("operator-walkin", token, 60, 60_000);
  if (!rl.allowed) {
    return { ok: false, message: "Terlalu banyak input walk-in. Tunggu sebentar.", guest: null };
  }
  const cleanName = String(input.name ?? "").trim().slice(0, 140);
  if (!cleanName) {
    return { ok: false, message: "Nama tamu walk-in wajib diisi.", guest: null };
  }
  const { guest } = await addWalkInClientGuestByToken(token, {
    name: cleanName,
    phone: input.phone ? String(input.phone).trim().slice(0, 32) : undefined,
    category: input.category,
    tableNumber: input.tableNumber ? String(input.tableNumber).trim().slice(0, 32) : undefined,
    pax: typeof input.pax === "number" ? Math.min(50, Math.max(1, Math.floor(input.pax))) : 1,
    operatorName: input.operatorName ? String(input.operatorName).trim().slice(0, 80) : undefined,
  });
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
  const rl = await checkActionRate("client-privacy", token, 20, 60_000);
  if (!rl.allowed) {
    return { ok: false, message: "Terlalu banyak perubahan pengaturan. Tunggu sebentar." };
  }
  const updated = await updateClientPrivacySettingsByToken(token, {
    is_private_link: input.is_private_link,
    allow_access_requests: input.allow_access_requests,
    wa_invite_template: input.wa_invite_template
      ? String(input.wa_invite_template).slice(0, 2000)
      : undefined,
    whatsapp_number: input.whatsapp_number
      ? String(input.whatsapp_number).trim().slice(0, 32)
      : undefined,
  });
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
  const rl = await checkActionRate("client-tokens", token, 30, 60_000);
  if (!rl.allowed) return { ok: false, guests: [] };
  const guests = await ensureSubmissionGuestTokens(token);
  if (!guests) return { ok: false, guests: [] };
  revalidatePath(`/client/${token}/tamu`);
  return { ok: true, guests };
}
