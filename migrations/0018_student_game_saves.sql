-- Optional lightweight saves. One current and at most one prior snapshot.
CREATE TABLE IF NOT EXISTS student_game_saves (
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  schema_version INTEGER NOT NULL,
  payload TEXT NOT NULL CHECK(length(CAST(payload AS BLOB)) <= 1024),
  previous_schema INTEGER,
  previous_payload TEXT CHECK(length(CAST(previous_payload AS BLOB)) <= 1024),
  updated_at TEXT NOT NULL,
  PRIMARY KEY(student_id, game_id)
) WITHOUT ROWID;
