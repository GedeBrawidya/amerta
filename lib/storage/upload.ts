import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  createSupabaseServiceClient,
  isSupabaseServiceConfigured,
} from "../db/supabase-server";
import {
  isCloudinaryConfigured,
  uploadAudioToCloudinary,
  uploadToCloudinary,
} from "./cloudinary";
import { isR2Configured, uploadToR2 } from "./r2";

export type UploadFolder =
  | "catalog"
  | "brand"
  | "hero"
  | "reviews"
  | "demo"
  | "client"
  | (string & {});

const ALLOWED_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB raw before WebP compression
const MAX_INPUT_PIXELS = 36_000_000; // 36MP cap against PNG decompression bombs

function sanitizeUploadFolder(rawFolder: string, fallback = "catalog"): string {
  const segments = rawFolder
    .split("/")
    .map((s) => s.trim().replace(/[^a-zA-Z0-9_-]/g, "-").replace(/^-+|-+$/g, ""))
    .filter((s) => s.length > 0 && s !== "." && s !== "..");
  return segments.length > 0 ? segments.join("/") : fallback;
}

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

  const safeFolder = sanitizeUploadFolder(folder, "catalog");
  const rawBuffer = Buffer.from(await file.arrayBuffer());

  // Auto-orient, cap input pixels & max width at 1920px, and compress to WebP
  const webpBuffer = await sharp(rawBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
    .rotate()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();

  const filename = `${crypto.randomUUID()}.webp`;
  const storagePath = `${safeFolder}/${filename}`;
  const contentType = "image/webp";

  // 1. Prefer Cloudinary when configured
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(safeFolder, filename, webpBuffer);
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
  const targetDir = path.join(process.cwd(), "public", "uploads", ...safeFolder.split("/"));
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(targetDir, filename), webpBuffer);
  return { url: `/uploads/${safeFolder}/${filename}` };
}

const AUDIO_MIME_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
};

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15MB

function hasValidAudioSignature(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  // Block HTML/SVG/XML/script disguised as audio
  const headAscii = buf.subarray(0, 64).toString("utf8").trimStart().toLowerCase();
  if (
    headAscii.startsWith("<!doctype") ||
    headAscii.startsWith("<html") ||
    headAscii.startsWith("<script") ||
    headAscii.startsWith("<svg") ||
    headAscii.startsWith("<?xml")
  ) {
    return false;
  }

  if (ext === "mp3" || ext === "aac") {
    // ID3v2 tag ("ID3") or MPEG/ADTS frame sync (0xFF followed by 0xE0..0xFF)
    const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
    const isFrameSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    return isId3 || isFrameSync;
  }
  if (ext === "m4a") {
    // ISO Base Media File Format: "ftyp" at offset 4
    return buf.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (ext === "wav") {
    // RIFF....WAVE
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WAVE"
    );
  }
  if (ext === "ogg") {
    return buf.subarray(0, 4).toString("ascii") === "OggS";
  }
  return false;
}

export async function uploadAudio(
  file: File,
  folder: UploadFolder = "client"
): Promise<{ url: string }> {
  const extMatch = file.name.match(/\.(mp3|m4a|aac|wav|ogg)$/i);
  if (!extMatch) {
    throw new Error("Format lagu harus MP3, M4A, AAC, WAV, atau OGG.");
  }
  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("Ukuran file lagu maksimal 15 MB.");
  }

  const ext = extMatch[1].toLowerCase();
  const contentType = AUDIO_MIME_BY_EXT[ext];
  if (!contentType) {
    throw new Error("Format audio tidak didukung.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidAudioSignature(buffer, ext)) {
    throw new Error("File audio tidak valid atau rusak.");
  }

  const safeFolder = sanitizeUploadFolder(folder, "client");
  const filename = `${crypto.randomUUID()}.${ext}`;
  const storagePath = `${safeFolder}/audio/${filename}`;

  if (isCloudinaryConfigured()) {
    return uploadAudioToCloudinary(`${safeFolder}/audio`, filename, buffer, contentType);
  }

  if (isR2Configured()) {
    return uploadToR2(storagePath, buffer, contentType);
  }

  if (isSupabaseServiceConfigured()) {
    const supabase = createSupabaseServiceClient();
    if (supabase) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || "amerta-media";
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storagePath, buffer, {
          contentType,
          cacheControl: "31536000",
          upsert: false,
        });
      if (error) {
        throw new Error(`Gagal mengunggah lagu ke Supabase Storage: ${error.message}`);
      }
      const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      return { url: data.publicUrl };
    }
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Storage upload belum aktif di Vercel. Pastikan Cloudinary sudah diset lalu redeploy."
    );
  }

  const targetDir = path.join(process.cwd(), "public", "uploads", ...safeFolder.split("/"), "audio");
  await fs.mkdir(targetDir, { recursive: true });
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ targetDir, filename), buffer);
  return { url: `/uploads/${safeFolder}/audio/${filename}` };
}
