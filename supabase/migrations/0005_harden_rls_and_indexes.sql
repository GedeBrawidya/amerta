-- 0005_harden_rls_and_indexes.sql
-- 1. Drop overly permissive PostgREST `authenticated` write policies & public analytics flood policy
--    (All legitimate writes run server-side via Next.js using DATABASE_URL / service_role).
DROP POLICY IF EXISTS "Admin write site_settings" ON site_settings;
DROP POLICY IF EXISTS "Admin write products" ON products;
DROP POLICY IF EXISTS "Admin write reviews" ON reviews;
DROP POLICY IF EXISTS "Admin write faqs" ON faqs;
DROP POLICY IF EXISTS "Admin read write logs" ON admin_logs;
DROP POLICY IF EXISTS "Public insert analytics" ON analytics_events;
DROP POLICY IF EXISTS "Admin read analytics" ON analytics_events;

-- 2. Enable RLS on internal operational tables so PostgREST anon/authenticated roles cannot read/mutate them directly
ALTER TABLE IF EXISTS amerta_kv ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS invitation_wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS guest_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS wa_send_jobs ENABLE ROW LEVEL SECURITY;

-- 3. Add performance indexes for analytics aggregation under high traffic
CREATE INDEX IF NOT EXISTS idx_analytics_event_created
  ON analytics_events (event_name, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_product_created
  ON analytics_events (product_id, created_at DESC)
  WHERE product_id IS NOT NULL;
