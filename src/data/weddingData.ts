export interface WeddingStoryPhase {
  year: string;
  title: string;
  description: string;
}

export interface WeddingEventItem {
  id: string;
  title: string;
  dayDate: string;
  time: string;
  venue: string;
  address: string;
  mapsUrl: string;
  calendarStartIso: string;
  calendarEndIso: string;
}

export interface WeddingGalleryItem {
  id: string;
  url: string;
  alt: string;
  aspect: "portrait" | "landscape" | "square";
}

export interface WeddingBankAccount {
  bank: string;
  accountNumber: string;
  accountHolder: string;
}

export interface WeddingDressCodeSwatch {
  name: string;
  hex: string;
}

export interface WeddingDataConfig {
  assets: {
    coupleMain: string;
    brideSolo: string;
    groomSolo: string;
    coupleStory: string;
    bgPendopo: string;
    bgTamansari: string;
    fgMelati: string;
    gateGebyok: string;
    ornamentGunungan: string;
  };
  couple: {
    brideShort: string;
    brideFull: string;
    brideParents: string;
    brideInstagram: string;
    groomShort: string;
    groomFull: string;
    groomParents: string;
    groomInstagram: string;
    monogram: string;
    hashtag: string;
  };
  event: {
    dateLabel: string;
    locationShort: string;
    targetDateIso: string;
    philosophyQuote: string;
    greetingArabic: string;
    greetingJavanese: string;
    holyVerse: string;
    holyVerseSource: string;
    akad: WeddingEventItem;
    resepsi: WeddingEventItem;
  };
  story: WeddingStoryPhase[];
  gallery: WeddingGalleryItem[];
  dressCode: {
    description: string;
    swatches: WeddingDressCodeSwatch[];
  };
  gift: {
    accounts: WeddingBankAccount[];
    shippingRecipient: string;
    shippingAddress: string;
    confirmWaNumber: string;
  };
  closing: {
    paragraphs: string[];
    signOff: string;
  };
  music: {
    title: string;
    audioUrl: string;
  };
}

export const CLOUDINARY_ASSETS = {
  coupleMain:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881032/couple-main.jpg",
  brideSolo:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881030/bride-solo.jpg",
  groomSolo:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881039/groom-solo.jpg",
  coupleStory:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881032/couple-main.jpg",
  bgPendopo:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881032/bg-pendopo.jpg",
  bgTamansari:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881037/bg-tamansari.jpg",
  fgMelati:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881047/fg-melati.png",
  gateGebyok:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881055/gate-gebyok.png",
  ornamentGunungan:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881058/ornament-gunungan.png",
} as const;

export const WEDDING_DATA: WeddingDataConfig = {
  assets: { ...CLOUDINARY_ASSETS },
  couple: {
    brideShort: "Sekar",
    brideFull: "Raden Roro Sekar Arum Kusuma, S.Psi.",
    brideParents: "Putri dari KRT. Hendro Kusumo & Ibu Retno Wijayanti",
    brideInstagram: "https://instagram.com",
    groomShort: "Bagas",
    groomFull: "Raden Bagas Prakoso Adiningrat, S.T.",
    groomParents: "Putra dari Drs. Suryo Adiningrat & Ibu Endang Lestari",
    groomInstagram: "https://instagram.com",
    monogram: "S & B",
    hashtag: "SekarBagasMugiLanggeng",
  },
  event: {
    dateLabel: "Minggu, 20 Desember 2026",
    locationShort: "Yogyakarta",
    targetDateIso: "2026-12-20T08:00:00+07:00",
    philosophyQuote:
      "Mugi tansah pinaringan rahayu lan langgeng ing katresnan",
    greetingArabic: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
    greetingJavanese: "Sugeng Rawuh",
    holyVerse:
      "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.",
    holyVerseSource: "QS. Ar-Rum : 21",
    akad: {
      id: "akad",
      title: "Akad Nikah",
      dayDate: "Minggu, 20 Desember 2026",
      time: "08.00 – 10.00 WIB",
      venue: "Pendopo Agung Ndalem Pujokusuman",
      address:
        "Jl. Brigjen Katamso No. 45, Keparakan, Mergangsan, Kota Yogyakarta",
      mapsUrl: "https://maps.google.com/?q=Ndalem+Pujokusuman+Yogyakarta",
      calendarStartIso: "20261220T080000",
      calendarEndIso: "20261220T100000",
    },
    resepsi: {
      id: "resepsi",
      title: "Resepsi & Pahargyan",
      dayDate: "Minggu, 20 Desember 2026",
      time: "11.00 – 14.00 WIB",
      venue: "Taman Sari Royal Pavilion",
      address:
        "Jl. Taman Sari No. 12, Patehan, Kraton, Kota Yogyakarta",
      mapsUrl: "https://maps.google.com/?q=Taman+Sari+Yogyakarta",
      calendarStartIso: "20261220T110000",
      calendarEndIso: "20261220T140000",
    },
  },
  story: [
    {
      year: "2021",
      title: "Pertama Bertemu",
      description:
        "Pertemuan singkat di pelataran seni Yogyakarta menghadirkan percakapan hangat yang tak pernah usai hingga senja.",
    },
    {
      year: "2023",
      title: "Menjalin Kasih",
      description:
        "Menapaki langkah bersama dalam doa, belajar saling mengerti, dan menumbuhkan keyakinan di setiap musim kehidupan.",
    },
    {
      year: "2025",
      title: "Lamaran & Seserahan",
      description:
        "Diiringi restu kedua keluarga besar, niat suci diikat dalam prosesi lamaran adat Jawa yang khidmat dan penuh syukur.",
    },
    {
      year: "2026",
      title: "Menuju Pelaminan",
      description:
        "Kini kami bersiap mengikrarkan janji suci di hadapan Ilahi, memohon doa restu Bapak/Ibu/Saudara/i sekalian.",
    },
  ],
  gallery: [
    {
      id: "g-1",
      url: CLOUDINARY_ASSETS.coupleMain,
      alt: "Potret Utama Sekar dan Bagas",
      aspect: "portrait",
    },
    {
      id: "g-2",
      url: CLOUDINARY_ASSETS.brideSolo,
      alt: "Potret Mempelai Wanita Kebaya Jawa",
      aspect: "portrait",
    },
    {
      id: "g-3",
      url: CLOUDINARY_ASSETS.groomSolo,
      alt: "Potret Mempelai Pria Beskap Jawa",
      aspect: "portrait",
    },
    {
      id: "g-4",
      url: CLOUDINARY_ASSETS.coupleStory,
      alt: "Kebersamaan Hangat Sekar dan Bagas",
      aspect: "landscape",
    },
    {
      id: "g-5",
      url: CLOUDINARY_ASSETS.bgPendopo,
      alt: "Pelataran Pendopo Joglo",
      aspect: "square",
    },
    {
      id: "g-6",
      url: CLOUDINARY_ASSETS.bgTamansari,
      alt: "Nuansa Taman Sari Keraton",
      aspect: "landscape",
    },
  ],
  dressCode: {
    description:
      "Busana Batik, Kebaya, atau Formal Bernuansa Hangat & Klasik Jawa",
    swatches: [
      { name: "Royal Emerald", hex: "#154033" },
      { name: "Sogan Brown", hex: "#7A4E2D" },
      { name: "Antique Gold", hex: "#C59B5F" },
      { name: "Warm Cream", hex: "#F3E5D0" },
    ],
  },
  gift: {
    accounts: [
      {
        bank: "Bank Central Asia (BCA)",
        accountNumber: "8020 4512 89",
        accountHolder: "Sekar Arum Kusuma",
      },
      {
        bank: "Bank Mandiri",
        accountNumber: "137 0019 4821 05",
        accountHolder: "Bagas Prakoso Adiningrat",
      },
    ],
    shippingRecipient: "Sekar & Bagas",
    shippingAddress:
      "Ndalem Kusuman, Jl. Brigjen Katamso No. 45, Yogyakarta 55152",
    confirmWaNumber: "6281234567890",
  },
  closing: {
    paragraphs: [
      "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir serta memberikan doa restu bagi langkah baru kami berdua.",
      "Atas segala perhatian, kehadiran, dan doa tulus yang tercurah, kami haturkan terima kasih yang sebesar-besarnya.",
    ],
    signOff: "Dengan penuh cinta,",
  },
  music: {
    title: "Gending Jawa — Ladrang Asmaradana",
    audioUrl: "",
  },
};
