-- Migration 0003: Persistent KV store for client submissions & real-time RSVP / guestbook wishes
-- Portable across Supabase Postgres and self-hosted / VPS PostgreSQL.

CREATE TABLE IF NOT EXISTS amerta_kv (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE amerta_kv ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS invitation_wishes (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  submission_id TEXT,
  name TEXT NOT NULL,
  attendance TEXT NOT NULL DEFAULT 'Hadir',
  guests INTEGER NOT NULL DEFAULT 1,
  event_choice TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitation_wishes_slug
  ON invitation_wishes (slug, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_invitation_wishes_submission
  ON invitation_wishes (submission_id, created_at DESC);

ALTER TABLE invitation_wishes ENABLE ROW LEVEL SECURITY;
