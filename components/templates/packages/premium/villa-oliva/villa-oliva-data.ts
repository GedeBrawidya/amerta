import type { GiftAccount } from "@/components/templates/core/invitation-types";

/**
 * Cloudinary asset manifest for the Villa Oliva premium wedding template.
 * Aesthetic: European Classical Editorial & Conservatory Atelier.
 */
export const VILLA_OLIVA_ASSETS = {
  swansEtching:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/01-mv-swans-etching.webp",
  oliveCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/02-mv-olive-crest.webp",
  conservatoryArch:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/03-mv-conservatory-arch.webp",
  palladianFrame:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/04-mv-palladian-frame.webp",
  pocketWatch:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/05-mv-pocket-watch.webp",
  waxEnvelope:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/07-mv-wax-envelope.webp",
  oliveDivider:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/08-mv-olive-divider.webp",
  bgForestPaper:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046527/09-mv-bg-forest-paper.webp",
  bgLimestonePaper:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046532/10-mv-bg-limestone-paper.webp",
} as const;

export interface VillaOlivaGuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Berhalangan";
  eventChoice?: string;
  guests: number;
  message: string;
  createdAt: string;
}

export interface VillaOlivaDressCodeColor {
  hex: string;
  name: string;
  note: string;
}

export const VILLA_OLIVA_DRESS_CODE_COLORS: readonly VillaOlivaDressCodeColor[] =
  [
    {
      hex: "#1B332A",
      name: "Forest Pine",
      note: "Setelan jas, gaun malam panjang, atau kebaya modern bernuansa hijau hutan gelap.",
    },
    {
      hex: "#2B2C2A",
      name: "Charcoal Noir",
      note: "Pilihan klasik abadi dengan potongan tegas dan aksesori logam hangat.",
    },
    {
      hex: "#D8C7A8",
      name: "Champagne Silk",
      note: "Sentuhan sutra lembut atau satin bernuansa sampanye untuk kilau hangat di malam hari.",
    },
    {
      hex: "#C9BEA9",
      name: "Warm Limestone",
      note: "Nuansa krem hangat dan batu kapur yang tenang, serasi dengan taman rumah kaca.",
    },
    {
      hex: "#6B7E72",
      name: "Muted Sage",
      note: "Hijau zaitun redup yang lembut untuk menyeimbangkan siluet formal dan santun.",
    },
  ] as const;

export const INITIAL_VILLA_OLIVA_GUESTBOOK: readonly VillaOlivaGuestbookEntry[] =
  [
    {
      id: "vo-seed-1",
      name: "Rendra & Nadia Mahendra",
      attendance: "Hadir",
      eventChoice: "Jamuan Malam & Resepsi",
      guests: 2,
      message:
        "Selamat menempuh hidup baru, Adrian dan Clarissa. Semoga rumah tangga kalian selalu hangat, tenang, dan penuh tawa seperti cahaya pagi di taman kaca.",
      createdAt: "2 hari lalu",
    },
    {
      id: "vo-seed-2",
      name: "Dr. Pramudya Santoso",
      attendance: "Hadir",
      eventChoice: "Upacara Pemberkatan & Janji Suci",
      guests: 2,
      message:
        "Doa terbaik untuk perjalanan baru kalian berdua. Kiranya setiap musim kehidupan selalu menguatkan langkah dan kasih sayang satu sama lain.",
      createdAt: "4 hari lalu",
    },
    {
      id: "vo-seed-3",
      name: "Siska & Ardianto Halim",
      attendance: "Berhalangan",
      eventChoice: "Jamuan Malam & Resepsi",
      guests: 0,
      message:
        "Mohon maaf belum bisa hadir langsung karena tugas luar kota. Meski dari jauh, kami turut berbahagia dan mendoakan yang terbaik untuk kalian.",
      createdAt: "1 minggu lalu",
    },
  ];

export interface VillaOlivaStoryChapter {
  index: string;
  year: string;
  title: string;
  epigraph: string;
  body: string;
}

export const VILLA_OLIVA_DEFAULT_STORIES: readonly VillaOlivaStoryChapter[] = [
  {
    index: "Bab I",
    year: "2021",
    title: "Pertemuan di Balik Hujan",
    epigraph: "“Kadang hujan turun lebih lama agar dua orang punya alasan untuk singgah.”",
    body: "Sebuah sore di bulan November mempertemukan kami di teras sebuah perpustakaan seni di Yogyakarta. Tidak ada rencana besar—hanya dua cangkir kopi hangat, buku arsitektur yang sama-sama dicari, dan percakapan ringan yang diam-diam terasa seperti pulang.",
  },
  {
    index: "Bab II",
    year: "2022",
    title: "Percakapan Tanpa Jeda",
    epigraph: "“Waktu belajar melambat ketika dua cerita berjalan seirama.”",
    body: "Dari catatan kecil di sudut buku hingga perjalanan singkat melintasi kota-kota sunyi, kami belajar memahami irama masing-masing. Tawa yang sederhana dan kesediaan untuk saling mendengar perlahan menjadi bahasa utama di antara kami.",
  },
  {
    index: "Bab III",
    year: "2024",
    title: "Rumah yang Kita Bangun",
    epigraph: "“Bukan sekadar ruang berdinding, melainkan tempat jiwa beristirahat.”",
    body: "Di tengah kesibukan merancang masa depan, kami mulai menyusun mimpi yang sama. Setiap rencana kecil—dari meja makan kayu sederhana hingga kebun kecil yang teduh—kami rawat dengan sabar dan penuh keyakinan.",
  },
  {
    index: "Bab IV",
    year: "2026",
    title: "Melangkah ke Selamanya",
    epigraph: "“Satu janji tenang untuk dijalani bersama di setiap musim.”",
    body: "Dengan restu kedua keluarga besar, kami siap membuka lembaran baru ini. Merupakan kebahagiaan besar bagi kami bila Anda dapat turut hadir menyaksikan dan mendoakan awal perjalanan kami di The Glasshouse Conservatory.",
  },
];

export const VILLA_OLIVA_DEFAULT_GIFT_ACCOUNTS: readonly GiftAccount[] = [
  {
    bankName: "BCA",
    accountNumber: "5480219374",
    accountHolder: "Adrian Pratama",
  },
  {
    bankName: "Mandiri",
    accountNumber: "1370019482650",
    accountHolder: "Clarissa Wijaya",
  },
];

export const VILLA_OLIVA_DEMO_DEFAULTS = {
  coupleTitle: "Adrian & Clarissa",
  monogram: "A & C",
  hashtag: "VillaOlivaAdrianClarissa",
  eventDateLabel: "Sabtu, 24 Oktober 2026",
  eventLocationLabel: "The Glasshouse Conservatory, Yogyakarta",
  venueAddress: "Jl. Kaliurang Km 9, Sleman, Yogyakarta",
  quote:
    "Cinta yang tulus tidak tergesa oleh waktu; ia tumbuh tenang seperti cahaya pagi di balik kaca, menjadi rumah tempat dua jiwa selalu pulang.",
  quoteHighlight: "cahaya pagi di balik kaca",
  quoteSource: "Villa Oliva Anthology",
  groomName: "Adrian Pratama, B.Arch.",
  groomParents: "Putra pertama Bapak Hendrawan Pratama & Ibu Larasati Kusuma",
  brideName: "Clarissa Wijaya, M.Des.",
  brideParents: "Putri kedua Bapak Gunawan Wijaya & Ibu Ratna Dewi",
  event1Title: "Upacara Pemberkatan & Janji Suci",
  event1Time: "09.30 – 11.00 WIB",
  event1Venue: "Conservatory Chapel",
  event1Address: "Jl. Kaliurang Km 9, Sleman, Yogyakarta",
  event2Title: "Jamuan Malam & Resepsi",
  event2Time: "18.00 – 21.00 WIB",
  event2Venue: "The Orangery Ballroom",
  event2Address: "Jl. Kaliurang Km 9, Sleman, Yogyakarta",
  closingQuote:
    "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
  closingQuoteSource: "Dengan Penuh Kasih",
} as const;
