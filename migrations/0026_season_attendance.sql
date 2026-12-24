CREATE TABLE IF NOT EXISTS season_attendance (
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  day TEXT NOT NULL,
  points INTEGER NOT NULL CHECK(points > 0),
  PRIMARY KEY(student_id, season, day)
) WITHOUT ROWID;
