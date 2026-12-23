-- The drafts: one row per item; `data` is the item as JSON (content/schema.ts). `rev` goes up with every save, so a
-- save made on an old copy can be refused.
CREATE TABLE entries (
  kind TEXT NOT NULL,
  id TEXT NOT NULL,
  position INTEGER NOT NULL,
  data TEXT NOT NULL,
  rev INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  PRIMARY KEY (kind, id)
);

-- Every published version, whole. The newest is what the site shows.
CREATE TABLE versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL
);
