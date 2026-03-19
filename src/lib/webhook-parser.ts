import type { KpiMetrics } from "./types";

// Maps possible GHL form field names to our canonical KPI field names.
// Add alternate field name mappings here as needed.
const FIELD_MAP: Record<string, keyof KpiMetrics> = {
  calls_made: "calls_made",
  number_of_calls: "calls_made",
  calls: "calls_made",
  appointments_set: "appointments_set",
  appts_booked: "appointments_set",
  appointments: "appointments_set",
  deals_closed: "deals_closed",
  deals: "deals_closed",
  closed_deals: "deals_closed",
  revenue: "revenue",
  revenue_generated: "revenue",
  follow_ups: "follow_ups",
  followups: "follow_ups",
  follow_up: "follow_ups",
  proposals_sent: "proposals_sent",
  proposals: "proposals_sent",
};

export interface ParsedWebhook {
  contactId: string | null;
  name: string;
  email: string | null;
  metrics: KpiMetrics;
  timestamp: string;
  rawPayload: string;
}

export function parseGHLWebhook(body: Record<string, unknown>): ParsedWebhook {
  const raw = JSON.stringify(body);

  // Extract contact info — GHL sends this in various shapes
  const contact = (body.contact ?? body) as Record<string, unknown>;
  const contactId =
    str(body.contact_id) ?? str(body.contactId) ?? str(contact.id) ?? null;

  const firstName = str(contact.firstName) ?? str(contact.first_name) ?? "";
  const lastName = str(contact.lastName) ?? str(contact.last_name) ?? "";
  const fullName = str(contact.name) ?? str(body.name) ?? "";
  const name = fullName || `${firstName} ${lastName}`.trim() || "Unknown Rep";

  const email =
    str(contact.email) ?? str(body.email) ?? str(contact.Email) ?? null;

  // Extract KPI metrics from either a nested "fields" object or top-level keys
  const fields = (body.fields ?? body.formData ?? body) as Record<
    string,
    unknown
  >;
  const metrics = extractMetrics(fields);

  // If metrics are all zero, also try top-level body keys
  const hasValues = Object.values(metrics).some((v) => v > 0);
  if (!hasValues) {
    const topLevel = extractMetrics(body as Record<string, unknown>);
    Object.assign(metrics, topLevel);
  }

  const timestamp =
    str(body.timestamp) ??
    str(body.dateAdded) ??
    str(body.date_added) ??
    new Date().toISOString();

  return { contactId, name, email, metrics, timestamp, rawPayload: raw };
}

function extractMetrics(fields: Record<string, unknown>): KpiMetrics {
  const metrics: KpiMetrics = {
    calls_made: 0,
    appointments_set: 0,
    deals_closed: 0,
    revenue: 0,
    follow_ups: 0,
    proposals_sent: 0,
  };

  for (const [key, value] of Object.entries(fields)) {
    const normalized = key.toLowerCase().replace(/[\s-]/g, "_");
    const mapped = FIELD_MAP[normalized];
    if (mapped) {
      const num = Number(value);
      if (!isNaN(num)) {
        metrics[mapped] = num;
      }
    }
  }

  return metrics;
}

function str(val: unknown): string | null {
  if (typeof val === "string" && val.length > 0) return val;
  return null;
}
