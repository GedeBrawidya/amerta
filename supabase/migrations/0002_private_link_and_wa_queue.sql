-- Migration: Private Link Access Requests & Bulk WhatsApp Send Queue
-- Portable across Supabase Postgres and self-hosted / VPS PostgreSQL.

CREATE TABLE IF NOT EXISTS guest_access_requests (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL,
  guest_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  request_code TEXT NOT NULL UNIQUE,
  device_id TEXT NOT NULL,
  device_label TEXT NOT NULL DEFAULT 'Perangkat Tidak Dikenal',
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_guest_access_requests_submission
  ON guest_access_requests (submission_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_guest_access_requests_device
  ON guest_access_requests (submission_id, guest_id, device_id);

CREATE TABLE IF NOT EXISTS wa_send_jobs (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL,
  guest_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'mock',
  status TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wa_send_jobs_submission
  ON wa_send_jobs (submission_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wa_send_jobs_due
  ON wa_send_jobs (status, scheduled_at ASC);

ALTER TABLE guest_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_send_jobs ENABLE ROW LEVEL SECURITY;
