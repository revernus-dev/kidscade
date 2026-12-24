CREATE TABLE IF NOT EXISTS student_google (
  subject_hash TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL UNIQUE REFERENCES student_accounts(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS google_attempts (
  nonce TEXT PRIMARY KEY NOT NULL,
  pending TEXT,
  deadline INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS google_attempt_expiry ON google_attempts(expires);
