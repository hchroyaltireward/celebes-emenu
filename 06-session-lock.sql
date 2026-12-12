BEGIN;
ALTER TABLE em_users
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS session_device text,
  ADD COLUMN IF NOT EXISTS session_at timestamptz;
COMMIT;

