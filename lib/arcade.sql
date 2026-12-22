CREATE TABLE IF NOT EXISTS arcade_rounds (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL CHECK(game IN ('sum','relay','signal')),
  day INTEGER NOT NULL,
  started INTEGER NOT NULL,
  score INTEGER,
  handle TEXT COLLATE NOCASE,
  published INTEGER
);
CREATE INDEX IF NOT EXISTS arcade_unfinished ON arcade_rounds(started) WHERE published IS NULL;
CREATE INDEX IF NOT EXISTS arcade_best ON arcade_rounds(game,day,handle,score) WHERE published IS NOT NULL;
