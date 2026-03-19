import {
  PROCESS_WEIGHTS,
  PERFORMANCE_WEIGHTS,
  PROFIT_WEIGHTS,
} from "./types";

// ─── Score Calculations ─────────────────────────────────────

export function calculateProcessScore(data: {
  calls_made: number;
  contacts_made: number;
  sms_sent: number;
  sms_positive_responses: number;
  follow_ups_set: number;
  dm_letters_sent: number;
  dm_responses: number;
}): number {
  return (
    data.calls_made * PROCESS_WEIGHTS.calls_made +
    data.contacts_made * PROCESS_WEIGHTS.contacts_made +
    data.sms_sent * PROCESS_WEIGHTS.sms_sent +
    data.sms_positive_responses * PROCESS_WEIGHTS.sms_positive_responses +
    data.follow_ups_set * PROCESS_WEIGHTS.follow_ups_set +
    data.dm_letters_sent * PROCESS_WEIGHTS.dm_letters_sent +
    data.dm_responses * PROCESS_WEIGHTS.dm_responses
  );
}

export function calculatePerformanceScore(data: {
  qualification_calls: number;
  offers_made: number;
  contracts_signed: number;
  revenue_contracted: number;
  follow_ups_set: number;
}): number {
  return (
    data.qualification_calls * PERFORMANCE_WEIGHTS.qualification_calls +
    data.offers_made * PERFORMANCE_WEIGHTS.offers_made +
    data.contracts_signed * PERFORMANCE_WEIGHTS.contracts_signed +
    data.revenue_contracted * PERFORMANCE_WEIGHTS.revenue_contracted +
    data.follow_ups_set * PERFORMANCE_WEIGHTS.follow_ups_set
  );
}

export function calculateProfitScore(data: {
  deals_closed: number;
  revenue_closed: number;
  close_rate: number;
}): number {
  let score =
    data.deals_closed * PROFIT_WEIGHTS.deals_closed +
    data.revenue_closed * PROFIT_WEIGHTS.revenue_closed;
  // Bonus for maintaining healthy close rate (70-80%)
  if (data.close_rate >= 0.7 && data.close_rate <= 0.85) {
    score += PROFIT_WEIGHTS.close_rate_bonus;
  }
  return score;
}

// ─── Revenue Goal Reverse Engineering (Part 1) ──────────────

export function reverseEngineerGoals(input: {
  realized_revenue_goal: number;
  successful_close_ratio: number;
  avg_deal_size: number;
  offers_per_contract: number;
  leads_per_contract: number;
}) {
  const lockup_amount = input.realized_revenue_goal / input.successful_close_ratio;
  const contracts_needed = lockup_amount / input.avg_deal_size;
  const quarterly_offers_needed = contracts_needed * input.offers_per_contract;
  const quarterly_leads_needed = contracts_needed * input.leads_per_contract;

  const monthly_revenue = input.realized_revenue_goal / 3;
  const monthly_projected_revenue = lockup_amount / 3;
  const monthly_contracts = contracts_needed / 3;
  const monthly_offers = quarterly_offers_needed / 3;
  const monthly_leads = quarterly_leads_needed / 3;

  const weekly_revenue = monthly_revenue / 4;
  const weekly_projected_revenue = monthly_projected_revenue / 4;
  const weekly_contracts = monthly_contracts / 4;
  const weekly_offers = monthly_offers / 4;
  const weekly_leads = monthly_leads / 4;

  return {
    lockup_amount,
    contracts_needed,
    quarterly_offers_needed,
    quarterly_leads_needed,
    monthly_revenue,
    monthly_projected_revenue,
    monthly_contracts,
    monthly_offers,
    monthly_leads,
    weekly_revenue,
    weekly_projected_revenue,
    weekly_contracts,
    weekly_offers,
    weekly_leads,
  };
}

// ─── Marketing ROI Calculations (Part 2.2) ──────────────────

export function calculateMarketingROI(input: {
  marketing_spent: number;
  leads_generated: number;
  closed_contracts: number;
  profit_per_contract: number;
}) {
  const cost_per_lead =
    input.leads_generated > 0 ? input.marketing_spent / input.leads_generated : 0;
  const leads_per_contract =
    input.closed_contracts > 0 ? input.leads_generated / input.closed_contracts : 0;
  const cost_per_contract =
    input.closed_contracts > 0 ? input.marketing_spent / input.closed_contracts : 0;
  const total_profit = input.closed_contracts * input.profit_per_contract;
  const final_roi =
    input.marketing_spent > 0 ? total_profit / input.marketing_spent : 0;

  return {
    cost_per_lead,
    leads_per_contract,
    cost_per_contract,
    total_profit,
    final_roi,
  };
}

// ─── Date Utilities ─────────────────────────────────────────

export function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

export function getWeekEnd(weekStart: string): string {
  const d = new Date(weekStart + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().split("T")[0];
}

export function getMonthStart(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function getMonthEnd(monthStart: string): string {
  const d = new Date(monthStart + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

export function getQuarterStart(date: Date): string {
  const y = date.getUTCFullYear();
  const q = Math.floor(date.getUTCMonth() / 3);
  const m = String(q * 3 + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function getQuarterEnd(quarterStart: string): string {
  const d = new Date(quarterStart + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 3);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

export function getQuarterLabel(date: Date): string {
  const y = date.getUTCFullYear();
  const q = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${y}-Q${q}`;
}

export function getPreviousPeriodStart(
  periodType: "weekly" | "monthly" | "quarterly",
  periodStart: string
): string {
  const d = new Date(periodStart + "T00:00:00Z");
  if (periodType === "weekly") {
    d.setUTCDate(d.getUTCDate() - 7);
  } else if (periodType === "monthly") {
    d.setUTCMonth(d.getUTCMonth() - 1);
  } else {
    d.setUTCMonth(d.getUTCMonth() - 3);
  }
  return d.toISOString().split("T")[0];
}

export function formatPeriodLabel(
  periodType: "weekly" | "monthly" | "quarterly",
  periodStart: string
): string {
  const d = new Date(periodStart + "T00:00:00Z");
  if (periodType === "weekly") {
    const end = new Date(d);
    end.setUTCDate(end.getUTCDate() + 6);
    const fmt = (dt: Date) =>
      dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    return `Week of ${fmt(d)} – ${fmt(end)}`;
  } else if (periodType === "monthly") {
    return d.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  } else {
    const y = d.getUTCFullYear();
    const q = Math.floor(d.getUTCMonth() / 3) + 1;
    return `Q${q} ${y}`;
  }
}
