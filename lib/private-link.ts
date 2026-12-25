import type { ClientGuestItem } from "./types";

const REQUEST_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const DEVICE_COOKIE_PREFIX = "amerta_dev_";
export const ACCESS_REQUEST_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

export function generateGuestAccessToken(): string {
  return bytesToBase64Url(randomBytes(12));
}

export function generateAccessRequestCode(length = 6): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += REQUEST_CODE_ALPHABET[bytes[i] % REQUEST_CODE_ALPHABET.length];
  }
  return out;
}

export function generateDeviceId(): string {
  return `dev_${bytesToHex(randomBytes(16))}`;
}

export function getDeviceCookieName(slug: string): string {
  const safe = slug.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 48);
  return `${DEVICE_COOKIE_PREFIX}${safe}`;
}

export function ensureGuestAccessTokens(
  guests: ClientGuestItem[]
): { guests: ClientGuestItem[]; changed: boolean } {
  let changed = false;
  const seen = new Set<string>();

  const next = guests.map((g) => {
    const existing = g.access_token?.trim();
    if (existing && existing.length >= 10 && !seen.has(existing)) {
      seen.add(existing);
      return g;
    }
    let token = generateGuestAccessToken();
    while (seen.has(token)) {
      token = generateGuestAccessToken();
    }
    seen.add(token);
    changed = true;
    return {
      ...g,
      access_token: token,
    };
  });

  return { guests: next, changed };
}

export function parseDeviceLabel(userAgent?: string | null): string {
  if (!userAgent) return "Perangkat Tidak Dikenal";
  const ua = userAgent.toLowerCase();

  let os = "Perangkat";
  if (ua.includes("iphone")) os = "iPhone";
  else if (ua.includes("ipad")) os = "iPad";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("mac os") || ua.includes("macintosh")) os = "Mac";
  else if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("linux")) os = "Linux";

  let browser = "Browser";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("chrome/") && !ua.includes("edg/")) browser = "Chrome";
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("whatsapp")) browser = "WhatsApp In-App";
  else if (ua.includes("instagram")) browser = "Instagram In-App";

  return `${os} · ${browser}`;
}

export function buildGuestInvitationUrl(opts: {
  origin: string;
  slug: string;
  token: string;
  guest: ClientGuestItem;
  isPrivate: boolean;
}): string {
  const basePath = opts.slug ? `/${opts.slug}` : `/client/${opts.token}`;
  const cleanOrigin = opts.origin.replace(/\/+$/, "");
  if (opts.isPrivate && opts.guest.access_token) {
    return `${cleanOrigin}${basePath}?p=${encodeURIComponent(
      opts.guest.access_token
    )}`;
  }
  return `${cleanOrigin}${basePath}?to=${encodeURIComponent(opts.guest.name)}`;
}

export const DEFAULT_WA_INVITE_TEMPLATE = [
  "Kepada Yth. *{nama}*,",
  "",
  "Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan *{pasangan}*.",
  "",
  "Buka undangan digital:",
  "{link}",
  "",
  "Terima kasih atas kehadiran dan doa restunya.",
].join("\n");

export function renderWaInviteMessage(
  template: string | undefined,
  vars: {
    guestName: string;
    coupleLabel: string;
    invitationUrl: string;
    ticketUrl?: string;
    qrCode?: string;
  }
): string {
  const tpl = template?.trim() || DEFAULT_WA_INVITE_TEMPLATE;
  let msg = tpl
    .replace(/\{nama\}/gi, vars.guestName)
    .replace(/\{pasangan\}/gi, vars.coupleLabel)
    .replace(/\{link\}/gi, vars.invitationUrl)
    .replace(/\{tiket\}/gi, vars.ticketUrl ?? "")
    .replace(/\{qr\}/gi, vars.qrCode ?? "");

  if (!/\{link\}/i.test(tpl) && vars.invitationUrl) {
    msg += `\n\n${vars.invitationUrl}`;
  }
  return msg;
}
