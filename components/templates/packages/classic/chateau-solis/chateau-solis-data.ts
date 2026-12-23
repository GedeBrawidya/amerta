import type { GiftAccount } from "@/components/templates/core/invitation-types";

export interface ChateauSolisGuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Berhalangan";
  eventChoice?: string;
  guests: number;
  message: string;
  createdAt: string;
}

export interface ChateauSolisDressCodeColor {
  hex: string;
  name: string;
  note: string;
}

export const CHATEAU_SOLIS_DRESS_CODE_COLORS: readonly ChateauSolisDressCodeColor[] =
  [
    {
      hex: "#1B2A3D",
      name: "Coastal Navy",
      note: "Biru laut dalam yang klasik dan berwibawa untuk setelan jas maupun gaun malam.",
    },
    {
      hex: "#C79B52",
      name: "Riviera Ochre",
      note: "Aksen kuning keemasan hangat yang memantulkan cahaya matahari senja di Uluwatu.",
    },
    {
      hex: "#EDE4D5",
      name: "Sunlit Linen",
      note: "Linen krem muda yang ringan, sejuk, dan elegan untuk perayaan tepi tebing.",
    },
    {
      hex: "#7B8D9E",
      name: "Slate Mist",
      note: "Biru keabuan lembut yang menenangkan sebagai padanan netral modern.",
    },
    {
      hex: "#B87355",
      name: "Warm Terracotta",
      note: "Nuansa senja mediterania untuk sentuhan hangat yang effortless.",
    },
  ] as const;

export const INITIAL_CHATEAU_SOLIS_GUESTBOOK: readonly ChateauSolisGuestbookEntry[] =
  [
    {
      id: "cs-seed-1",
      name: "Gavin & Melissa Tan",
      attendance: "Hadir",
      eventChoice: "Sunset Reception",
      guests: 2,
      message:
        "Tidak sabar merayakan matahari terbenam paling indah bersama kalian, Rafael dan Camille! Semoga cinta kalian selalu seluas cakrawala.",
      createdAt: "1 hari lalu",
    },
    {
      id: "cs-seed-2",
      name: "Keiko Amanda",
      attendance: "Hadir",
      eventChoice: "Ceremony & Vows",
      guests: 1,
      message:
        "Congratulations lovebirds! May every frame of your life together stay warm, honest, and full of adventure.",
      createdAt: "3 hari lalu",
    },
    {
      id: "cs-seed-3",
      name: "Dimas & Hana Saputra",
      attendance: "Berhalangan",
      eventChoice: "Sunset Reception",
      guests: 0,
      message:
        "Sedih belum bisa terbang ke Bali minggu itu. Titip peluk dan doa terbaik untuk kalian berdua!",
      createdAt: "6 hari lalu",
    },
  ];

export interface ChateauSolisStoryChapter {
  index: string;
  year: string;
  title: string;
  epigraph: string;
  body: string;
}

export const CHATEAU_SOLIS_DEFAULT_STORIES: readonly ChateauSolisStoryChapter[] =
  [
    {
      index: "Reel 01",
      year: "2021",
      title: "Satu Gulungan Film di Sore Hari",
      epigraph: "“Beberapa momen paling indah justru terjadi saat kamera tidak sedang membidik.”",
      body: "Kami pertama kali berkenalan pada sebuah lokakarya fotografi analog di Jakarta. Bermula dari saling meminjam lensa dan menunggu hasil cuci cetak, obrolan sederhana itu cepat berkembang menjadi persahabatan yang hangat.",
    },
    {
      index: "Reel 02",
      year: "2022",
      title: "Musim Panas Tanpa Rencana",
      epigraph: "“Ke mana pun arah perjalanan, selalu ada alasan untuk pulang bersama.”",
      body: "Perjalanan pertama kami ke pesisir selatan Bali meninggalkan terlalu banyak foto buram dan tawa panjang. Di sana kami sadar, kebahagiaan paling jujur sering hadir dari hal-hal yang paling sederhana.",
    },
    {
      index: "Reel 03",
      year: "2024",
      title: "Mencari Rumah di Tengah Bising",
      epigraph: "“Dua arah berbeda yang belajar berjalan pada satu ritme.”",
      body: "Melewati tahun-tahun penuh proyek dan perpindahan kota, kami belajar memberi ruang sekaligus saling menguatkan. Tidak selalu sempurna, tetapi selalu pulang pada percakapan yang jujur.",
    },
    {
      index: "Reel 04",
      year: "2026",
      title: "Frame Pertama Selamanya",
      epigraph: "“Di bawah cahaya senja Uluwatu, kami siap membuka babak baru.”",
      body: "Dengan restu kedua keluarga besar, kami mengundang orang-orang terkasih untuk hadir merayakan janji kami di Villa Azure Terrace, Uluwatu, Bali.",
    },
  ];

export const CHATEAU_SOLIS_DEFAULT_GIFT_ACCOUNTS: readonly GiftAccount[] = [
  {
    bankName: "BCA",
    accountNumber: "6190482713",
    accountHolder: "Rafael Santoso",
  },
  {
    bankName: "BNI",
    accountNumber: "0842193756",
    accountHolder: "Camille Hartono",
  },
];

export const CHATEAU_SOLIS_DEMO_DEFAULTS = {
  coupleTitle: "Rafael & Camille",
  monogram: "R & C",
  hashtag: "ChateauSolisRafaelCamille",
  eventDateLabel: "Sabtu, 24 Oktober 2026",
  eventLocationLabel: "Villa Azure Terrace, Uluwatu, Bali",
  venueAddress: "Jl. Labuansait, Pecatu, Uluwatu, Bali",
  quote:
    "Seperti cahaya sore yang hangat di atas laut tenang, cinta yang tulus tidak perlu tergesa—ia cukup hadir, menetap, dan membuat segalanya terasa pulang.",
  quoteHighlight: "cahaya sore yang hangat",
  quoteSource: "Chateau Solis · 35mm Notes",
  groomName: "Rafael Santoso, B.A.",
  groomParents: "Putra pertama Bapak Gunadi Santoso & Ibu Helena Wijaya",
  brideName: "Camille Hartono, M.A.",
  brideParents: "Putri kedua Bapak Wijaya Hartono & Ibu Maya Kusuma",
  event1Title: "Ceremony & Vows",
  event1Time: "15.30 – 16.45 WITA",
  event1Venue: "Cliffside Terrace",
  event1Address: "Jl. Labuansait, Pecatu, Uluwatu, Bali",
  event2Title: "Sunset Reception",
  event2Time: "18.00 – 21.30 WITA",
  event2Venue: "Villa Azure Pavilion",
  event2Address: "Jl. Labuansait, Pecatu, Uluwatu, Bali",
  closingQuote:
    "Merupakan kehormatan dan kebahagiaan besar bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
  closingQuoteSource: "With Love from Uluwatu",
} as const;
