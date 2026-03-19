import type { KpiMetrics } from "./types";
import { KPI_WEIGHTS } from "./types";

export function calculateScore(metrics: KpiMetrics): number {
  return Object.entries(KPI_WEIGHTS).reduce((sum, [key, weight]) => {
    return sum + (metrics[key as keyof KpiMetrics] ?? 0) * weight;
  }, 0);
}

export function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1; // Monday = 0
  d.setUTCDate(d.getUTCDate() - diff);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

export function getWeekEnd(weekStart: string): string {
  const d = new Date(weekStart + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 6);
  return d.toISOString().split("T")[0];
}

export function getMonthStart(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

export function getMonthEnd(monthStart: string): string {
  const d = new Date(monthStart + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

export function getPreviousPeriodStart(
  periodType: "weekly" | "monthly",
  periodStart: string
): string {
  const d = new Date(periodStart + "T00:00:00Z");
  if (periodType === "weekly") {
    d.setUTCDate(d.getUTCDate() - 7);
  } else {
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return d.toISOString().split("T")[0];
}

export function formatPeriodLabel(
  periodType: "weekly" | "monthly",
  periodStart: string
): string {
  const d = new Date(periodStart + "T00:00:00Z");
  if (periodType === "weekly") {
    const end = new Date(d);
    end.setUTCDate(end.getUTCDate() + 6);
    const fmt = (dt: Date) =>
      dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
    return `Week of ${fmt(d)} – ${fmt(end)}`;
  } else {
    return d.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  }
}
