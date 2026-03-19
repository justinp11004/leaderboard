import { getDb } from "./db";
import {
  calculateProcessScore,
  calculatePerformanceScore,
  calculateProfitScore,
  reverseEngineerGoals,
  calculateMarketingROI,
  getWeekStart,
  getWeekEnd,
  getMonthStart,
  getMonthEnd,
  getQuarterStart,
  getQuarterEnd,
  getQuarterLabel,
  getPreviousPeriodStart,
} from "./kpi-calculator";
import type {
  Rep,
  QuarterlyGoal,
  DailyKpi,
  Deal,
  MarketingSpend,
  MarketingROI,
  ProcessKpiEntry,
  PerformanceKpiEntry,
  ProfitKpiEntry,
  TeamTotals,
  PeriodType,
  MarketingChannelType,
} from "./types";

// ─── Reps ───────────────────────────────────────────────────

export function upsertRep(data: {
  ghl_contact_id: string | null;
  name: string;
  email: string | null;
  role?: string | null;
}): Rep {
  const db = getDb();

  if (data.ghl_contact_id) {
    const existing = db
      .prepare("SELECT * FROM reps WHERE ghl_contact_id = ?")
      .get(data.ghl_contact_id) as Rep | undefined;
    if (existing) {
      db.prepare("UPDATE reps SET name = ?, email = COALESCE(?, email), role = COALESCE(?, role) WHERE id = ?")
        .run(data.name, data.email, data.role ?? null, existing.id);
      return { ...existing, name: data.name, email: data.email ?? existing.email };
    }
  }

  if (data.email) {
    const existing = db
      .prepare("SELECT * FROM reps WHERE email = ?")
      .get(data.email) as Rep | undefined;
    if (existing) {
      db.prepare("UPDATE reps SET name = ?, ghl_contact_id = COALESCE(?, ghl_contact_id) WHERE id = ?")
        .run(data.name, data.ghl_contact_id, existing.id);
      return { ...existing, name: data.name };
    }
  }

  const result = db
    .prepare("INSERT INTO reps (ghl_contact_id, name, email, role) VALUES (?, ?, ?, ?)")
    .run(data.ghl_contact_id, data.name, data.email, data.role ?? null);

  return db.prepare("SELECT * FROM reps WHERE id = ?").get(result.lastInsertRowid) as Rep;
}

export function getAllReps(): Rep[] {
  return getDb().prepare("SELECT * FROM reps WHERE active = 1 ORDER BY name").all() as Rep[];
}

// ─── Quarterly Goals ────────────────────────────────────────

export function upsertQuarterlyGoal(input: {
  quarter: string;
  realized_revenue_goal: number;
  successful_close_ratio: number;
  avg_deal_size: number;
  offers_per_contract: number;
  leads_per_contract: number;
}): QuarterlyGoal {
  const db = getDb();
  const computed = reverseEngineerGoals(input);

  db.prepare(`
    INSERT INTO quarterly_goals
      (quarter, realized_revenue_goal, successful_close_ratio, avg_deal_size,
       offers_per_contract, leads_per_contract, lockup_amount, contracts_needed,
       quarterly_offers_needed, quarterly_leads_needed,
       monthly_revenue, monthly_projected_revenue, monthly_contracts, monthly_offers, monthly_leads,
       weekly_revenue, weekly_projected_revenue, weekly_contracts, weekly_offers, weekly_leads)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(quarter) DO UPDATE SET
      realized_revenue_goal = excluded.realized_revenue_goal,
      successful_close_ratio = excluded.successful_close_ratio,
      avg_deal_size = excluded.avg_deal_size,
      offers_per_contract = excluded.offers_per_contract,
      leads_per_contract = excluded.leads_per_contract,
      lockup_amount = excluded.lockup_amount,
      contracts_needed = excluded.contracts_needed,
      quarterly_offers_needed = excluded.quarterly_offers_needed,
      quarterly_leads_needed = excluded.quarterly_leads_needed,
      monthly_revenue = excluded.monthly_revenue,
      monthly_projected_revenue = excluded.monthly_projected_revenue,
      monthly_contracts = excluded.monthly_contracts,
      monthly_offers = excluded.monthly_offers,
      monthly_leads = excluded.monthly_leads,
      weekly_revenue = excluded.weekly_revenue,
      weekly_projected_revenue = excluded.weekly_projected_revenue,
      weekly_contracts = excluded.weekly_contracts,
      weekly_offers = excluded.weekly_offers,
      weekly_leads = excluded.weekly_leads
  `).run(
    input.quarter,
    input.realized_revenue_goal,
    input.successful_close_ratio,
    input.avg_deal_size,
    input.offers_per_contract,
    input.leads_per_contract,
    computed.lockup_amount,
    computed.contracts_needed,
    computed.quarterly_offers_needed,
    computed.quarterly_leads_needed,
    computed.monthly_revenue,
    computed.monthly_projected_revenue,
    computed.monthly_contracts,
    computed.monthly_offers,
    computed.monthly_leads,
    computed.weekly_revenue,
    computed.weekly_projected_revenue,
    computed.weekly_contracts,
    computed.weekly_offers,
    computed.weekly_leads,
  );

  return db.prepare("SELECT * FROM quarterly_goals WHERE quarter = ?").get(input.quarter) as QuarterlyGoal;
}

export function getQuarterlyGoal(quarter: string): QuarterlyGoal | null {
  return (getDb().prepare("SELECT * FROM quarterly_goals WHERE quarter = ?").get(quarter) as QuarterlyGoal) ?? null;
}

export function getAllQuarterlyGoals(): QuarterlyGoal[] {
  return getDb().prepare("SELECT * FROM quarterly_goals ORDER BY quarter DESC").all() as QuarterlyGoal[];
}

// ─── Daily KPIs ─────────────────────────────────────────────

export function insertDailyKpi(
  repId: number,
  data: Omit<DailyKpi, "id" | "rep_id" | "created_at">,
  rawPayload: string | null
): number {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO daily_kpis
      (rep_id, date, calls_made, contacts_made, avg_call_time_seconds,
       sms_sent, sms_delivered, sms_positive_responses, sms_optouts,
       follow_ups_set, qualification_calls, offers_made, contracts_signed, revenue_contracted,
       ppc_spend, ppc_clicks, ppc_leads,
       dm_letters_sent, dm_responses, dm_follow_ups,
       deals_closed, revenue_closed, raw_payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    repId, data.date,
    data.calls_made, data.contacts_made, data.avg_call_time_seconds,
    data.sms_sent, data.sms_delivered, data.sms_positive_responses, data.sms_optouts,
    data.follow_ups_set, data.qualification_calls, data.offers_made,
    data.contracts_signed, data.revenue_contracted,
    data.ppc_spend, data.ppc_clicks, data.ppc_leads,
    data.dm_letters_sent, data.dm_responses, data.dm_follow_ups,
    data.deals_closed, data.revenue_closed,
    rawPayload,
  );
  return result.lastInsertRowid as number;
}

// ─── Deals ──────────────────────────────────────────────────

export function insertDeal(data: Omit<Deal, "id" | "created_at">): number {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO deals
      (rep_id, property_address, marketing_channel, exit_strategy,
       date_contracted, status, date_closed, days_until_coe,
       projected_profit, realized_profit, loss_reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.rep_id, data.property_address, data.marketing_channel, data.exit_strategy,
    data.date_contracted, data.status, data.date_closed, data.days_until_coe,
    data.projected_profit, data.realized_profit, data.loss_reason,
  );
  return result.lastInsertRowid as number;
}

export function updateDeal(id: number, data: Partial<Deal>) {
  const db = getDb();
  const fields: string[] = [];
  const values: unknown[] = [];
  for (const [key, val] of Object.entries(data)) {
    if (key !== "id" && key !== "created_at" && val !== undefined) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
  }
  if (fields.length === 0) return;
  values.push(id);
  db.prepare(`UPDATE deals SET ${fields.join(", ")} WHERE id = ?`).run(...values);
}

export function getDeals(filters?: { rep_id?: number; status?: string; quarter?: string }): Deal[] {
  const db = getDb();
  let sql = "SELECT * FROM deals WHERE 1=1";
  const params: unknown[] = [];
  if (filters?.rep_id) { sql += " AND rep_id = ?"; params.push(filters.rep_id); }
  if (filters?.status) { sql += " AND status = ?"; params.push(filters.status); }
  if (filters?.quarter) {
    const d = new Date(filters.quarter.replace(/Q(\d)/, (_, q: string) => {
      const m = (parseInt(q) - 1) * 3 + 1;
      return String(m).padStart(2, "0");
    }) + "-01T00:00:00Z");
    const start = getQuarterStart(d);
    const end = getQuarterEnd(start);
    sql += " AND date_contracted >= ? AND date_contracted <= ?";
    params.push(start, end);
  }
  sql += " ORDER BY date_contracted DESC";
  return db.prepare(sql).all(...params) as Deal[];
}

// ─── Marketing Spend ────────────────────────────────────────

export function insertMarketingSpend(data: Omit<MarketingSpend, "id" | "created_at">): number {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO marketing_spend
      (marketing_type, source_of_funds, date_spent, amount_spent,
       spend_breakdown, pct_of_total_spend, leads_generated, period)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.marketing_type, data.source_of_funds, data.date_spent,
    data.amount_spent, data.spend_breakdown, data.pct_of_total_spend,
    data.leads_generated, data.period,
  );
  return result.lastInsertRowid as number;
}

export function getMarketingSpend(period: string): MarketingSpend[] {
  return getDb().prepare(
    "SELECT * FROM marketing_spend WHERE period = ? ORDER BY date_spent DESC"
  ).all(period) as MarketingSpend[];
}

// ─── Marketing ROI ──────────────────────────────────────────

export function upsertMarketingROI(data: {
  quarter: string;
  marketing_type: MarketingChannelType;
  marketing_spent: number;
  leads_generated: number;
  closed_contracts: number;
  profit_per_contract: number;
}): MarketingROI {
  const db = getDb();
  const computed = calculateMarketingROI(data);

  db.prepare(`
    INSERT INTO marketing_roi
      (quarter, marketing_type, marketing_spent, leads_generated,
       closed_contracts, profit_per_contract, total_profit,
       cost_per_lead, leads_per_contract, cost_per_contract, final_roi)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(quarter, marketing_type) DO UPDATE SET
      marketing_spent = excluded.marketing_spent,
      leads_generated = excluded.leads_generated,
      closed_contracts = excluded.closed_contracts,
      profit_per_contract = excluded.profit_per_contract,
      total_profit = excluded.total_profit,
      cost_per_lead = excluded.cost_per_lead,
      leads_per_contract = excluded.leads_per_contract,
      cost_per_contract = excluded.cost_per_contract,
      final_roi = excluded.final_roi
  `).run(
    data.quarter, data.marketing_type, data.marketing_spent,
    data.leads_generated, data.closed_contracts, data.profit_per_contract,
    computed.total_profit, computed.cost_per_lead, computed.leads_per_contract,
    computed.cost_per_contract, computed.final_roi,
  );

  return db.prepare(
    "SELECT * FROM marketing_roi WHERE quarter = ? AND marketing_type = ?"
  ).get(data.quarter, data.marketing_type) as MarketingROI;
}

export function getMarketingROI(quarter: string): MarketingROI[] {
  return getDb().prepare(
    "SELECT * FROM marketing_roi WHERE quarter = ? ORDER BY final_roi DESC"
  ).all(quarter) as MarketingROI[];
}

// ─── Period Summary Recalculation ───────────────────────────

export function recalculatePeriodSummary(
  repId: number,
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string
) {
  const db = getDb();

  const row = db.prepare(`
    SELECT
      COALESCE(SUM(calls_made), 0) as calls_made,
      COALESCE(SUM(contacts_made), 0) as contacts_made,
      COALESCE(SUM(sms_sent), 0) as sms_sent,
      COALESCE(SUM(sms_delivered), 0) as sms_delivered,
      COALESCE(SUM(sms_positive_responses), 0) as sms_positive_responses,
      COALESCE(SUM(sms_optouts), 0) as sms_optouts,
      COALESCE(SUM(follow_ups_set), 0) as follow_ups_set,
      COALESCE(SUM(dm_letters_sent), 0) as dm_letters_sent,
      COALESCE(SUM(dm_responses), 0) as dm_responses,
      COALESCE(SUM(dm_follow_ups), 0) as dm_follow_ups,
      COALESCE(SUM(qualification_calls), 0) as qualification_calls,
      COALESCE(SUM(offers_made), 0) as offers_made,
      COALESCE(SUM(contracts_signed), 0) as contracts_signed,
      COALESCE(SUM(revenue_contracted), 0) as revenue_contracted,
      COALESCE(SUM(deals_closed), 0) as deals_closed,
      COALESCE(SUM(revenue_closed), 0) as revenue_closed,
      COALESCE(SUM(ppc_spend), 0) as ppc_spend,
      COALESCE(SUM(ppc_clicks), 0) as ppc_clicks,
      COALESCE(SUM(ppc_leads), 0) as ppc_leads
    FROM daily_kpis
    WHERE rep_id = ? AND date >= ? AND date <= ?
  `).get(repId, periodStart, periodEnd) as Record<string, number>;

  // Get deal stats for this period
  const dealStats = db.prepare(`
    SELECT
      COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_deals,
      COUNT(CASE WHEN status = 'lost' THEN 1 END) as lost_deals,
      COALESCE(SUM(CASE WHEN status = 'closed' THEN realized_profit ELSE 0 END), 0) as realized_profit
    FROM deals
    WHERE rep_id = ? AND date_contracted >= ? AND date_contracted <= ?
  `).get(repId, periodStart, periodEnd) as { closed_deals: number; lost_deals: number; realized_profit: number };

  const totalDeals = dealStats.closed_deals + dealStats.lost_deals;
  const closeRate = totalDeals > 0 ? dealStats.closed_deals / totalDeals : 0;

  const processScore = calculateProcessScore({
    calls_made: row.calls_made,
    contacts_made: row.contacts_made,
    sms_sent: row.sms_sent,
    sms_positive_responses: row.sms_positive_responses,
    follow_ups_set: row.follow_ups_set,
    dm_letters_sent: row.dm_letters_sent,
    dm_responses: row.dm_responses,
  });

  const performanceScore = calculatePerformanceScore({
    qualification_calls: row.qualification_calls,
    offers_made: row.offers_made,
    contracts_signed: row.contracts_signed,
    revenue_contracted: row.revenue_contracted,
    follow_ups_set: row.follow_ups_set,
  });

  const profitScore = calculateProfitScore({
    deals_closed: row.deals_closed + dealStats.closed_deals,
    revenue_closed: row.revenue_closed + dealStats.realized_profit,
    close_rate: closeRate,
  });

  db.prepare(`
    INSERT INTO period_summaries
      (rep_id, period_type, period_start, period_end,
       calls_made, contacts_made, sms_sent, sms_delivered,
       sms_positive_responses, sms_optouts, follow_ups_set,
       dm_letters_sent, dm_responses, dm_follow_ups,
       qualification_calls, offers_made, contracts_signed, revenue_contracted,
       deals_closed, revenue_closed,
       ppc_spend, ppc_clicks, ppc_leads,
       process_score, performance_score, profit_score, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(rep_id, period_type, period_start) DO UPDATE SET
      period_end = excluded.period_end,
      calls_made = excluded.calls_made,
      contacts_made = excluded.contacts_made,
      sms_sent = excluded.sms_sent,
      sms_delivered = excluded.sms_delivered,
      sms_positive_responses = excluded.sms_positive_responses,
      sms_optouts = excluded.sms_optouts,
      follow_ups_set = excluded.follow_ups_set,
      dm_letters_sent = excluded.dm_letters_sent,
      dm_responses = excluded.dm_responses,
      dm_follow_ups = excluded.dm_follow_ups,
      qualification_calls = excluded.qualification_calls,
      offers_made = excluded.offers_made,
      contracts_signed = excluded.contracts_signed,
      revenue_contracted = excluded.revenue_contracted,
      deals_closed = excluded.deals_closed,
      revenue_closed = excluded.revenue_closed,
      ppc_spend = excluded.ppc_spend,
      ppc_clicks = excluded.ppc_clicks,
      ppc_leads = excluded.ppc_leads,
      process_score = excluded.process_score,
      performance_score = excluded.performance_score,
      profit_score = excluded.profit_score,
      updated_at = excluded.updated_at
  `).run(
    repId, periodType, periodStart, periodEnd,
    row.calls_made, row.contacts_made, row.sms_sent, row.sms_delivered,
    row.sms_positive_responses, row.sms_optouts, row.follow_ups_set,
    row.dm_letters_sent, row.dm_responses, row.dm_follow_ups,
    row.qualification_calls, row.offers_made, row.contracts_signed, row.revenue_contracted,
    row.deals_closed, row.revenue_closed,
    row.ppc_spend, row.ppc_clicks, row.ppc_leads,
    processScore, performanceScore, profitScore,
  );
}

export function recalculateAllPeriods(repId: number, dateStr: string) {
  const date = new Date(dateStr + "T00:00:00Z");
  const weekStart = getWeekStart(date);
  const weekEnd = getWeekEnd(weekStart);
  const monthStart = getMonthStart(date);
  const monthEnd = getMonthEnd(monthStart);
  const quarterStart = getQuarterStart(date);
  const quarterEnd = getQuarterEnd(quarterStart);

  recalculatePeriodSummary(repId, "weekly", weekStart, weekEnd);
  recalculatePeriodSummary(repId, "monthly", monthStart, monthEnd);
  recalculatePeriodSummary(repId, "quarterly", quarterStart, quarterEnd);
}

// ─── Leaderboard Queries ────────────────────────────────────

type SummaryRow = {
  rep_id: number; name: string; email: string | null; team: string | null;
  role: string | null; avatar_url: string | null;
  calls_made: number; contacts_made: number; sms_sent: number; sms_delivered: number;
  sms_positive_responses: number; sms_optouts: number; follow_ups_set: number;
  dm_letters_sent: number; dm_responses: number; dm_follow_ups: number;
  qualification_calls: number; offers_made: number; contracts_signed: number;
  revenue_contracted: number; deals_closed: number; revenue_closed: number;
  ppc_spend: number; ppc_clicks: number; ppc_leads: number;
  process_score: number; performance_score: number; profit_score: number;
};

function getSummaryRows(periodType: PeriodType, periodStart: string): SummaryRow[] {
  return getDb().prepare(`
    SELECT ps.*, r.name, r.email, r.team, r.role, r.avatar_url
    FROM period_summaries ps
    JOIN reps r ON r.id = ps.rep_id
    WHERE ps.period_type = ? AND ps.period_start = ? AND r.active = 1
  `).all(periodType, periodStart) as SummaryRow[];
}

function getPrevRankMap(periodType: PeriodType, periodStart: string, scoreField: string): Map<number, number> {
  const prevStart = getPreviousPeriodStart(periodType, periodStart);
  const prev = getDb().prepare(`
    SELECT rep_id FROM period_summaries
    WHERE period_type = ? AND period_start = ?
    ORDER BY ${scoreField} DESC
  `).all(periodType, prevStart) as Array<{ rep_id: number }>;
  const map = new Map<number, number>();
  prev.forEach((r, i) => map.set(r.rep_id, i + 1));
  return map;
}

export function getProcessLeaderboard(periodType: PeriodType, periodStart: string): ProcessKpiEntry[] {
  const rows = getSummaryRows(periodType, periodStart)
    .sort((a, b) => b.process_score - a.process_score);
  const prevMap = getPrevRankMap(periodType, periodStart, "process_score");

  return rows.map((row, i) => {
    const rank = i + 1;
    const prevRank = prevMap.get(row.rep_id) ?? null;
    return {
      rank,
      rep: { id: row.rep_id, name: row.name, email: row.email, team: row.team, role: row.role, avatar_url: row.avatar_url },
      cold_call: {
        calls_made: row.calls_made,
        contacts_made: row.contacts_made,
        connect_rate: row.calls_made > 0 ? row.contacts_made / row.calls_made : 0,
        avg_call_time_seconds: 0,
        follow_ups_set: row.follow_ups_set,
        connect_to_lead_rate: row.contacts_made > 0 ? row.follow_ups_set / row.contacts_made : 0,
      },
      sms: {
        outbound_sent: row.sms_sent,
        sms_delivered: row.sms_delivered,
        deliverability_rate: row.sms_sent > 0 ? row.sms_delivered / row.sms_sent : 0,
        sms_positive_responses: row.sms_positive_responses,
        positive_response_rate: row.sms_delivered > 0 ? row.sms_positive_responses / row.sms_delivered : 0,
        sms_optouts: row.sms_optouts,
        opt_out_rate: row.sms_delivered > 0 ? row.sms_optouts / row.sms_delivered : 0,
        follow_ups_set: row.dm_follow_ups,
      },
      ppc: {
        spend: row.ppc_spend,
        clicks: row.ppc_clicks,
        cpc: row.ppc_clicks > 0 ? row.ppc_spend / row.ppc_clicks : 0,
        leads_generated: row.ppc_leads,
        drop_off_rate: 0,
      },
      direct_mail: {
        letters_sent: row.dm_letters_sent,
        letter_type: "",
        delivery_rate: 0,
        response_rate: row.dm_letters_sent > 0 ? row.dm_responses / row.dm_letters_sent : 0,
        follow_ups_set: row.dm_follow_ups,
        responses: row.dm_responses,
      },
      total_score: row.process_score,
      change: prevRank !== null ? prevRank - rank : null,
    };
  });
}

export function getPerformanceLeaderboard(
  periodType: PeriodType,
  periodStart: string,
  goals: QuarterlyGoal | null
): PerformanceKpiEntry[] {
  const rows = getSummaryRows(periodType, periodStart)
    .sort((a, b) => b.performance_score - a.performance_score);
  const prevMap = getPrevRankMap(periodType, periodStart, "performance_score");

  // Determine period-specific goals
  let offersGoal = 0;
  let contractsGoal = 0;
  if (goals) {
    if (periodType === "weekly") {
      offersGoal = goals.weekly_offers;
      contractsGoal = goals.weekly_contracts;
    } else if (periodType === "monthly") {
      offersGoal = goals.monthly_offers;
      contractsGoal = goals.monthly_contracts;
    } else {
      offersGoal = goals.quarterly_offers_needed;
      contractsGoal = goals.contracts_needed;
    }
  }

  return rows.map((row, i) => {
    const rank = i + 1;
    const prevRank = prevMap.get(row.rep_id) ?? null;
    return {
      rank,
      rep: { id: row.rep_id, name: row.name, email: row.email, team: row.team, role: row.role, avatar_url: row.avatar_url },
      qualification_calls: row.qualification_calls,
      offers_made: row.offers_made,
      contracts_signed: row.contracts_signed,
      revenue_contracted: row.revenue_contracted,
      follow_ups_set: row.follow_ups_set,
      total_score: row.performance_score,
      change: prevRank !== null ? prevRank - rank : null,
      offers_goal: offersGoal,
      offers_pct: offersGoal > 0 ? (row.offers_made / offersGoal) * 100 : 0,
      contracts_goal: contractsGoal,
      contracts_pct: contractsGoal > 0 ? (row.contracts_signed / contractsGoal) * 100 : 0,
    };
  });
}

export function getProfitLeaderboard(
  periodType: PeriodType,
  periodStart: string,
  periodEnd: string,
  goals: QuarterlyGoal | null
): ProfitKpiEntry[] {
  const rows = getSummaryRows(periodType, periodStart)
    .sort((a, b) => b.profit_score - a.profit_score);
  const prevMap = getPrevRankMap(periodType, periodStart, "profit_score");

  const db = getDb();

  // Revenue goal for this period
  let revenueGoal = 0;
  if (goals) {
    if (periodType === "weekly") revenueGoal = goals.weekly_revenue;
    else if (periodType === "monthly") revenueGoal = goals.monthly_revenue;
    else revenueGoal = goals.realized_revenue_goal;
  }

  return rows.map((row, i) => {
    const rank = i + 1;
    const prevRank = prevMap.get(row.rep_id) ?? null;

    // Get deal-level stats
    const dealStats = db.prepare(`
      SELECT
        COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed,
        COUNT(CASE WHEN status = 'lost' THEN 1 END) as lost,
        COALESCE(SUM(CASE WHEN status = 'closed' THEN realized_profit ELSE 0 END), 0) as total_profit,
        COALESCE(AVG(CASE WHEN status = 'closed' THEN realized_profit END), 0) as avg_profit
      FROM deals WHERE rep_id = ? AND date_contracted >= ? AND date_contracted <= ?
    `).get(row.rep_id, periodStart, periodEnd) as {
      closed: number; lost: number; total_profit: number; avg_profit: number;
    };

    const totalDeals = dealStats.closed + dealStats.lost;

    return {
      rank,
      rep: { id: row.rep_id, name: row.name, email: row.email, team: row.team, role: row.role, avatar_url: row.avatar_url },
      revenue_contracted: row.revenue_contracted,
      revenue_closed: row.revenue_closed + dealStats.total_profit,
      deals_closed: row.deals_closed + dealStats.closed,
      deals_lost: dealStats.lost,
      close_rate: totalDeals > 0 ? dealStats.closed / totalDeals : 0,
      avg_profit_per_deal: dealStats.avg_profit,
      total_profit: dealStats.total_profit,
      total_score: row.profit_score,
      change: prevRank !== null ? prevRank - rank : null,
      revenue_goal: revenueGoal,
      revenue_pct: revenueGoal > 0 ? (row.revenue_closed / revenueGoal) * 100 : 0,
    };
  });
}

// ─── Team Totals ────────────────────────────────────────────

export function getTeamTotals(periodType: PeriodType, periodStart: string): TeamTotals {
  const db = getDb();
  const row = db.prepare(`
    SELECT
      COALESCE(SUM(ps.calls_made), 0) as calls_made,
      COALESCE(SUM(ps.contacts_made), 0) as contacts_made,
      COALESCE(SUM(ps.sms_sent), 0) as sms_sent,
      COALESCE(SUM(ps.follow_ups_set), 0) as follow_ups_set,
      COALESCE(SUM(ps.qualification_calls), 0) as qualification_calls,
      COALESCE(SUM(ps.offers_made), 0) as offers_made,
      COALESCE(SUM(ps.contracts_signed), 0) as contracts_signed,
      COALESCE(SUM(ps.revenue_contracted), 0) as revenue_contracted,
      COALESCE(SUM(ps.deals_closed), 0) as deals_closed,
      COALESCE(SUM(ps.revenue_closed), 0) as revenue_closed,
      COALESCE(SUM(ps.ppc_spend), 0) as ppc_spend,
      COALESCE(SUM(ps.ppc_leads), 0) as ppc_leads
    FROM period_summaries ps
    JOIN reps r ON r.id = ps.rep_id
    WHERE ps.period_type = ? AND ps.period_start = ? AND r.active = 1
  `).get(periodType, periodStart) as Record<string, number>;

  return {
    calls_made: row.calls_made,
    contacts_made: row.contacts_made,
    sms_sent: row.sms_sent,
    follow_ups_set: row.follow_ups_set,
    qualification_calls: row.qualification_calls,
    offers_made: row.offers_made,
    contracts_signed: row.contracts_signed,
    revenue_contracted: row.revenue_contracted,
    deals_closed: row.deals_closed,
    revenue_closed: row.revenue_closed,
    deals_lost: 0,
    marketing_spent: row.ppc_spend,
    total_leads: row.ppc_leads,
  };
}
