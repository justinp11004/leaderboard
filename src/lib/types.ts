// ─── Reps ───────────────────────────────────────────────────

export interface Rep {
  id: number;
  ghl_contact_id: string | null;
  name: string;
  email: string | null;
  avatar_url: string | null;
  team: string | null;
  role: string | null; // 'acquisitions', 'dispositions', 'cold_caller', 'closer'
  active: number;
  created_at: string;
}

// ─── Quarterly Revenue Goals (Part 1) ───────────────────────

export interface QuarterlyGoal {
  id: number;
  quarter: string; // '2024-Q1', '2024-Q2', etc.
  realized_revenue_goal: number;
  successful_close_ratio: number; // 0.65 = 65%
  avg_deal_size: number;
  offers_per_contract: number;
  leads_per_contract: number;
  // Computed
  lockup_amount: number;
  contracts_needed: number;
  quarterly_offers_needed: number;
  quarterly_leads_needed: number;
  // Monthly breakdowns (quarterly / 3)
  monthly_revenue: number;
  monthly_projected_revenue: number;
  monthly_contracts: number;
  monthly_offers: number;
  monthly_leads: number;
  // Weekly breakdowns (monthly / 4)
  weekly_revenue: number;
  weekly_projected_revenue: number;
  weekly_contracts: number;
  weekly_offers: number;
  weekly_leads: number;
  created_at: string;
}

// ─── Daily KPI Submission (from GHL form) ───────────────────

export interface DailyKpi {
  id: number;
  rep_id: number;
  date: string; // ISO date
  // Cold Call metrics
  calls_made: number;
  contacts_made: number;
  avg_call_time_seconds: number;
  // SMS metrics
  sms_sent: number;
  sms_delivered: number;
  sms_positive_responses: number;
  sms_optouts: number;
  // General acquisition activity
  follow_ups_set: number;
  qualification_calls: number;
  offers_made: number;
  contracts_signed: number;
  revenue_contracted: number;
  // PPC metrics (if applicable)
  ppc_spend: number;
  ppc_clicks: number;
  ppc_leads: number;
  // Direct Mail (tracked on send days)
  dm_letters_sent: number;
  dm_responses: number;
  dm_follow_ups: number;
  // Deals
  deals_closed: number;
  revenue_closed: number;
  // Raw
  raw_payload: string | null;
  created_at: string;
}

// ─── Marketing Spend (Part 2) ───────────────────────────────

export type MarketingChannelType =
  | "COLD_CALL"
  | "SMS"
  | "PPC_GOOGLE"
  | "PPC_FACEBOOK"
  | "PPC_TIKTOK"
  | "PPC_YOUTUBE"
  | "DIRECT_MAIL"
  | "RADIO"
  | "TV"
  | "PPL"
  | "OTHER";

export interface MarketingSpend {
  id: number;
  marketing_type: MarketingChannelType;
  source_of_funds: string | null;
  date_spent: string;
  amount_spent: number;
  spend_breakdown: string | null;
  pct_of_total_spend: number;
  leads_generated: number;
  period: string; // 'monthly' or quarter label
  created_at: string;
}

// ─── Channel-Specific Metrics (Part 2.1) ────────────────────

export interface ColdCallMetrics {
  calls_made: number;
  contacts_made: number;
  connect_rate: number; // computed
  avg_call_time_seconds: number;
  follow_ups_set: number;
  connect_to_lead_rate: number; // computed
}

export interface SmsMetrics {
  outbound_sent: number;
  deliverability_rate: number; // computed
  positive_response_rate: number; // computed
  opt_out_rate: number; // computed
  follow_ups_set: number;
  sms_delivered: number;
  sms_positive_responses: number;
  sms_optouts: number;
}

export interface PpcMetrics {
  cpc: number; // computed (spend / clicks)
  clicks: number;
  drop_off_rate: number; // computed
  leads_generated: number;
  spend: number;
}

export interface DirectMailMetrics {
  letters_sent: number;
  letter_type: string;
  delivery_rate: number; // computed
  response_rate: number; // computed
  follow_ups_set: number;
  responses: number;
}

// ─── Deal Tracking (Part 4) ─────────────────────────────────

export interface Deal {
  id: number;
  rep_id: number;
  property_address: string | null;
  marketing_channel: MarketingChannelType | null;
  exit_strategy: string | null; // 'wholesale', 'flip', 'novation', 'creative_finance', 'subject_to'
  date_contracted: string;
  status: "contracted" | "closed" | "lost";
  date_closed: string | null;
  days_until_coe: number | null;
  projected_profit: number;
  realized_profit: number;
  loss_reason: string | null;
  created_at: string;
}

// ─── Marketing ROI (Part 2.2 - End of Cycle) ────────────────

export interface MarketingROI {
  id: number;
  quarter: string;
  marketing_type: MarketingChannelType;
  marketing_spent: number;
  leads_generated: number;
  closed_contracts: number;
  profit_per_contract: number;
  total_profit: number;
  // Computed
  cost_per_lead: number;
  leads_per_contract: number;
  cost_per_contract: number;
  final_roi: number;
  created_at: string;
}

// ─── Leaderboard / Dashboard Types ──────────────────────────

export type KpiTier = "process" | "performance" | "profit";

export interface ProcessKpiEntry {
  rank: number;
  rep: Pick<Rep, "id" | "name" | "email" | "team" | "role" | "avatar_url">;
  cold_call: ColdCallMetrics;
  sms: SmsMetrics;
  ppc: PpcMetrics;
  direct_mail: DirectMailMetrics;
  total_score: number;
  change: number | null;
}

export interface PerformanceKpiEntry {
  rank: number;
  rep: Pick<Rep, "id" | "name" | "email" | "team" | "role" | "avatar_url">;
  qualification_calls: number;
  offers_made: number;
  contracts_signed: number;
  revenue_contracted: number;
  follow_ups_set: number;
  total_score: number;
  change: number | null;
  // Goal progress
  offers_goal: number;
  offers_pct: number;
  contracts_goal: number;
  contracts_pct: number;
}

export interface ProfitKpiEntry {
  rank: number;
  rep: Pick<Rep, "id" | "name" | "email" | "team" | "role" | "avatar_url">;
  revenue_contracted: number;
  revenue_closed: number;
  deals_closed: number;
  deals_lost: number;
  close_rate: number;
  avg_profit_per_deal: number;
  total_profit: number;
  total_score: number;
  change: number | null;
  // Goal progress
  revenue_goal: number;
  revenue_pct: number;
}

export interface DashboardResponse {
  period: {
    type: PeriodType;
    start: string;
    end: string;
    label: string;
    quarter: string;
  };
  process: ProcessKpiEntry[];
  performance: PerformanceKpiEntry[];
  profit: ProfitKpiEntry[];
  goals: QuarterlyGoal | null;
  teamTotals: TeamTotals;
}

export interface TeamTotals {
  calls_made: number;
  contacts_made: number;
  sms_sent: number;
  follow_ups_set: number;
  qualification_calls: number;
  offers_made: number;
  contracts_signed: number;
  revenue_contracted: number;
  deals_closed: number;
  revenue_closed: number;
  deals_lost: number;
  marketing_spent: number;
  total_leads: number;
}

export type PeriodType = "weekly" | "monthly" | "quarterly";

// ─── Scoring Weights ────────────────────────────────────────

// Process KPI weights (daily activity)
export const PROCESS_WEIGHTS = {
  calls_made: 0.5,
  contacts_made: 1,
  sms_sent: 0.1,
  sms_positive_responses: 3,
  follow_ups_set: 5,
  dm_letters_sent: 0.05,
  dm_responses: 5,
};

// Performance KPI weights (weekly results)
export const PERFORMANCE_WEIGHTS = {
  qualification_calls: 3,
  offers_made: 10,
  contracts_signed: 50,
  revenue_contracted: 0.001,
  follow_ups_set: 2,
};

// Profit KPI weights (quarterly outcomes)
export const PROFIT_WEIGHTS = {
  deals_closed: 25,
  revenue_closed: 0.001,
  close_rate_bonus: 100, // bonus for close rate > 70%
};

// ─── Labels ─────────────────────────────────────────────────

export const KPI_TIER_LABELS: Record<KpiTier, { title: string; subtitle: string }> = {
  process: {
    title: "Key Process Indicators",
    subtitle: "Day-to-day metrics tracked by internal directors — dials, texts, letters, contacts",
  },
  performance: {
    title: "Key Performance Indicators",
    subtitle: "Weekly metrics to keep you on track — qualification calls, offers, contracts",
  },
  profit: {
    title: "Key Profit Indicators",
    subtitle: "The promised land — contracted revenue, closed revenue, ROI, profitability",
  },
};

export const MARKETING_CHANNEL_LABELS: Record<MarketingChannelType, string> = {
  COLD_CALL: "Cold Call",
  SMS: "SMS/Text",
  PPC_GOOGLE: "Google PPC",
  PPC_FACEBOOK: "Facebook PPC",
  PPC_TIKTOK: "TikTok PPC",
  PPC_YOUTUBE: "YouTube PPC",
  DIRECT_MAIL: "Direct Mail",
  RADIO: "Radio",
  TV: "TV",
  PPL: "Pay Per Lead",
  OTHER: "Other",
};
