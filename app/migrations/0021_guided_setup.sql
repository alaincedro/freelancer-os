-- Guided Setup progress is isolated by user and organization.
-- Platform Setup is tied to the verified Black Admin identity.
CREATE TABLE IF NOT EXISTS personal_guided_setup (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  state_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','completed','blocked')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, organization_id)
);

CREATE INDEX IF NOT EXISTS idx_personal_guided_setup_org
  ON personal_guided_setup(organization_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS platform_guided_setup (
  owner_user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','in_progress','completed','blocked')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS guided_setup_events (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('personal','platform')),
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'progress_saved','step_completed','assessment_completed',
    'recommendation_approved','recommendation_rejected','recommendation_deferred'
  )),
  recommendation_key TEXT,
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (
    (scope = 'personal' AND organization_id IS NOT NULL) OR
    (scope = 'platform' AND organization_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_guided_setup_events_actor
  ON guided_setup_events(actor_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_guided_setup_events_org
  ON guided_setup_events(organization_id, created_at DESC);
