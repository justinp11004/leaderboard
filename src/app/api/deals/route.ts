import { NextRequest, NextResponse } from "next/server";
import { insertDeal, updateDeal, getDeals } from "@/lib/queries";
import type { MarketingChannelType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const filters: { rep_id?: number; status?: string; quarter?: string } = {};
  if (params.get("rep_id")) filters.rep_id = Number(params.get("rep_id"));
  if (params.get("status")) filters.status = params.get("status")!;
  if (params.get("quarter")) filters.quarter = params.get("quarter")!;

  const deals = getDeals(filters);
  return NextResponse.json(deals);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.rep_id || !body.date_contracted) {
    return NextResponse.json(
      { error: "rep_id and date_contracted are required" },
      { status: 400 }
    );
  }

  const id = insertDeal({
    rep_id: Number(body.rep_id),
    property_address: (body.property_address as string) ?? null,
    marketing_channel: (body.marketing_channel as MarketingChannelType) ?? null,
    exit_strategy: (body.exit_strategy as string) ?? null,
    date_contracted: body.date_contracted as string,
    status: (body.status as "contracted" | "closed" | "lost") ?? "contracted",
    date_closed: (body.date_closed as string) ?? null,
    days_until_coe: body.days_until_coe != null ? Number(body.days_until_coe) : null,
    projected_profit: Number(body.projected_profit ?? 0),
    realized_profit: Number(body.realized_profit ?? 0),
    loss_reason: (body.loss_reason as string) ?? null,
  });

  return NextResponse.json({ id }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  updateDeal(Number(body.id), body);
  return NextResponse.json({ success: true });
}
