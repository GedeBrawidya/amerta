import type { GiftAccount } from "@/components/templates/core/invitation-types";

/**
 * Curated copperplate etchings & cotton paper textures (zero couple photos —
 * strictly letterpress stationery engravings shared across editorial suites).
 */
export const CASA_BELLINI_ASSETS = {
  swansEtching:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/01-mv-swans-etching.webp",
  oliveCrest:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/02-mv-olive-crest.webp",
  conservatoryArch:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/03-mv-conservatory-arch.webp",
  pocketWatch:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/05-mv-pocket-watch.webp",
  waxEnvelope:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/07-mv-wax-envelope.webp",
  oliveDivider:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046526/08-mv-olive-divider.webp",
  bgLimestonePaper:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046532/10-mv-bg-limestone-paper.webp",
} as const;

export interface CasaBelliniGuestbookEntry {
  id: string;
  name: string;
  attendance: "Hadir" | "Berhalangan";
  eventChoice?: string;
  guests: number;
  message: string;
  createdAt: string;
}

export interface CasaBelliniDressCodeColor {
  hex: string;
  name: string;
  note: string;
  forHim?: string;
  forHer?: string;
}

export const CASA_BELLINI_DRESS_CODE_COLORS: readonly CasaBelliniDressCodeColor[] =
  [
    {
      hex: "#1F1916",
      name: "Espresso Noir",
      note: "Setelan tailored atau gaun malam minimalis berwarna kopi pekat untuk siluet editorial.",
      forHim: "Jas tailored espresso dengan kemeja ivory dan dasi rajut gelap.",
      forHer: "Gaun malam atau kebaya modern potongan bersih berwarna kopi pekat.",
    },
    {
      hex: "#B56B45",
      name: "Terracotta Clay",
      note: "Sentuhan tanah liat hangat yang memberi karakter Eropa selatan pada tampilan formal.",
      forHim: "Dasi, pocket square, atau blazer linen terakota sebagai aksen hangat.",
      forHer: "Gaun satin atau blus sutra terakota dengan aksesori perunggu.",
    },
    {
      hex: "#D9C9B6",
      name: "Warm Sand",
      note: "Krem pasir lembut yang ringan, rapi, dan menyatu dengan atmosfer sore hari.",
      forHim: "Setelan linen pasir dengan kemeja putih gading tanpa dasi.",
      forHer: "Gaun midi atau set blus-rok warna pasir dengan flat shoes netral.",
    },
    {
      hex: "#EFE7DC",
      name: "Porcelain Cream",
      note: "Putih gading hangat untuk kemeja linen halus, blouse sutra, atau kebaya modern.",
      forHim: "Kemeja linen gading dengan celana wol gelap dan loafers kulit.",
      forHer: "Blouse sutra atau kebaya modern gading dipadu rok tenun netral.",
    },
    {
      hex: "#6B6251",
      name: "Olive Umber",
      note: "Hijau kecokelatan redup sebagai penyeimbang elegan di antara warna hangat.",
      forHim: "Blazer olive umber atau rompi rajut dengan kemeja krem.",
      forHer: "Gaun wrap atau set satu warna olive umber dengan perhiasan emas tipis.",
    },
  ] as const;

export const INITIAL_CASA_BELLINI_GUESTBOOK: readonly CasaBelliniGuestbookEntry[] =
  [
    {
      id: "cb-seed-1",
      name: "Damian & Tiara Kusumo",
      attendance: "Hadir",
      eventChoice: "Jamuan Malam & Resepsi",
      guests: 2,
      message:
        "Selamat untuk babak baru kalian, Julian dan Clara. Semoga hari-hari kalian selalu ringan, jujur, dan hangat seperti kopi pagi di teras rumah.",
      createdAt: "1 hari lalu",
    },
    {
      id: "cb-seed-2",
      name: "Nadia Puspita",
      attendance: "Hadir",
      eventChoice: "Pemberkatan & Janji Suci",
      guests: 1,
      message:
        "Akhirnya sampai di hari yang ditunggu! Turut berbahagia untuk kalian berdua — langgeng dan selalu kompak sampai tua.",
      createdAt: "3 hari lalu",
    },
    {
      id: "cb-seed-3",
      name: "Bima & Alya Wirawan",
      attendance: "Berhalangan",
      eventChoice: "Jamuan Malam & Resepsi",
      guests: 0,
      message:
        "Maaf sekali belum bisa hadir ke Bandung akhir pekan ini. Doa terbaik dan peluk hangat untuk pernikahan kalian!",
      createdAt: "5 hari lalu",
    },
  ];

export interface CasaBelliniStoryChapter {
  index: string;
  year: string;
  title: string;
  epigraph: string;
  body: string;
}

export const CASA_BELLINI_DEFAULT_STORIES: readonly CasaBelliniStoryChapter[] =
  [
    {
      index: "Bab I",
      year: "2021",
      title: "Catatan di Sudut Kafe",
      epigraph: "“Beberapa cerita dimulai dari satu meja kecil yang tak direncanakan.”",
      body: "Sebuah siang mendung di Bandung membawa kami pada meja baca yang sama. Berawal dari obrolan singkat tentang majalah desain cetak dan lagu lama, pertemuan sederhana itu perlahan menjadi kebiasaan yang paling kami nantikan setiap akhir pekan.",
    },
    {
      index: "Bab II",
      year: "2022",
      title: "Ritme yang Sama",
      epigraph: "“Yang paling menenangkan bukan kesamaan segalanya, melainkan cara saling mendengar.”",
      body: "Kami tumbuh bersama melewati tenggat pekerjaan, perjalanan singkat ke kota kecil, hingga percakapan larut malam yang penuh tawa. Dari sana kami tahu, setiap keputusan besar terasa jauh lebih ringan ketika dijalani berdua.",
    },
    {
      index: "Bab III",
      year: "2024",
      title: "Dua Keluarga, Satu Meja",
      epigraph: "“Rumah adalah tempat di mana setiap langkah mendapat restu.”",
      body: "Di tahun keempat, kami mempertemukan kedua keluarga dalam jamuan makan malam yang hangat. Di antara cerita masa kecil dan tawa sederhana, niat baik itu mulai dirangkai menjadi rencana masa depan yang nyata.",
    },
    {
      index: "Bab IV",
      year: "2026",
      title: "Edisi Pertama Selamanya",
      epigraph: "“Sebuah surat kecil untuk mengundang Anda menyaksikan awal bab berikutnya.”",
      body: "Kini kami siap merayakan janji yang tenang ini di Palazzo Veranda, Bandung. Kehadiran dan doa Anda adalah bagian paling berarti dari lembar pertama kehidupan kami sebagai keluarga.",
    },
  ];

export const CASA_BELLINI_DEFAULT_GIFT_ACCOUNTS: readonly GiftAccount[] = [
  {
    bankName: "BCA",
    accountNumber: "7740182935",
    accountHolder: "Julian Mahendra",
  },
  {
    bankName: "Mandiri",
    accountNumber: "1310029481726",
    accountHolder: "Clara Nirmala",
  },
];

export const CASA_BELLINI_DEMO_DEFAULTS = {
  coupleTitle: "Julian & Clara",
  monogram: "J & C",
  hashtag: "CasaBelliniJulianClara",
  eventDateLabel: "Sabtu, 24 Oktober 2026",
  eventLocationLabel: "Palazzo Veranda, Bandung",
  venueAddress: "Jl. Ciumbuleuit No. 88, Bandung",
  quote:
    "Cinta yang baik terasa seperti surat yang ditulis perlahan dengan tangan: tidak berisik, penuh perhatian, dan selalu ingin disimpan sepanjang waktu.",
  quoteHighlight: "surat yang ditulis perlahan dengan tangan",
  quoteSource: "Casa Bellini · Issue 01",
  groomName: "Julian Mahendra, S.Ars.",
  groomParents: "Putra pertama Bapak Wirawan Mahendra & Ibu Sekarwati",
  brideName: "Clara Nirmala, S.Ds.",
  brideParents: "Putri kedua Bapak Aditya Nirmala & Ibu Kartika Sari",
  event1Title: "Pemberkatan & Janji Suci",
  event1Time: "09.30 – 11.00 WIB",
  event1Venue: "The Veranda Hall",
  event1Address: "Jl. Ciumbuleuit No. 88, Bandung",
  event2Title: "Jamuan Malam & Resepsi",
  event2Time: "18.30 – 21.00 WIB",
  event2Venue: "Bellini Courtyard",
  event2Address: "Jl. Ciumbuleuit No. 88, Bandung",
  closingQuote:
    "Merupakan kehormatan dan kebahagiaan besar bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
  closingQuoteSource: "Dengan Hangat",
} as const;
