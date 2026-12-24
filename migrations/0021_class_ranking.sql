CREATE TABLE IF NOT EXISTS hidden_class_rankings (
  class_id TEXT PRIMARY KEY REFERENCES kidscade_classes(id) ON DELETE CASCADE
);
