# PRD Website Amerta – Jasa Wedding Invitation

*Versi 1.0 · Product Requirements Document*

## 1. Ringkasan

**Amerta** adalah brand jasa pembuatan undangan pernikahan digital (wedding invitation). Website ini berfungsi sebagai etalase brand sekaligus mesin konversi: pengunjung melihat katalog desain, menonton demo, lalu langsung memesan lewat WhatsApp.

**Tagline pesan utama:** mulai dari **Rp69k**, jadi dalam **10 menit**, aktif **4 bulan**, dan **edit sepuasnya** (*you own your platform*).

## 2. Tujuan & Metrik Keberhasilan

| Tujuan | Metrik |
| --- | --- |
| Menghasilkan pesanan via WhatsApp | Jumlah klik CTA WA, rasio klik per kunjungan |
| Membuat pengunjung menjelajah katalog | Scroll depth ≥ 60%, klik *See Detail* |
| Membangun kesan premium & terpercaya | Waktu di halaman, interaksi dengan slider review |
| Pengalaman mobile yang setara desktop | Skor Lighthouse mobile ≥ 80, tanpa layout rusak |

## 3. Target Pengguna

- Calon pengantin (usia 22–35) yang mencari undangan digital cepat, murah, dan estetik.
- Keluarga/wedding organizer yang butuh opsi tema adat (Jawa, Bali) dan custom.
- Mayoritas mengakses lewat **smartphone**, jadi mobile adalah prioritas utama.

## 4. Ruang Lingkup

**In scope:** Home (hero, keunggulan, katalog, FAQ, review, footer), halaman/section Product, detail produk (modal), navbar desktop & mobile, CTA WhatsApp.

**Out of scope (v1):** pembayaran online, login pelanggan, editor undangan di dalam website ini, blog.

## 5. Struktur Navigasi (Sitemap)

- **Home** – hero, keunggulan, katalog pilihan, FAQ, review, footer
- **Product** – katalog lengkap dengan filter
- **CTA WhatsApp** – tombol pesan (membuka `wa.me` dengan pesan template)

### 5.1 Navbar Desktop

- Kiri: logo/teks **Amerta**.
- Tengah/kanan: menu **Home**, **Product**.
- Kanan: tombol CTA **Pesan via WhatsApp** (menonjol, warna aksen).
- Perilaku: sticky di atas; background transparan di atas hero, berubah solid/blur saat di-scroll.

### 5.2 Navbar Mobile

- Bar atas: logo Amerta di kiri, tombol **Menu** (ikon hamburger) di kanan.
- Saat Menu diklik: panel **slide down memenuhi 1 layar penuh**.
- Isi panel: **daftar menu (Home, Product) rata kiri**, dan di bagian bawah ada **tombol CTA pesan WhatsApp** yang lebar.
- Tombol berubah menjadi ikon tutup (X); scroll halaman utama dikunci saat panel terbuka; panel tertutup saat menu dipilih.
- Animasi masuk halus (slide down + fade), item menu muncul berurutan (*stagger*).

## 6. Halaman Home – Detail Section

### 6.1 Hero (Full Screen)

- Tinggi **100vh** (gunakan `100dvh` di mobile).
- Background bisa berupa **gambar** atau **video embed via link** (YouTube/Vimeo/MP4), autoplay, muted, loop, tanpa kontrol. Konten hero bisa diganti lewat konfigurasi tanpa mengubah kode.
- Overlay gelap/gradien agar teks terbaca.
- **Headline pemancing scroll**, contoh:
  - "Satu hari seumur hidup. Undangannya pantas sama istimewa."
  - "Undangan impianmu, siap dalam 10 menit."
- Sub-headline singkat + indikator **"Scroll untuk lihat"** (panah/mouse icon beranimasi).
- Fallback: jika video gagal dimuat, tampilkan gambar poster.

### 6.2 Keunggulan Produk (Value Proposition)

Empat poin utama dalam kartu/ikon:

| Poin | Teks |
| --- | --- |
| Harga | **Mulai dari Rp69k** |
| Kecepatan | **Jadi dalam 10 menit** |
| Masa aktif | **4 bulan aktif** |
| Kebebasan | **Edit sepuasnya – you own your platform** |

- Animasi muncul saat masuk viewport (fade-up berurutan).
- Di akhir section ada tombol **See Our Catalog** yang men-scroll ke bagian katalog.

### 6.3 Katalog Pilihan (Best Seller & Promo)

- Section ini **memenuhi 1 layar** dan muncul setelah klik/scroll dari *See Our Catalog*.
- Menampilkan **4 kartu**, dengan aturan:
  - **Tidak ada promo:** 4 kartu = **4 produk terlaris (Best Seller)**.
  - **Ada promo:** 2 kartu **Best Seller** + 2 kartu **Promo**.
- Badge jelas di setiap kartu: **Best Seller** atau **Promo** (harga coret + harga promo).
- Di bawahnya tombol **Lihat Semua Katalog** yang men-scroll ke Full Catalog.
- Desktop: grid 4 kolom. Tablet: 2 kolom. Mobile: 2 kolom ringkas atau carousel geser horizontal agar tetap muat 1 layar.

### 6.4 Full Catalog

Ditampilkan setelah 4 kartu pilihan (dalam alur Home) dan juga sebagai isi halaman **Product**.

**Filter (bisa pilih banyak / multi-select):**

- **Urutan harga:** Termurah → Termahal, Termahal → Termurah.
- **Jenis katalog / gaya:** Luxury, Clean, Daerah (Style Jawa, Bali), Custom.
- Filter bisa digabung (contoh: Clean + Termurah, atau Jawa + Bali sekaligus).
- Tampilkan chip filter aktif, tombol **Reset**, dan jumlah hasil.
- Mobile: filter dalam *bottom sheet* atau bar chip yang bisa digeser horizontal.
- Kondisi kosong: pesan "Belum ada desain yang cocok" + saran reset filter / pesan desain Custom via WA.

**Kartu katalog berisi:** gambar/preview, nama desain, label gaya, harga, tombol **See Detail**.

### 6.5 Interaksi Kartu

- **Hover (desktop):** kartu naik sedikit (`translateY`) dan/atau membesar tipis (`scale ≈ 1.03`), bayangan menguat, transisi 200–300 ms.
- **Klik See Detail:** kartu **beranimasi ke tengah layar dan membesar** menjadi modal detail (efek *shared element / expand*), latar belakang di-dim dan di-blur.
- Tutup lewat tombol X, klik di luar modal, atau tombol Esc; animasi kebalikan (kembali ke posisi kartu).

### 6.6 Modal Detail Produk

Layout dua kolom (desktop):

- **Kolom kiri:** gambar atau **video embed** (galeri jika lebih dari satu).
- **Kolom kanan:** nama desain, gaya, **harga** (plus harga coret jika promo), deskripsi, fitur yang didapat, dan dua tombol:
  - **Pesan** → WhatsApp dengan pesan otomatis berisi nama desain & harga.
  - **Demo** → membuka link demo undangan (tab baru).
- Mobile: modal menjadi *full-screen sheet*; media di atas, detail di bawah, tombol Pesan & Demo menempel di bawah (sticky).

> Catatan: pada brief tertulis "bagian kiri" dua kali; diasumsikan media di kiri dan detail di kanan.

### 6.7 FAQ

- Dibuat menarik dan **berurutan** (urutan logis dari pertanyaan paling umum ke teknis).
- Format akordeon, satu terbuka dalam satu waktu, animasi buka-tutup halus, nomor urut (01, 02, 03…).
- Contoh isi: cara pemesanan, berapa lama pengerjaan, apa maksud masa aktif 4 bulan, apakah bisa diedit sendiri, metode pembayaran, bisa request desain custom, apakah bisa perpanjang masa aktif, fitur apa saja (RSVP, musik, galeri, dll.).
- Di akhir ada ajakan: "Masih ada pertanyaan? Chat kami" → WhatsApp.

### 6.8 Review Klien (Slider Premium)

- Slider/carousel dengan nuansa **premium & elegan**: tipografi serif, warna lembut dari palet biru, kartu besar, foto pasangan (opsional).
- Animasi: transisi geser halus + fade, efek parallax ringan, teks menyala bertahap; autoplay pelan, berhenti saat hover/sentuh.
- Kontrol: panah, dot/progress bar, dan dukungan swipe di mobile.
- Isi kartu: kutipan review, nama pasangan, tanggal/kota, rating bintang.

### 6.9 Footer

- Desain berkesan, selaras brand: logo Amerta, tagline, ajakan akhir ("Siap membuat hari bahagiamu tak terlupakan?") + tombol WA besar.
- Kolom: navigasi cepat (Home, Product), kontak (WhatsApp, Instagram, email), jam layanan.
- Elemen dekoratif (ornamen/gradien) dan tombol **kembali ke atas**.
- Baris hak cipta © Amerta.

## 7. Aturan Responsif

| Breakpoint | Perilaku |
| --- | --- |
| ≥ 1024px (desktop) | Navbar penuh, grid katalog 4 kolom, modal 2 kolom |
| 640–1023px (tablet) | Grid 2 kolom, navbar bisa tetap penuh atau memakai menu |
| < 640px (mobile) | Navbar hamburger, panel menu full screen, grid 2 kolom/carousel, modal full-screen sheet, CTA sticky |

- Semua section memakai spasi dan ukuran font yang proporsional (tipografi fluid) agar tidak "jomplang" antara desktop dan mobile.
- Area sentuh minimal 44px; hover hanya untuk perangkat dengan pointer (di mobile diganti efek *press*).

## 8. Kebutuhan Non-Fungsional

- **Performa:** gambar WebP/AVIF, *lazy load*, video hero dimuat setelah konten utama; LCP < 2.5 detik.
- **Aksesibilitas:** kontras teks memadai, navigasi keyboard, fokus modal terkunci, dukung `prefers-reduced-motion` (kurangi animasi).
- **SEO:** meta title/description, Open Graph (untuk dibagikan ke WA/IG), heading terstruktur.
- **Analitik:** event klik CTA WA, See Detail, Demo, filter, dan scroll depth.
- **Kemudahan update:** data katalog, review, dan FAQ dikelola lewat file/CMS ringan (JSON/Google Sheets/Headless CMS) tanpa ubah kode.

## 9. Model Data (Usulan)

**Produk:** id, nama, slug, gaya (luxury / clean / jawa / bali / custom), harga, harga\_promo (opsional), is\_promo, jumlah\_terjual (untuk Best Seller), media (gambar/video embed), deskripsi, fitur\[\], link\_demo.

**Review:** id, nama\_pasangan, kota, rating, teks, foto (opsional).

**FAQ:** urutan, pertanyaan, jawaban.

**Konfigurasi situs:** nomor WhatsApp, template pesan, media hero (gambar/URL video), headline hero, status promo aktif.

**Logika 4 kartu pilihan:** jika ada promo aktif → 2 produk terlaris + 2 produk promo; jika tidak → 4 produk dengan jumlah\_terjual tertinggi (hindari duplikasi produk yang sama).

## 10. Template Pesan WhatsApp

- Dari navbar/footer: "Halo Amerta, aku tertarik membuat undangan pernikahan."
- Dari modal detail: "Halo Amerta, aku mau pesan desain *\[nama desain\]* (Rp *\[harga\]*)."

## 11. Arah Desain (Saran)

- Nuansa elegan & hangat: palet biru yang tenang dan elegan (lihat tabel palet warna di bawah).
- Tipografi: serif elegan untuk heading, sans-serif bersih untuk teks isi.
- Animasi halus dan bermakna, bukan berlebihan; konsisten di seluruh section.

### Palet Warna

Palet empat warna berikut menjadi warna resmi website Amerta.

| Nama | Hex | RGB | Peran di website |
| --- | --- | --- | --- |
| Midnight | `#1B262C` | rgb(27, 38, 44) | Background gelap (hero overlay, footer), teks utama |
| Deep Blue | `#0F4C75` | rgb(15, 76, 117) | Section gelap, heading, tombol sekunder, state hover |
| Blue | `#3282B8` | rgb(50, 130, 184) | Warna aksen utama: tombol CTA WhatsApp, link, badge Best Seller dan Promo |
| Ice Blue | `#BBE1FA` | rgb(187, 225, 250) | Background section terang, chip filter, highlight, teks di atas background gelap |

- **Pembagian bagian:** hero dan footer memakai Midnight/Deep Blue (gelap), katalog dan FAQ memakai Ice Blue atau putih (terang), sehingga halaman terasa berirama saat di-scroll.
- **Kontras:** teks putih di atas `#3282B8` kontrasnya sekitar 4,2:1, cukup untuk teks besar atau tebal seperti tombol CTA. Untuk teks kecil, pakai background `#0F4C75` atau `#1B262C`.
- **Implementasi:** warna disimpan sebagai design token di konfigurasi Tailwind (contoh: `midnight`, `deep`, `accent`, `ice`) dan tidak ditulis langsung di komponen, sehingga warna aksen bisa diubah dari dashboard admin (modul Brand).
- **Animasi:** gradien antar warna palet (Midnight ke Deep Blue) dipakai pada hero dan footer untuk kesan mewah.

## 12. Tech Stack (Next.js Fullstack)

Amerta dibangun sebagai **satu proyek Next.js**: halaman publik, dashboard admin, dan backend (API) berada di satu repo dan satu deployment, tanpa server terpisah.

| Layer | Pilihan | Fungsi |
| --- | --- | --- |
| Framework | **Next.js** (App Router) + TypeScript | Frontend dan backend dalam satu proyek: halaman publik, route `/admin`, Route Handlers dan Server Actions sebagai API |
| Styling | **Tailwind CSS** | Utility styling, responsif mobile-first, design token (warna, font) lewat konfigurasi tema |
| Animasi scroll & timeline | **GSAP** + ScrollTrigger | Animasi hero, reveal antar-section, parallax, teks bertahap, indikator scroll, footer |
| Animasi komponen | **Motion** (Framer Motion) | Hover kartu, kartu "terbang" ke tengah dan membesar (`layoutId`), modal, panel menu mobile, slider review |
| Smooth scroll | **Lenis** | Scroll halus agar terasa premium dan sinkron dengan GSAP ScrollTrigger |
| Database, Auth, Storage | **Supabase** (Postgres) | Data katalog/FAQ/review/pengaturan, login admin, upload gambar dan logo |
| Validasi & form | Zod + React Hook Form | Validasi input di dashboard dan di server |
| Gambar & video | `next/image` + embed lazy-load | Gambar WebP/AVIF otomatis; video hero via embed link dimuat setelah konten utama |
| Hosting | **Vercel** | Deploy otomatis dari Git, CDN global, preview per perubahan |
| Analitik | Vercel Analytics / GA4 | Klik CTA WhatsApp, See Detail, Demo, filter, scroll depth |

### Pembagian Peran Animasi (agar "hidup" tanpa bentrok)

- **GSAP** untuk animasi berbasis scroll dan timeline: hero masuk, keunggulan muncul berurutan, parallax, efek pada review dan footer. Gunakan hook `useGSAP` agar animasi dibersihkan otomatis saat komponen dilepas.
- **Motion** untuk animasi yang mengikuti state React: hover kartu (naik/membesar), transisi kartu ke modal, buka-tutup menu mobile, FAQ akordeon, geser slider.
- Satu elemen hanya dianimasikan oleh satu library pada satu waktu.
- Animasi hanya memakai `transform` dan `opacity` agar tetap 60 fps; GSAP dan komponen berat dimuat dinamis (*dynamic import*).
- Hormati `prefers-reduced-motion` dengan versi animasi yang dikurangi.
- Di mobile, animasi diringankan (jarak dan durasi lebih kecil) agar tidak lag.

### Pola Rendering & Data

- Halaman publik dirender di server dengan **ISR** agar cepat dan SEO baik; bagian animasi dipisah sebagai *client component*.
- Saat admin menekan Publish di dashboard, halaman terkait otomatis diperbarui (revalidate), jadi perubahan langsung terlihat tanpa deploy ulang.
- Struktur folder: `app/(public)` untuk website, `app/admin` untuk dashboard, `app/api` untuk endpoint, `components/` dan `lib/` untuk komponen dan util bersama.

## 13. Kriteria Penerimaan

- [ ] Hero memenuhi 1 layar dan dapat memakai gambar atau video embed.
- [ ] Bagian keunggulan menampilkan Rp69k, 10 menit, 4 bulan, edit sepuasnya.
- [ ] Section 4 kartu memenuhi 1 layar; aturan Best Seller vs Promo (4 atau 2+2) berjalan benar.
- [ ] Filter multi-select (harga + gaya) bekerja dan bisa digabung.
- [ ] Hover kartu beranimasi; See Detail membuka kartu ke tengah dan membesar.
- [ ] Modal memuat media, detail, harga, tombol Pesan dan Demo.
- [ ] FAQ berurutan dan interaktif; review slider premium dengan animasi.
- [ ] Footer lengkap dan menarik.
- [ ] Mobile: menu hamburger → panel full screen, menu rata kiri, CTA pesan di bawah.
- [ ] Tidak ada layout rusak di lebar 360px hingga 1920px.

## 14. Pertanyaan Terbuka

1. Nomor WhatsApp dan identitas visual (logo, warna) sudah ada?
2. Jumlah katalog awal yang akan dipublikasikan dan siapa yang mengisi datanya?
3. Apakah halaman **Product** terpisah dari Home, atau hanya scroll ke bagian katalog?
4. Harga Rp69k itu untuk paket paling dasar? Apakah ada paket/tier lain?
5. Apakah ada rencana pembayaran online atau dashboard edit di tahap berikutnya?
6. Bahasa: hanya Indonesia, atau tambah Inggris?

## 15. Fase Pengerjaan (Usulan)

1. **Fase 1 – Desain:** wireframe, UI desktop & mobile, prototipe animasi.
2. **Fase 2 – Build inti:** navbar, hero, keunggulan, katalog, filter.
3. **Fase 3 – Interaksi:** animasi kartu & modal detail, FAQ, review slider, footer.
4. **Fase 4 – Finishing:** responsif, performa, SEO, analitik, QA, launching.

## 16. Dashboard Admin (Tambahan)

Dashboard admin memungkinkan pemilik Amerta mengubah isi website **tanpa menyentuh kode**: ganti gambar, logo, nama brand, CTA, menambah katalog, sampai mengubah katalog menjadi promo. Dashboard ini menggantikan catatan "data lewat file/CMS ringan" di bagian Non-Fungsional.

### 16.1 Akses & Keamanan

- Halaman terpisah, misalnya `/admin`, tidak muncul di navbar publik.
- **Login** dengan email + password (opsi: Google login atau magic link). Satu peran: **Owner/Admin**; opsi tambahan peran Editor di versi lanjut.
- Sesi otomatis berakhir setelah tidak aktif, ada fitur lupa password, dan halaman admin tidak diindeks mesin pencari (`noindex`).
- Upload gambar divalidasi (format JPG/PNG/WebP, ukuran maksimal, dikompres otomatis).

### 16.2 Modul Dashboard

| Modul | Yang bisa diubah |
| --- | --- |
| **Brand** | Nama brand (Amerta), logo (navbar & footer), favicon, warna aksen utama |
| **Hero** | Media hero (upload gambar **atau** tempel link video embed), headline & sub-headline pemancing scroll, teks indikator scroll |
| **CTA & WhatsApp** | Nomor WhatsApp, teks tombol CTA (navbar, footer, modal), template pesan otomatis |
| **Keunggulan** | Harga mulai, durasi pengerjaan, masa aktif, teks "edit sepuasnya" (4 poin keunggulan) |
| **Katalog** | Tambah, edit, hapus, urutkan, dan publish/sembunyikan desain |
| **Promo** | Jadikan katalog promo, atur harga promo & periode |
| **FAQ** | Tambah, edit, hapus, dan atur urutan pertanyaan |
| **Review** | Tambah, edit, hapus review klien (nama, kota, rating, teks, foto) |
| **Footer & Kontak** | Tagline, link Instagram, email, jam layanan, teks ajakan akhir |

### 16.3 Manajemen Katalog

Formulir tambah/edit katalog berisi:

- Nama desain dan slug otomatis.
- Gaya/jenis: Luxury, Clean, Jawa, Bali, Custom (bisa memilih lebih dari satu).
- Harga normal.
- Media: upload gambar (bisa lebih dari satu) **dan/atau** link video embed.
- Deskripsi dan daftar fitur yang didapat.
- Link demo undangan.
- Jumlah terjual (untuk menentukan Best Seller).
- Status: **Draft** atau **Published**.
- **Preview** tampilan kartu dan modal sebelum disimpan.

Tabel daftar katalog: pencarian, filter status/gaya, urutkan, duplikasi desain, dan aksi cepat hapus/sembunyikan (dengan konfirmasi).

### 16.4 Mengubah Katalog Jadi Promo

Di form katalog atau tabel daftar tersedia **toggle "Jadikan Promo"**. Saat aktif, admin mengisi:

- **Harga promo** (harga normal otomatis tampil sebagai harga coret).
- **Periode promo** (tanggal mulai & berakhir, opsional) agar promo berhenti otomatis.
- Label promo opsional, misalnya "Diskon Akhir Tahun".

Efek di website:

- Kartu mendapat badge **Promo** dan harga coret di katalog dan modal detail.
- Section 4 kartu otomatis berubah menjadi **2 Best Seller + 2 Promo**; jika promo lebih dari 2, admin memilih 2 yang ditampilkan (atau sistem mengambil yang paling baru/terlaris).
- Jika tidak ada promo aktif, kembali ke **4 Best Seller**.
- Best Seller dihitung otomatis dari jumlah terjual, dengan opsi **override manual** oleh admin.

### 16.5 Pengalaman Pengguna Admin

- Perubahan tampil di website setelah klik **Simpan/Publish**; ada **Preview** sebelum publish.
- Dashboard **responsif** sehingga bisa dipakai dari HP.
- Indikator berhasil/gagal simpan, riwayat perubahan sederhana (siapa/kapan), dan tombol *reset* ke nilai bawaan untuk pengaturan penting.

### 16.6 Tambahan Model Data

- **Pengaturan situs:** nama\_brand, logo\_url, favicon\_url, warna\_aksen, hero\_tipe (gambar/video), hero\_media, headline, nomor\_wa, teks\_cta, template\_pesan, kontak, tautan\_sosial.
- **Produk (tambahan field):** status (draft/published), promo\_aktif, harga\_promo, promo\_mulai, promo\_selesai, label\_promo, urutan, override\_best\_seller.
- **Admin:** id, email, password hash, peran, last\_login.

### 16.7 Backend Dashboard Admin

- Dashboard berjalan di proyek Next.js yang sama (route `/admin`), diproteksi **middleware** yang hanya mengizinkan sesi admin yang valid.
- CRUD katalog, promo, FAQ, review, dan pengaturan brand memakai **Server Actions / Route Handlers** dengan validasi Zod di server.
- **Supabase Auth** untuk login Owner, **Row Level Security** agar hanya admin yang bisa menulis data, dan **Supabase Storage** untuk upload logo dan gambar katalog.
- Setiap Publish memicu revalidasi halaman publik, sehingga tidak perlu server atau deployment terpisah.

### 16.8 Kriteria Penerimaan Dashboard

- [ ] Admin bisa login dan halaman admin tidak bisa diakses tanpa login.
- [ ] Admin bisa mengganti logo, nama brand, media hero, dan teks hero, lalu terlihat di website.
- [ ] Admin bisa mengubah nomor WhatsApp dan teks CTA, dan semua tombol CTA ikut berubah.
- [ ] Admin bisa menambah, mengedit, menghapus, dan menyembunyikan katalog.
- [ ] Admin bisa menjadikan katalog promo (harga promo + periode) dan website langsung menampilkan badge, harga coret, serta susunan 2 Best Seller + 2 Promo.
- [ ] Promo berakhir otomatis sesuai periode.
- [ ] Admin bisa mengelola FAQ dan review.
- [ ] Dashboard nyaman dipakai dari HP.

### 16.9 Pertanyaan Terbuka Tambahan

1. Admin hanya satu orang (kamu) atau perlu beberapa akun?
2. Perubahan langsung tayang, atau perlu tombol Publish terpisah dari Simpan?
3. Apakah perlu statistik sederhana di dashboard (klik WA, desain paling dilihat)?

### 16.10 Dampak ke Fase Pengerjaan

Tambahkan **Fase 5 – Dashboard Admin**: autentikasi, modul brand/hero/CTA, CRUD katalog + promo, FAQ & review, upload media, uji keamanan. Total estimasi pengerjaan bertambah sesuai ruang lingkup ini.

## 17. Prinsip Arsitektur agar Mudah Migrasi ke VPS

Tahap awal memakai Supabase dan Vercel, tetapi proyek disusun supaya nanti bisa dipindah ke VPS tanpa membangun ulang.

### 17.1 Prinsip Wajib (urut prioritas)

1. **Isolasi kode Supabase di satu folder** (`lib/db`, `lib/auth`, `lib/storage`). Halaman dan komponen hanya memanggil fungsi seperti `getCatalogs()` atau `uploadImage()`, tidak pernah memanggil `supabase-js` langsung. Saat migrasi, yang diganti hanya isi folder ini.
2. **Simpan URL gambar di database, bukan file-nya.** Gambar cukup disalin ke penyimpanan baru, lalu URL diperbarui.
3. **Logika penting ada di kode server Next.js**, bukan di Supabase: hitung Best Seller, aturan promo, dan validasi lewat Server Actions. Hindari menumpuk logika di RLS, database function, atau trigger karena paling sulit dipindah.
4. **Skema tabel sederhana dan standar.** Pakai SQL biasa tanpa fitur khusus Supabase agar data mudah di-export dan di-import ke Postgres lain.
5. **Akses database lewat Prisma atau Drizzle**, bukan query Supabase langsung.
6. **Backup rutin** dan simpan salinannya sendiri (untuk migrasi dan berjaga-jaga).

### 17.2 Yang Dihindari Sejak Awal

- Fitur Supabase yang mengikat dan tidak dibutuhkan website ini: Realtime, Edge Functions, Vector.
- Mengandalkan RLS sebagai satu-satunya pengaman. RLS tetap diaktifkan sebagai lapisan kedua, sedangkan pengecekan hak akses utama dilakukan di kode server.

### 17.3 Pilihan Saat Migrasi

| Opsi | Keterangan | Usaha |
| --- | --- | --- |
| Next.js di VPS, Supabase tetap di cloud | Tidak ada yang perlu diubah di kode | Paling kecil |
| Self-host Supabase di VPS (Docker) | Kode hampir sama, tetapi VPS perlu RAM cukup dan admin mengurus backup, update, keamanan | Sedang |
| Stack mandiri di VPS (PostgreSQL atau MySQL + Auth.js + penyimpanan file di server/S3) | Paling ringan di VPS, kontrol penuh | Terbesar (jika prinsip 17.1 dijaga, cukup beberapa hari) |

### 17.4 Bagian yang Paling Terikat ke Supabase

- **Auth:** akun admin perlu dibuat ulang atau dimigrasi.
- **Storage:** gambar disalin ke tempat baru dan URL di database diperbarui.
- **Aturan RLS:** hanya berlaku di Supabase, sehingga pengecekan akses dipindah ke kode server.

### 17.5 Kriteria Penerimaan

- [ ] Tidak ada import `supabase-js` di luar folder `lib/`.
- [ ] Semua gambar di database tersimpan sebagai URL.
- [ ] Aturan promo dan Best Seller berada di kode server, bukan di database function atau trigger.
- [ ] Ada prosedur backup database yang sudah diuji (export dan import ke Postgres lain berhasil).
