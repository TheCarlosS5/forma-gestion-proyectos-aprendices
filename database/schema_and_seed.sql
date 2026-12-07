-- ============================================================================
-- Forma · Plataforma de Seguimiento de Proyectos de Aprendices (Proyecto 11)
-- Esquema SQL de 14 tablas para PostgreSQL (14 - 19 / pgAdmin 4)
-- ============================================================================
-- Uso recomendado en PostgreSQL:
--   CREATE DATABASE forma;
--   \c forma
--   \i database/schema_and_seed.sql
--
-- Nota: Si ejecutas la aplicación Node.js, esta aplica server/schema.sql y
--       server/seed.js automáticamente sobre DATABASE_URL o PGlite local.
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text UNIQUE NOT NULL,
  role text NOT NULL CHECK (role IN ('instructor', 'learner')),
  initials text NOT NULL,
  color text NOT NULL,
  password_hash text NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS teams (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  color text NOT NULL
);

CREATE TABLE IF NOT EXISTS team_members (
  team_id text REFERENCES teams ON DELETE CASCADE,
  user_id text REFERENCES users ON DELETE CASCADE,
  responsibility text NOT NULL,
  PRIMARY KEY (team_id, user_id)
);

CREATE TABLE IF NOT EXISTS projects (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  team_id text NOT NULL REFERENCES teams,
  due_date date,
  color text NOT NULL,
  icon text NOT NULL,
  status text NOT NULL CHECK (status IN ('active', 'paused', 'completed')),
  ficha text NOT NULL DEFAULT '',
  sprint text NOT NULL DEFAULT 'Sprint 1',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS ficha text NOT NULL DEFAULT '';
ALTER TABLE projects ADD COLUMN IF NOT EXISTS sprint text NOT NULL DEFAULT 'Sprint 1';

CREATE TABLE IF NOT EXISTS tasks (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES projects ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'in_progress', 'review', 'completed')),
  priority text NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  assignee_id text REFERENCES users ON DELETE SET NULL,
  due_date date,
  blocked_reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS task_comments (
  id text PRIMARY KEY,
  task_id text NOT NULL REFERENCES tasks ON DELETE CASCADE,
  author_id text NOT NULL REFERENCES users,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deliverables (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES projects ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  due_date date
);

CREATE TABLE IF NOT EXISTS evidences (
  id text PRIMARY KEY,
  deliverable_id text NOT NULL REFERENCES deliverables ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  url text,
  file_name text,
  mime_type text,
  file_data bytea,
  status text NOT NULL CHECK (status IN ('submitted', 'approved', 'changes_requested')),
  author_id text NOT NULL REFERENCES users,
  created_at timestamptz NOT NULL DEFAULT now(),
  review_note text NOT NULL DEFAULT '',
  CHECK ((url IS NULL AND file_data IS NOT NULL) OR (url IS NOT NULL AND file_data IS NULL))
);

CREATE TABLE IF NOT EXISTS evidence_reviews (
  id text PRIMARY KEY,
  evidence_id text NOT NULL REFERENCES evidences ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('approved', 'changes_requested')),
  review_note text NOT NULL,
  reviewer_id text NOT NULL REFERENCES users,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES projects ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users,
  kind text NOT NULL,
  message text NOT NULL,
  task_id text REFERENCES tasks ON DELETE SET NULL,
  next_status text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_drafts (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES projects ON DELETE CASCADE,
  author_id text NOT NULL REFERENCES users,
  kind text NOT NULL CHECK (kind IN ('story', 'summary')),
  text text NOT NULL,
  prompt text NOT NULL DEFAULT '',
  model text NOT NULL DEFAULT 'local-template',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE ai_drafts ADD COLUMN IF NOT EXISTS prompt text NOT NULL DEFAULT '';
ALTER TABLE ai_drafts ADD COLUMN IF NOT EXISTS model text NOT NULL DEFAULT 'local-template';

CREATE TABLE IF NOT EXISTS app_metadata (key text PRIMARY KEY);

CREATE TABLE IF NOT EXISTS app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tasks_project_idx ON tasks (project_id);
CREATE INDEX IF NOT EXISTS task_comments_task_idx ON task_comments (task_id, created_at ASC);
CREATE INDEX IF NOT EXISTS projects_team_idx ON projects (team_id);
CREATE INDEX IF NOT EXISTS deliverables_project_idx ON deliverables (project_id);
CREATE INDEX IF NOT EXISTS evidences_deliverable_idx ON evidences (deliverable_id);
CREATE INDEX IF NOT EXISTS activity_project_date_idx ON activity (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members (user_id, team_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_evidence_reviews_evidence ON evidence_reviews (evidence_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_drafts_project ON ai_drafts (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks (assignee_id);
CREATE INDEX IF NOT EXISTS idx_activity_task ON activity (task_id);
CREATE INDEX IF NOT EXISTS idx_evidences_author ON evidences (author_id);

-- Para cargar los usuarios con hashes scrypt seguros y los proyectos ADSO reales:
-- Ejecuta desde la raíz del proyecto:
--   npm.cmd run db:setup
