-- One row for each access code. Holds no transcript text. id is the SHA-256 of the code; the code itself is not kept.
CREATE TABLE IF NOT EXISTS codes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,                  -- who it was given to
  max_usd REAL NOT NULL,               -- the most this code may ever spend
  spent REAL NOT NULL DEFAULT 0,
  on_now INTEGER NOT NULL DEFAULT 1,   -- 0 switches the code off
  minute INTEGER NOT NULL DEFAULT 0,
  asked INTEGER NOT NULL DEFAULT 0
);
-- Parts given for training (share.mjs). Numbers only: no text, no names.
CREATE TABLE IF NOT EXISTS shares (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,                  -- codes.id of the sender
  done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS clips (
  share TEXT NOT NULL,
  sha TEXT NOT NULL,                   -- SHA-256 of the file, its name in the store
  size INTEGER NOT NULL,
  PRIMARY KEY (share, sha)
);
CREATE INDEX IF NOT EXISTS clips_sha ON clips (sha);
