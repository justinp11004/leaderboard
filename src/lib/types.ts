export interface Rep {
  id: number;
  ghl_contact_id: string | null;
  name: string;
  email: string | null;
  avatar_url: string | null;
  team: string | null;
  active: number;
  created_at: string;
}

export interface KpiMetrics {
  calls_made: number;
  appointments_set: number;
  deals_closed: number;
  revenue: number;
  follow_ups: number;
  proposals_sent: number;
}

export interface Submission extends KpiMetrics {
  id: number;
  rep_id: number;
  submitted_at: string;
  raw_payload: string | null;
  created_at: string;
}

export interface PeriodSummary extends KpiMetrics {
  id: number;
  rep_id: number;
  period_type: "weekly" | "monthly";
  period_start: string;
  period_end: string;
  total_score: number;
  updated_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  rep: Pick<Rep, "id" | "name" | "email" | "team" | "avatar_url">;
  metrics: KpiMetrics;
  total_score: number;
  change: number | null;
}

export interface LeaderboardResponse {
  period: {
    type: "weekly" | "monthly";
    start: string;
    end: string;
    label: string;
  };
  leaderboard: LeaderboardEntry[];
  totals: KpiMetrics;
}

export type PeriodType = "weekly" | "monthly";

export const KPI_LABELS: Record<keyof KpiMetrics, string> = {
  calls_made: "Calls Made",
  appointments_set: "Appointments Set",
  deals_closed: "Deals Closed",
  revenue: "Revenue",
  follow_ups: "Follow-Ups",
  proposals_sent: "Proposals Sent",
};

export const KPI_WEIGHTS: Record<keyof KpiMetrics, number> = {
  calls_made: 1,
  appointments_set: 5,
  deals_closed: 20,
  revenue: 0.01,
  follow_ups: 2,
  proposals_sent: 3,
};
