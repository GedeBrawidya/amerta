import type { GiftAccount } from "@/components/templates/core/invitation-types";

/**
 * Cloudinary asset manifest for the Nila Pendopo premium wedding template
 * (Javanese Heritage Editorial × contemporary). Payung Susun is drawn as an
 * inline SVG sketch inside the template (no external asset required).
 */
export const NILA_PENDOPO_ASSETS = {
  wayangCouple:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048831/01-kn-wayang-couple-sketch.webp",
  curtainDrape:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048832/02-kn-curtain-drape-sketch.webp",
  gebyokFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048832/03-kn-gebyok-arch-frame.webp",
  jogloPendopo:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048875/04-kn-joglo-pendopo-sketch.webp",
  javaMountains:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048876/05-kn-java-mountains-sketch.webp",
  gununganCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048877/07-kn-gunungan-crest-sketch.webp",
  melatiDivider:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048881/08-kn-melati-divider-sketch.webp",
  bgIndigoPaper:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048882/09-kn-bg-indigo-paper.webp",
  bgIvoryPaper:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048882/10-kn-bg-ivory-paper.webp",
} as const;

export interface NilaPendopoGuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Berhalangan";
  eventChoice?: string;
  guests: number;
  message: string;
  createdAt: string;
}

export interface NilaPendopoDressCodeColor {
  hex: string;
  name: string;
  note: string;
}

export const NILA_PENDOPO_DRESS_CODE_COLORS: readonly NilaPendopoDressCodeColor[] =
  [
    {
      hex: "#141D2B",
      name: "Nila Keraton",
      note: "Biru indigo pekat untuk beskap, jas, atau kebaya malam yang berwibawa dan tenang.",
    },
    {
      hex: "#C5A059",
      name: "Prada Gold",
      note: "Aksen emas prada pada selendang, bros, atau tepian kebaya agar tampil berkilau halus.",
    },
    {
      hex: "#E7DEC8",
      name: "Gading Halus",
      note: "Warna gading lembut untuk kebaya atau kemeja linen yang segar dan elegan.",
    },
    {
      hex: "#7A563C",
      name: "Sogan Teduh",
      note: "Cokelat sogan khas batik tulis klasik, hangat dan sangat serasi dengan nuansa pendopo.",
    },
    {
      hex: "#6D7682",
      name: "Abu Merapi",
      note: "Abu kebiruan netral yang menyeimbangkan palet hangat tanpa terlihat berat.",
    },
  ] as const;

export const INITIAL_NILA_PENDOPO_GUESTBOOK: readonly NilaPendopoGuestbookEntry[] =
  [
    {
      id: "np-seed-1",
      name: "Keluarga Bapak Haryo Wibisono",
      attendance: "Hadir",
      eventChoice: "Kedua Acara",
      guests: 4,
      message:
        "Selamat untuk Raka dan Sekar. Semoga rukun, teduh, dan langgeng sampai kakek-nenek. Kami sekeluarga pasti hadir.",
      createdAt: "2 hari lalu",
    },
    {
      id: "np-seed-2",
      name: "Dinda Paramitha",
      attendance: "Hadir",
      eventChoice: "Upacara Panggih & Ijab / Pemberkatan",
      guests: 2,
      message:
        "Akhirnya hari bahagia itu tiba! Doa terbaik untuk kalian berdua, semoga selalu saling menguatkan.",
      createdAt: "4 hari lalu",
    },
    {
      id: "np-seed-3",
      name: "Teguh & Ayu Santosa",
      attendance: "Berhalangan",
      eventChoice: "Walimatul Ursy / Ngunduh Mantu & Resepsi",
      guests: 0,
      message:
        "Mohon maaf belum bisa hadir ke Yogyakarta. Salam hangat dan doa terbaik dari kami untuk pernikahan kalian.",
      createdAt: "1 minggu lalu",
    },
  ];

export interface NilaPendopoStoryChapter {
  index: string;
  year: string;
  title: string;
  body: string;
}

export const NILA_PENDOPO_DEFAULT_STORIES: readonly NilaPendopoStoryChapter[] =
  [
    {
      index: "Bab I",
      year: "2021",
      title: "Pertemuan di Sudut Kota",
      body: "Sore itu hujan turun pelan di sebuah kedai kopi kecil dekat alun-alun. Dua orang asing berbagi satu payung dan satu obrolan ringan yang ternyata terasa seperti sudah saling mengenal sejak lama.",
    },
    {
      index: "Bab II",
      year: "2022",
      title: "Tumbuh dalam Teduh",
      body: "Hari-hari berikutnya diisi percakapan panjang, jalan kaki sore, dan kebiasaan saling mendengar. Tanpa tergesa, kami belajar bahwa rasa nyaman adalah bentuk cinta yang paling jujur.",
    },
    {
      index: "Bab III",
      year: "2025",
      title: "Restu Dua Keluarga",
      body: "Dengan hati yang mantap, kami memperkenalkan satu sama lain pada keluarga masing-masing. Di antara senyum, doa, dan secangkir teh hangat, restu itu hadir dengan sangat sederhana dan menenangkan.",
    },
    {
      index: "Bab IV",
      year: "2026",
      title: "Melangkah Menuju Pendopo",
      body: "Kini kami bersiap melangkah bersama di Pendopo Ageng, Yogyakarta. Kehadiran dan doa Anda adalah hadiah paling indah di awal perjalanan panjang kami.",
    },
  ];

export const NILA_PENDOPO_DEFAULT_GIFT_ACCOUNTS: readonly GiftAccount[] = [
  {
    bankName: "BCA",
    accountNumber: "8210493756",
    accountHolder: "Raka Mahendra",
  },
  {
    bankName: "BRI",
    accountNumber: "0231 01 004582 53 9",
    accountHolder: "Sekar Kinanti",
  },
];

export const NILA_PENDOPO_DEMO_DEFAULTS = {
  coupleTitle: "Raka & Sekar",
  monogram: "R & S",
  hashtag: "KratonNilaRakaSekar",
  eventDateLabel: "Sabtu, 14 November 2026",
  eventLocationLabel: "Pendopo Ageng, Yogyakarta",
  venueAddress: "Jl. Rotowijayan No. 12, Kraton, Yogyakarta",
  quote:
    "Sebagaimana dua sisi yang saling melengkapi dalam satu harmoni, semoga langkah kami senantiasa rukun, teduh, dan berumur panjang dalam kasih yang tak lekang oleh waktu.",
  quoteHighlight: "rukun, teduh, dan berumur panjang",
  quoteSource: "Serat Tresna · Yogyakarta",
  groomName: "Raka Mahendra, S.T.",
  groomParents: "Putra pertama Bapak Suryo Mahendra & Ibu Endang Pratiwi",
  brideName: "Sekar Kinanti, S.Ars.",
  brideParents: "Putri kedua Bapak Bambang Kusumo & Ibu Retno Wulandari",
  event1Title: "Upacara Panggih & Ijab / Pemberkatan",
  event1Time: "08.30 – 10.30 WIB",
  event1Venue: "Pendopo Ageng",
  event1Address: "Jl. Rotowijayan No. 12, Kraton, Yogyakarta",
  event2Title: "Walimatul Ursy / Ngunduh Mantu & Resepsi",
  event2Time: "18.30 – 21.00 WIB",
  event2Venue: "Bangsal Kencana",
  event2Address: "Jl. Rotowijayan No. 12, Kraton, Yogyakarta",
  closingQuote:
    "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
  closingQuoteSource: "Matur Nuwun · Dengan Hormat",
} as const;
