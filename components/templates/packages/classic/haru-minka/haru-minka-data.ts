import type {
  GiftAccount,
  GiftShippingAddress,
} from "@/components/templates/core/invitation-types";
import type { UnifiedWishEntry } from "@/components/templates/core/use-invitation-wishes";

/**
 * Cloudinary `.webp` assets for the Haru Minka ("Japanese Countryside & Mount Fuji")
 * template.
 *
 * NOTE — 4 assets were not included in the uploaded Cloudinary list and currently
 * use clean fallbacks until their dedicated `.webp` URLs are provided:
 *  - `coverFlorals` (00d-cover-florals.webp) -> fallback to `07-bottom-florals.webp`
 *  - `ambientElement` (08-ambient-element.webp) -> `null` (renders painted SVG sakura petals & cranes fallback)
 *  - `textCrest` (09-text-crest.webp) -> fallback to `00c-cover-crest.webp`
 *  - `quoteSpot` (10-quote-spot.webp) -> fallback to `14-emblem-icon.webp`
 */
export const HARU_MINKA_ASSETS = {
  // 00-cover/
  coverCurtainLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450374/00a-cover-curtain-left.webp",
  coverCurtainRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450374/00b-cover-curtain-right.webp",
  coverCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450376/00c-cover-crest.webp",
  // TODO: replace with 00d-cover-florals.webp when uploaded
  coverFlorals:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450392/07-bottom-florals.webp",

  // 01-hero/
  skyBackdrop:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450379/01-sky-backdrop.webp",
  farBg:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450380/02-far-bg.webp",
  mainLandmark:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450383/03-main-landmark.webp",
  midgroundLeft:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450385/04-midground-left.webp",
  midgroundRight:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450387/05-midground-right.webp",
  topFraming:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450391/06-top-framing.webp",
  bottomFlorals:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450392/07-bottom-florals.webp",
  // TODO: replace with 08-ambient-element.webp when uploaded
  ambientElement: null as string | null,
  // TODO: replace with 09-text-crest.webp when uploaded
  textCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450376/00c-cover-crest.webp",

  // 02-sections/
  // TODO: replace with 10-quote-spot.webp when uploaded
  quoteSpot:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450404/14-emblem-icon.webp",
  coupleFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450395/11-couple-frame.webp",
  sectionDivider:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450398/12-section-divider.webp",
  venueMini:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450400/13-venue-mini.webp",
  emblemIcon:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450404/14-emblem-icon.webp",
  closingSilhouette:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450404/15-closing-silhouette.webp",
} as const;

export const HARU_MINKA_PALETTE = {
  light: "#EFE9DD", // Warm Kinari / Washi Parchment
  dark: "#131E29", // Deep Sumi-Aiiro / Midnight Indigo
  ink: "#1A1D21", // Deep Sumi Ink
  gold: "#B8925A", // Kintsugi Antique Gold
  accent: "#C46D5E", // Shu-iro / Muted Vermilion Sakura
  muted: "#6F7D6B", // Matcha Sage
} as const;

export interface HaruMinkaDressCodeColor {
  hex: string;
  name: string;
}

export const HARU_MINKA_DRESS_CODE_COLORS: readonly HaruMinkaDressCodeColor[] =
  [
    { hex: "#EFE9DD", name: "Warm Kinari" },
    { hex: "#B8925A", name: "Kintsugi Gold" },
    { hex: "#6F7D6B", name: "Matcha Sage" },
    { hex: "#131E29", name: "Sumi Aiiro" },
  ] as const;

export interface HaruMinkaStoryChapter {
  chapter: string;
  year: string;
  title: string;
  body: string;
  photo?: string;
}

export const HARU_MINKA_DEFAULT_STORIES: readonly HaruMinkaStoryChapter[] = [
  {
    chapter: "Bab I",
    year: "2022",
    title: "Pertemuan",
    body: "Di antara udara pagi yang tenang dan rintik hujan ringan di musim semi, percakapan sederhana kami bermula—tanpa tergesa, namun segera terasa seperti pulang.",
  },
  {
    chapter: "Bab II",
    year: "2024",
    title: "Tumbuh Bersama",
    body: "Dari musim ke musim, kami belajar merawat diam dan tawa, menjaga langkah agar selalu seirama, serta menemukan keteduhan dalam kehadiran satu sama lain.",
  },
  {
    chapter: "Bab III",
    year: "2027",
    title: "Langkah Menuju Selamanya",
    body: "Dengan penuh syukur dan restu kedua keluarga besar, kami siap mengikat janji suci dan membuka lembaran baru sebagai satu rumah yang hangat.",
  },
] as const;

export const INITIAL_HARU_MINKA_WISHES: readonly UnifiedWishEntry[] = [
  {
    id: "hm-wish-1",
    name: "Keluarga Bpk. Hendra Kusuma",
    attendance: "Hadir",
    guests: 2,
    eventChoice: "Akad & Resepsi",
    message:
      "Selamat menempuh hidup baru. Semoga rumah tangga kalian selalu teduh, penuh syukur, dan saling menjaga hingga menua bersama.",
    createdAt: "2 jam lalu",
  },
  {
    id: "hm-wish-2",
    name: "Nadia & Dimas",
    attendance: "Hadir",
    guests: 2,
    eventChoice: "Resepsi",
    message:
      "Turut berbahagia untuk kalian berdua! Tidak sabar menyaksikan hari bahagia yang hangat dan syahdu ini.",
    createdAt: "5 jam lalu",
  },
  {
    id: "hm-wish-3",
    name: "Rania Putri",
    attendance: "Berhalangan",
    guests: 0,
    eventChoice: "",
    message:
      "Mohon maaf belum bisa hadir langsung, namun doa terbaik selalu menyertai setiap langkah baru kalian berdua.",
    createdAt: "1 hari lalu",
  },
] as const;

export const HARU_MINKA_DEFAULT_GIFT_ACCOUNTS: readonly GiftAccount[] = [
  {
    bankName: "BCA",
    accountNumber: "7740182935",
    accountHolder: "Kenji Mahendra",
  },
  {
    bankName: "Mandiri",
    accountNumber: "1310029481726",
    accountHolder: "Hana Nirmala",
  },
] as const;

export const HARU_MINKA_DEFAULT_SHIPPING: GiftShippingAddress = {
  recipientName: "Kenji Mahendra & Hana Nirmala",
  phone: "0812-3456-7890",
  address: "Jl. Bukit Pakar Timur No. 28, Cimenyan, Bandung 40198",
};

export const HARU_MINKA_DEMO_DEFAULTS = {
  coupleTitle: "Kenji & Hana",
  brideName: "Hana Nirmala, S.Ds.",
  brideParents: "Putri kedua Bapak Aditya Nirmala & Ibu Kartika Sari",
  groomName: "Kenji Mahendra, S.Ars.",
  groomParents: "Putra pertama Bapak Wirawan Mahendra & Ibu Sekarwati",
  openingQuote:
    "Seperti kabut pagi yang memeluk lereng Gunung Fuji dengan tenang, cinta yang tulus tidak pernah tergesa—ia menetap, menghangatkan, dan menjadi tempat dua jiwa selalu pulang.",
  quoteSource: "Haru Minka · Ichigo Ichie",
  closingQuote:
    "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
  closingQuoteSource: "Dengan Penuh Syukur & Kasih",
  event1Title: "Akad / Pemberkatan",
  event1Venue: "Komorebi Tea Pavilion",
  event1Address: "Jl. Bukit Pakar Timur No. 28, Dago Atas, Bandung",
  event2Title: "Resepsi Pernikahan",
  event2Venue: "Minka Garden Hall",
  event2Address: "Jl. Bukit Pakar Timur No. 28, Dago Atas, Bandung",
  targetDateIso: "2027-04-18T09:00:00+07:00",
  eventDateLabel: "Minggu, 18 April 2027",
} as const;
