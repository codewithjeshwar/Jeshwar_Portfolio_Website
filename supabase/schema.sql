-- ============================================================
-- JESHWAR D PORTFOLIO — SUPABASE DATABASE SCHEMA
-- PostgreSQL + Supabase
-- ============================================================
-- Run this in the Supabase SQL Editor:
-- Dashboard → SQL Editor → New Query → Paste → Run
-- ============================================================

-- ── Enable UUID extension ─────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
--  TABLE: sessions
--  One row per browser session (visitor visit)
-- ============================================================
CREATE TABLE IF NOT EXISTS sessions (
  id                UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  visitor_id        TEXT        NOT NULL,
  is_returning      BOOLEAN     DEFAULT false,
  referrer          TEXT,
  landing_page      TEXT,
  browser           TEXT,
  browser_version   TEXT,
  os                TEXT,
  device_type       TEXT        CHECK (device_type IN ('desktop', 'mobile', 'tablet')),
  screen_resolution TEXT,
  language          TEXT,
  timezone          TEXT,
  color_scheme      TEXT,
  ip_country        TEXT,
  ip_city           TEXT,
  ip_region         TEXT,
  utm_source        TEXT,
  utm_medium        TEXT,
  utm_campaign      TEXT,
  session_start     TIMESTAMPTZ DEFAULT NOW(),
  session_end       TIMESTAMPTZ,
  session_duration  INTEGER,        -- seconds
  pages_visited     TEXT[],
  max_scroll_depth  INTEGER,        -- 0–100
  click_count       INTEGER DEFAULT 0,
  resume_downloaded BOOLEAN DEFAULT false,
  contact_submitted BOOLEAN DEFAULT false,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: page_views
--  One row per page visited within a session
-- ============================================================
CREATE TABLE IF NOT EXISTS page_views (
  id          UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id  UUID        REFERENCES sessions(id) ON DELETE CASCADE,
  visitor_id  TEXT        NOT NULL,
  page_path   TEXT        NOT NULL,
  page_title  TEXT,
  referrer    TEXT,
  viewed_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: downloads
--  One row per resume download event
-- ============================================================
CREATE TABLE IF NOT EXISTS downloads (
  id            UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id    UUID        REFERENCES sessions(id) ON DELETE SET NULL,
  visitor_id    TEXT,
  ip_country    TEXT,
  browser       TEXT,
  device_type   TEXT,
  utm_source    TEXT,
  source        TEXT,         -- which button was clicked
  downloaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: messages
--  Contact form submissions
-- ============================================================
CREATE TABLE IF NOT EXISTS messages (
  id             UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  visitor_id     TEXT,
  session_id     UUID        REFERENCES sessions(id) ON DELETE SET NULL,
  name           TEXT        NOT NULL,
  email          TEXT        NOT NULL,
  subject        TEXT        NOT NULL,
  message        TEXT        NOT NULL,
  ip_country     TEXT,
  ip_city        TEXT,
  user_agent     TEXT,
  is_read        BOOLEAN     DEFAULT false,
  email_sent     BOOLEAN     DEFAULT false,  -- notification sent to admin
  reply_sent     BOOLEAN     DEFAULT false,  -- confirmation sent to visitor
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: analytics_daily
--  Pre-aggregated daily stats (updated by a cron Edge Function)
-- ============================================================
CREATE TABLE IF NOT EXISTS analytics_daily (
  id                UUID  DEFAULT uuid_generate_v4() PRIMARY KEY,
  date              DATE  UNIQUE NOT NULL,
  total_sessions    INTEGER DEFAULT 0,
  unique_visitors   INTEGER DEFAULT 0,
  new_visitors      INTEGER DEFAULT 0,
  returning_visitors INTEGER DEFAULT 0,
  total_downloads   INTEGER DEFAULT 0,
  total_messages    INTEGER DEFAULT 0,
  avg_session_duration NUMERIC(8,2) DEFAULT 0,
  top_country       TEXT,
  top_browser       TEXT,
  top_device        TEXT,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  INDEXES — for fast analytics queries
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_sessions_visitor_id   ON sessions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_sessions_session_start ON sessions(session_start DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_ip_country   ON sessions(ip_country);
CREATE INDEX IF NOT EXISTS idx_sessions_device_type  ON sessions(device_type);
CREATE INDEX IF NOT EXISTS idx_sessions_browser      ON sessions(browser);

CREATE INDEX IF NOT EXISTS idx_page_views_session_id ON page_views(session_id);
CREATE INDEX IF NOT EXISTS idx_page_views_visitor_id ON page_views(visitor_id);
CREATE INDEX IF NOT EXISTS idx_page_views_page_path  ON page_views(page_path);
CREATE INDEX IF NOT EXISTS idx_page_views_viewed_at  ON page_views(viewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_downloads_visitor_id   ON downloads(visitor_id);
CREATE INDEX IF NOT EXISTS idx_downloads_downloaded_at ON downloads(downloaded_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_email      ON messages(email);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_is_read    ON messages(is_read);

-- ============================================================
--  RPC FUNCTION: get_analytics_summary
--  Called by the frontend visitor counter
-- ============================================================
CREATE OR REPLACE FUNCTION get_analytics_summary()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_visitors',    COUNT(DISTINCT visitor_id),
    'total_sessions',    COUNT(*),
    'unique_countries',  COUNT(DISTINCT ip_country),
    'today_visitors',    COUNT(*) FILTER (WHERE session_start::date = CURRENT_DATE),
    'this_week',         COUNT(*) FILTER (WHERE session_start >= NOW() - INTERVAL '7 days')
  )
  INTO result
  FROM sessions;

  RETURN result;
END;
$$;

-- Grant execute permission to anon role (public frontend)
GRANT EXECUTE ON FUNCTION get_analytics_summary() TO anon;

-- ============================================================
--  ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE sessions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE page_views    ENABLE ROW LEVEL SECURITY;
ALTER TABLE downloads     ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages      ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_daily ENABLE ROW LEVEL SECURITY;

-- ── sessions: anon can INSERT (track visits), authenticated admin can SELECT ──
CREATE POLICY "anon_insert_sessions" ON sessions
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "admin_all_sessions" ON sessions
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ── page_views: same pattern ──
CREATE POLICY "anon_insert_page_views" ON page_views
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "admin_all_page_views" ON page_views
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ── downloads: anon can INSERT ──
CREATE POLICY "anon_insert_downloads" ON downloads
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "admin_all_downloads" ON downloads
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ── messages: anon can INSERT, authenticated admin can read/update ──
CREATE POLICY "anon_insert_messages" ON messages
  FOR INSERT TO anon
  WITH CHECK (true);

CREATE POLICY "admin_all_messages" ON messages
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ── analytics_daily: read-only for anon (for visitor counter) ──
CREATE POLICY "anon_read_analytics_daily" ON analytics_daily
  FOR SELECT TO anon
  USING (true);

CREATE POLICY "admin_all_analytics_daily" ON analytics_daily
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================================
--  STORAGE BUCKETS
-- ============================================================
-- Run separately in Supabase Storage settings, or via SQL:

-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('assets', 'assets', true);

-- CREATE POLICY "public_read_assets" ON storage.objects
--   FOR SELECT TO anon USING (bucket_id = 'assets');

-- CREATE POLICY "admin_manage_assets" ON storage.objects
--   FOR ALL TO authenticated
--   USING (bucket_id = 'assets')
--   WITH CHECK (bucket_id = 'assets');

-- ============================================================
-- Done! ✅
-- Next steps:
-- 1. Create an admin user in Supabase Auth → Authentication → Users → Add User
-- 2. Add your SUPABASE_URL and SUPABASE_ANON_KEY to js/env.js
-- 3. Deploy Edge Functions: supabase/functions/send-contact-email/index.ts
-- ============================================================
