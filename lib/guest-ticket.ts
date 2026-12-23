import type { ClientGuestItem, GuestSystemTier } from "./types";

const TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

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
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += TICKET_ALPHABET[Math.floor(Math.random() * TICKET_ALPHABET.length)];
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
