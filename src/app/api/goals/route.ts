import { NextRequest, NextResponse } from "next/server";
import { upsertQuarterlyGoal, getAllQuarterlyGoals, getQuarterlyGoal } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const quarter = request.nextUrl.searchParams.get("quarter");
  if (quarter) {
    const goal = getQuarterlyGoal(quarter);
    return goal
      ? NextResponse.json(goal)
      : NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(getAllQuarterlyGoals());
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const required = [
    "quarter",
    "realized_revenue_goal",
    "successful_close_ratio",
    "avg_deal_size",
    "offers_per_contract",
    "leads_per_contract",
  ];

  for (const field of required) {
    if (body[field] === undefined || body[field] === null) {
      return NextResponse.json({ error: `${field} is required` }, { status: 400 });
    }
  }

  const goal = upsertQuarterlyGoal({
    quarter: body.quarter as string,
    realized_revenue_goal: Number(body.realized_revenue_goal),
    successful_close_ratio: Number(body.successful_close_ratio),
    avg_deal_size: Number(body.avg_deal_size),
    offers_per_contract: Number(body.offers_per_contract),
    leads_per_contract: Number(body.leads_per_contract),
  });

  return NextResponse.json(goal, { status: 201 });
}
