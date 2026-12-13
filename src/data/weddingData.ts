  export interface WeddingStoryPhase {
    year: string;
    title: string;
    description: string;
    photo: string;
    objectPosition: string;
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
    objectPosition?: string;
  }

  export interface WeddingBankAccount {
    bank: string;
    accountNumber: string;
    accountHolder: string;
  }

  export interface WeddingDressCodeSwatch {
    name: string;
    hex: string;
    textColor?: string;
    tip?: string;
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
    story: Omit<WeddingStoryPhase, "photo" | "objectPosition">[];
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

  export const ASSETS = {
    // === 4 ASET BARU CLOUDINARY BALI (BACKGROUND WATERCOLOR, CANOPY & FOTO PREWEDDING) ===
    backBalinese:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972935/back_balinese.jpg",
    pengantinLandscape:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972939/pengantin_ladncape_bali.jpg",
    pengantinPortrait:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972946/pengantin_potrait_bali.jpg",
    jepunAtas:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972949/jepun_atas.png",

    // === 17 ASET ORNAMEN & ARSITEKTUR CLOUDINARY BALI ===
    bingkaiPatra:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961831/01-bingkai-ukiran-patra-bali.webp",
    gapura:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961833/02-gapura-candi-bentar.webp",
    penjor:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961832/03-penjor-bali.webp",
    bungaKamboja:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961832/04-bunga-kamboja-melati.webp",
    puraMeru:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961832/05-pura-meru-bali.webp",
    payungTedung:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961833/06-payung-tedung-bali.webp",
    canangSari:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961833/08-canang-sari-bali.webp",
    pengantinBali:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961835/09-pengantin-adat-bali.webp",
    bingkaiOvalStory:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961836/10-bingkai-oval-our-story.webp",
    ornamenSudut:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961836/11-ornamen-sudut-patra-bali.webp",
    cincinKamboja:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961837/12-cincin-bunga-kamboja.webp",
    medaliMonogram:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961839/13-medali-patra-monogram-tahun.webp",
    baleBengong:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961839/14-bale-bengong-bali.webp",
    bgPatternTile:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961822/bg-pattern-bali-tile.svg",
    sectionDivider:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961822/section-divider-minimal.svg",
    dotLotus:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961822/timeline-dot-lotus.svg",
    connectorVertical:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796961822/timeline-connector-vertical.svg",
  } as const;

  export const BALINESE_ASSETS = ASSETS;

  export const BALINESE_WEDDING_DATA = {
    assets: {
      ...BALINESE_ASSETS,
      coupleMain: BALINESE_ASSETS.pengantinPortrait,
      coupleAlt: BALINESE_ASSETS.pengantinLandscape,
      // Jika nanti ada foto solo terpisah, cukup ganti URL di dua baris bawah ini:
      groomSolo: BALINESE_ASSETS.pengantinPortrait,
      brideSolo: BALINESE_ASSETS.pengantinPortrait,
      groomFocalClass: "object-[76%_24%] scale-[1.42]",
      brideFocalClass: "object-[24%_24%] scale-[1.42]",
      galleryPhotos: [
        {
          id: "bali-gallery-1",
          url: BALINESE_ASSETS.pengantinPortrait,
          alt: "Potret Utama Arya dan Candra di Pelataran Pura",
          aspect: "portrait" as const,
          objectPosition: "50% 22%",
        },
        {
          id: "bali-gallery-2",
          url: BALINESE_ASSETS.pengantinLandscape,
          alt: "Langkah Bersama Arya dan Candra di Taman Air Bali",
          aspect: "landscape" as const,
          objectPosition: "50% 35%",
        },
        {
          id: "bali-gallery-3",
          url: BALINESE_ASSETS.pengantinPortrait,
          alt: "Detail Busana Payas Madya Mempelai Wanita",
          aspect: "portrait" as const,
          objectPosition: "22% 22%",
        },
        {
          id: "bali-gallery-4",
          url: BALINESE_ASSETS.pengantinPortrait,
          alt: "Detail Busana Payas Madya Mempelai Pria",
          aspect: "portrait" as const,
          objectPosition: "78% 22%",
        },
        {
          id: "bali-gallery-5",
          url: BALINESE_ASSETS.pengantinLandscape,
          alt: "Senja Hangat di Pelataran Teratai Bali",
          aspect: "landscape" as const,
          objectPosition: "35% 30%",
        },
        {
          id: "bali-gallery-6",
          url: BALINESE_ASSETS.backBalinese,
          alt: "Ilustrasi Pelataran Pura dan Penjor Pawiwahan",
          aspect: "portrait" as const,
          objectPosition: "50% 80%",
        },
        {
          id: "bali-gallery-7",
          url: BALINESE_ASSETS.pengantinLandscape,
          alt: "Kebersamaan Hangat di Taman Air Tirta Gangga",
          aspect: "landscape" as const,
          objectPosition: "68% 30%",
        },
        {
          id: "bali-gallery-8",
          url: BALINESE_ASSETS.pengantinBali,
          alt: "Ilustrasi Adat Pengantin Bali",
          aspect: "portrait" as const,
          objectPosition: "50% 25%",
        },
      ],
    },
    couple: {
      groomShort: "Arya",
      groomFull: "I Gusti Ngurah Arya Mahendra",
      groomParents: "Putra pertama dari Bapak I Gusti Made & Ibu Ni Wayan",
      groomOrigin: "Banjar Ubud Kaja, Gianyar",
      groomInstagram: "https://instagram.com",
      brideShort: "Candra",
      brideFull: "Ni Luh Putu Candra Dewi",
      brideParents: "Putri kedua dari Bapak I Made & Ibu Ni Ketut",
      brideOrigin: "Banjar Tegallalang, Gianyar",
      brideInstagram: "https://instagram.com",
      monogram: "A & C",
      hashtag: "AryaCandraPawiwahan",
    },
    event: {
      dateLabel: "Minggu, 20 Desember 2026",
      locationShort: "Gianyar, Bali",
      targetDateIso: "2026-12-20T09:00:00+08:00",
      greeting: "Om Swastyastu",
      verse:
        "Sam gacchadhvam sam vadadhvam sam vo manamsi janatam — semoga kita berjalan bersama, berbicara bersama, dan menyatukan pikiran dalam kebaikan.",
      verseSource: "Rgveda X.85.42",
      pawiwahan: {
        id: "pawiwahan",
        title: "Upacara Pawiwahan",
        dayDate: "Minggu, 20 Desember 2026",
        time: "09.00 – 11.00 WITA",
        venue: "Puri Saren Agung",
        address: "Jl. Raya Ubud, Ubud, Kabupaten Gianyar, Bali",
        mapsUrl: "https://maps.google.com/?q=Puri+Saren+Agung+Ubud",
        calendarStartIso: "20261220T090000",
        calendarEndIso: "20261220T110000",
      },
      resepsi: {
        id: "resepsi",
        title: "Resepsi",
        dayDate: "Minggu, 20 Desember 2026",
        time: "18.00 – 21.00 WITA",
        venue: "Bale Bengong Ubud",
        address: "Jl. Raya Tegallalang, Tegallalang, Kabupaten Gianyar, Bali",
        mapsUrl: "https://maps.google.com/?q=Tegallalang+Gianyar+Bali",
        calendarStartIso: "20261220T180000",
        calendarEndIso: "20261220T210000",
      },
    },
    story: [
      {
        year: "2021",
        title: "Pertemuan Pertama",
        description:
          "Sebuah perjumpaan sederhana di Ubud menjadi awal cerita yang tumbuh perlahan, ditemani percakapan hangat dan senja Bali.",
        photo: BALINESE_ASSETS.pengantinLandscape,
        objectPosition: "50% 30%",
      },
      {
        year: "2023",
        title: "Menjalin Kasih",
        description:
          "Kami belajar menyelaraskan langkah, menjaga kasih, dan merawat harapan melalui hari-hari yang penuh makna.",
        photo: BALINESE_ASSETS.pengantinPortrait,
        objectPosition: "50% 24%",
      },
      {
        year: "2025",
        title: "Memadik / Lamaran",
        description:
          "Dengan restu keluarga, niat baik disampaikan melalui prosesi memadik yang hangat, khidmat, dan penuh penghormatan.",
        photo: BALINESE_ASSETS.pengantinLandscape,
        objectPosition: "42% 35%",
      },
      {
        year: "2026",
        title: "Menuju Pawiwahan",
        description:
          "Kini kami bersiap mengikat janji suci dan memulai perjalanan baru dalam tuntunan dharma serta doa restu keluarga.",
        photo: BALINESE_ASSETS.backBalinese,
        objectPosition: "50% 78%",
      },
    ],
    dressCode: {
      description:
        "Kebaya Bali, Busana Adat Madya, Kain Endek, atau busana formal bernuansa hangat dan klasik.",
      swatches: [
        {
          name: "Deep Maroon",
          hex: "#5C1F24",
          textColor: "#FAF5EC",
          tip: "Cocok untuk kebaya brokat, safari adat, atau sentuhan selendang utama.",
        },
        {
          name: "Terracotta",
          hex: "#9C4A33",
          textColor: "#FAF5EC",
          tip: "Nuansa bata Bali hangat yang selaras dengan suasana pelataran pura.",
        },
        {
          name: "Antique Gold",
          hex: "#C2954E",
          textColor: "#2B2420",
          tip: "Ideal untuk kain songket, aksen endek, bros, atau udeng berdetail emas.",
        },
        {
          name: "Sandstone Cream",
          hex: "#F2E5D0",
          textColor: "#3B1D1E",
          tip: "Pilihan lembut dan cerah untuk kebaya modern, kamen, atau kemeja tenun.",
        },
      ],
    },
    gift: {
      accounts: [
        {
          bank: "Bank Central Asia (BCA)",
          accountNumber: "1234 5678 90",
          accountHolder: "I Gusti Ngurah Arya Mahendra",
        },
        {
          bank: "Bank Mandiri",
          accountNumber: "1450 0198 7654 2",
          accountHolder: "Ni Luh Putu Candra Dewi",
        },
      ],
      shippingRecipient: "Arya & Candra",
      shippingAddress: "Banjar Ubud Kaja, Ubud, Kabupaten Gianyar, Bali 80571",
      confirmWaNumber: "6281234567890",
    },
    initialGuestbook: [
      {
        id: "seed-1",
        name: "I Made Bagus Pratama",
        attendance: "Hadir",
        guests: 2,
        message:
          "Rahajeng nyanggra pawiwahan Arya & Candra! Dumogi langgeng riwekasan, setata nemu bagia lan rahayu.",
      },
      {
        id: "seed-2",
        name: "Ni Komang Ayu Lestari",
        attendance: "Hadir",
        guests: 2,
        message:
          "Selamat menempuh hidup baru untuk kalian berdua. Semoga selalu dilimpahi keharmonisan dan kebahagiaan!",
      },
      {
        id: "seed-3",
        name: "Keluarga Besar Tjokorda Rai",
        attendance: "Hadir",
        guests: 4,
        message:
          "Om Swastyastu. Doa terbaik menyertai langkah baru Arya & Candra. Sampai jumpa di Puri Saren Agung!",
      },
    ],
    closing: {
      paragraphs: [
        "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir serta memberikan doa restu bagi perjalanan baru kami.",
        "Atas kehadiran dan doa tulus yang diberikan, kami mengucapkan terima kasih yang sebesar-besarnya.",
      ],
      signOff: "Dengan penuh cinta,",
    },
    music: {
      title: "Rindik & Gamelan Bali",
      audioUrl: "",
    },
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
        address: "Jl. Taman Sari No. 12, Patehan, Kraton, Kota Yogyakarta",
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