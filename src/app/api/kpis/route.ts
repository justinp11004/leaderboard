import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard, getTeamTotals } from "@/lib/queries";
import {
  getWeekStart,
  getWeekEnd,
  getMonthStart,
  getMonthEnd,
  formatPeriodLabel,
} from "@/lib/kpi-calculator";
import type { PeriodType, LeaderboardResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const periodType: PeriodType =
    params.get("period") === "monthly" ? "monthly" : "weekly";

  const dateParam = params.get("date");
  const date = dateParam ? new Date(dateParam + "T00:00:00Z") : new Date();

  let periodStart: string;
  let periodEnd: string;

  if (periodType === "weekly") {
    periodStart = getWeekStart(date);
    periodEnd = getWeekEnd(periodStart);
  } else {
    periodStart = getMonthStart(date);
    periodEnd = getMonthEnd(periodStart);
  }

  const leaderboard = getLeaderboard(periodType, periodStart, periodEnd);
  const totals = getTeamTotals(periodType, periodStart);
  const label = formatPeriodLabel(periodType, periodStart);

  const response: LeaderboardResponse = {
    period: {
      type: periodType,
      start: periodStart,
      end: periodEnd,
      label,
    },
    leaderboard,
    totals,
  };

  return NextResponse.json(response);
}
