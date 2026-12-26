import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { uploadAudio, uploadImage } from "@/lib/storage/upload";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const kindRaw = String(formData.get("kind") ?? "").trim().toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File tidak ditemukan." },
        { status: 400 }
      );
    }

    const folder =
      folderRaw === "brand" ||
      folderRaw === "hero" ||
      folderRaw === "reviews" ||
      folderRaw === "demo" ||
      folderRaw === "client" ||
      folderRaw === "catalog"
        ? folderRaw
        : "catalog";

    const isAudio =
      kindRaw === "audio" ||
      file.type.toLowerCase().startsWith("audio/") ||
      /\.(mp3|m4a|aac|wav|ogg)$/i.test(file.name);

    const result = isAudio
      ? await uploadAudio(file, folder)
      : await uploadImage(file, folder);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah berkas.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
