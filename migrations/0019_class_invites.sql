-- One active code per classroom. Reissue retires its receipts, not the students.
CREATE TABLE IF NOT EXISTS class_invites (
  class_id TEXT PRIMARY KEY REFERENCES kidscade_classes(id) ON DELETE CASCADE,
  digest TEXT NOT NULL UNIQUE,
  capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 50),
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS class_join_receipts (
  digest TEXT NOT NULL REFERENCES class_invites(digest) ON DELETE CASCADE,
  request_hash TEXT NOT NULL,
  PRIMARY KEY(digest,request_hash)
) WITHOUT ROWID;
-- Fixed set of rate buckets, no raw network addresses.
CREATE TABLE IF NOT EXISTS class_join_rates (
  bucket INTEGER PRIMARY KEY, minute INTEGER NOT NULL, attempts INTEGER NOT NULL
);
