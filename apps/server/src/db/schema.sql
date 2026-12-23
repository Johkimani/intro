CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;
SET search_path TO public, extensions;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE,
  password_hash TEXT,
  display_name TEXT NOT NULL,
  is_guest BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_calibrations (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  target_language TEXT NOT NULL DEFAULT 'en-US',
  cefr_level TEXT NOT NULL DEFAULT 'B1-B2',
  confidence_mode TEXT NOT NULL DEFAULT 'balanced',
  preferred_voice TEXT NOT NULL DEFAULT 'Kore',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en-US',
  source_language TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS material_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  content TEXT NOT NULL,
  source_content TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  prep_card JSONB,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Upgrade databases created before translated materials were introduced.
ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS source_language TEXT;

ALTER TABLE material_chunks
  ADD COLUMN IF NOT EXISTS source_content TEXT;

CREATE INDEX IF NOT EXISTS material_chunks_material_idx
  ON material_chunks (material_id, chunk_index);

CREATE INDEX IF NOT EXISTS material_chunks_embedding_idx
  ON material_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en-US',
  cefr_level TEXT NOT NULL,
  confidence_mode TEXT NOT NULL,
  session_mode TEXT NOT NULL,
  sub_mode TEXT NOT NULL,
  scenario_id TEXT,
  material_id UUID REFERENCES materials(id) ON DELETE SET NULL,
  chunk_id UUID REFERENCES material_chunks(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  active_context TEXT NOT NULL,
  target_vocab JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS session_turns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  transcript TEXT NOT NULL,
  word_count INTEGER NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS session_turns_session_idx
  ON session_turns (session_id, created_at);

CREATE TABLE IF NOT EXISTS scorecards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID UNIQUE NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wpm INTEGER NOT NULL DEFAULT 0,
  total_user_words INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  filler_count INTEGER NOT NULL DEFAULT 0,
  fluency_score INTEGER NOT NULL DEFAULT 0,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mistake_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
  language TEXT NOT NULL DEFAULT 'en-US',
  category TEXT NOT NULL,
  pattern TEXT NOT NULL,
  example TEXT NOT NULL,
  correction TEXT NOT NULL,
  occurrences INTEGER NOT NULL DEFAULT 1,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mistake_logs_user_idx
  ON mistake_logs (user_id, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS user_topic_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en-US',
  scenario_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT true,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, scenario_id)
);
