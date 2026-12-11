import type {
  AdminLogItem,
  FaqItem,
  Product,
  ReviewItem,
  SiteSettings,
} from "../types";

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: "default",
  brand_name: "",
  logo_url: "/images/amerta-dark.webp",
  footer_logo_url: "/images/amerta-white.png",
  favicon_url: "/images/amerta-dark.webp",
  accent_color: "#3282B8",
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
    "Halo Amerta, aku tertarik membuat undangan pernikahan.",
  wa_template_product:
    "Halo Amerta, aku mau pesan desain *[nama desain]* (Rp *[harga]*).",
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
  copyright_text: "© 2026 Amerta. Seluruh hak cipta dilindungi.",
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
    "jumlah_terjual": 128,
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
    "id": "prod-kraton-arch",
    "nama": "Kraton Arch",
    "slug": "kraton-arch",
    "gaya": [
      "jawa"
    ],
    "harga": 179000,
    "harga_promo": 159000,
    "promo_aktif": true,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": "Favorit Adat",
    "featured_promo": true,
    "jumlah_terjual": 96,
    "override_best_seller": true,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761890/Gemini_Generated_Image_bhrm1bbhrm1bbhrm.jpg",
        "alt": "Preview desain undangan digital Kraton Arch Adat Jawa"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761889/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_2.jpg",
        "alt": "Tampilan Wedding Day Giant Arch Kraton Arch"
      },
      {
        "type": "video",
        "url": "/videos/hero-amerta.mp4",
        "alt": "Video highlight undangan Kraton Arch"
      }
    ],
    "deskripsi": "Undangan digital full-width single-page scroll dengan potongan diagonal hero, Giant Arch Wedding Day, galeri masonry 4 kolom, timeline GSAP Love Story, serta parallax dark banner untuk Quote dan RSVP.",
    "fitur": [
      "Full-Width Diagonal Cut Hero + Blurred Card",
      "Giant Arch Wedding Day & Live Streaming",
      "4-Column Masonry Gallery + Video 16:9",
      "Parallax Quote Banner & Split RSVP",
      "3-Column Gift Cards + Shipping Address",
      "Organic Wave Closing & Vendor Strip"
    ],
    "link_demo": "/demo/kraton-arch",
    "status": "published",
    "urutan": 2,
    "created_at": "2026-12-08T09:00:00.000Z",
    "updated_at": "2026-12-08T09:00:00.000Z"
  },
  {
    "id": "prod-atelier-overlap",
    "nama": "Atelier Overlap",
    "slug": "atelier-overlap",
    "gaya": [
      "custom"
    ],
    "harga": 350000,
    "harga_promo": 299000,
    "promo_aktif": false,
    "promo_mulai": null,
    "promo_selesai": null,
    "label_promo": null,
    "featured_promo": false,
    "jumlah_terjual": 64,
    "override_best_seller": true,
    "media": [
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761873/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_1.jpg",
        "alt": "Preview desain undangan digital Atelier Overlap Minimalist"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761871/Gemini_Generated_Image_bhrm1bbhrm1bbhrm_3.jpg",
        "alt": "Tampilan overlapping editorial Atelier Overlap"
      },
      {
        "type": "image",
        "url": "https://res.cloudinary.com/w5v9ktd6/image/upload/v1796761871/Gemini_Generated_Image_r5cu5gr5cu5gr5cu_1.jpg",
        "alt": "Detail editorial Atelier Overlap Custom"
      },
      {
        "type": "video",
        "url": "/videos/hero-amerta.mp4",
        "alt": "Video highlight undangan Atelier Overlap"
      }
    ],
    "deskripsi": "High-fashion minimalist editorial dengan sudut tajam arsitektural, garis hairline 1px animasi, single-corner arch hero, video & quote card overlapping lintas-section, serta frosted RSVP parallax.",
    "fitur": [
      "Asymmetric 3-Part Editorial Hero + Vertical Date",
      "5-Part Horizontal Bride & Groom Row",
      "Overlapping Video & Floating Quote Bridge",
      "3-Column Staggered Dark Gallery Band",
      "Asymmetric Frosted RSVP Parallax Module",
      "Closing Monogram & Flush Cutout Accent"
    ],
    "link_demo": "/demo/atelier-overlap",
    "status": "published",
    "urutan": 3,
    "created_at": "2026-12-08T10:00:00.000Z",
    "updated_at": "2026-12-08T10:00:00.000Z"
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
    "jumlah_terjual": 18,
    "override_best_seller": false,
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
    "urutan": 4,
    "created_at": "2026-12-10T12:50:00.000Z",
    "updated_at": "2026-12-10T12:50:00.000Z"
  }
];

export const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    nama_pasangan: "Nadia & Raka",
    kota: "Jakarta Selatan",
    tanggal_acara: "14 November 2026",
    rating: 5,
    teks: "Kami butuh undangan cepat untuk akad intim sekaligus resepsi, dan tim Amerta benar-benar menyelesaikannya dalam hitungan menit. Tamu banyak memuji desain Clara Ivory yang bersih dan gampang dibaca orang tua.",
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
    pertanyaan: "Bagaimana cara memesan undangan pernikahan di Amerta?",
    jawaban:
      "Pilih desain yang kamu suka di katalog, klik See Detail untuk melihat fitur dan demo langsung, lalu tekan tombol Pesan. Kamu akan langsung terhubung ke WhatsApp tim Amerta dengan format pesanan otomatis agar bisa kami proses secepatnya.",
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
    entity_label: "Inisialisasi katalog awal Amerta (7 desain, 4 review, 8 FAQ)",
    created_at: "2026-12-01T09:00:00.000Z",
  },
];
