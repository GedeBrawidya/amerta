import fs from "node:fs/promises";
import path from "node:path";
import {
  createSupabaseServiceClient,
  isSupabaseServiceConfigured,
} from "../db/supabase-server";

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadImage(
  file: File,
  folder: "catalog" | "brand" | "hero" | "reviews" = "catalog"
): Promise<{ url: string }> {
  const ext = ALLOWED_MIME_TYPES.get(file.type);
  if (!ext) {
    throw new Error(
      "Format gambar harus JPG, PNG, atau WebP."
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran gambar maksimal 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${crypto.randomUUID()}.${ext}`;
  const storagePath = `${folder}/${filename}`;

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    if (supabase) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || "amerta-media";
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, buffer, {
          contentType: file.type,
          cacheControl: "31536000",
          upsert: false,
        });
      if (error) {
        throw new Error(`Gagal mengunggah ke Supabase Storage: ${error.message}`);
      }
      const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      return { url: data.publicUrl };
    }
  }

  // Local / VPS filesystem storage fallback (PRD 17.3)
  const targetDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, filename), buffer);
  return { url: `/uploads/${folder}/${filename}` };
}
