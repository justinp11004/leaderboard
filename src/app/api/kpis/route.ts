import { NextRequest, NextResponse } from "next/server";
import {
  getProcessLeaderboard,
  getPerformanceLeaderboard,
  getProfitLeaderboard,
  getTeamTotals,
  getQuarterlyGoal,
} from "@/lib/queries";
import {
  getWeekStart,
  getWeekEnd,
  getMonthStart,
  getMonthEnd,
  getQuarterStart,
  getQuarterEnd,
  getQuarterLabel,
  formatPeriodLabel,
} from "@/lib/kpi-calculator";
import type { PeriodType, DashboardResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const periodType = (params.get("period") ?? "weekly") as PeriodType;
  const dateParam = params.get("date");
  const date = dateParam ? new Date(dateParam + "T00:00:00Z") : new Date();

  let periodStart: string;
  let periodEnd: string;

  if (periodType === "quarterly") {
    periodStart = getQuarterStart(date);
    periodEnd = getQuarterEnd(periodStart);
  } else if (periodType === "monthly") {
    periodStart = getMonthStart(date);
    periodEnd = getMonthEnd(periodStart);
  } else {
    periodStart = getWeekStart(date);
    periodEnd = getWeekEnd(periodStart);
  }

  const quarter = getQuarterLabel(date);
  const goals = getQuarterlyGoal(quarter);
  const label = formatPeriodLabel(periodType, periodStart);

  const process = getProcessLeaderboard(periodType, periodStart);
  const performance = getPerformanceLeaderboard(periodType, periodStart, goals);
  const profit = getProfitLeaderboard(periodType, periodStart, periodEnd, goals);
  const teamTotals = getTeamTotals(periodType, periodStart);

  const response: DashboardResponse = {
    period: {
      type: periodType,
      start: periodStart,
      end: periodEnd,
      label,
      quarter,
    },
    process,
    performance,
    profit,
    goals,
    teamTotals,
  };

  return NextResponse.json(response);
}
