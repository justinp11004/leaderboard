"use client";

import type { QuarterlyGoal, TeamTotals, PeriodType } from "@/lib/types";

interface Props {
  goals: QuarterlyGoal | null;
  totals: TeamTotals;
  periodType: PeriodType;
}

export default function GoalTracker({ goals, totals, periodType }: Props) {
  if (!goals) {
    return (
      <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 mb-8">
        <p className="text-gray-500 text-sm text-center">
          No quarterly goals set. Go to <a href="/admin" className="text-blue-400 hover:text-blue-300">/admin</a> to set goals.
        </p>
      </div>
    );
  }

  // Pick the right targets based on period type
  const targets = periodType === "quarterly"
    ? {
        revenue: goals.realized_revenue_goal,
        projected: goals.lockup_amount,
        contracts: goals.contracts_needed,
        offers: goals.quarterly_offers_needed,
        leads: goals.quarterly_leads_needed,
      }
    : periodType === "monthly"
    ? {
        revenue: goals.monthly_revenue,
        projected: goals.monthly_projected_revenue,
        contracts: goals.monthly_contracts,
        offers: goals.monthly_offers,
        leads: goals.monthly_leads,
      }
    : {
        revenue: goals.weekly_revenue,
        projected: goals.weekly_projected_revenue,
        contracts: goals.weekly_contracts,
        offers: goals.weekly_offers,
        leads: goals.weekly_leads,
      };

  const metrics = [
    { label: "Realized Revenue", value: totals.revenue_closed, goal: targets.revenue, isCurrency: true },
    { label: "Projected Revenue", value: totals.revenue_contracted, goal: targets.projected, isCurrency: true },
    { label: "Contracts Signed", value: totals.contracts_signed, goal: targets.contracts },
    { label: "Offers Made", value: totals.offers_made, goal: targets.offers },
    { label: "Leads Generated", value: totals.follow_ups_set, goal: targets.leads },
  ];

  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
          Revenue Goal Tracker — {goals.quarter}
        </h3>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span>Close Ratio: {(goals.successful_close_ratio * 100).toFixed(0)}%</span>
          <span>Avg Deal: ${goals.avg_deal_size.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        {metrics.map((m) => {
          const pct = m.goal > 0 ? (m.value / m.goal) * 100 : 0;
          const color = pct >= 100 ? "bg-green-500" : pct >= 70 ? "bg-blue-500" : pct >= 40 ? "bg-yellow-500" : "bg-red-500";
          const formatted = m.isCurrency
            ? `$${m.value.toLocaleString()}`
            : m.value.toLocaleString();
          const goalFormatted = m.isCurrency
            ? `$${Math.round(m.goal).toLocaleString()}`
            : m.goal.toFixed(1);

          return (
            <div key={m.label}>
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs text-gray-400">{m.label}</span>
                <span className="text-xs text-gray-600">{pct.toFixed(0)}%</span>
              </div>
              <div className="text-xl font-bold text-white mb-1">{formatted}</div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden mb-1">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${color}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
              <div className="text-xs text-gray-600">Goal: {goalFormatted}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
