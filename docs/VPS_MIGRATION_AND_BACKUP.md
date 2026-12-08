# Panduan Backup & Migrasi VPS – Amerta

Proyek ini mengikuti prinsip isolasi pada Bagian 17 PRD agar mudah dipindahkan dari Supabase + Vercel ke VPS mandiri kapan saja tanpa menulis ulang halaman maupun komponen.

## 1. Isolasi Layer
- **Database (`lib/db/`)**: Seluruh query menggunakan Drizzle ORM (`lib/db/schema.ts`, `lib/db/repository.ts`).
- **Auth (`lib/auth/`)**: Autentikasi admin diisolasi di `lib/auth/session.ts` & `lib/auth/proxy-supabase.ts`.
- **Storage (`lib/storage/`)**: Upload media diisolasi di `lib/storage/upload.ts`. URL media disimpan sebagai teks biasa di database.
- **Logika Bisnis (`lib/catalog-logic.ts`)**: Perhitungan Best Seller, status promo aktif/kadaluarsa, dan validasi berjalan di server Next.js, bukan trigger/function database.

## 2. Backup Rutin (JSON & PostgreSQL)
### Export JSON portabel:
```bash
npm run db:backup
```
File tersimpan di `backups/amerta-backup-<timestamp>.json`.

### Export SQL standar (`pg_dump`):
```bash
pg_dump "$DATABASE_URL" --no-owner --no-privileges --clean --if-exists > backups/amerta.sql
```

### Restore ke Postgres baru (VPS / lokal):
```bash
psql "$NEW_DATABASE_URL" -f supabase/migrations/0001_initial.sql
npm run db:restore -- backups/amerta-backup-<timestamp>.json
```
Atau langsung menggunakan dump SQL:
```bash
psql "$NEW_DATABASE_URL" < backups/amerta.sql
```

## 3. Langkah Migrasi ke VPS
1. Siapkan PostgreSQL standar dan jalankan `supabase/migrations/0001_initial.sql` (atau `npx drizzle-kit push`).
2. Salin isi bucket Storage ke folder `public/uploads/` di VPS (atau bucket S3-compatible) lalu perbarui URL bila domain media berubah.
3. Kosongkan variabel `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`, lalu isi `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `ADMIN_SESSION_SECRET`.
4. Jalankan `npm run build && npm run start` di balik reverse proxy (Nginx/Caddy).
