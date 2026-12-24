-- Explicit season participation; aliases never contain a student's real name.
CREATE TABLE IF NOT EXISTS season_leaderboard_optins (
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  alias TEXT NOT NULL,
  PRIMARY KEY(student_id,season),
  UNIQUE(season,alias)
) WITHOUT ROWID;

-- Class at play time, not at the time the leaderboard is viewed.
CREATE TABLE IF NOT EXISTS season_game_class_bests (
  class_id TEXT NOT NULL REFERENCES kidscade_classes(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  game_id TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  mode TEXT NOT NULL,
  value INTEGER NOT NULL CHECK(value>=0),
  PRIMARY KEY(class_id,season,game_id,student_id,mode)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS idx_season_bests_game ON season_bests(season,game_id,student_id,mode,value);
