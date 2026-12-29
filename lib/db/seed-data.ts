import { HERO_MEDIA } from "../brand";
import type {
  AdminLogItem,
  FaqItem,
  Product,
  ReviewItem,
  SiteSettings,
} from "../types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  tagline:
    "Undangan pernikahan digital yang tenang, berkelas, dan sepenuhnya milik Anda.",
  hero_type: "video",
  hero_media_url: HERO_MEDIA.homeVideoUrl,
  hero_poster_url: HERO_MEDIA.coverImageUrl,
  hero_headline: "Satu hari seumur hidup. Undangannya pantas sama istimewa.",
  hero_subheadline:
    "Koleksi undangan pernikahan digital bernuansa editorial & adat Nusantara. Siap dibagikan dalam 10 menit, aktif mulai 4 bulan, mulai Rp69rb.",
  hero_scroll_label: "Scroll untuk lihat",
  whatsapp_number: "6285190044083",
  cta_navbar_text: "Pesan via WhatsApp",
  cta_footer_text: "Buat Undangan",
  cta_modal_text: "Pesan",
  wa_template_general:
    "Halo Tim Elve, saya ingin berkonsultasi mengenai pembuatan undangan pernikahan digital. Mohon informasi pilihan paket dan katalognya. Terima kasih.",
  wa_template_product:
    "Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *[nama desain]* (*Rp[harga]*). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.",
  keunggulan_items: [
    {
      key: "harga",
      label: "Harga Bersahabat",
      value: "Mulai dari Rp69rb",
      description:
        "Tanpa biaya tersembunyi. Pilih desain siap pakai dengan tampilan sekelas studio butik.",
    },
    {
      key: "kecepatan",
      label: "Proses Kilat",
      value: "Jadi dalam 10 menit",
      description:
        "Isi detail acara lewat link portal klien, undangan langsung aktif dan siap disebar.",
    },
    {
      key: "masa-aktif",
      label: "Durasi Panjang",
      value: "Aktif 4–12 bulan",
      description:
        "Undangan tetap online jauh sebelum hari-H hingga momen kenangan pasca resepsi.",
    },
    {
      key: "kebebasan",
      label: "Portal Mandiri",
      value: "Kelola mandiri lewat portal klien",
      description:
        "Atur detail acara, unggah galeri foto, pantau RSVP tamu, dan sebar WhatsApp dari satu tautan khusus.",
    },
  ],
  footer_cta_title: "Siap membuat hari bahagiamu tak terlupakan?",
  instagram_url: "https://instagram.com/halo.elve",
  email: "halo.elve@gmail.com",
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
        "url": HERO_MEDIA.homeVideoUrl,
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
    "id": "prod-haru-minka",
    "nama": "Haru Minka",
    "slug": "haru-minka",
    "gaya": [
      "clean",
      "luxury"
    ],
    "harga": 159000,
    "harga_promo": 129000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Classic Photo Japan",
    "featured_promo": false,
    "jumlah_terjual": 0,
    "override_best_seller": false,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450383/03-main-landmark.webp",
        "alt": "Preview undangan Haru Minka — Japanese Countryside & Mount Fuji"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450380/02-far-bg.webp",
        "alt": "Ilustrasi cat air Gunung Fuji — Haru Minka"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798450379/01-sky-backdrop.webp",
        "alt": "Latar langit washi cat air — Haru Minka"
      }
    ],
    "deskripsi": "Undangan pernikahan digital bertema Japanese Countryside & Mount Fuji bergaya Intimate Painterly Watercolor di atas kertas washi. Dilengkapi koreografi Noren & Mist Curtain Split 4.5 detik, ritme blok solid Aiiro–Kinari, paket 9 foto editorial, kisah cinta 3 bab, dan buku tamu tanpa card.",
    "fitur": [
      "Koreografi Noren & Mist Curtain Split GSAP (4.5 Detik)",
      "Tema Japanese Countryside & Mount Fuji Sumi-e Watercolor",
      "Paket Classic Photo 9 Foto (Couple Oval, Story & Editorial Grid)",
      "Palet Solid Aiiro Indigo, Kinari Washi & Shu-iro Sakura",
      "Countdown Unboxed, Google Calendar & Dress Code 4 Swatch",
      "RSVP Editorial Underline & Wedding Gift 1-Klik Salin"
    ],
    "link_demo": "/demo/haru-minka",
    "status": "published",
    "urutan": 5,
    "created_at": "2026-12-24T00:00:00.000Z",
    "updated_at": "2026-12-28T00:00:00.000Z"
  },
  {
    "id": "prod-chateau-solis",
    "nama": "Taman Botanical",
    "slug": "taman-botanical",
    "gaya": [
      "clean",
      "luxury"
    ],
    "harga": 159000,
    "harga_promo": 129000,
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
    "link_demo": "/demo/taman-botanical",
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
    teks: "Kami butuh undangan cepat untuk akad intim sekaligus resepsi, dan tim Elve benar-benar menyelesaikannya dalam hitungan menit. Tamu banyak memuji desain Casa Bellini yang bersih dan nyaman dibaca orang tua.",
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
    teks: "Ornamen Jawa pada tema Kraton Storybook terasa sakral tanpa terlihat kuno. Portal pengisian mandirinya sangat membantu waktu ada penyesuaian jam panggih menjelang acara.",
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
    teks: "Desain Royal Balinese Heritage pas sekali untuk upacara Pawiwahan kami. Daftar tamu WhatsApp & rekap RSVP terkelola rapi, dan undangannya tetap aktif berbulan-bulan sebagai kenangan keluarga.",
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
    teks: "Harga mulai Rp69rb tapi kualitas animasi dan detail tipografi Svara Editorial serasa pesan di agensi desain khusus. Sangat responsif waktu dibuka dari HP keluarga besar.",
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
      "Pilih desain yang kamu suka di katalog, klik See Detail untuk melihat rincian fitur dan mencoba demo langsung, lalu tekan tombol Pesan. Kamu akan terhubung ke WhatsApp tim Elve dengan format pesanan otomatis agar link Portal Klien bisa langsung kami siapkan.",
    is_published: true,
    created_at: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "faq-2",
    urutan: 2,
    pertanyaan: "Apakah benar undangan bisa jadi dalam 10 menit?",
    jawaban:
      "Ya. Setelah link Portal Klien dibuatkan dan kamu mengisi data dasar (nama mempelai, orang tua, jadwal, lokasi, dan foto), undangan siap diaktifkan dalam ±10 menit. Untuk paket Elve Custom, estimasi pengerjaan menyesuaikan tingkat kustomisasi desain yang disepakati.",
    is_published: true,
    created_at: "2026-10-01T08:05:00.000Z",
  },
  {
    id: "faq-3",
    urutan: 3,
    pertanyaan: "Berapa lama masa aktif tautan undangan saya?",
    jawaban:
      "Masa aktif dihitung sejak tanggal URL undangan diaktifkan: 4 bulan untuk Elve Classic, 6 bulan untuk Elve Premium, dan 1 tahun penuh untuk Elve Custom—cukup dari masa sebar undangan hingga arsip ucapan setelah acara. Tersedia juga add-on perpanjangan atau Lifetime kapan saja.",
    is_published: true,
    created_at: "2026-10-01T08:10:00.000Z",
  },
  {
    id: "faq-4",
    urutan: 4,
    pertanyaan: "Apakah saya bisa mengisi dan merevisi isi undangan sendiri?",
    jawaban:
      "Bisa! Kamu akan mendapat link Portal Klien khusus untuk mengisi data sambil melihat live preview. Setelah dikirim pertama kali, tersedia kuota perbaikan data mandiri (1x untuk Classic, 2x untuk Premium, dan 5x untuk Custom). Adapun pengelolaan daftar tamu, sebar WhatsApp, dan pantauan RSVP/ucapan doa bebas kamu akses kapan saja tanpa batas.",
    is_published: true,
    created_at: "2026-10-01T08:15:00.000Z",
  },
  {
    id: "faq-5",
    urutan: 5,
    pertanyaan: "Fitur apa saja yang sudah termasuk di setiap paket?",
    jawaban:
      "Seluruh paket sudah termasuk sampul personalisasi nama tamu, jadwal acara + Google Maps, countdown real-time, kisah cinta, form RSVP & buku ucapan doa real-time, musik latar, serta dashboard daftar tamu & sebar WA. Galeri foto & video highlight tersedia mulai Classic Dengan Foto, sedangkan live streaming, dress code, dan amplop digital termasuk di paket Elve Premium & Custom.",
    is_published: true,
    created_at: "2026-10-01T08:20:00.000Z",
  },
  {
    id: "faq-6",
    urutan: 6,
    pertanyaan: "Apakah bisa memesan desain adat khusus atau request custom?",
    jawaban:
      "Sangat bisa. Selain katalog siap pakai bergaya Luxury, Clean, Adat Jawa, dan Adat Bali, kami menyediakan paket Elve Custom untuk menggabungkan dua adat, permintaan palet warna khusus, tata letak eksklusif, atau ilustrasi monogram personal.",
    is_published: true,
    created_at: "2026-10-01T08:25:00.000Z",
  },
  {
    id: "faq-7",
    urutan: 7,
    pertanyaan: "Metode pembayaran apa saja yang diterima?",
    jawaban:
      "Pembayaran dapat dilakukan melalui transfer bank (BCA, Mandiri, BNI, BRI) maupun QRIS dan dompet digital (GoPay, OVO, DANA, ShopeePay) yang diinformasikan resmi oleh admin Elve saat konfirmasi pesanan di WhatsApp.",
    is_published: true,
    created_at: "2026-10-01T08:30:00.000Z",
  },
  {
    id: "faq-8",
    urutan: 8,
    pertanyaan: "Bisakah memperpanjang masa aktif setelah durasi paket berakhir?",
    jawaban:
      "Bisa. Sebelum masa aktif berakhir, kamu dapat menghubungi admin lewat WhatsApp untuk memperpanjang durasi aktif atau mengambil add-on Lifetime agar undangan tetap tersimpan sebagai arsip kenangan digital.",
    is_published: true,
    created_at: "2026-10-01T08:35:00.000Z",
  },
];

export const DEFAULT_LOGS: AdminLogItem[] = [
  {
    id: "log-1",
    actor_email: "system@byelve.com",
    action: "SEED",
    entity_type: "system",
    entity_label: "Inisialisasi katalog awal Elve (7 desain, 4 review, 8 FAQ)",
    created_at: "2026-12-01T09:00:00.000Z",
  },
];
