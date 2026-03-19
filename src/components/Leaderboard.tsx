"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { LeaderboardResponse, PeriodType, KpiMetrics } from "@/lib/types";
import { KPI_LABELS } from "@/lib/types";
import LiveIndicator from "./LiveIndicator";
import PeriodToggle from "./PeriodToggle";
import TopThreePodium from "./TopThreePodium";
import LeaderboardRow from "./LeaderboardRow";
import KpiCard from "./KpiCard";

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toISOString().split("T")[0];
}

function getMonthStart(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function navigatePeriod(
  periodType: PeriodType,
  currentStart: string,
  direction: "prev" | "next"
): string {
  const d = new Date(currentStart + "T00:00:00Z");
  if (periodType === "weekly") {
    d.setUTCDate(d.getUTCDate() + (direction === "next" ? 7 : -7));
  } else {
    d.setUTCMonth(d.getUTCMonth() + (direction === "next" ? 1 : -1));
  }
  return d.toISOString().split("T")[0];
}

export default function Leaderboard() {
  const [periodType, setPeriodType] = useState<PeriodType>("weekly");
  const [periodStart, setPeriodStart] = useState(() => getWeekStart(new Date()));
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/kpis?period=${periodType}&date=${periodStart}`
      );
      if (res.ok) {
        const json: LeaderboardResponse = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error("Failed to fetch leaderboard:", err);
    } finally {
      setLoading(false);
    }
  }, [periodType, periodStart]);

  // Fetch data on period change
  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  // SSE connection
  useEffect(() => {
    const es = new EventSource("/api/events");
    eventSourceRef.current = es;

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "leaderboard-update") {
          fetchData();
        }
        if (msg.type === "connected") {
          setConnected(true);
        }
      } catch {
        // ignore parse errors
      }
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
    };
  }, [fetchData]);

  // Fallback polling every 30s
  useEffect(() => {
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleChangePeriod = (type: PeriodType) => {
    setPeriodType(type);
    const now = new Date();
    setPeriodStart(type === "weekly" ? getWeekStart(now) : getMonthStart(now));
  };

  const handleNavigate = (direction: "prev" | "next") => {
    setPeriodStart((prev) => navigatePeriod(periodType, prev, direction));
  };

  // Calculate max metrics for progress bars
  const maxMetrics: KpiMetrics = data
    ? data.leaderboard.reduce(
        (acc, e) => ({
          calls_made: Math.max(acc.calls_made, e.metrics.calls_made),
          appointments_set: Math.max(acc.appointments_set, e.metrics.appointments_set),
          deals_closed: Math.max(acc.deals_closed, e.metrics.deals_closed),
          revenue: Math.max(acc.revenue, e.metrics.revenue),
          follow_ups: Math.max(acc.follow_ups, e.metrics.follow_ups),
          proposals_sent: Math.max(acc.proposals_sent, e.metrics.proposals_sent),
        }),
        { calls_made: 0, appointments_set: 0, deals_closed: 0, revenue: 0, follow_ups: 0, proposals_sent: 0 }
      )
    : { calls_made: 0, appointments_set: 0, deals_closed: 0, revenue: 0, follow_ups: 0, proposals_sent: 0 };

  const kpiKeys = Object.keys(KPI_LABELS) as Array<keyof KpiMetrics>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Sales Leaderboard
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Track performance and compete
          </p>
        </div>
        <LiveIndicator connected={connected} />
      </div>

      {/* Period toggle */}
      <div className="mb-8">
        <PeriodToggle
          periodType={periodType}
          periodStart={periodStart}
          periodLabel={data?.period.label ?? "Loading..."}
          onChangePeriod={handleChangePeriod}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Team totals */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          {kpiKeys.map((key) => (
            <KpiCard
              key={key}
              label={KPI_LABELS[key]}
              value={data.totals[key]}
              isCurrency={key === "revenue"}
            />
          ))}
        </div>
      )}

      {loading && !data ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
        </div>
      ) : data && data.leaderboard.length > 0 ? (
        <>
          {/* Podium */}
          <TopThreePodium entries={data.leaderboard.slice(0, 3)} />

          {/* Column headers */}
          <div className="flex items-center gap-4 px-4 py-2 text-xs text-gray-500 uppercase tracking-wider">
            <div className="w-20">Rank</div>
            <div className="w-48">Rep</div>
            <div className="flex-1 grid grid-cols-6 gap-3">
              {kpiKeys.map((key) => (
                <div key={key}>{KPI_LABELS[key]}</div>
              ))}
            </div>
            <div className="w-24 text-right">Score</div>
          </div>

          {/* Rows */}
          <div className="flex flex-col gap-2">
            {data.leaderboard.map((entry) => (
              <LeaderboardRow
                key={entry.rep.id}
                entry={entry}
                maxMetrics={maxMetrics}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-20">
          <div className="text-gray-500 text-lg mb-2">No data yet</div>
          <p className="text-gray-600 text-sm">
            KPI submissions will appear here once your sales reps start filling out the GoHighLevel form.
          </p>
        </div>
      )}
    </div>
  );
}
