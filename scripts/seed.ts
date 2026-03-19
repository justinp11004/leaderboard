import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "leaderboard.db");
const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Import schema
import { initSchema } from "../src/lib/schema";
initSchema(db);

// KPI weight calculation
function calculateScore(m: {
  calls_made: number;
  appointments_set: number;
  deals_closed: number;
  revenue: number;
  follow_ups: number;
  proposals_sent: number;
}): number {
  return (
    m.calls_made * 1 +
    m.appointments_set * 5 +
    m.deals_closed * 20 +
    m.revenue * 0.01 +
    m.follow_ups * 2 +
    m.proposals_sent * 3
  );
}

// Sample sales reps
const reps = [
  { name: "Sarah Johnson", email: "sarah@company.com", team: "Alpha" },
  { name: "Mike Chen", email: "mike@company.com", team: "Alpha" },
  { name: "Jessica Williams", email: "jessica@company.com", team: "Bravo" },
  { name: "David Rodriguez", email: "david@company.com", team: "Bravo" },
  { name: "Emily Davis", email: "emily@company.com", team: "Alpha" },
  { name: "James Wilson", email: "james@company.com", team: "Bravo" },
  { name: "Amanda Martinez", email: "amanda@company.com", team: "Alpha" },
  { name: "Ryan Thompson", email: "ryan@company.com", team: "Bravo" },
];

console.log("Seeding database...");

// Clear existing data
db.exec("DELETE FROM period_summaries");
db.exec("DELETE FROM submissions");
db.exec("DELETE FROM reps");

// Insert reps
const insertRep = db.prepare(
  "INSERT INTO reps (name, email, team) VALUES (?, ?, ?)"
);
const repIds: number[] = [];
for (const rep of reps) {
  const result = insertRep.run(rep.name, rep.email, rep.team);
  repIds.push(result.lastInsertRowid as number);
}
console.log(`Inserted ${repIds.length} reps`);

// Generate submissions for the past 4 weeks
const insertSubmission = db.prepare(
  `INSERT INTO submissions (rep_id, submitted_at, calls_made, appointments_set,
    deals_closed, revenue, follow_ups, proposals_sent)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);

const insertSummary = db.prepare(
  `INSERT INTO period_summaries
    (rep_id, period_type, period_start, period_end,
     calls_made, appointments_set, deals_closed, revenue,
     follow_ups, proposals_sent, total_score)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
   ON CONFLICT(rep_id, period_type, period_start) DO UPDATE SET
     calls_made = period_summaries.calls_made + excluded.calls_made,
     appointments_set = period_summaries.appointments_set + excluded.appointments_set,
     deals_closed = period_summaries.deals_closed + excluded.deals_closed,
     revenue = period_summaries.revenue + excluded.revenue,
     follow_ups = period_summaries.follow_ups + excluded.follow_ups,
     proposals_sent = period_summaries.proposals_sent + excluded.proposals_sent,
     total_score = period_summaries.total_score + excluded.total_score`
);

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().split("T")[0];
}

function getWeekEnd(weekStart: string): string {
  const d = new Date(weekStart + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().split("T")[0];
}

function getMonthStart(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function getMonthEnd(monthStart: string): string {
  const d = new Date(monthStart + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

let submissionCount = 0;
const today = new Date();

// Generate daily submissions for the past 28 days
for (let daysAgo = 28; daysAgo >= 0; daysAgo--) {
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() - daysAgo);
  // Skip weekends
  if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;

  const dateStr = date.toISOString().split("T")[0];
  const weekStart = getWeekStart(date);
  const weekEnd = getWeekEnd(weekStart);
  const monthStart = getMonthStart(date);
  const monthEnd = getMonthEnd(monthStart);

  for (const repId of repIds) {
    const metrics = {
      calls_made: rand(5, 30),
      appointments_set: rand(0, 8),
      deals_closed: rand(0, 3),
      revenue: rand(0, 15000),
      follow_ups: rand(2, 15),
      proposals_sent: rand(0, 5),
    };

    const submittedAt = `${dateStr}T${String(rand(8, 17)).padStart(2, "0")}:${String(rand(0, 59)).padStart(2, "0")}:00Z`;

    insertSubmission.run(
      repId,
      submittedAt,
      metrics.calls_made,
      metrics.appointments_set,
      metrics.deals_closed,
      metrics.revenue,
      metrics.follow_ups,
      metrics.proposals_sent
    );
    submissionCount++;

    const score = calculateScore(metrics);

    // Update weekly summary
    insertSummary.run(
      repId,
      "weekly",
      weekStart,
      weekEnd,
      metrics.calls_made,
      metrics.appointments_set,
      metrics.deals_closed,
      metrics.revenue,
      metrics.follow_ups,
      metrics.proposals_sent,
      score
    );

    // Update monthly summary
    insertSummary.run(
      repId,
      "monthly",
      monthStart,
      monthEnd,
      metrics.calls_made,
      metrics.appointments_set,
      metrics.deals_closed,
      metrics.revenue,
      metrics.follow_ups,
      metrics.proposals_sent,
      score
    );
  }
}

console.log(`Inserted ${submissionCount} submissions`);
console.log("Seed complete!");
db.close();
