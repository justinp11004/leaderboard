import { NextRequest, NextResponse } from "next/server";
import {
  insertMarketingSpend,
  getMarketingSpend,
  upsertMarketingROI,
  getMarketingROI,
} from "@/lib/queries";
import type { MarketingChannelType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const type = params.get("type"); // 'spend' or 'roi'
  const period = params.get("period") ?? "";
  const quarter = params.get("quarter") ?? "";

  if (type === "roi" && quarter) {
    return NextResponse.json(getMarketingROI(quarter));
  }
  if (period) {
    return NextResponse.json(getMarketingSpend(period));
  }

  return NextResponse.json([]);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const type = body.type as string;

  if (type === "roi") {
    // End of cycle marketing ROI
    const roi = upsertMarketingROI({
      quarter: body.quarter as string,
      marketing_type: body.marketing_type as MarketingChannelType,
      marketing_spent: Number(body.marketing_spent),
      leads_generated: Number(body.leads_generated),
      closed_contracts: Number(body.closed_contracts),
      profit_per_contract: Number(body.profit_per_contract),
    });
    return NextResponse.json(roi, { status: 201 });
  }

  // Regular marketing spend entry
  if (!body.marketing_type || !body.date_spent || !body.amount_spent) {
    return NextResponse.json(
      { error: "marketing_type, date_spent, and amount_spent are required" },
      { status: 400 }
    );
  }

  const id = insertMarketingSpend({
    marketing_type: body.marketing_type as MarketingChannelType,
    source_of_funds: (body.source_of_funds as string) ?? null,
    date_spent: body.date_spent as string,
    amount_spent: Number(body.amount_spent),
    spend_breakdown: (body.spend_breakdown as string) ?? null,
    pct_of_total_spend: Number(body.pct_of_total_spend ?? 0),
    leads_generated: Number(body.leads_generated ?? 0),
    period: body.period as string,
  });

  return NextResponse.json({ id }, { status: 201 });
}
