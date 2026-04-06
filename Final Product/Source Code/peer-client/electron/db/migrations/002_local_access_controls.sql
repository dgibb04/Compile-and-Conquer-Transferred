CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS local_share_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_path TEXT NOT NULL UNIQUE,
  target_type TEXT NOT NULL DEFAULT 'file' CHECK (target_type IN ('file', 'folder')),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public', 'group')),
  all_groups INTEGER NOT NULL DEFAULT 0 CHECK (all_groups IN (0, 1)),
  groups_json TEXT,
  include_children INTEGER NOT NULL DEFAULT 0 CHECK (include_children IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_local_share_rules_target_path
  ON local_share_rules(target_path);
