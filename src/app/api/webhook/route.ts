import { NextRequest, NextResponse } from "next/server";
import { parseGHLWebhook } from "@/lib/webhook-parser";
import { upsertRep, insertDailyKpi, recalculateAllPeriods } from "@/lib/queries";
import { sseEmitter } from "@/lib/sse";

export async function POST(request: NextRequest) {
  // Validate webhook secret
  const secret = process.env.WEBHOOK_SECRET;
  if (secret) {
    const headerSecret =
      request.headers.get("x-webhook-secret") ??
      request.nextUrl.searchParams.get("secret");
    if (headerSecret !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const parsed = parseGHLWebhook(body);

    // Upsert the sales rep
    const rep = upsertRep({
      ghl_contact_id: parsed.contactId,
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
    });

    // Insert daily KPI submission
    insertDailyKpi(rep.id, parsed.kpiData, parsed.rawPayload);

    // Recalculate weekly, monthly, and quarterly summaries
    recalculateAllPeriods(rep.id, parsed.kpiData.date);

    // Notify connected clients
    sseEmitter.broadcast({
      type: "leaderboard-update",
      repId: rep.id,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, repId: rep.id });
  } catch (err) {
    console.error("Webhook processing error:", err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
