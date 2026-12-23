import type { InvitationData } from "@/components/templates/core/invitation-types";

export const CHINESE_SKETCH_ASSETS = {
  // Lanskap & Cover / Hero Layering
  mountains:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036500/01-sketch-mountains-shanshui.webp",
  pavilionHouse:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036500/02-sketch-pavilion-house.webp",
  flyingCranes:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036501/03-sketch-flying-cranes.webp",
  clouds:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036503/04-sketch-auspicious-clouds.webp",
  bgObsidianTexture:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036525/18-sketch-bg-obsidian-texture.webp",

  // Emblem, Ornamen & Pembatas
  shuangxiWreath:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036505/05-sketch-shuangxi-wreath.webp",
  hangingLantern:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036506/06-sketch-hanging-lantern.webp",
  moongateFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036509/07-sketch-moongate-frame.webp",
  dividerPlumKnot:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036510/08-sketch-divider-plum-knot.webp",
  cornerFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036514/11-sketch-corner-frame.webp",
  peonyCorner:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036515/12-sketch-peony-corner.webp",
  foldingFan:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036518/13-sketch-folding-fan.webp",

  // Ilustrasi & Ikon Section (TANPA TEKO)
  angpaoEnvelope:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036512/10-sketch-angpao-envelope.webp",
  musicGuzheng:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036519/14-sketch-music-guzheng.webp",
  mapsPin:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036521/15-sketch-maps-pin.webp",
  rsvpScroll:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036522/16-sketch-rsvp-scroll.webp",
  loveStoryBridge:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798036524/17-sketch-love-story-bridge.webp",
} as const;

export const CHINESE_CLASSIC_ASSETS = CHINESE_SKETCH_ASSETS;

export interface ChineseClassicGuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Masih Ragu" | "Berhalangan";
  guests: number;
  message: string;
  createdAt: string;
}

export const INITIAL_CHINESE_GUESTBOOK: ChineseClassicGuestbookEntry[] = [
  {
    id: "wish-1",
    name: "Keluarga Besar Tanuwijaya",
    attendance: "Hadir",
    guests: 2,
    message:
      "Bǎi nián hǎo hé, yǒng jié tóng xīn. Semoga pernikahan Kevin & Mei selalu diberkahi kebahagiaan dan harmoni sepanjang masa.",
    createdAt: "2 hari yang lalu",
  },
  {
    id: "wish-2",
    name: "Darren & Evelyn Halim",
    attendance: "Hadir",
    guests: 2,
    message:
      "Selamat menempuh hidup baru! Tak sabar hadir di prosesi Tea Pai dan jamuan resepsi malam nanti.",
    createdAt: "1 hari yang lalu",
  },
  {
    id: "wish-3",
    name: "Michelle Hartono",
    attendance: "Masih Ragu",
    guests: 1,
    message:
      "Selamat berbahagia untuk kalian berdua. Semoga cinta dan rezeki selalu melimpah dalam keluarga baru ini.",
    createdAt: "8 jam yang lalu",
  },
];

export const chineseClassicData = {
  assets: CHINESE_SKETCH_ASSETS,
  chineseBlessing: {
    hanzi: "百年好合 · 永結同心",
    pinyin: "Bǎi Nián Hǎo Hé · Yǒng Jié Tóng Xīn",
    meaning:
      "Semoga seratus tahun selalu rukun dan serasi, dua hati terikat selamanya dalam cinta, bakti, dan kebahagiaan.",
  },
  sangjitNote:
    "Dengan penuh sukacita dan restu kedua keluarga besar setelah prosesi Sangjit, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia kami.",
  invitation: {
    coupleTitle: "Kevin & Mei",
    monogram: "囍",
    guestName: "Bapak/Ibu/Saudara/i",
    eventDateLabel: "Sabtu, 21 November 2026",
    eventLocationLabel: "The Imperial Pavilion · Jakarta",
    targetDateIso: "2026-11-21T09:00:00+07:00",
    coverPhoto: "",
    quote3Lines:
      "Bǎi nián hǎo hé — seratus tahun harmonis bersama,\nDua keluarga dipersatukan dalam restu dan kehormatan,\nMenjalani setiap musim dengan kasih yang tak lekang waktu.",
    quoteSource: "百年好合 · Peribahasa Pernikahan Klasik",
    groomName: "Kevin Wijaya, S.T.",
    groomParents:
      "Putra pertama dari Bapak Hendra Wijaya & Ibu Ratna Kusuma",
    groomPhoto: "",
    groomInstagram: "kevinwijaya",
    brideName: "Mei Lin Tanoto, S.E.",
    brideParents:
      "Putri kedua dari Bapak Budi Tanoto & Ibu Linda Santoso",
    bridePhoto: "",
    brideInstagram: "meilintanoto",
    loveStories: [
      {
        year: "2021",
        title: "Pertemuan Pertama",
        body: "Di tengah perayaan Imlek bersama sahabat di Jakarta Pusat, obrolan ringan soal teh oolong dan arsitektur klasik menjadi awal segalanya.",
        photo: "",
      },
      {
        year: "2023",
        title: "Langkah Pertama Bersama",
        body: "Dua tahun berbagi cerita, mimpi, dan dukungan dalam suka maupun duka membuat kami semakin yakin bahwa rumah sejati adalah satu sama lain.",
        photo: "",
      },
      {
        year: "2025",
        title: "Prosesi Sangjit",
        body: "Dalam balutan tradisi merah dan emas, kedua keluarga besar bertemu dan saling merestui ikatan mulia kami dengan penuh kehangatan.",
        photo: "",
      },
      {
        year: "2026",
        title: "Menuju Ikatan Abadi",
        body: "Kini kami siap melangkah ke babak baru melalui upacara Tea Pai, pemberkatan, dan jamuan resepsi bersama seluruh keluarga terkasih.",
        photo: "",
      },
    ],
    akadTitle: "Upacara Tea Pai & Pemberkatan",
    akadInfo: "Sabtu, 21 November 2026 · 09.00 – 11.30 WIB",
    event1Enabled: true,
    event1Date: "Sabtu, 21 November 2026",
    event1Time: "09.00 – 11.30 WIB",
    event1Venue: "Jade Heritage Hall",
    event1Address:
      "Jl. Jend. Sudirman Kav. 52–53, SCBD, Jakarta Selatan 12190",
    resepsiTitle: "Jamuan Resepsi",
    resepsiInfo: "Sabtu, 21 November 2026 · 18.30 – 21.30 WIB",
    event2Enabled: true,
    event2Date: "Sabtu, 21 November 2026",
    event2Time: "18.30 – 21.30 WIB",
    event2Venue: "The Imperial Grand Ballroom",
    event2Address:
      "Jl. Jend. Sudirman Kav. 52–53, SCBD, Jakarta Selatan 12190",
    mapsUrl: "https://maps.google.com/?q=SCBD+Jakarta+Selatan",
    dressCodeTitle: "Dress Code",
    dressCodeDescription:
      "Nuansa formal bernuansa Obsidian Black, Imperial Crimson, Champagne Gold, atau Warm Ivory.",
    dressCodeColors: [
      { hex: "#141413", name: "Obsidian" },
      { hex: "#7A1B1E", name: "Imperial Crimson" },
      { hex: "#D4AF37", name: "Antique Gold" },
      { hex: "#F5ECD7", name: "Warm Ivory" },
    ],
    dressCodePhoto: "",
    liveStreamSchedule: "",
    liveStreamUrl: "",
    videoUrl: "",
    galleryPhotos: [],
    closingQuote:
      "Merupakan kehormatan dan kebahagiaan besar bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
    closingQuoteSource: "Terima Kasih · 謝謝",
    closingGreeting: "Xie Xie — Kami Yang Berbahagia",
    closingHashtag: "#KevinMeiForever",
    giftPhoto: "",
    bankAccountText:
      "BCA · 8820194821 · a.n. Kevin Wijaya\nMandiri · 1240098123456 · a.n. Mei Lin Tanoto",
    giftAccounts: [
      {
        bankName: "BCA",
        accountNumber: "8820194821",
        accountHolder: "Kevin Wijaya",
      },
      {
        bankName: "Mandiri",
        accountNumber: "1240098123456",
        accountHolder: "Mei Lin Tanoto",
      },
    ],
    giftShipping: {
      recipientName: "Kevin Wijaya & Mei Lin Tanoto",
      phone: "0812-3456-7890",
      address:
        "Apartemen Senopati Suite Tower B Lt. 12, Jl. Senopati No. 41, Kebayoran Baru, Jakarta Selatan 12190",
    },
    giftConfirmWaNumber: "6281234567890",
    backHref: "/catalog",
    backLabel: "Kembali ke Katalog",
  } satisfies InvitationData,
} as const;
