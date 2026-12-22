import crypto from "node:crypto";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (cloudinaryUrl) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (
        parsed.protocol === "cloudinary:" &&
        parsed.username &&
        parsed.password &&
        parsed.hostname
      ) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      // Fall through to individual env vars
    }
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  return null;
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}

/**
 * Uploads an already-compressed WebP buffer to Cloudinary via signed upload API.
 */
export async function uploadToCloudinary(
  folder: string,
  filename: string,
  buffer: Buffer
): Promise<{ url: string }> {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error("Cloudinary belum dikonfigurasi.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const targetFolder = `amerta/${folder}`;
  const publicId = filename.replace(/\.webp$/i, "");

  // Cloudinary signature requires sorted params joined with '&' + apiSecret
  const paramsToSign = `folder=${targetFolder}&public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: "image/webp" }),
    filename
  );
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", targetFolder);
  form.append("public_id", publicId);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudName
  )}/image/upload`;

  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Gagal mengunggah ke Cloudinary (${response.status}): ${errText}`
    );
  }

  const payload = (await response.json()) as { secure_url?: string };
  if (!payload.secure_url) {
    throw new Error("Cloudinary tidak mengembalikan secure_url.");
  }

  return { url: payload.secure_url };
}

/**
 * Uploads an audio buffer (MP3/M4A/WAV/OGG) to Cloudinary via the signed video/upload endpoint.
 */
export async function uploadAudioToCloudinary(
  folder: string,
  filename: string,
  buffer: Buffer,
  contentType: string
): Promise<{ url: string }> {
  const config = getCloudinaryConfig();
  if (!config) {
    throw new Error("Cloudinary belum dikonfigurasi.");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const targetFolder = `amerta/${folder}`;
  const publicId = filename.replace(/\.[^.]+$/, "");

  const paramsToSign = `folder=${targetFolder}&public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const form = new FormData();
  form.append(
    "file",
    new Blob([new Uint8Array(buffer)], { type: contentType }),
    filename
  );
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", targetFolder);
  form.append("public_id", publicId);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudName
  )}/video/upload`;

  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Gagal mengunggah audio ke Cloudinary (${response.status}): ${errText}`
    );
  }

  const payload = (await response.json()) as { secure_url?: string };
  if (!payload.secure_url) {
    throw new Error("Cloudinary tidak mengembalikan secure_url untuk audio.");
  }

  return { url: payload.secure_url };
}
