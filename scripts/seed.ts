import Database from "better-sqlite3";
import path from "path";
import { initSchema } from "../src/lib/schema";

const DB_PATH = path.join(process.cwd(), "data", "leaderboard.db");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
initSchema(db);

// ─── Scoring functions ──────────────────────────────────────

function processScore(d: { calls_made: number; contacts_made: number; sms_sent: number; sms_positive_responses: number; follow_ups_set: number; dm_letters_sent: number; dm_responses: number }) {
  return d.calls_made * 0.5 + d.contacts_made * 1 + d.sms_sent * 0.1 + d.sms_positive_responses * 3 + d.follow_ups_set * 5 + d.dm_letters_sent * 0.05 + d.dm_responses * 5;
}

function performanceScore(d: { qualification_calls: number; offers_made: number; contracts_signed: number; revenue_contracted: number; follow_ups_set: number }) {
  return d.qualification_calls * 3 + d.offers_made * 10 + d.contracts_signed * 50 + d.revenue_contracted * 0.001 + d.follow_ups_set * 2;
}

function profitScore(d: { deals_closed: number; revenue_closed: number }) {
  return d.deals_closed * 25 + d.revenue_closed * 0.001;
}

// ─── Clear existing data ────────────────────────────────────

console.log("Clearing existing data...");
db.exec("DELETE FROM period_summaries");
db.exec("DELETE FROM marketing_roi");
db.exec("DELETE FROM marketing_spend");
db.exec("DELETE FROM deals");
db.exec("DELETE FROM daily_kpis");
db.exec("DELETE FROM quarterly_goals");
db.exec("DELETE FROM reps");

// ─── Reps ───────────────────────────────────────────────────

const reps = [
  { name: "Sarah Johnson", email: "sarah@company.com", team: "Alpha", role: "acquisitions" },
  { name: "Mike Chen", email: "mike@company.com", team: "Alpha", role: "acquisitions" },
  { name: "Jessica Williams", email: "jessica@company.com", team: "Bravo", role: "closer" },
  { name: "David Rodriguez", email: "david@company.com", team: "Bravo", role: "acquisitions" },
  { name: "Emily Davis", email: "emily@company.com", team: "Alpha", role: "closer" },
  { name: "James Wilson", email: "james@company.com", team: "Bravo", role: "acquisitions" },
  { name: "Amanda Martinez", email: "amanda@company.com", team: "Alpha", role: "cold_caller" },
  { name: "Ryan Thompson", email: "ryan@company.com", team: "Bravo", role: "cold_caller" },
];

const insertRep = db.prepare("INSERT INTO reps (name, email, team, role) VALUES (?, ?, ?, ?)");
const repIds: number[] = [];
for (const rep of reps) {
  const result = insertRep.run(rep.name, rep.email, rep.team, rep.role);
  repIds.push(result.lastInsertRowid as number);
}
console.log(`Inserted ${repIds.length} reps`);

// ─── Quarterly Goal ─────────────────────────────────────────

// Using the exact numbers from the user's data
const goalInput = {
  realized_revenue_goal: 250000,
  successful_close_ratio: 0.65,
  avg_deal_size: 12000,
  offers_per_contract: 10,
  leads_per_contract: 35,
};

const lockup = goalInput.realized_revenue_goal / goalInput.successful_close_ratio;
const contracts = lockup / goalInput.avg_deal_size;
const qOffers = contracts * goalInput.offers_per_contract;
const qLeads = contracts * goalInput.leads_per_contract;

const quarter = "2026-Q1";
db.prepare(`
  INSERT INTO quarterly_goals
    (quarter, realized_revenue_goal, successful_close_ratio, avg_deal_size,
     offers_per_contract, leads_per_contract, lockup_amount, contracts_needed,
     quarterly_offers_needed, quarterly_leads_needed,
     monthly_revenue, monthly_projected_revenue, monthly_contracts, monthly_offers, monthly_leads,
     weekly_revenue, weekly_projected_revenue, weekly_contracts, weekly_offers, weekly_leads)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  quarter,
  goalInput.realized_revenue_goal, goalInput.successful_close_ratio,
  goalInput.avg_deal_size, goalInput.offers_per_contract, goalInput.leads_per_contract,
  lockup, contracts, qOffers, qLeads,
  goalInput.realized_revenue_goal / 3, lockup / 3, contracts / 3, qOffers / 3, qLeads / 3,
  goalInput.realized_revenue_goal / 12, lockup / 12, contracts / 12, qOffers / 12, qLeads / 12,
);
console.log(`Set quarterly goal: $${goalInput.realized_revenue_goal.toLocaleString()} for ${quarter}`);

// ─── Generate Daily KPIs ────────────────────────────────────

const insertKpi = db.prepare(`
  INSERT INTO daily_kpis
    (rep_id, date, calls_made, contacts_made, avg_call_time_seconds,
     sms_sent, sms_delivered, sms_positive_responses, sms_optouts,
     follow_ups_set, qualification_calls, offers_made, contracts_signed, revenue_contracted,
     ppc_spend, ppc_clicks, ppc_leads,
     dm_letters_sent, dm_responses, dm_follow_ups,
     deals_closed, revenue_closed)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertDeal = db.prepare(`
  INSERT INTO deals
    (rep_id, property_address, marketing_channel, exit_strategy,
     date_contracted, status, date_closed, days_until_coe,
     projected_profit, realized_profit, loss_reason)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

const exitStrategies = ["wholesale", "flip", "novation", "creative_finance", "subject_to"];
const channels = ["COLD_CALL", "SMS", "DIRECT_MAIL", "PPC_GOOGLE"];
const addresses = [
  "123 Oak St", "456 Maple Ave", "789 Pine Rd", "321 Elm Dr",
  "654 Cedar Ln", "987 Birch Ct", "111 Walnut Pl", "222 Spruce Way",
  "333 Ash Blvd", "444 Cherry St", "555 Willow Rd", "666 Poplar Ave",
];

const today = new Date();
let kpiCount = 0;
let dealCount = 0;

// Generate 90 days of data (full quarter)
for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue; // Skip weekends

  const dateStr = date.toISOString().split("T")[0];

  for (const repId of repIds) {
    const repIndex = repIds.indexOf(repId);
    const isColdCaller = reps[repIndex].role === "cold_caller";
    const isCloser = reps[repIndex].role === "closer";

    // Cold callers make more dials, closers make more offers
    const calls_made = isColdCaller ? rand(80, 200) : rand(10, 50);
    const contacts_made = Math.floor(calls_made * randFloat(0.3, 0.6));
    const sms_sent = isColdCaller ? rand(100, 300) : rand(0, 50);
    const sms_delivered = Math.floor(sms_sent * randFloat(0.85, 0.95));
    const sms_positive = Math.floor(sms_delivered * randFloat(0.01, 0.04));
    const sms_optouts = Math.floor(sms_delivered * randFloat(0.1, 0.25));
    const follow_ups = rand(1, isColdCaller ? 8 : 4);
    const qual_calls = isCloser ? rand(3, 10) : rand(0, 3);
    const offers = isCloser ? rand(1, 5) : rand(0, 2);
    const contractsSigned = Math.random() < (isCloser ? 0.15 : 0.05) ? 1 : 0;
    const revContracted = contractsSigned * rand(8000, 25000);
    const dealsClosed = Math.random() < 0.03 ? 1 : 0;
    const revClosed = dealsClosed * rand(5000, 20000);

    const dm_letters = daysAgo % 14 === 0 ? rand(500, 2000) : 0; // Mail blasts every 2 weeks
    const dm_responses = dm_letters > 0 ? Math.floor(dm_letters * randFloat(0.001, 0.005)) : 0;
    const dm_follow_ups = dm_responses > 0 ? rand(1, dm_responses) : 0;

    const ppc_spend = isCloser ? 0 : randFloat(20, 80);
    const ppc_clicks = Math.floor(ppc_spend / randFloat(15, 30));
    const ppc_leads = ppc_clicks > 0 && Math.random() < 0.4 ? rand(1, 3) : 0;

    insertKpi.run(
      repId, dateStr,
      calls_made, contacts_made, rand(20, 45),
      sms_sent, sms_delivered, sms_positive, sms_optouts,
      follow_ups, qual_calls, offers, contractsSigned, revContracted,
      ppc_spend, ppc_clicks, ppc_leads,
      dm_letters, dm_responses, dm_follow_ups,
      dealsClosed, revClosed,
    );
    kpiCount++;

    // Generate deal records for contracts
    if (contractsSigned > 0) {
      const willClose = Math.random() < 0.65;
      const closeDate = new Date(date);
      closeDate.setUTCDate(closeDate.getUTCDate() + rand(25, 60));
      const projProfit = rand(8000, 30000);
      const realProfit = willClose ? Math.round(projProfit * randFloat(0.6, 1.2)) : 0;

      insertDeal.run(
        repId,
        addresses[rand(0, addresses.length - 1)] + `, City ${rand(1, 5)}`,
        channels[rand(0, channels.length - 1)],
        exitStrategies[rand(0, exitStrategies.length - 1)],
        dateStr,
        willClose && closeDate <= today ? "closed" : !willClose && Math.random() < 0.5 ? "lost" : "contracted",
        willClose && closeDate <= today ? closeDate.toISOString().split("T")[0] : null,
        willClose && closeDate <= today ? Math.floor((closeDate.getTime() - date.getTime()) / 86400000) : null,
        projProfit,
        realProfit,
        !willClose ? ["Financing fell through", "Inspection issues", "Title problems", "Seller backed out"][rand(0, 3)] : null,
      );
      dealCount++;
    }
  }
}

console.log(`Inserted ${kpiCount} daily KPI entries`);
console.log(`Inserted ${dealCount} deals`);

// ─── Marketing Spend ────────────────────────────────────────

const insertSpend = db.prepare(`
  INSERT INTO marketing_spend
    (marketing_type, source_of_funds, date_spent, amount_spent,
     spend_breakdown, pct_of_total_spend, leads_generated, period)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

// Monthly marketing spends
for (let m = 0; m < 3; m++) {
  const monthDate = new Date(today);
  monthDate.setUTCMonth(monthDate.getUTCMonth() - m);
  const monthStr = monthDate.toISOString().split("T")[0].slice(0, 7);

  insertSpend.run("COLD_CALL", "SELF (AMEX)", `${monthStr}-01`, 5000, "$2k VA, $2k skip tracing, $1k dialer", 40, rand(80, 120), quarter);
  insertSpend.run("SMS", "SELF (AMEX)", `${monthStr}-01`, 2000, "$1.5k platform, $500 numbers", 16, rand(15, 30), quarter);
  insertSpend.run("PPC_GOOGLE", "SELF (AMEX)", `${monthStr}-01`, 3000, "Google Ads campaign", 24, rand(10, 20), quarter);
  insertSpend.run("DIRECT_MAIL", "SELF (AMEX)", `${monthStr}-01`, 2500, "5000 check mailers @ $0.50", 20, rand(20, 40), quarter);
}
console.log("Inserted marketing spend data");

// ─── Marketing ROI ──────────────────────────────────────────

db.prepare(`
  INSERT INTO marketing_roi
    (quarter, marketing_type, marketing_spent, leads_generated,
     closed_contracts, profit_per_contract, total_profit,
     cost_per_lead, leads_per_contract, cost_per_contract, final_roi)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(quarter, "COLD_CALL", 15000, 300, 5, 17500, 87500, 50, 60, 3000, 5.83);

db.prepare(`
  INSERT OR IGNORE INTO marketing_roi
    (quarter, marketing_type, marketing_spent, leads_generated,
     closed_contracts, profit_per_contract, total_profit,
     cost_per_lead, leads_per_contract, cost_per_contract, final_roi)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(quarter, "PPC_GOOGLE", 9000, 45, 3, 15000, 45000, 200, 15, 3000, 5.0);

console.log("Inserted marketing ROI data");

// ─── Build Period Summaries ─────────────────────────────────

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().split("T")[0];
}

function getWeekEnd(ws: string): string {
  const d = new Date(ws + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().split("T")[0];
}

function getMonthStart(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function getMonthEnd(ms: string): string {
  const d = new Date(ms + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

function getQuarterStart(date: Date): string {
  const q = Math.floor(date.getUTCMonth() / 3);
  return `${date.getUTCFullYear()}-${String(q * 3 + 1).padStart(2, "0")}-01`;
}

function getQuarterEnd(qs: string): string {
  const d = new Date(qs + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 3);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

const summaryInsert = db.prepare(`
  INSERT INTO period_summaries
    (rep_id, period_type, period_start, period_end,
     calls_made, contacts_made, sms_sent, sms_delivered,
     sms_positive_responses, sms_optouts, follow_ups_set,
     dm_letters_sent, dm_responses, dm_follow_ups,
     qualification_calls, offers_made, contracts_signed, revenue_contracted,
     deals_closed, revenue_closed,
     ppc_spend, ppc_clicks, ppc_leads,
     process_score, performance_score, profit_score)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(rep_id, period_type, period_start) DO UPDATE SET
    calls_made = excluded.calls_made, contacts_made = excluded.contacts_made,
    sms_sent = excluded.sms_sent, sms_delivered = excluded.sms_delivered,
    sms_positive_responses = excluded.sms_positive_responses,
    sms_optouts = excluded.sms_optouts, follow_ups_set = excluded.follow_ups_set,
    dm_letters_sent = excluded.dm_letters_sent, dm_responses = excluded.dm_responses,
    dm_follow_ups = excluded.dm_follow_ups,
    qualification_calls = excluded.qualification_calls,
    offers_made = excluded.offers_made, contracts_signed = excluded.contracts_signed,
    revenue_contracted = excluded.revenue_contracted,
    deals_closed = excluded.deals_closed, revenue_closed = excluded.revenue_closed,
    ppc_spend = excluded.ppc_spend, ppc_clicks = excluded.ppc_clicks,
    ppc_leads = excluded.ppc_leads,
    process_score = excluded.process_score,
    performance_score = excluded.performance_score,
    profit_score = excluded.profit_score
`);

// Build summaries for each rep × each period type
const periods: Array<{ type: string; start: string; end: string }> = [];

// Collect unique periods
const seenPeriods = new Set<string>();
for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() - daysAgo);
  if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue;

  const ws = getWeekStart(d);
  const wKey = `weekly:${ws}`;
  if (!seenPeriods.has(wKey)) {
    seenPeriods.add(wKey);
    periods.push({ type: "weekly", start: ws, end: getWeekEnd(ws) });
  }

  const ms = getMonthStart(d);
  const mKey = `monthly:${ms}`;
  if (!seenPeriods.has(mKey)) {
    seenPeriods.add(mKey);
    periods.push({ type: "monthly", start: ms, end: getMonthEnd(ms) });
  }

  const qs = getQuarterStart(d);
  const qKey = `quarterly:${qs}`;
  if (!seenPeriods.has(qKey)) {
    seenPeriods.add(qKey);
    periods.push({ type: "quarterly", start: qs, end: getQuarterEnd(qs) });
  }
}

const aggQuery = db.prepare(`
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
  FROM daily_kpis WHERE rep_id = ? AND date >= ? AND date <= ?
`);

let summaryCount = 0;
for (const period of periods) {
  for (const repId of repIds) {
    const r = aggQuery.get(repId, period.start, period.end) as Record<string, number>;

    const ps = processScore({
      calls_made: r.calls_made, contacts_made: r.contacts_made,
      sms_sent: r.sms_sent, sms_positive_responses: r.sms_positive_responses,
      follow_ups_set: r.follow_ups_set,
      dm_letters_sent: r.dm_letters_sent, dm_responses: r.dm_responses,
    });

    const perf = performanceScore({
      qualification_calls: r.qualification_calls, offers_made: r.offers_made,
      contracts_signed: r.contracts_signed, revenue_contracted: r.revenue_contracted,
      follow_ups_set: r.follow_ups_set,
    });

    const prof = profitScore({
      deals_closed: r.deals_closed, revenue_closed: r.revenue_closed,
    });

    summaryInsert.run(
      repId, period.type, period.start, period.end,
      r.calls_made, r.contacts_made, r.sms_sent, r.sms_delivered,
      r.sms_positive_responses, r.sms_optouts, r.follow_ups_set,
      r.dm_letters_sent, r.dm_responses, r.dm_follow_ups,
      r.qualification_calls, r.offers_made, r.contracts_signed, r.revenue_contracted,
      r.deals_closed, r.revenue_closed,
      r.ppc_spend, r.ppc_clicks, r.ppc_leads,
      ps, perf, prof,
    );
    summaryCount++;
  }
}

console.log(`Built ${summaryCount} period summaries`);
console.log("Seed complete!");
db.close();
