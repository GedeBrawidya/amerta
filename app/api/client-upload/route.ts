import { NextResponse, type NextRequest } from "next/server";
import { getClientSubmissionByToken } from "@/lib/db/repository";
import { uploadAudio, uploadImage } from "@/lib/storage/upload";

export async function POST(request: NextRequest) {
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

    const isLocked =
      submission.status === "submitted" &&
      !submission.is_unlocked &&
      (submission.revisions_used ?? 0) >= (submission.revisions_allowed ?? 1);
    if (isLocked) {
      return NextResponse.json(
        { error: "Batas revisi tercapai. Hubungi admin untuk unlock." },
        { status: 403 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const kind = String(formData.get("kind") ?? "").trim().toLowerCase();
    const isAudio =
      kind === "audio" ||
      file.type.toLowerCase().startsWith("audio/") ||
      /\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name);

    const clientFolderKey = (submission.client_slug || submission.token)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-");
    const targetFolder = `clients/${clientFolderKey}`;

    const result = isAudio
      ? await uploadAudio(file, targetFolder)
      : await uploadImage(file, targetFolder);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah foto.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
