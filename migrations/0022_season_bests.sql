CREATE TABLE IF NOT EXISTS season_bests (
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  game_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  value INTEGER NOT NULL CHECK(value>=0),
  PRIMARY KEY(student_id,season,game_id,mode)
) WITHOUT ROWID;
