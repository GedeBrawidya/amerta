import type { ClientGuestItem, GuestSystemTier } from "./types";

const TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function fnv1aPair(input: string): [number, number] {
  let h1 = 2166136261;
  let h2 = 0x811c9dc5 ^ 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 16777619);
    h2 ^= code + ((i * 31) & 0xff);
    h2 = Math.imul(h2, 16777619);
  }
  return [h1 >>> 0, h2 >>> 0];
}

function encodeHashChars(seed: string, length: number): string {
  const [a, b] = fnv1aPair(seed);
  let x = a || 1;
  let y = b || 2;
  let out = "";
  for (let i = 0; i < length; i++) {
    const mixed = ((x ^ (y << 5) ^ (i * 2654435761)) >>> 0);
    out += TICKET_ALPHABET[mixed % TICKET_ALPHABET.length].toLowerCase();
    x = ((x >>> 3) ^ Math.imul(y, 2246822519)) >>> 0;
    y = ((y >>> 5) ^ Math.imul(x, 3266489917)) >>> 0;
  }
  return out;
}

/**
 * Public one-way event key used in guest E-Ticket URLs (`/tiket/<eventCode>/<guestId>`).
 * Prevents leaking the couple's private portal `submission.token` to guests.
 */
export function derivePublicEventCode(submissionId: string): string {
  return `ev-${encodeHashChars(`elve-ticket-v1:${submissionId}`, 14)}`;
}

/**
 * Operator / Welcome Display key used in `/checkin/<operatorKey>` and `/checkin/<operatorKey>/layar`.
 * Allows WO staff to scan QR & open TV display without granting edit access to `/client/<token>`.
 */
export function deriveOperatorAccessKey(
  submissionId: string,
  submissionToken: string
): string {
  return `op-${encodeHashChars(
    `elve-operator-v1:${submissionId}:${submissionToken}`,
    16
  )}`;
}

/**
 * Strips private-link secrets (`access_token`, `bound_devices`) before sending guest lists to operator/display endpoints.
 */
export function sanitizeGuestForOperator(
  guest: ClientGuestItem
): ClientGuestItem {
  const rest = { ...guest };
  delete rest.access_token;
  delete rest.bound_devices;
  return rest;
}

export function makeTicketCodeFromSeed(seed?: string): string {
  if (seed) {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    let code = "";
    let h = hash >>> 0;
    for (let i = 0; i < 6; i++) {
      code += TICKET_ALPHABET[(h + i * 7) % TICKET_ALPHABET.length];
      h = Math.floor(h / 19) ^ (h << 3);
      h >>>= 0;
    }
    return `ELV-${code}`;
  }
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += TICKET_ALPHABET[bytes[i] % TICKET_ALPHABET.length];
  }
  return `ELV-${out}`;
}

export function ensureGuestTicketFields(
  guests: ClientGuestItem[] | undefined
): ClientGuestItem[] {
  if (!guests || guests.length === 0) return [];
  const used = new Set<string>();
  return guests.map((g, idx) => {
    let code = g.qrCode?.trim().toUpperCase() || "";
    if (!code || used.has(code)) {
      code = makeTicketCodeFromSeed(`${g.id}-${g.name}-${idx}`);
      let bump = 1;
      while (used.has(code)) {
        code = makeTicketCodeFromSeed(`${g.id}-${g.name}-${idx}-${bump++}`);
      }
    }
    used.add(code);
    return {
      ...g,
      qrCode: code,
      category: g.category ?? "Reguler",
      maxPax: g.maxPax && g.maxPax > 0 ? g.maxPax : 2,
    };
  });
}

export function getGuestTierMaxQuota(tier: GuestSystemTier | undefined): number {
  if (tier === "qr-checkin") return 300;
  if (tier === "dashboard-pro") return 1000;
  return 2000;
}

export function getGuestTierLabel(tier: GuestSystemTier | undefined): string {
  if (tier === "qr-checkin") return "QR Check-In";
  if (tier === "dashboard-pro") return "Dashboard Tamu Pro";
  return "Daftar Tamu Standar";
}
