import type Database from "better-sqlite3";

export function initSchema(db: Database.Database) {
  db.exec(`
    -- Sales reps / team members
    CREATE TABLE IF NOT EXISTS reps (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      ghl_contact_id TEXT UNIQUE,
      name           TEXT NOT NULL,
      email          TEXT,
      avatar_url     TEXT,
      team           TEXT,
      role           TEXT,  -- acquisitions, dispositions, cold_caller, closer
      active         INTEGER DEFAULT 1,
      created_at     TEXT DEFAULT (datetime('now'))
    );

    -- Quarterly revenue goals (Part 1: Reverse Engineering Revenue)
    CREATE TABLE IF NOT EXISTS quarterly_goals (
      id                        INTEGER PRIMARY KEY AUTOINCREMENT,
      quarter                   TEXT NOT NULL UNIQUE, -- '2024-Q1'
      realized_revenue_goal     REAL NOT NULL,
      successful_close_ratio    REAL NOT NULL,        -- 0.65 = 65%
      avg_deal_size             REAL NOT NULL,
      offers_per_contract       INTEGER NOT NULL,
      leads_per_contract        INTEGER NOT NULL,
      -- Computed: stored for fast reads
      lockup_amount             REAL NOT NULL,
      contracts_needed          REAL NOT NULL,
      quarterly_offers_needed   REAL NOT NULL,
      quarterly_leads_needed    REAL NOT NULL,
      monthly_revenue           REAL NOT NULL,
      monthly_projected_revenue REAL NOT NULL,
      monthly_contracts         REAL NOT NULL,
      monthly_offers            REAL NOT NULL,
      monthly_leads             REAL NOT NULL,
      weekly_revenue            REAL NOT NULL,
      weekly_projected_revenue  REAL NOT NULL,
      weekly_contracts          REAL NOT NULL,
      weekly_offers             REAL NOT NULL,
      weekly_leads              REAL NOT NULL,
      created_at                TEXT DEFAULT (datetime('now'))
    );

    -- Daily KPI submissions from GHL form
    CREATE TABLE IF NOT EXISTS daily_kpis (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      rep_id                INTEGER NOT NULL REFERENCES reps(id),
      date                  TEXT NOT NULL,
      -- Cold Call
      calls_made            INTEGER DEFAULT 0,
      contacts_made         INTEGER DEFAULT 0,
      avg_call_time_seconds INTEGER DEFAULT 0,
      -- SMS
      sms_sent              INTEGER DEFAULT 0,
      sms_delivered         INTEGER DEFAULT 0,
      sms_positive_responses INTEGER DEFAULT 0,
      sms_optouts           INTEGER DEFAULT 0,
      -- Acquisition Activity
      follow_ups_set        INTEGER DEFAULT 0,
      qualification_calls   INTEGER DEFAULT 0,
      offers_made           INTEGER DEFAULT 0,
      contracts_signed      INTEGER DEFAULT 0,
      revenue_contracted    REAL DEFAULT 0,
      -- PPC
      ppc_spend             REAL DEFAULT 0,
      ppc_clicks            INTEGER DEFAULT 0,
      ppc_leads             INTEGER DEFAULT 0,
      -- Direct Mail
      dm_letters_sent       INTEGER DEFAULT 0,
      dm_responses          INTEGER DEFAULT 0,
      dm_follow_ups         INTEGER DEFAULT 0,
      -- Closed Deals
      deals_closed          INTEGER DEFAULT 0,
      revenue_closed        REAL DEFAULT 0,
      -- Raw webhook payload
      raw_payload           TEXT,
      created_at            TEXT DEFAULT (datetime('now'))
    );

    -- Marketing spend tracking (Part 2)
    CREATE TABLE IF NOT EXISTS marketing_spend (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      marketing_type      TEXT NOT NULL,
      source_of_funds     TEXT,
      date_spent          TEXT NOT NULL,
      amount_spent        REAL NOT NULL,
      spend_breakdown     TEXT,
      pct_of_total_spend  REAL DEFAULT 0,
      leads_generated     INTEGER DEFAULT 0,
      period              TEXT NOT NULL, -- quarter label or month
      created_at          TEXT DEFAULT (datetime('now'))
    );

    -- Deal tracking (Part 4)
    CREATE TABLE IF NOT EXISTS deals (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      rep_id            INTEGER NOT NULL REFERENCES reps(id),
      property_address  TEXT,
      marketing_channel TEXT,
      exit_strategy     TEXT,
      date_contracted   TEXT NOT NULL,
      status            TEXT DEFAULT 'contracted', -- contracted, closed, lost
      date_closed       TEXT,
      days_until_coe    INTEGER,
      projected_profit  REAL DEFAULT 0,
      realized_profit   REAL DEFAULT 0,
      loss_reason       TEXT,
      created_at        TEXT DEFAULT (datetime('now'))
    );

    -- Marketing ROI - end of cycle (Part 2.2)
    CREATE TABLE IF NOT EXISTS marketing_roi (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      quarter             TEXT NOT NULL,
      marketing_type      TEXT NOT NULL,
      marketing_spent     REAL DEFAULT 0,
      leads_generated     INTEGER DEFAULT 0,
      closed_contracts    INTEGER DEFAULT 0,
      profit_per_contract REAL DEFAULT 0,
      total_profit        REAL DEFAULT 0,
      cost_per_lead       REAL DEFAULT 0,
      leads_per_contract  REAL DEFAULT 0,
      cost_per_contract   REAL DEFAULT 0,
      final_roi           REAL DEFAULT 0,
      created_at          TEXT DEFAULT (datetime('now')),
      UNIQUE(quarter, marketing_type)
    );

    -- Period summary cache for leaderboard speed
    CREATE TABLE IF NOT EXISTS period_summaries (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      rep_id                INTEGER NOT NULL REFERENCES reps(id),
      period_type           TEXT NOT NULL,  -- weekly, monthly, quarterly
      period_start          TEXT NOT NULL,
      period_end            TEXT NOT NULL,
      -- Aggregated Process KPIs
      calls_made            INTEGER DEFAULT 0,
      contacts_made         INTEGER DEFAULT 0,
      sms_sent              INTEGER DEFAULT 0,
      sms_delivered         INTEGER DEFAULT 0,
      sms_positive_responses INTEGER DEFAULT 0,
      sms_optouts           INTEGER DEFAULT 0,
      follow_ups_set        INTEGER DEFAULT 0,
      dm_letters_sent       INTEGER DEFAULT 0,
      dm_responses          INTEGER DEFAULT 0,
      dm_follow_ups         INTEGER DEFAULT 0,
      -- Aggregated Performance KPIs
      qualification_calls   INTEGER DEFAULT 0,
      offers_made           INTEGER DEFAULT 0,
      contracts_signed      INTEGER DEFAULT 0,
      revenue_contracted    REAL DEFAULT 0,
      -- Aggregated Profit KPIs
      deals_closed          INTEGER DEFAULT 0,
      revenue_closed        REAL DEFAULT 0,
      -- PPC
      ppc_spend             REAL DEFAULT 0,
      ppc_clicks            INTEGER DEFAULT 0,
      ppc_leads             INTEGER DEFAULT 0,
      -- Scores
      process_score         REAL DEFAULT 0,
      performance_score     REAL DEFAULT 0,
      profit_score          REAL DEFAULT 0,
      updated_at            TEXT DEFAULT (datetime('now')),
      UNIQUE(rep_id, period_type, period_start)
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_daily_kpis_rep_date
      ON daily_kpis(rep_id, date);
    CREATE INDEX IF NOT EXISTS idx_deals_rep_status
      ON deals(rep_id, status);
    CREATE INDEX IF NOT EXISTS idx_deals_date
      ON deals(date_contracted);
    CREATE INDEX IF NOT EXISTS idx_summaries_period
      ON period_summaries(period_type, period_start);
    CREATE INDEX IF NOT EXISTS idx_marketing_spend_period
      ON marketing_spend(period, marketing_type);
    CREATE INDEX IF NOT EXISTS idx_marketing_roi_quarter
      ON marketing_roi(quarter);
  `);
}
