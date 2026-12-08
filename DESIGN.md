# DESIGN.md — Sistem Desain Architectural Editorial & Tactile Motion (Amerta)

*Dokumen spesifikasi desain resmi untuk website **Amerta** — memadukan estetika **Architectural Editorial + Tactile Motion** dengan palet warna resmi Amerta (`Midnight`, `Deep Blue`, `Blue Accent`, `Ice Blue`) tanpa pola kartu generik (*AI slop*).*

---

## 1. Prinsip Utama (Anti-AI-Slop Rules)

1. **Jangan membungkus semua hal dengan kotak putih & shadow seragam.** Item teks, keunggulan, FAQ, dan KPI memakai **garis hairline 1px** dan ruang kosong (*whitespace*), sedangkan radius `6px` dan efek bayangan kertas berlapis hanya dipakai pada kartu bermedia/showcase.
2. **Heading besar memakai bobot ringan–sedang (`300`–`400`) dengan tracking negatif (`-0.025em`)**, bukan bold tebal; diimbangi micro-label teknis `JetBrains Mono` huruf kapital (`0.75rem`, `letter-spacing: 0.08em`) dan aksen italic `Cormorant Garamond`.
3. **Ritme kanvas selang-seling (*Color Blocking*):** Halaman bergerak berirama antara kanvas gelap (`Midnight` / `Deep Blue`) dan kanvas kertas terang (`#F4F7FA`), dengan header adaptif (`data-header-theme="light" | "dark"`).
4. **Grid asimetris terstruktur (`25–35% : 65–75%`):** Label konteks atau filter diletakkan pada kolom kiri yang sempit/sticky, sementara visual, cerita, dan katalog mengisi kolom kanan yang luas (`max-width: 1520px`).
5. **Animasi berat dibatasi untuk desktop (`>= 768px`) via `gsap.matchMedia()`:** Hero 3D collage morph dan scroll-scrubbing otomatis kembali ke susunan vertikal bersih di mobile (`<= 767px`) serta mematuhi `prefers-reduced-motion: reduce`.

---

## 2. Token Warna (Amerta Palette Mapping)

Palet inti tetap mempertahankan **4 warna resmi Amerta** dengan turunan netral kertas dan hairline yang harmonis (menghindari `#FFFFFF` polos dan `#000000` pekat):

| Token CSS | Nilai | Peran di Website |
| --- | --- | --- |
| `--amerta-midnight` | `#1B262C` | Teks utama di kanvas terang, kanvas gelap Hero / Review / Footer |
| `--amerta-deep` | `#0F4C75` | Kanvas section Katalog Pilihan, heading sekunder, tombol sekunder |
| `--amerta-accent` | `#3282B8` | Warna aksen utama (dinamis dari Admin Brand): CTA WhatsApp, badge Promo, garis aktif |
| `--amerta-ice` | `#BBE1FA` | Highlight di atas kanvas gelap, background chip aktif, aksen border lembut |
| `--bg-paper` | `#F4F7FA` | Kanvas terang (*Cool Editorial Paper*) untuk section Keunggulan, Full Catalog, FAQ |
| `--ink-secondary` | `#546876` | Teks deskripsi sekunder di atas `--bg-paper` |
| `--hairline-light` | `#D9E4EE` | Garis pemisah struktural `1px` pada kanvas terang |
| `--hairline-dark` | `rgba(187, 225, 250, 0.22)` | Garis pemisah `1px` pada kanvas `Midnight` & `Deep Blue` |
| `--paper-stack-1..4` | `#DCE8F2`, `#C7D9E8`, `#B2C9DD`, `#9DB9D1` | 4 lapis offset bayangan kertas bertumpuk untuk kartu media 3D |

### Ritme Pergantian Warna Antar-Section (`data-header-theme`)
1. **Hero (`dark`):** Gradient `Midnight #1B262C` → `Deep Blue #0F4C75` + overlay foto/video
2. **Keunggulan (`light`):** `Paper #F4F7FA` + garis hairline `#D9E4EE`
3. **Katalog Pilihan (`dark`):** `Deep Blue #0F4C75` penuh + teks putih/Ice Blue `#BBE1FA`
4. **Full Catalog (`light`):** `Paper #F4F7FA` + sidebar filter asimetris kiri
5. **FAQ (`light`):** `Ice Tint #EBF3F9` + baris ledger hairline
6. **Review Klien (`dark`):** `Midnight #1B262C` + kutipan editorial serif + ornament wireframe isometrik
7. **Footer (`dark`):** `Midnight #1B262C` → `Deep Blue #0F4C75`

---

## 3. Token Radius & Permukaan

Sudut dikunci tajam dan konsisten di seluruh komponen:

- `--radius-sm: 2px` → elemen teknis & kompak: tombol `MENU` / `CLOSE`, `.tag-pill` gaya desain, badge status (`BEST SELLER`, `PROMO`), indeks nomor, keycap UI.
- `--radius-md: 6px` → seluruh bingkai media & showcase: kartu kolase Hero 3D, thumbnail katalog, bingkai modal detail, potret ulasan klien.
- `--radius-pill: 9999px` → tombol CTA konversi utama (`Pesan via WhatsApp`, `See Our Catalog`) dan chip filter interaktif.

### Formula Stacked Paper 3D Shadow
Dipakai pada kartu media 3D Hero dan showcase unggulan (menggantikan `box-shadow` blur generik):

```css
.shadow-paper-3d {
  box-shadow:
    1px 1px 0 #dce8f2,
    2px 2px 0 #c7d9e8,
    3px 3px 0 #b2c9dd,
    4px 4px 0 #9db9d1,
    0 22px 44px -12px rgba(27, 38, 44, 0.24),
    0 8px 18px -6px rgba(27, 38, 44, 0.14);
}
```

---

## 4. Sistem Tipografi (Hybrid Editorial 3-Font System)

1. **`Plus Jakarta Sans` (`300, 400, 500, 600, 700`) — `--font-sans`**
   - Heading display besar memakai weight **`300` atau `400`** dengan `letter-spacing: -0.025em` s.d. `-0.03em` dan `line-height: 1.06–1.2`.
   - Angka KPI (`Rp69k`, `10m`, `4bln`): `clamp(3rem, 5.2vw, 4.75rem)`, `font-weight: 300`, `font-variant-numeric: tabular-nums`, `line-height: 1`.
   - Body copy: `0.95rem–1rem`, `line-height: 1.6`, dibatasi `max-width: 560px`.
2. **`Cormorant Garamond` (`400, 500, 600`, normal & italic) — `--font-serif`**
   - Wordmark brand **Amerta**, aksen italic puitis pada judul section, nama desain undangan, nama pasangan, dan kutipan ulasan klien.
3. **`JetBrains Mono` (`400, 500`) — `--font-mono`**
   - Seluruh micro-label (`// 01 — KEUNGGULAN`, `01 / 04 — BEST SELLER`, `// Rp69.000`, `.tag-pill`, tombol `MENU` / `CLOSE`, `SCROLL ↓`), ukuran `0.6875rem–0.8rem`, `text-transform: uppercase`, `letter-spacing: 0.08em–0.12em`.

---

## 5. Lima Arketipe Komponen (Pengganti Kartu Generik)

| Arketipe | Lokasi di Amerta | Anatomi & Aturan Visual |
| --- | --- | --- |
| **1. 3D Layered Collage Card** | Hero (`HeroSection`) | Frame tengah `100vw × 100dvh` ber-morph saat scroll menjadi kartu `28vw × 52vh` (`radius: 6px`), watermark raksasa `AMERTA` di belakang, + 4 kartu preview desain dengan `perspective: 1200px` dan *stacked paper shadow* bergerak parallax berbeda. |
| **2. Open / Hairline List Card** | Keunggulan (`KeunggulanSection`) | Tanpa kotak/card pembungkus. Hanya `border-bottom: 1px solid var(--hairline-light)`, indeks mono `01..04`, judul besar weight `400`, deskripsi (`max-w-[560px]`), dan baris `.tag-pill` (`radius: 2px`). |
| **3. Borderless Case Card & KPI Header** | Katalog Pilihan (`CatalogShowcaseSection`) & Left Sticky Header | Komentar mono (`// 01 · BEST SELLER` atau `// PROMO`) di atas bingkai media `radius: 6px` (*stacked paper shadow* di atas kanvas `Deep Blue #0F4C75`), tanpa latar kartu putih. KPI header hanya garis atas `1px` + angka raksasa `300`. |
| **4. Split Featured Showcase Card** | Spotlight Katalog & Review Slider (`ReviewSliderSection`) | Grid internal `1.4fr 1fr`, indeks `01 / 04`, maksimal 3 tag pill `2px`, efek hover gambar zoom `scale(1.03)` (`0.6s cubic-bezier(0.22, 1, 0.36, 1)`). |
| **5. Editorial Ledger Row** | FAQ (`FaqSection`) & Filter List | Baris 3 kolom (`72px 1fr auto`), padding vertikal `1.5rem`, garis bawah `1px`, judul pertanyaan bergeser `translateX(6px)` saat hover di desktop. |

---

## 6. Tata Letak Asimetris & Adaptasi Responsif

- **Container Global:** `max-width: 1520px`, `padding-inline: clamp(1.25rem, 4vw, 3.5rem)`.
- **Pembagian Kolom:**
  - **Keunggulan:** `32%` kolom kiri (`position: sticky; top: 96px`) + `68%` daftar hairline kanan.
  - **Katalog Pilihan:** Header asimetris + grid `4` kolom borderless di desktop (`lg:grid-cols-4`), `2` kolom di tablet & mobile agar tetap muat 1 layar.
  - **Full Catalog (`/product` & section Home):** `260px` sidebar filter sticky di kiri (`Gaya` multi-select + `Urutan Harga` + `Reset`) + `1fr` grid katalog di kanan. Di mobile (`< 768px`), sidebar berubah menjadi bar horizontal ringkas + *bottom sheet* filter.
  - **FAQ:** `34%` kolom kiri sticky (judul + ajakan WhatsApp) + `66%` daftar ledger akordeon bernomor.
  - **Footer:** Pembagian grid asimetris atas (`1.15fr 1fr`) + baris kolom kontak & jam layanan (`1.4fr 1fr 1fr 1fr`) + garis copyright hairline.

---

## 7. Tata Bahasa Gerak (*Motion Grammar*)

- **Smooth Scroll:** Lenis terikat ke `gsap.ticker` (`lagSmoothing(0)`) dan disinkronkan dengan `ScrollTrigger.update`.
- **Adaptive Header (`Navbar`):** Mendeteksi section aktif dengan atribut `data-header-theme` sehingga warna teks logo, link navigasi, hairline border, dan tombol `MENU` berbalik mulus saat melintasi section gelap vs terang. Drawer mobile terbuka menggunakan animasi `clip-path: inset(0 0 100% 0) → inset(0 0 0% 0)`.
- **Hero 3D Collage Morph:** Di desktop (`>= 768px`), Hero di-pin singkat (`scrub: 1`) sehingga bingkai utama menyusut ke tengah sambil memunculkan 4 kartu kolase desain undangan berotasi 3D ringan dan teks watermark di latar belakang.
- **Architectural Hairline Draw:** Garis pemisah `1px` tumbuh dari kiri ke kanan (`scaleX: 0 → 1`, `transformOrigin: left center`, `power3.out`).
- **Wireframe Isometric Rotation:** Ornamen SVG geometris isometrik berotasi lambat mengikuti scroll (`scrub: 1.4`) pada section Review dan Footer.
- **Interaksi Kartu → Modal (`Motion`):** Hover desktop memperbesar media tipis (`scale(1.03)`) dan menaikkan kartu; klik **See Detail** memperluas kartu ke tengah layar (`layoutId`) ke dalam modal `6px` presisi dengan backdrop blur.
