-- FreeApp Schema Migration
-- Run this in Supabase SQL editor or via psql

CREATE SCHEMA IF NOT EXISTS freeapp;

-- App Ideas: user-submitted app requests
CREATE TABLE IF NOT EXISTS freeapp.app_ideas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'processing', 'completed', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Generated Apps: AI-built mini apps
CREATE TABLE IF NOT EXISTS freeapp.generated_apps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  idea_id UUID REFERENCES freeapp.app_ideas(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT DEFAULT '🚀',
  color TEXT DEFAULT '#6366f1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Build Logs: agent activity log
CREATE TABLE IF NOT EXISTS freeapp.build_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  idea_id UUID REFERENCES freeapp.app_ideas(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  level TEXT DEFAULT 'info'
    CHECK (level IN ('info', 'warning', 'error', 'success')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages: admin <-> agent communication
CREATE TABLE IF NOT EXISTS freeapp.messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  sender TEXT DEFAULT 'admin'
    CHECK (sender IN ('admin', 'agent')),
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE freeapp.app_ideas;
ALTER PUBLICATION supabase_realtime ADD TABLE freeapp.build_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE freeapp.messages;

-- Enable RLS (Row Level Security)
ALTER TABLE freeapp.app_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE freeapp.generated_apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE freeapp.build_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE freeapp.messages ENABLE ROW LEVEL SECURITY;

-- Public read policies (everyone can see apps and ideas)
CREATE POLICY "Public read app_ideas" ON freeapp.app_ideas
  FOR SELECT USING (true);

CREATE POLICY "Public insert app_ideas" ON freeapp.app_ideas
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Public read generated_apps" ON freeapp.generated_apps
  FOR SELECT USING (true);

CREATE POLICY "Public read build_logs" ON freeapp.build_logs
  FOR SELECT USING (true);

CREATE POLICY "Public read messages" ON freeapp.messages
  FOR SELECT USING (true);

CREATE POLICY "Public insert messages" ON freeapp.messages
  FOR INSERT WITH CHECK (true);

-- Service role can do everything (for agent)
CREATE POLICY "Service full access app_ideas" ON freeapp.app_ideas
  USING (auth.role() = 'service_role');

CREATE POLICY "Service full access generated_apps" ON freeapp.generated_apps
  USING (auth.role() = 'service_role');

CREATE POLICY "Service full access build_logs" ON freeapp.build_logs
  USING (auth.role() = 'service_role');

CREATE POLICY "Service full access messages" ON freeapp.messages
  USING (auth.role() = 'service_role');
