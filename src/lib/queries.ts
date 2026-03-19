import { getDb } from "./db";
import {
  calculateScore,
  getWeekStart,
  getWeekEnd,
  getMonthStart,
  getMonthEnd,
  getPreviousPeriodStart,
} from "./kpi-calculator";
import type {
  Rep,
  KpiMetrics,
  LeaderboardEntry,
  PeriodType,
} from "./types";

// ── Reps ──────────────────────────────────────────────────

export function upsertRep(data: {
  ghl_contact_id: string | null;
  name: string;
  email: string | null;
}): Rep {
  const db = getDb();

  if (data.ghl_contact_id) {
    const existing = db
      .prepare("SELECT * FROM reps WHERE ghl_contact_id = ?")
      .get(data.ghl_contact_id) as Rep | undefined;

    if (existing) {
      db.prepare("UPDATE reps SET name = ?, email = COALESCE(?, email) WHERE id = ?").run(
        data.name,
        data.email,
        existing.id
      );
      return { ...existing, name: data.name, email: data.email ?? existing.email };
    }
  }

  // Try matching by email
  if (data.email) {
    const existing = db
      .prepare("SELECT * FROM reps WHERE email = ?")
      .get(data.email) as Rep | undefined;

    if (existing) {
      db.prepare(
        "UPDATE reps SET name = ?, ghl_contact_id = COALESCE(?, ghl_contact_id) WHERE id = ?"
      ).run(data.name, data.ghl_contact_id, existing.id);
      return { ...existing, name: data.name };
    }
  }

  // Create new rep
  const result = db
    .prepare("INSERT INTO reps (ghl_contact_id, name, email) VALUES (?, ?, ?)")
    .run(data.ghl_contact_id, data.name, data.email);

  return db.prepare("SELECT * FROM reps WHERE id = ?").get(result.lastInsertRowid) as Rep;
}

export function getAllReps(): Rep[] {
  return getDb().prepare("SELECT * FROM reps WHERE active = 1 ORDER BY name").all() as Rep[];
}

// ── Submissions ───────────────────────────────────────────

export function insertSubmission(
  repId: number,
  metrics: KpiMetrics,
  submittedAt: string,
  rawPayload: string | null
): number {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO submissions (rep_id, submitted_at, calls_made, appointments_set,
        deals_closed, revenue, follow_ups, proposals_sent, raw_payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      repId,
      submittedAt,
      metrics.calls_made,
      metrics.appointments_set,
      metrics.deals_closed,
      metrics.revenue,
      metrics.follow_ups,
      metrics.proposals_sent,
      rawPayload
    );
  return result.lastInsertRowid as number;
}

// ── Period Summaries ──────────────────────────────────────

export function recalculatePeriodSummary(
  repId: number,
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string
) {
  const db = getDb();

  const row = db
    .prepare(
      `SELECT
        COALESCE(SUM(calls_made), 0) as calls_made,
        COALESCE(SUM(appointments_set), 0) as appointments_set,
        COALESCE(SUM(deals_closed), 0) as deals_closed,
        COALESCE(SUM(revenue), 0) as revenue,
        COALESCE(SUM(follow_ups), 0) as follow_ups,
        COALESCE(SUM(proposals_sent), 0) as proposals_sent
       FROM submissions
       WHERE rep_id = ?
         AND submitted_at >= ?
         AND submitted_at <= ? || 'T23:59:59Z'`
    )
    .get(repId, periodStart, periodEnd) as KpiMetrics;

  const totalScore = calculateScore(row);

  db.prepare(
    `INSERT INTO period_summaries
       (rep_id, period_type, period_start, period_end,
        calls_made, appointments_set, deals_closed, revenue,
        follow_ups, proposals_sent, total_score, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(rep_id, period_type, period_start) DO UPDATE SET
       period_end = excluded.period_end,
       calls_made = excluded.calls_made,
       appointments_set = excluded.appointments_set,
       deals_closed = excluded.deals_closed,
       revenue = excluded.revenue,
       follow_ups = excluded.follow_ups,
       proposals_sent = excluded.proposals_sent,
       total_score = excluded.total_score,
       updated_at = excluded.updated_at`
  ).run(
    repId,
    periodType,
    periodStart,
    periodEnd,
    row.calls_made,
    row.appointments_set,
    row.deals_closed,
    row.revenue,
    row.follow_ups,
    row.proposals_sent,
    totalScore
  );
}

export function recalculateAllPeriods(repId: number, submittedAt: string) {
  const date = new Date(submittedAt);
  const weekStart = getWeekStart(date);
  const weekEnd = getWeekEnd(weekStart);
  const monthStart = getMonthStart(date);
  const monthEnd = getMonthEnd(monthStart);

  recalculatePeriodSummary(repId, "weekly", weekStart, weekEnd);
  recalculatePeriodSummary(repId, "monthly", monthStart, monthEnd);
}

// ── Leaderboard Queries ──────────────────────────────────

export function getLeaderboard(
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string
): LeaderboardEntry[] {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT
        ps.rep_id,
        r.name, r.email, r.team, r.avatar_url,
        ps.calls_made, ps.appointments_set, ps.deals_closed,
        ps.revenue, ps.follow_ups, ps.proposals_sent,
        ps.total_score
       FROM period_summaries ps
       JOIN reps r ON r.id = ps.rep_id
       WHERE ps.period_type = ?
         AND ps.period_start = ?
         AND r.active = 1
       ORDER BY ps.total_score DESC`
    )
    .all(periodType, periodStart) as Array<{
    rep_id: number;
    name: string;
    email: string | null;
    team: string | null;
    avatar_url: string | null;
    calls_made: number;
    appointments_set: number;
    deals_closed: number;
    revenue: number;
    follow_ups: number;
    proposals_sent: number;
    total_score: number;
  }>;

  // Get previous period rankings for change calculation
  const prevStart = getPreviousPeriodStart(periodType, periodStart);
  const prevRows = db
    .prepare(
      `SELECT rep_id, total_score
       FROM period_summaries
       WHERE period_type = ? AND period_start = ?
       ORDER BY total_score DESC`
    )
    .all(periodType, prevStart) as Array<{
    rep_id: number;
    total_score: number;
  }>;

  const prevRankMap = new Map<number, number>();
  prevRows.forEach((r, i) => prevRankMap.set(r.rep_id, i + 1));

  return rows.map((row, index) => {
    const currentRank = index + 1;
    const prevRank = prevRankMap.get(row.rep_id) ?? null;
    const change = prevRank !== null ? prevRank - currentRank : null;

    return {
      rank: currentRank,
      rep: {
        id: row.rep_id,
        name: row.name,
        email: row.email,
        team: row.team,
        avatar_url: row.avatar_url,
      },
      metrics: {
        calls_made: row.calls_made,
        appointments_set: row.appointments_set,
        deals_closed: row.deals_closed,
        revenue: row.revenue,
        follow_ups: row.follow_ups,
        proposals_sent: row.proposals_sent,
      },
      total_score: row.total_score,
      change,
    };
  });
}

export function getTeamTotals(
  periodType: PeriodType,
  periodStart: string
): KpiMetrics {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
        COALESCE(SUM(calls_made), 0) as calls_made,
        COALESCE(SUM(appointments_set), 0) as appointments_set,
        COALESCE(SUM(deals_closed), 0) as deals_closed,
        COALESCE(SUM(revenue), 0) as revenue,
        COALESCE(SUM(follow_ups), 0) as follow_ups,
        COALESCE(SUM(proposals_sent), 0) as proposals_sent
       FROM period_summaries ps
       JOIN reps r ON r.id = ps.rep_id
       WHERE ps.period_type = ? AND ps.period_start = ? AND r.active = 1`
    )
    .get(periodType, periodStart) as KpiMetrics;

  return row;
}
