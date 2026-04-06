CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('member', 'student', 'ta', 'instructor', 'admin')),
    mfa_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mfa_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    purpose TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS files (
  id SERIAL PRIMARY KEY,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  data BYTEA NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT,
  project_id TEXT,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'group', 'public')),
  -- Encryption metadata
  encrypted BOOLEAN NOT NULL DEFAULT TRUE,
  encryption_algorithm TEXT DEFAULT 'aes-256-gcm',
  encryption_iv TEXT,
  encryption_tag TEXT,
  file_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS file_tags (
  id SERIAL PRIMARY KEY,
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(file_id, tag)
);

CREATE TABLE IF NOT EXISTS file_versions (
  id SERIAL PRIMARY KEY,
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  data BYTEA NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  change_notes TEXT,
  -- Encryption metadata for versioned files
  encrypted BOOLEAN NOT NULL DEFAULT TRUE,
  encryption_algorithm TEXT DEFAULT 'aes-256-gcm',
  encryption_iv TEXT,
  encryption_tag TEXT,
  file_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);


-- express-session store
CREATE TABLE IF NOT EXISTS session (
    sid TEXT PRIMARY KEY,
    sess JSON NOT NULL,
    expire TIMESTAMPTZ NOT NULL
);

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  password_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS groups_owner_name_unique
  ON groups (owner_id, LOWER(name));

CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_files (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (group_id, file_id),
  UNIQUE(file_id)
);

-- Group-level role permissions (nullable booleans allow override/unspecified)
CREATE TABLE IF NOT EXISTS group_role_permissions (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  can_view BOOLEAN,
  can_upload BOOLEAN,
  can_overwrite BOOLEAN,
  can_delete_file BOOLEAN,
  can_manage_members BOOLEAN,
  can_invite BOOLEAN,
  can_delete_group BOOLEAN,
  PRIMARY KEY (group_id, role)
);

-- Group-level user overrides
CREATE TABLE IF NOT EXISTS group_user_permissions (
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  can_view BOOLEAN,
  can_upload BOOLEAN,
  can_overwrite BOOLEAN,
  can_delete_file BOOLEAN,
  can_manage_members BOOLEAN,
  can_invite BOOLEAN,
  can_delete_group BOOLEAN,
  PRIMARY KEY (group_id, user_id)
);

-- File-level role permissions (higher priority than group defaults)
CREATE TABLE IF NOT EXISTS group_file_role_permissions (
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  can_view BOOLEAN,
  can_overwrite BOOLEAN,
  can_delete_file BOOLEAN,
  PRIMARY KEY (file_id, role)
);

-- File-level user overrides (highest priority)
CREATE TABLE IF NOT EXISTS group_file_user_permissions (
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  can_view BOOLEAN,
  can_overwrite BOOLEAN,
  can_delete_file BOOLEAN,
  PRIMARY KEY (file_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  inviter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id UUID REFERENCES users(id) ON DELETE CASCADE,
  invitee_email TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'pending',
  token TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- Peer discovery and file availability tracking
CREATE TABLE IF NOT EXISTS peers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_id TEXT NOT NULL UNIQUE,
  online_status BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS peer_files (
  id SERIAL PRIMARY KEY,
  peer_id UUID NOT NULL REFERENCES peers(id) ON DELETE CASCADE,
  file_id SERIAL NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(peer_id, file_id)
);

-- Active collaboration sessions
CREATE TABLE IF NOT EXISTS active_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_id UUID REFERENCES peers(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(room_id, user_id)
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_active_sessions_room_user ON active_sessions(room_id, user_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_user ON active_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON group_members(user_id);

-- Data integrity: constrain group_members.role to valid values
ALTER TABLE group_members
  ADD CONSTRAINT group_members_role_check
  CHECK (role IN ('owner', 'admin', 'instructor', 'ta', 'student', 'member'));

-- Insert Test User
INSERT INTO users (full_name, email, password_hash, role, mfa_enabled)
VALUES ('Test User', 'test@example.com', '$2b$10$80olDXvbSgh554o7YW0m5OAW83WUj2cbC6nbwzNdtp.hMFaIa2NqO', 'student', FALSE)
ON CONFLICT (email) DO UPDATE 
SET
  full_name = EXCLUDED.full_name,
  password_hash = EXCLUDED.password_hash,
  role = EXCLUDED.role,
  mfa_enabled = FALSE;
