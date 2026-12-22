-- Anonymous browser rewards, separate from student identity and account saves.
CREATE TABLE IF NOT EXISTS guest_sprout_events (
  guest_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  week_key TEXT NOT NULL,
  power INTEGER NOT NULL CHECK (power BETWEEN 1 AND 500),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (guest_id, event_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS guest_sprout_recent ON guest_sprout_events(guest_id,created_at);
