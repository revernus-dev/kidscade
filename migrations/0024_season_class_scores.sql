CREATE TABLE IF NOT EXISTS season_class_scores (
  class_id TEXT NOT NULL REFERENCES kidscade_classes(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK(score>=0),
  PRIMARY KEY(class_id,season,student_id)
) WITHOUT ROWID;
