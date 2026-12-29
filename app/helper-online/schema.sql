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
