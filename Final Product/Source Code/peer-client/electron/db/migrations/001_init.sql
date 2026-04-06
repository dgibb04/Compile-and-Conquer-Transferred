PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS migrations (
  id TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS local_files (
  path TEXT PRIMARY KEY,
  hash TEXT,
  size INTEGER,
  mtime_ms INTEGER,
  metadata_json TEXT,
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_local_files_hash ON local_files(hash);

CREATE TABLE IF NOT EXISTS cached_files (
  hash TEXT PRIMARY KEY,
  blob BLOB,
  size INTEGER,
  source_peer_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS transfer_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  direction TEXT NOT NULL, -- 'upload' | 'download'
  path TEXT,
  hash TEXT,
  peer_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued', -- queued|in_progress|done|failed
  priority INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_transfer_queue_status ON transfer_queue(status);