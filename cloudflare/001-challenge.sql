CREATE TABLE IF NOT EXISTS challenge_owners (
  alias TEXT PRIMARY KEY, owner_hash TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS challenge_best (
  alias TEXT PRIMARY KEY, nickname TEXT NOT NULL, correct INTEGER NOT NULL, accuracy_bp INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS challenge_rank ON challenge_best(correct DESC, accuracy_bp DESC, alias);
CREATE TABLE IF NOT EXISTS challenge_best_by_owner (
  owner_hash TEXT PRIMARY KEY, nickname TEXT NOT NULL, correct INTEGER NOT NULL, accuracy_bp INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS challenge_owner_rank ON challenge_best_by_owner(correct DESC, accuracy_bp DESC, owner_hash);
INSERT OR IGNORE INTO challenge_best_by_owner(owner_hash,nickname,correct,accuracy_bp)
SELECT o.owner_hash,b.nickname,b.correct,b.accuracy_bp FROM challenge_best b JOIN challenge_owners o ON o.alias=b.alias;
CREATE TABLE IF NOT EXISTS challenge_plays (id TEXT PRIMARY KEY) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS challenge_totals (
  id INTEGER PRIMARY KEY CHECK(id = 1), plays INTEGER NOT NULL
);
INSERT OR IGNORE INTO challenge_totals VALUES(1, 0);
CREATE TRIGGER IF NOT EXISTS challenge_count_play AFTER INSERT ON challenge_plays
BEGIN UPDATE challenge_totals SET plays = plays + 1 WHERE id = 1; END;
