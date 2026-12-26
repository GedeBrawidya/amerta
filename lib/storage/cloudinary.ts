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

function sanitizeFolder(folder: string): string {
  return folder
    .split("/")
    .map((seg) => seg.trim().replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-"))
    .filter(Boolean)
    .join("/");
}

/**
 * Extracts Cloudinary publicId and resourceType from a res.cloudinary.com URL.
 */
export function extractCloudinaryAsset(
  url: string
): { publicId: string; resourceType: "image" | "video" } | null {
  if (!url || !url.includes("res.cloudinary.com")) return null;
  try {
    const parsed = new URL(url);
    const match = parsed.pathname.match(
      /\/(image|video)\/upload\/(?:v\d+\/)?(.+)\.[^./?#]+$/
    );
    if (!match) return null;
    const resourceType = match[1] === "video" ? "video" : "image";
    const publicId = decodeURIComponent(match[2]);
    if (!publicId) return null;
    return { publicId, resourceType };
  } catch {
    return null;
  }
}

/**
 * Recursively collects all Cloudinary URLs from any nested object/array.
 */
export function collectCloudinaryUrls(value: unknown): string[] {
  const found = new Set<string>();
  const visit = (node: unknown) => {
    if (!node) return;
    if (typeof node === "string") {
      if (node.includes("res.cloudinary.com")) {
        found.add(node.trim());
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (typeof node === "object") {
      for (const val of Object.values(node as Record<string, unknown>)) {
        visit(val);
      }
    }
  };
  visit(value);
  return [...found];
}

/**
 * Best-effort deletion of a single asset from Cloudinary by URL.
 */
export async function deleteCloudinaryUrl(
  url: string,
  allowedFolderPrefix?: string
): Promise<boolean> {
  const config = getCloudinaryConfig();
  if (!config) return false;

  const asset = extractCloudinaryAsset(url);
  if (!asset) return false;
  if (
    allowedFolderPrefix &&
    !asset.publicId.startsWith(allowedFolderPrefix)
  ) {
    return false;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `public_id=${asset.publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const form = new FormData();
  form.append("public_id", asset.publicId);
  form.append("api_key", config.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudName
  )}/${asset.resourceType}/destroy`;

  try {
    const response = await fetch(endpoint, { method: "POST", body: form });
    if (!response.ok) return false;
    const payload = (await response.json()) as { result?: string };
    return payload.result === "ok" || payload.result === "not found";
  } catch {
    return false;
  }
}

/**
 * Best-effort deletion of multiple Cloudinary URLs in parallel.
 */
export async function deleteCloudinaryUrls(
  urls: Iterable<string>,
  allowedFolderPrefix?: string
): Promise<void> {
  const unique = [
    ...new Set([...urls].filter((u) => u && u.includes("res.cloudinary.com"))),
  ];
  if (unique.length === 0) return;
  await Promise.allSettled(
    unique.map((u) => deleteCloudinaryUrl(u, allowedFolderPrefix))
  );
}

/**
 * Deletes Cloudinary URLs present in `previousUrls` that are no longer present in `nextUrls`.
 */
export async function deleteRemovedCloudinaryUrls(
  previousUrls: Iterable<string>,
  nextUrls: Iterable<string>,
  allowedFolderPrefix?: string
): Promise<void> {
  const keep = new Set([...nextUrls].filter(Boolean));
  const removed = [...new Set([...previousUrls].filter((u) => u && !keep.has(u)))];
  if (removed.length === 0) return;
  await deleteCloudinaryUrls(removed, allowedFolderPrefix);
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
  const cleanFolder = sanitizeFolder(folder) || "general";
  const targetFolder = `elve/${cleanFolder}`;
  const publicId = filename.replace(/\.webp$/i, "");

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
  const cleanFolder = sanitizeFolder(folder) || "general";
  const targetFolder = `elve/${cleanFolder}`;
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
