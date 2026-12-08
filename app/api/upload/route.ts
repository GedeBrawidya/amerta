import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { uploadImage } from "@/lib/storage/upload";

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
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

    const result = await uploadImage(file, folder);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah gambar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
