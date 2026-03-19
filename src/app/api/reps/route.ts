import { NextRequest, NextResponse } from "next/server";
import { getAllReps, upsertRep } from "@/lib/queries";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const reps = getAllReps();
  return NextResponse.json(reps);
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = body.name as string;
  if (!name) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  // If id is provided, update existing rep
  if (body.id) {
    const db = getDb();
    db.prepare(
      `UPDATE reps SET name = ?, email = ?, team = ?, active = ? WHERE id = ?`
    ).run(
      name,
      (body.email as string) ?? null,
      (body.team as string) ?? null,
      body.active !== undefined ? (body.active ? 1 : 0) : 1,
      body.id
    );
    const updated = db.prepare("SELECT * FROM reps WHERE id = ?").get(body.id);
    return NextResponse.json(updated);
  }

  const rep = upsertRep({
    ghl_contact_id: (body.ghl_contact_id as string) ?? null,
    name,
    email: (body.email as string) ?? null,
  });

  return NextResponse.json(rep, { status: 201 });
}
