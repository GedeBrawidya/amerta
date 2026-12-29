import { NextResponse, type NextRequest } from "next/server";
import { getClientSubmissionByToken } from "@/lib/db/repository";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { uploadAudio, uploadImage } from "@/lib/storage/upload";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit({
    namespace: "client-upload",
    identifier: ip,
    limit: 35,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak unggahan dalam 1 menit. Tunggu sebentar lalu coba lagi." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const formData = await request.formData();
    const token = String(formData.get("token") ?? "").trim();
    const file = formData.get("file");

    if (!token) {
      return NextResponse.json(
        { error: "Token klien tidak valid." },
        { status: 400 }
      );
    }

    const submission = await getClientSubmissionByToken(token);
    if (!submission) {
      return NextResponse.json(
        { error: "Link klien tidak ditemukan." },
        { status: 404 }
      );
    }

    const hasPublishedUrl = Boolean(
      submission.published_url || submission.client_slug
    );
    const isLocked = hasPublishedUrl && !submission.is_unlocked;
    if (isLocked) {
      return NextResponse.json(
        {
          error:
            "URL undangan final sudah aktif sehingga edit dikunci. Hubungi admin untuk unlock.",
        },
        { status: 403 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 400 }
      );
    }

    const kind = String(formData.get("kind") ?? "").trim().toLowerCase();
    const isAudio =
      kind === "audio" ||
      file.type.toLowerCase().startsWith("audio/") ||
      /\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name);

    if (!isAudio && (submission.max_photos ?? 0) <= 0) {
      return NextResponse.json(
        { error: "Paket ini tidak menyertakan slot unggah foto galeri." },
        { status: 403 }
      );
    }

    // Per-token hourly upload quota to prevent storage exhaustion abuse
    const maxHourlyTokenUploads = Math.max(12, (submission.max_photos ?? 0) * 3 + 6);
    const tokenRl = checkRateLimit({
      namespace: "client-upload-token",
      identifier: submission.id,
      limit: maxHourlyTokenUploads,
      windowMs: 60 * 60_000,
    });
    if (!tokenRl.allowed) {
      return NextResponse.json(
        { error: "Kuota unggah per jam untuk link ini tercapai. Silakan coba lagi nanti." },
        { status: 429, headers: { "Retry-After": String(tokenRl.retryAfterSec) } }
      );
    }

    const clientFolderKey = (submission.client_slug || submission.id)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-");
    const targetFolder = `clients/${clientFolderKey}`;

    const result = isAudio
      ? await uploadAudio(file, targetFolder)
      : await uploadImage(file, targetFolder);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah berkas.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
