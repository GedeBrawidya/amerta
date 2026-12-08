import { NextResponse, type NextRequest } from "next/server";
import { getClientSubmissionByToken } from "@/lib/db/repository";
import { uploadImage } from "@/lib/storage/upload";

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

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const result = await uploadImage(file, "client");
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengunggah foto.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
