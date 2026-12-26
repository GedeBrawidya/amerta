const SESSION_COOKIE_NAME = "amerta_admin_session";
const LAST_ACTIVE_COOKIE = "amerta_admin_active";
const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000; // 60 minutes inactivity timeout

export interface AdminTokenPayload {
  email: string;
  role: "owner";
  exp: number;
}

const g = globalThis as unknown as {
  __amertaEphemeralSecret?: string;
  __amertaSecretWarned?: boolean;
};

function generateEphemeralSecret(): string {
  if (!g.__amertaEphemeralSecret) {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    g.__amertaEphemeralSecret = Array.from(bytes, (b) =>
      b.toString(16).padStart(2, "0")
    ).join("");
  }
  return g.__amertaEphemeralSecret;
}

export function getSigningSecret(): string {
  const configured = (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();

  if (configured.length >= 16) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    if (!g.__amertaSecretWarned) {
      g.__amertaSecretWarned = true;
      console.error(
        "[amerta/auth] CRITICAL: ADMIN_SESSION_SECRET belum diatur (minimal 16 karakter). Menggunakan secret acak sementara per-proses — wajib set ADMIN_SESSION_SECRET di environment produksi!"
      );
    }
    return generateEphemeralSecret();
  }

  return configured || "amerta-local-dev-secret-non-prod-only";
}

export function isAllowedAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  const allowlist = process.env.ADMIN_ALLOWED_EMAILS?.trim();
  if (allowlist) {
    const allowed = allowlist
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    return allowed.includes(normalized);
  }

  const singleAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (singleAdmin) {
    return normalized === singleAdmin;
  }

  // Only allow open fallback in non-production development
  return process.env.NODE_ENV !== "production";
}

function toBase64Url(bytes: Uint8Array): string {
  const bin = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "===".slice((str.length + 3) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signAdminToken(
  payload: AdminTokenPayload
): Promise<string> {
  const enc = new TextEncoder();
  const data = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await importHmacKey(getSigningSecret());
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  const sig = toBase64Url(new Uint8Array(sigBuf));
  return `${data}.${sig}`;
}

export async function verifyAdminToken(
  token: string | undefined | null
): Promise<AdminTokenPayload | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    if (!data || !sig) return null;
    const enc = new TextEncoder();
    const key = await importHmacKey(getSigningSecret());
    const sigBytes = fromBase64Url(sig);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(sigBytes),
      enc.encode(data)
    );
    if (!valid) return null;

    const json = new TextDecoder().decode(fromBase64Url(data));
    const parsed = JSON.parse(json) as AdminTokenPayload;
    if (!parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export { SESSION_COOKIE_NAME, LAST_ACTIVE_COOKIE, INACTIVITY_TIMEOUT_MS };
