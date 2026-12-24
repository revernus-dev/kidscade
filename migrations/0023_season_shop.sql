CREATE TABLE IF NOT EXISTS season_orders (
  student_id TEXT NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
  season TEXT NOT NULL,
  item TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price>=0),
  bought INTEGER NOT NULL,
  expires INTEGER,
  PRIMARY KEY(student_id,season,item)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS season_item_owner ON season_orders(student_id,item,expires);
CREATE TABLE IF NOT EXISTS season_outfit (
  student_id TEXT PRIMARY KEY REFERENCES student_accounts(id) ON DELETE CASCADE,
  item TEXT NOT NULL,
  bought INTEGER NOT NULL
);
