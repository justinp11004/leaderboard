import type { DailyKpi } from "./types";

// Maps possible GHL form field names → canonical field names
// Supports multiple naming conventions per field
const FIELD_MAP: Record<string, keyof Omit<DailyKpi, "id" | "rep_id" | "created_at" | "raw_payload">> = {
  // Date
  date: "date",
  submission_date: "date",
  report_date: "date",

  // Cold Call
  calls_made: "calls_made",
  number_of_calls: "calls_made",
  calls: "calls_made",
  dials: "calls_made",
  dials_made: "calls_made",
  cold_calls: "calls_made",
  contacts_made: "contacts_made",
  contacts: "contacts_made",
  connects: "contacts_made",
  people_reached: "contacts_made",
  avg_call_time: "avg_call_time_seconds",
  avg_call_time_seconds: "avg_call_time_seconds",
  average_call_time: "avg_call_time_seconds",
  call_duration: "avg_call_time_seconds",

  // SMS
  sms_sent: "sms_sent",
  texts_sent: "sms_sent",
  outbound_sent: "sms_sent",
  outbound_texts: "sms_sent",
  sms_outbound: "sms_sent",
  sms_delivered: "sms_delivered",
  texts_delivered: "sms_delivered",
  sms_positive_responses: "sms_positive_responses",
  positive_responses: "sms_positive_responses",
  sms_responses: "sms_positive_responses",
  sms_optouts: "sms_optouts",
  opt_outs: "sms_optouts",
  optouts: "sms_optouts",
  sms_opt_outs: "sms_optouts",

  // General Acquisition Activity
  follow_ups_set: "follow_ups_set",
  follow_ups: "follow_ups_set",
  followups: "follow_ups_set",
  followups_set: "follow_ups_set",
  warm_leads: "follow_ups_set",
  qualification_calls: "qualification_calls",
  qual_calls: "qualification_calls",
  qualifying_calls: "qualification_calls",
  offers_made: "offers_made",
  offers: "offers_made",
  offers_submitted: "offers_made",
  contracts_signed: "contracts_signed",
  contracts: "contracts_signed",
  new_contracts: "contracts_signed",
  deals_contracted: "contracts_signed",
  revenue_contracted: "revenue_contracted",
  contracted_revenue: "revenue_contracted",
  projected_revenue: "revenue_contracted",
  contract_value: "revenue_contracted",

  // PPC
  ppc_spend: "ppc_spend",
  ad_spend: "ppc_spend",
  advertising_spend: "ppc_spend",
  ppc_clicks: "ppc_clicks",
  clicks: "ppc_clicks",
  ad_clicks: "ppc_clicks",
  ppc_leads: "ppc_leads",
  ppc_leads_generated: "ppc_leads",

  // Direct Mail
  dm_letters_sent: "dm_letters_sent",
  letters_sent: "dm_letters_sent",
  mailers_sent: "dm_letters_sent",
  direct_mail_sent: "dm_letters_sent",
  dm_responses: "dm_responses",
  mail_responses: "dm_responses",
  dm_follow_ups: "dm_follow_ups",
  mail_follow_ups: "dm_follow_ups",

  // Closed Deals
  deals_closed: "deals_closed",
  closed_deals: "deals_closed",
  closings: "deals_closed",
  revenue_closed: "revenue_closed",
  closed_revenue: "revenue_closed",
  realized_revenue: "revenue_closed",
};

export interface ParsedWebhook {
  contactId: string | null;
  name: string;
  email: string | null;
  role: string | null;
  kpiData: Omit<DailyKpi, "id" | "rep_id" | "created_at" | "raw_payload">;
  rawPayload: string;
}

export function parseGHLWebhook(body: Record<string, unknown>): ParsedWebhook {
  const raw = JSON.stringify(body);

  // Extract contact info
  const contact = (body.contact ?? body) as Record<string, unknown>;
  const contactId = str(body.contact_id) ?? str(body.contactId) ?? str(contact.id) ?? null;

  const firstName = str(contact.firstName) ?? str(contact.first_name) ?? "";
  const lastName = str(contact.lastName) ?? str(contact.last_name) ?? "";
  const fullName = str(contact.name) ?? str(body.name) ?? str(body.full_name) ?? str(body.rep_name) ?? "";
  const name = fullName || `${firstName} ${lastName}`.trim() || "Unknown Rep";

  const email = str(contact.email) ?? str(body.email) ?? str(body.rep_email) ?? null;
  const role = str(body.role) ?? str(body.rep_role) ?? str(contact.role) ?? null;

  // Extract KPI data from nested fields or top-level
  const fields = (body.fields ?? body.formData ?? body.form_data ?? body) as Record<string, unknown>;

  const kpiData = extractKpiData(fields);

  // Also try top-level if nested didn't yield results
  const hasValues = Object.entries(kpiData).some(([k, v]) => k !== "date" && v !== 0 && v !== "");
  if (!hasValues) {
    const topLevel = extractKpiData(body as Record<string, unknown>);
    Object.assign(kpiData, topLevel);
  }

  // Default date to today if not provided
  if (!kpiData.date) {
    kpiData.date = new Date().toISOString().split("T")[0];
  }

  return { contactId, name, email, role, kpiData, rawPayload: raw };
}

function extractKpiData(
  fields: Record<string, unknown>
): Omit<DailyKpi, "id" | "rep_id" | "created_at" | "raw_payload"> {
  const data: Omit<DailyKpi, "id" | "rep_id" | "created_at" | "raw_payload"> = {
    date: "",
    calls_made: 0,
    contacts_made: 0,
    avg_call_time_seconds: 0,
    sms_sent: 0,
    sms_delivered: 0,
    sms_positive_responses: 0,
    sms_optouts: 0,
    follow_ups_set: 0,
    qualification_calls: 0,
    offers_made: 0,
    contracts_signed: 0,
    revenue_contracted: 0,
    ppc_spend: 0,
    ppc_clicks: 0,
    ppc_leads: 0,
    dm_letters_sent: 0,
    dm_responses: 0,
    dm_follow_ups: 0,
    deals_closed: 0,
    revenue_closed: 0,
  };

  for (const [key, value] of Object.entries(fields)) {
    const normalized = key.toLowerCase().replace(/[\s\-\.]/g, "_").replace(/__+/g, "_");
    const mapped = FIELD_MAP[normalized];
    if (mapped) {
      if (mapped === "date") {
        const dateStr = str(value);
        if (dateStr) {
          // Parse various date formats
          const parsed = new Date(dateStr);
          if (!isNaN(parsed.getTime())) {
            data.date = parsed.toISOString().split("T")[0];
          }
        }
      } else {
        const num = parseNumeric(value);
        if (!isNaN(num)) {
          (data as Record<string, unknown>)[mapped] = num;
        }
      }
    }
  }

  return data;
}

function str(val: unknown): string | null {
  if (typeof val === "string" && val.length > 0) return val;
  return null;
}

function parseNumeric(val: unknown): number {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    // Remove currency symbols, commas
    const cleaned = val.replace(/[$,\s]/g, "");
    return Number(cleaned);
  }
  return NaN;
}
