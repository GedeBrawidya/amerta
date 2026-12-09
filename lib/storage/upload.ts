import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  createSupabaseServiceClient,
  isSupabaseServiceConfigured,
} from "../db/supabase-server";
import { isCloudinaryConfigured, uploadToCloudinary } from "./cloudinary";
import { isR2Configured, uploadToR2 } from "./r2";

export type UploadFolder =
  | "catalog"
  | "brand"
  | "hero"
  | "reviews"
  | "demo"
  | "client";

const ALLOWED_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB raw before WebP compression

export async function uploadImage(
  file: File,
  folder: UploadFolder = "catalog"
): Promise<{ url: string }> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Format gambar harus JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Ukuran gambar maksimal 10 MB.");
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());

  // Auto-orient, cap max width at 1920px, and compress to WebP
  const webpBuffer = await sharp(rawBuffer)
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();

  const filename = `${crypto.randomUUID()}.webp`;
  const storagePath = `${folder}/${filename}`;
  const contentType = "image/webp";

  // 1. Prefer Cloudinary when configured
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(folder, filename, webpBuffer);
  }

  // 2. Fallback to Cloudflare R2 when configured
  if (isR2Configured()) {
    return uploadToR2(storagePath, webpBuffer, contentType);
  }

  // 3. Fallback to Supabase Storage
  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    if (supabase) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || "amerta-media";
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, webpBuffer, {
          contentType,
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

  // 4. Local / VPS filesystem storage fallback (not writable on Vercel serverless)
  if (process.env.VERCEL) {
    throw new Error(
      "Storage upload belum aktif di Vercel. Pastikan CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET sudah diset lalu redeploy."
    );
  }
  const targetDir = path.join(process.cwd(), "public", "uploads", folder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, filename), webpBuffer);
  return { url: `/uploads/${folder}/${filename}` };
}
