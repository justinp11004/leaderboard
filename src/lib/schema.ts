import type Database from "better-sqlite3";

export function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reps (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      ghl_contact_id TEXT UNIQUE,
      name           TEXT NOT NULL,
      email          TEXT,
      avatar_url     TEXT,
      team           TEXT,
      active         INTEGER DEFAULT 1,
      created_at     TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      rep_id           INTEGER NOT NULL REFERENCES reps(id),
      submitted_at     TEXT NOT NULL,
      calls_made       INTEGER DEFAULT 0,
      appointments_set INTEGER DEFAULT 0,
      deals_closed     INTEGER DEFAULT 0,
      revenue          REAL DEFAULT 0,
      follow_ups       INTEGER DEFAULT 0,
      proposals_sent   INTEGER DEFAULT 0,
      raw_payload      TEXT,
      created_at       TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS period_summaries (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      rep_id           INTEGER NOT NULL REFERENCES reps(id),
      period_type      TEXT NOT NULL,
      period_start     TEXT NOT NULL,
      period_end       TEXT NOT NULL,
      calls_made       INTEGER DEFAULT 0,
      appointments_set INTEGER DEFAULT 0,
      deals_closed     INTEGER DEFAULT 0,
      revenue          REAL DEFAULT 0,
      follow_ups       INTEGER DEFAULT 0,
      proposals_sent   INTEGER DEFAULT 0,
      total_score      REAL DEFAULT 0,
      updated_at       TEXT DEFAULT (datetime('now')),
      UNIQUE(rep_id, period_type, period_start)
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_rep_date
      ON submissions(rep_id, submitted_at);

    CREATE INDEX IF NOT EXISTS idx_summaries_period
      ON period_summaries(period_type, period_start, total_score DESC);
  `);
}
