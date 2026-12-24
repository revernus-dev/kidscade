CREATE TABLE IF NOT EXISTS season_background (
  student_id TEXT PRIMARY KEY REFERENCES student_accounts(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  bought INTEGER NOT NULL,
  expires INTEGER
);
