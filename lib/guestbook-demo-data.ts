import type { ClientGuestItem, ClientSubmission, GuestCategory } from "./types";

const BASE_TIME = Date.UTC(2026, 11, 23, 11, 30, 0); // deterministic past timestamp (always older than real check-ins)

const FIRST_NAMES = [
  "Hendrawan",
  "Budi",
  "Suryo",
  "Pramudya",
  "Bambang",
  "Agus",
  "Darmawan",
  "Rendra",
  "Adrian",
  "Kevin",
  "Dimas",
  "Bagas",
  "Raka",
  "Nadia",
  "Clarissa",
  "Siska",
  "Ratna",
  "Dewi",
  "Larasati",
  "Mei Lin",
  "Kartika",
  "Ayu",
  "Sekar",
  "Putri",
  "Farhan",
  "Fajar",
  "Gilang",
  "Hendra",
  "Indra",
  "Joko",
];

const LAST_NAMES = [
  "Santoso",
  "Mahendra",
  "Kusumo",
  "Wijaya",
  "Pratama",
  "Halim",
  "Tanoto",
  "Setiawan",
  "Hartono",
  "Saputra",
  "Gunawan",
  "Nugroho",
  "Susanto",
  "Hidayat",
  "Wibowo",
  "Utami",
  "Purnama",
  "Rahman",
  "Lestari",
  "Kurniawan",
];

const PREFIXES = [
  "Bpk. ",
  "Ibu ",
  "Bpk. Ir. ",
  "dr. ",
  "Prof. Dr. ",
  "Keluarga ",
  "",
  "",
];

const SUFFIXES = [
  " & Ibu",
  " & Keluarga",
  " & Partner",
  "",
  "",
  "",
];

const OPERATORS = [
  "Meja 1 · Rina (WO)",
  "Meja 2 · Dimas (WO)",
  "Meja 3 · Sari (WO)",
];

function makeCode(prefix: string, idx: number): string {
  const num = String(101 + idx).padStart(3, "0");
  return `ELV-${prefix}${num}`;
}

function buildGeneratedGuests(
  count: number,
  isPro: boolean
): ClientGuestItem[] {
  const list: ClientGuestItem[] = [];
  const categories: GuestCategory[] = ["VIP", "Keluarga", "Sahabat", "Reguler"];

  for (let i = 0; i < count; i++) {
    const first = FIRST_NAMES[(i * 7 + (i >> 1)) % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 11 + (i % 5)) % LAST_NAMES.length];
    const prefix = PREFIXES[(i * 3) % PREFIXES.length];
    const suffix =
      prefix.startsWith("Keluarga") || prefix.startsWith("dr.")
        ? ""
        : SUFFIXES[(i * 5) % SUFFIXES.length];

    const name = `${prefix}${first} ${last}${suffix}`.trim();
    const phoneSuffix = String(100000 + i * 137).slice(-6);
    const phone = `0812${isPro ? "98" : "34"}${phoneSuffix}`;

    let category: GuestCategory = "Reguler";
    let tableNumber = "";
    let codePrefix = "QR";

    if (isPro) {
      if (i % 10 === 0 || i % 10 === 1) {
        category = "VIP";
        codePrefix = "VIP";
        tableNumber = `VIP-${String((i % 5) + 1).padStart(2, "0")}`;
      } else if (i % 10 === 2 || i % 10 === 3) {
        category = "Keluarga";
        codePrefix = "FAM";
        tableNumber = `Meja ${String((i % 6) + 1).padStart(2, "0")}`;
      } else if (i % 10 === 4 || i % 10 === 5) {
        category = "Sahabat";
        codePrefix = "SHB";
        tableNumber = `Meja ${String((i % 8) + 7).padStart(2, "0")}`;
      } else {
        category = categories[3];
        codePrefix = "REG";
        tableNumber = `Meja ${String((i % 10) + 15).padStart(2, "0")}`;
      }
    }

    // ~30% already checked in for realistic live dashboard feel
    const checkedIn = i % 3 === 0 && i < Math.floor(count * 0.9);
    const maxPax = suffix.includes("Keluarga") || prefix.startsWith("Keluarga")
      ? 4
      : i % 4 === 0
      ? 1
      : 2;
    const checkedInAt = checkedIn
      ? new Date(BASE_TIME - (count - i) * 35 * 1000).toISOString()
      : null;

    list.push({
      id: `demo-${isPro ? "pro" : "qr"}-${i + 1}`,
      name,
      phone,
      sent: i % 5 !== 0,
      qrCode: makeCode(codePrefix, i),
      category,
      tableNumber,
      maxPax,
      checkedIn,
      checkedInAt,
      paxCheckedIn: checkedIn ? Math.min(maxPax, (i % 2) + 1) : undefined,
      checkedInBy:
        checkedIn && isPro ? OPERATORS[i % OPERATORS.length] : undefined,
      souvenirClaimed: checkedIn && isPro ? i % 6 !== 0 : false,
    });
  }

  // Keep a few memorable names at the top for quick demo scanning
  if (isPro && list.length >= 4) {
    list[0] = {
      ...list[0],
      name: "Bpk. Ir. Hendrawan Mahendra & Ibu",
      qrCode: "ELV-VIP101",
      category: "VIP",
      tableNumber: "VIP-01",
      checkedIn: false,
      checkedInAt: null,
      paxCheckedIn: undefined,
      checkedInBy: undefined,
      souvenirClaimed: false,
    };
    list[1] = {
      ...list[1],
      name: "Prof. Dr. Pramudya Santoso",
      qrCode: "ELV-VIP102",
      category: "VIP",
      tableNumber: "VIP-01",
      checkedIn: true,
      checkedInAt: new Date(BASE_TIME - 18 * 60 * 1000).toISOString(),
      paxCheckedIn: 2,
      checkedInBy: "Meja 1 · Rina (WO)",
      souvenirClaimed: true,
    };
    list[2] = {
      ...list[2],
      name: "Keluarga Besar Bpk. Suryo Kusumo",
      qrCode: "ELV-FAM201",
      category: "Keluarga",
      tableNumber: "Meja 03",
      maxPax: 4,
      checkedIn: true,
      checkedInAt: new Date(BASE_TIME - 8 * 60 * 1000).toISOString(),
      paxCheckedIn: 4,
      checkedInBy: "Meja 2 · Dimas (WO)",
      souvenirClaimed: true,
    };
    list[3] = {
      ...list[3],
      name: "Adrian & Sekar Arsitek Studio",
      qrCode: "ELV-SHB305",
      category: "Sahabat",
      tableNumber: "Meja 08",
      checkedIn: false,
      checkedInAt: null,
      paxCheckedIn: undefined,
      checkedInBy: undefined,
      souvenirClaimed: false,
    };
  }

  return list;
}

// Puluhan (45 tamu) untuk Paket QR Check-In
export const DEMO_GUESTS_QR_CHECKIN: ClientGuestItem[] =
  buildGeneratedGuests(45, false);

// Ratusan (180 tamu) untuk Paket Dashboard Tamu Pro
export const DEMO_GUESTS_DASHBOARD_PRO: ClientGuestItem[] =
  buildGeneratedGuests(180, true);

export function buildDemoGuestSubmission(
  tier: "qr-checkin" | "dashboard-pro"
): ClientSubmission {
  const isPro = tier === "dashboard-pro";
  return {
    id: `demo-${tier}`,
    token: `demo-${tier}`,
    client_label: isPro ? "Adrian & Clarissa" : "Nadia & Raka",
    product_id: "prod-svara-editorial",
    product_name: isPro ? "Villa Oliva" : "Aruna Atelier",
    package_id: "premium",
    package_name: "Premium",
    guest_system_tier: tier,
    max_photos: 20,
    revisions_allowed: 2,
    revisions_used: 0,
    active_months: 6,
    expires_at: null,
    client_slug: "",
    published_url: "",
    status: "submitted",
    groom_name: isPro ? "Adrian Pratama" : "Raka Pratama",
    bride_name: isPro ? "Clarissa Wijaya" : "Nadia Kusuma",
    groom_parents: "",
    bride_parents: "",
    akad_info: "Sabtu, 09.00 WIB",
    resepsi_info: "Sabtu, 18.30 WIB · Grand Glasshouse Ballroom",
    maps_url: "https://maps.google.com",
    opening_quote: "",
    love_story: "",
    music_note: "",
    extra_notes: "",
    photos: [],
    guests: isPro
      ? structuredClone(DEMO_GUESTS_DASHBOARD_PRO)
      : structuredClone(DEMO_GUESTS_QR_CHECKIN),
    created_at: new Date(BASE_TIME - 86400 * 1000).toISOString(),
    submitted_at: new Date(BASE_TIME - 86400 * 1000).toISOString(),
  };
}
