-- Standard PostgreSQL schema for Amerta Wedding Invitation Platform
-- Portable across Supabase Postgres and self-hosted / VPS PostgreSQL (no vendor-specific triggers or functions).

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  brand_name TEXT NOT NULL,
  logo_url TEXT,
  footer_logo_url TEXT,
  favicon_url TEXT,
  accent_color TEXT NOT NULL DEFAULT '#3282B8',
  tagline TEXT NOT NULL,
  hero_type TEXT NOT NULL DEFAULT 'image',
  hero_media_url TEXT NOT NULL,
  hero_poster_url TEXT NOT NULL,
  hero_headline TEXT NOT NULL,
  hero_subheadline TEXT NOT NULL,
  hero_scroll_label TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  cta_navbar_text TEXT NOT NULL,
  cta_footer_text TEXT NOT NULL,
  cta_modal_text TEXT NOT NULL,
  wa_template_general TEXT NOT NULL,
  wa_template_product TEXT NOT NULL,
  keunggulan_items JSONB NOT NULL,
  footer_cta_title TEXT NOT NULL,
  instagram_url TEXT NOT NULL,
  email TEXT NOT NULL,
  service_hours TEXT NOT NULL,
  copyright_text TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  gaya JSONB NOT NULL,
  harga INTEGER NOT NULL,
  harga_promo INTEGER,
  promo_aktif BOOLEAN NOT NULL DEFAULT FALSE,
  promo_mulai TIMESTAMPTZ,
  promo_selesai TIMESTAMPTZ,
  label_promo TEXT,
  featured_promo BOOLEAN NOT NULL DEFAULT FALSE,
  jumlah_terjual INTEGER NOT NULL DEFAULT 0,
  override_best_seller BOOLEAN NOT NULL DEFAULT FALSE,
  media JSONB NOT NULL,
  deskripsi TEXT NOT NULL,
  fitur JSONB NOT NULL,
  link_demo TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published',
  urutan INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  nama_pasangan TEXT NOT NULL,
  kota TEXT NOT NULL,
  tanggal_acara TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  teks TEXT NOT NULL,
  foto_url TEXT,
  urutan INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  urutan INTEGER NOT NULL DEFAULT 1,
  pertanyaan TEXT NOT NULL,
  jawaban TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  product_id TEXT,
  product_name TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional second-layer RLS for Supabase deployments (primary authorization runs in Next.js Server Actions)
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read site_settings" ON site_settings;
CREATE POLICY "Public read site_settings" ON site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read published products" ON products;
CREATE POLICY "Public read published products" ON products FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS "Public read published reviews" ON reviews;
CREATE POLICY "Public read published reviews" ON reviews FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS "Public read published faqs" ON faqs;
CREATE POLICY "Public read published faqs" ON faqs FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS "Authenticated admin full access settings" ON site_settings;
CREATE POLICY "Authenticated admin full access settings" ON site_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admin full access products" ON products;
CREATE POLICY "Authenticated admin full access products" ON products FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admin full access reviews" ON reviews;
CREATE POLICY "Authenticated admin full access reviews" ON reviews FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admin full access faqs" ON faqs;
CREATE POLICY "Authenticated admin full access faqs" ON faqs FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated admin full access logs" ON admin_logs;
CREATE POLICY "Authenticated admin full access logs" ON admin_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert analytics" ON analytics_events;
CREATE POLICY "Public insert analytics" ON analytics_events FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Authenticated read analytics" ON analytics_events;
CREATE POLICY "Authenticated read analytics" ON analytics_events FOR SELECT TO authenticated USING (true);
