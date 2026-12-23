import type {
  AdminLogItem,
  FaqItem,
  Product,
  ReviewItem,
  SiteSettings,
} from "../types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  brand_name: "Elve",
  logo_url: null,
  footer_logo_url: null,
  favicon_url: null,
  accent_color: "#A27A41",
  tagline:
    "Undangan pernikahan digital yang tenang, berkelas, dan sepenuhnya milik Anda.",
  hero_type: "video",
  hero_media_url: "/videos/hero-amerta.mp4",
  hero_poster_url: "/images/hero-amerta.jpg",
  hero_headline: "Satu hari seumur hidup. Undangannya pantas sama istimewa.",
  hero_subheadline:
    "Koleksi undangan pernikahan digital bernuansa editorial & adat Nusantara. Siap dibagikan dalam 10 menit, aktif 4 bulan, mulai Rp69k.",
  hero_scroll_label: "Scroll untuk lihat",
  whatsapp_number: "6281234567890",
  cta_navbar_text: "Pesan via WhatsApp",
  cta_footer_text: "Buat Undangan",
  cta_modal_text: "Pesan",
  wa_template_general:
    "Halo Elve, aku tertarik membuat undangan pernikahan.",
  wa_template_product:
    "Halo Elve, aku mau pesan desain *[nama desain]* (Rp *[harga]*).",
  keunggulan_items: [
    {
      key: "harga",
      label: "Harga Bersahabat",
      value: "Mulai dari Rp69k",
      description:
        "Tanpa biaya tersembunyi. Pilih desain siap pakai dengan tampilan sekelas studio butik.",
    },
    {
      key: "kecepatan",
      label: "Proses Kilat",
      value: "Jadi dalam 10 menit",
      description:
        "Kirim detail acara lewat WhatsApp atau atur mandiri, undangan langsung siap disebar.",
    },
    {
      key: "masa-aktif",
      label: "Durasi Panjang",
      value: "4 bulan aktif",
      description:
        "Undangan tetap online jauh sebelum hari-H hingga momen kenangan pasca resepsi.",
    },
    {
      key: "kebebasan",
      label: "Kontrol Penuh",
      value: "Edit sepuasnya – you own your platform",
      description:
        "Ubah jadwal, lokasi peta, galeri foto, hingga daftar tamu kapan saja tanpa batas revisi.",
    },
  ],
  footer_cta_title: "Siap membuat hari bahagiamu tak terlupakan?",
  instagram_url: "https://instagram.com/amerta.invitation",
  email: "halo@amerta.id",
  service_hours: "Setiap hari, 09.00 – 21.00 WIB",
  copyright_text: "© 2026 Elve. Seluruh hak cipta dilindungi.",
  updated_at: "2026-12-01T09:00:00.000Z",
  updated_by: "system",
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    "id": "prod-svara-editorial",
    "nama": "Svara Editorial",
    "slug": "svara-editorial",
    "gaya": [
      "luxury"
    ],
    "harga": 189000,
    "harga_promo": 159000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Edisi Perdana",
    "featured_promo": true,
    "jumlah_terjual": 0,
    "override_best_seller": true,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761888/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_5.jpg",
        "alt": "Preview desain undangan digital Svara Editorial Split-Screen"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761887/Gemini_Generated_Image_r5cu5gr5cu5gr5cu.jpg",
        "alt": "Tampilan editorial cover undangan Svara Editorial"
      },
      {
        "type": "video",
        "url": "/videos/hero-amerta.mp4",
        "alt": "Video highlight undangan Svara Editorial"
      }
    ],
    "deskripsi": "Desain undangan digital mobile-first dengan tata letak split-screen editorial asimetris. Dilengkapi fullscreen cover dissolve, 13 section terstruktur (profil, zig-zag love story, countdown, dress code slider, galeri editorial, RSVP & wishes, hingga wedding gift).",
    "fitur": [
      "Asymmetric Split-Screen Desktop & Full Mobile",
      "Fullscreen Cover Dissolve + Monogram",
      "Zig-Zag Love Story & Dress Code Slider",
      "Countdown Real-Time & Live Streaming",
      "Galeri Editorial + Video Highlight 16:9",
      "RSVP, Ucapan Tamu & Amplop Digital"
    ],
    "link_demo": "/demo/svara-editorial",
    "status": "published",
    "urutan": 1,
    "created_at": "2026-12-08T08:00:00.000Z",
    "updated_at": "2026-12-08T08:00:00.000Z"
  },
  {
    "id": "prod-kraton-storybook",
    "nama": "Kraton Storybook",
    "slug": "kraton-storybook",
    "gaya": [
      "jawa"
    ],
    "harga": 229000,
    "harga_promo": 199000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Tema Jawa Baru",
    "featured_promo": true,
    "jumlah_terjual": 0,
    "override_best_seller": true,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881032/couple-main.jpg",
        "alt": "Preview desain undangan digital Kraton Storybook Royal Javanese Watercolor"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881032/bg-pendopo.jpg",
        "alt": "Ilustrasi cat air Pendopo Joglo Kraton Storybook"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796881037/bg-tamansari.jpg",
        "alt": "Ilustrasi cat air Taman Sari Kraton Storybook"
      }
    ],
    "deskripsi": "Undangan digital interaktif bergaya Royal Javanese Storybook Watercolor (Adat Jawa Keraton) dengan desktop split-screen sinematik, animasi gerbang gebyok pembuka & penutup, ilustrasi cat air Pendopo Joglo & Taman Sari, serta partikel ambient melati dan kupu-kupu.",
    "fitur": [
      "Desktop Split-Screen Ken Burns + Mobile Storybook Viewport",
      "Opening & Closing Gerbang Gebyok Animation",
      "Watercolor Parallax Pendopo Joglo & Taman Sari",
      "Ambient Burung, Kupu-kupu & Foreground Melati",
      "Interactive Timeline Our Story, Countdown & Galeri Lightbox",
      "RSVP Buku Tamu, Amplop Digital & Gending Jawa Audio"
    ],
    "link_demo": "/demo/kraton-storybook",
    "status": "published",
    "urutan": 2,
    "created_at": "2026-12-10T12:50:00.000Z",
    "updated_at": "2026-12-10T12:50:00.000Z"
  },
  {
    "id": "prod-royal-balinese-heritage",
    "nama": "Royal Balinese Heritage",
    "slug": "balinese-heritage",
    "gaya": [
      "bali"
    ],
    "harga": 229000,
    "harga_promo": 199000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Tema Bali Eksklusif",
    "featured_promo": true,
    "jumlah_terjual": 0,
    "override_best_seller": true,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972946/pengantin_potrait_bali.jpg",
        "alt": "Preview desain undangan digital Royal Balinese Heritage"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972939/pengantin_ladncape_bali.jpg",
        "alt": "Tampilan lanskap pengantin adat Bali Royal Balinese Heritage"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796972935/back_balinese.jpg",
        "alt": "Latar cat air ornamen Bali Royal Balinese Heritage"
      }
    ],
    "deskripsi": "Undangan digital eksklusif bergaya Royal Balinese Heritage (Adat Bali) dengan ornamen ukiran Patra, Gapura Candi Bentar, Penjor, animasi pembuka sakral, serta iringan instrumen Rindik Bali.",
    "fitur": [
      "Opening Gapura Candi Bentar & Ornamen Ukiran Patra",
      "Desktop Split-Screen & Mobile Viewport",
      "Ilustrasi Pura Meru, Payung Tedung & Canang Sari",
      "Countdown Pawiwahan, Our Story & Galeri Interaktif",
      "RSVP Buku Tamu & Amplop Digital",
      "Audio Latar Rindik Bali"
    ],
    "link_demo": "/demo/balinese-heritage",
    "status": "published",
    "urutan": 3,
    "created_at": "2026-12-10T12:50:00.000Z",
    "updated_at": "2026-12-22T02:00:00.000Z"
  },
  {
    "id": "prod-villa-oliva",
    "nama": "Villa Oliva",
    "slug": "villa-oliva",
    "gaya": [
      "luxury",
      "clean"
    ],
    "harga": 229000,
    "harga_promo": 199000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Koleksi Premium Baru",
    "featured_promo": true,
    "jumlah_terjual": 0,
    "override_best_seller": false,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/03-mv-conservatory-arch.webp",
        "alt": "Sketsa gerbang conservatory Villa Oliva"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046527/09-mv-bg-forest-paper.webp",
        "alt": "Tekstur kertas katun gelap Villa Oliva"
      }
    ],
    "deskripsi": "Undangan pernikahan digital bergaya European Classical Editorial & Conservatory Atelier. Menghadirkan ritme terang-gelap kontras tinggi, ilustrasi copperplate etching, esai kisah cinta empat bab, panduan busana palet warna interaktif, serta galeri editorial bernomor.",
    "fitur": [
      "Split-Screen Editorial Desktop & Mobile Viewport",
      "Preloader Puitis & Transisi Cover Tanpa Layout Shift",
      "Ilustrasi Copperplate Etching & Bingkai Palladian",
      "Esai Kisah Cinta 4 Bab & Countdown Sinematik",
      "Dress Code Palet Warna Interaktif",
      "RSVP Underline-Only, Galeri Lightbox & Amplop Digital"
    ],
    "link_demo": "/demo/villa-oliva",
    "status": "published",
    "urutan": 4,
    "created_at": "2026-12-24T00:00:00.000Z",
    "updated_at": "2026-12-24T00:00:00.000Z"
  },
  {
    "id": "prod-casa-bellini",
    "nama": "Casa Bellini",
    "slug": "casa-bellini",
    "gaya": [
      "clean"
    ],
    "harga": 99000,
    "harga_promo": 69000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Classic Teks Eropa",
    "featured_promo": false,
    "jumlah_terjual": 0,
    "override_best_seller": false,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046525/03-mv-conservatory-arch.webp",
        "alt": "Preview undangan teks Casa Bellini — European Print Zine"
      }
    ],
    "deskripsi": "Undangan pernikahan digital teks saja bergaya Milanese Print Zine & Letterpress Atelier. Tipografi presisi tanpa foto, palet espresso–terracotta hangat, pembuka stempel edisi kinetik, kisah cinta empat bab, dan panduan busana palet warna interaktif.",
    "fitur": [
      "Teks Saja Tanpa Foto (Ringan & Cepat)",
      "Opening Stempel Letterpress Kinetik (Issue 01–04)",
      "Split-Screen Editorial Desktop & Mobile Viewport",
      "Ornamen Garis SVG Eropa Minimalis",
      "Kisah Cinta 4 Bab & Countdown Sinematik",
      "Dress Code Bullet Warna Interaktif & RSVP Underline"
    ],
    "link_demo": "/demo/casa-bellini",
    "status": "published",
    "urutan": 5,
    "created_at": "2026-12-24T00:00:00.000Z",
    "updated_at": "2026-12-24T00:00:00.000Z"
  },
  {
    "id": "prod-chateau-solis",
    "nama": "Chateau Solis",
    "slug": "chateau-solis",
    "gaya": [
      "clean",
      "luxury"
    ],
    "harga": 149000,
    "harga_promo": 119000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Classic Photo Riviera",
    "featured_promo": false,
    "jumlah_terjual": 0,
    "override_best_seller": false,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798046527/09-mv-bg-forest-paper.webp",
        "alt": "Preview undangan foto Chateau Solis — French Riviera 35mm Editorial"
      }
    ],
    "deskripsi": "Undangan pernikahan digital Classic Photo (hingga 9 foto) bergaya French Riviera 35mm Film Editorial. Kontras navy pesisir dan alabaster hangat, preloader roll film 35mm, galeri editorial bernomor dengan Lightbox, dan dress code bullet warna.",
    "fitur": [
      "Classic Photo (Maksimal 9 Foto Galeri)",
      "Opening Film-Strip 35mm Interaktif (EXP 01–06)",
      "Split-Screen Editorial Desktop & Mobile Viewport",
      "Galeri Bernomor 35mm + Lightbox Swipe",
      "Dress Code Bullet Warna Interaktif & Countdown",
      "RSVP Underline-Only & Amplop Digital"
    ],
    "link_demo": "/demo/chateau-solis",
    "status": "published",
    "urutan": 6,
    "created_at": "2026-12-24T00:00:00.000Z",
    "updated_at": "2026-12-24T00:00:00.000Z"
  },
  {
    "id": "prod-nila-pendopo",
    "nama": "Nila Pendopo",
    "slug": "nila-pendopo",
    "gaya": [
      "jawa",
      "luxury"
    ],
    "harga": 229000,
    "harga_promo": 199000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Keraton Kekinian",
    "featured_promo": true,
    "jumlah_terjual": 0,
    "override_best_seller": false,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048875/04-kn-joglo-pendopo-sketch.webp",
        "alt": "Sketsa Joglo Pendopo undangan Nila Pendopo"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798048832/03-kn-gebyok-arch-frame.webp",
        "alt": "Bingkai Gebyok undangan Nila Pendopo"
      }
    ],
    "deskripsi": "Undangan pernikahan digital Javanese Heritage Editorial dengan sentuhan kekinian. Pembuka tirai teatrikal tersibak kiri-kanan, panggung hero 4 lapis (pegunungan berkabut, joglo pendopo, payung susun, bingkai gebyok), palet nila indigo & emas prada, serta alur editorial yang tenang.",
    "fitur": [
      "Pembuka Tirai Teatrikal Tersibak Kiri-Kanan",
      "Hero 4 Lapis: Pegunungan, Joglo Pendopo, Payung Susun & Gebyok",
      "Split-Screen Editorial Desktop & Mobile Viewport",
      "Esai Kisah Cinta 4 Bab & Countdown Sinematik",
      "Dress Code Palet Warna Interaktif (Nila, Prada, Sogan)",
      "RSVP Underline-Only, Galeri Lightbox & Amplop Digital",
      "Audio Latar Gamelan Slendro (Fallback Otomatis)"
    ],
    "link_demo": "/demo/nila-pendopo",
    "status": "published",
    "urutan": 7,
    "created_at": "2026-12-24T00:00:00.000Z",
    "updated_at": "2026-12-24T00:00:00.000Z"
  }
];

export const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    nama_pasangan: "Nadia & Raka",
    kota: "Jakarta Selatan",
    tanggal_acara: "14 November 2026",
    rating: 5,
    teks: "Kami butuh undangan cepat untuk akad intim sekaligus resepsi, dan tim Elve benar-benar menyelesaikannya dalam hitungan menit. Tamu banyak memuji desain Clara Ivory yang bersih dan gampang dibaca orang tua.",
    foto_url:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761888/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_5.jpg",
    urutan: 1,
    is_published: true,
    created_at: "2026-11-16T09:00:00.000Z",
  },
  {
    id: "rev-2",
    nama_pasangan: "Sekar & Bagas",
    kota: "Yogyakarta",
    tanggal_acara: "22 Oktober 2026",
    rating: 5,
    teks: "Ornamen Jawa pada tema Kraton Asmara terasa sakral tanpa terlihat kuno. Fitur edit mandirinya sangat membantu waktu ada perubahan jam panggih dua hari sebelum acara.",
    foto_url:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761887/Gemini_Generated_Image_r5cu5gr5cu5gr5cu.jpg",
    urutan: 2,
    is_published: true,
    created_at: "2026-10-25T09:00:00.000Z",
  },
  {
    id: "rev-3",
    nama_pasangan: "Luh Putu & Mahendra",
    kota: "Ubud, Bali",
    tanggal_acara: "8 September 2026",
    rating: 5,
    teks: "Desain Puri Dewata pas sekali untuk upacara Pawiwahan kami. Link WhatsApp RSVP terkelola rapi, dan undangannya tetap aktif berbulan-bulan sebagai kenangan bersama keluarga.",
    foto_url:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761890/Gemini_Generated_Image_bhrm1bbhrm1bbhrm.jpg",
    urutan: 3,
    is_published: true,
    created_at: "2026-09-12T09:00:00.000Z",
  },
  {
    id: "rev-4",
    nama_pasangan: "Clarissa & Dimas",
    kota: "Bandung",
    tanggal_acara: "3 Oktober 2026",
    rating: 5,
    teks: "Harga mulai Rp69k tapi kualitas animasi dan detail tipografinya serasa pesan di agensi desain khusus. Sangat responsif waktu dibuka dari HP keluarga besar.",
    foto_url:
      "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761889/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_2.jpg",
    urutan: 4,
    is_published: true,
    created_at: "2026-10-06T09:00:00.000Z",
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: "faq-1",
    urutan: 1,
    pertanyaan: "Bagaimana cara memesan undangan pernikahan di Elve?",
    jawaban:
      "Pilih desain yang kamu suka di katalog, klik See Detail untuk melihat fitur dan demo langsung, lalu tekan tombol Pesan. Kamu akan langsung terhubung ke WhatsApp tim Elve dengan format pesanan otomatis agar bisa kami proses secepatnya.",
    is_published: true,
    created_at: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "faq-2",
    urutan: 2,
    pertanyaan: "Apakah benar undangan bisa jadi dalam 10 menit?",
    jawaban:
      "Ya. Setelah kamu memilih tema dan mengirimkan data dasar (nama mempelai, orang tua, jadwal, lokasi, dan foto), undangan langsung kami aktifkan dalam ±10 menit. Untuk desain Custom, estimasi pengerjaan menyesuaikan tingkat kustomisasi yang disepakati.",
    is_published: true,
    created_at: "2026-10-01T08:05:00.000Z",
  },
  {
    id: "faq-3",
    urutan: 3,
    pertanyaan: "Apa yang dimaksud dengan masa aktif 4 bulan?",
    jawaban:
      "Sejak tanggal aktivasi, tautan undanganmu akan terus aktif dan bisa diakses tamu selama 4 bulan penuh—cukup untuk persiapan jauh hari hingga masa ucapan selamat setelah acara. Jika ingin diperpanjang lebih lama sebagai arsip kenangan, perpanjangan tersedia kapan saja.",
    is_published: true,
    created_at: "2026-10-01T08:10:00.000Z",
  },
  {
    id: "faq-4",
    urutan: 4,
    pertanyaan: "Apakah saya bisa mengedit sendiri isi undangan setelah jadi?",
    jawaban:
      "Tentu! Sesuai prinsip kami (you own your platform), kamu bebas memperbarui foto galeri, mengubah jam atau lokasi Maps, menambahkan daftar tamu personal, hingga menyesuaikan musik latar sepuasnya tanpa biaya revisi tambahan.",
    is_published: true,
    created_at: "2026-10-01T08:15:00.000Z",
  },
  {
    id: "faq-5",
    urutan: 5,
    pertanyaan: "Fitur apa saja yang sudah termasuk di setiap undangan?",
    jawaban:
      "Seluruh paket sudah dilengkapi sampul personalisasi nama tamu, countdown menuju hari-H, integrasi Google Maps, RSVP konfirmasi kehadiran, buku ucapan doa, musik latar autoplay, galeri foto, serta fitur amplop digital/hadiah cashless.",
    is_published: true,
    created_at: "2026-10-01T08:20:00.000Z",
  },
  {
    id: "faq-6",
    urutan: 6,
    pertanyaan: "Apakah bisa memesan desain adat khusus atau request custom?",
    jawaban:
      "Sangat bisa. Selain katalog siap pakai bergaya Luxury, Clean, Adat Jawa, dan Adat Bali, kami menyediakan layanan desain Custom (seperti Atelier Monogram) untuk menggabungkan dua adat, permintaan warna khusus, atau ilustrasi ornamen personal.",
    is_published: true,
    created_at: "2026-10-01T08:25:00.000Z",
  },
  {
    id: "faq-7",
    urutan: 7,
    pertanyaan: "Metode pembayaran apa saja yang diterima?",
    jawaban:
      "Pembayaran dapat dilakukan melalui transfer bank (BCA, Mandiri, BNI, BRI) maupun QRIS dan dompet digital (GoPay, OVO, DANA, ShopeePay) yang akan diinformasikan langsung oleh admin saat konfirmasi pesanan di WhatsApp.",
    is_published: true,
    created_at: "2026-10-01T08:30:00.000Z",
  },
  {
    id: "faq-8",
    urutan: 8,
    pertanyaan: "Bisakah memperpanjang masa aktif setelah 4 bulan berakhir?",
    jawaban:
      "Bisa. Sebelum masa aktif berakhir, kamu dapat menghubungi kami lewat WhatsApp untuk memperpanjang durasi aktif per tahun atau menjadikan undangan sebagai arsip digital permanen dengan biaya perpanjangan yang sangat terjangkau.",
    is_published: true,
    created_at: "2026-10-01T08:35:00.000Z",
  },
];

export const DEFAULT_LOGS: AdminLogItem[] = [
  {
    id: "log-1",
    actor_email: "system@amerta.id",
    action: "SEED",
    entity_type: "system",
    entity_label: "Inisialisasi katalog awal Elve (3 desain, 4 review, 8 FAQ)",
    created_at: "2026-12-01T09:00:00.000Z",
  },
];
