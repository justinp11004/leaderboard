"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { DashboardResponse, PeriodType, KpiTier } from "@/lib/types";
import { KPI_TIER_LABELS } from "@/lib/types";
import LiveIndicator from "./LiveIndicator";
import PeriodToggle from "./PeriodToggle";
import TopThreePodium from "./TopThreePodium";
import GoalTracker from "./GoalTracker";
import ProcessTable from "./ProcessTable";
import PerformanceTable from "./PerformanceTable";
import ProfitTable from "./ProfitTable";
import KpiCard from "./KpiCard";

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toISOString().split("T")[0];
}

function getMonthStart(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

function getQuarterStart(date: Date): string {
  const q = Math.floor(date.getMonth() / 3);
  return `${date.getFullYear()}-${String(q * 3 + 1).padStart(2, "0")}-01`;
}

function navigatePeriod(periodType: PeriodType, current: string, dir: "prev" | "next"): string {
  const d = new Date(current + "T00:00:00Z");
  if (periodType === "weekly") d.setUTCDate(d.getUTCDate() + (dir === "next" ? 7 : -7));
  else if (periodType === "monthly") d.setUTCMonth(d.getUTCMonth() + (dir === "next" ? 1 : -1));
  else d.setUTCMonth(d.getUTCMonth() + (dir === "next" ? 3 : -3));
  return d.toISOString().split("T")[0];
}

const TIER_COLORS: Record<KpiTier, string> = {
  process: "from-blue-600 to-blue-700",
  performance: "from-purple-600 to-purple-700",
  profit: "from-emerald-600 to-emerald-700",
};

export default function Leaderboard() {
  const [periodType, setPeriodType] = useState<PeriodType>("weekly");
  const [periodStart, setPeriodStart] = useState(() => getWeekStart(new Date()));
  const [activeTier, setActiveTier] = useState<KpiTier>("performance");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/kpis?period=${periodType}&date=${periodStart}`);
      if (res.ok) setData(await res.json());
    } catch (err) {
      console.error("Failed to fetch:", err);
    } finally {
      setLoading(false);
    }
  }, [periodType, periodStart]);

  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  useEffect(() => {
    const es = new EventSource("/api/events");
    esRef.current = es;
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "leaderboard-update") fetchData();
        if (msg.type === "connected") setConnected(true);
      } catch {}
    };
    return () => { es.close(); };
  }, [fetchData]);

  useEffect(() => {
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleChangePeriod = (type: PeriodType) => {
    setPeriodType(type);
    const now = new Date();
    setPeriodStart(
      type === "weekly" ? getWeekStart(now) :
      type === "monthly" ? getMonthStart(now) :
      getQuarterStart(now)
    );
  };

  const handleNavigate = (dir: "prev" | "next") => {
    setPeriodStart((prev) => navigatePeriod(periodType, prev, dir));
  };

  // Get podium entries based on active tier
  const getPodiumEntries = () => {
    if (!data) return [];
    const list =
      activeTier === "process" ? data.process :
      activeTier === "performance" ? data.performance :
      data.profit;
    return list.slice(0, 3).map((e) => ({
      rank: e.rank,
      name: e.rep.name,
      avatar_url: e.rep.avatar_url,
      total_score: e.total_score,
      change: e.change,
    }));
  };

  const tierInfo = KPI_TIER_LABELS[activeTier];

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">
            Sales KPI Leaderboard
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Track performance across all three levels of KPIs
          </p>
        </div>
        <div className="flex items-center gap-4">
          <LiveIndicator connected={connected} />
          <a href="/admin" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
            Admin
          </a>
        </div>
      </div>

      {/* Period Toggle */}
      <div className="mb-6">
        <PeriodToggle
          periodType={periodType}
          periodLabel={data?.period.label ?? "Loading..."}
          onChangePeriod={handleChangePeriod}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Goal Tracker */}
      {data && <GoalTracker goals={data.goals} totals={data.teamTotals} periodType={periodType} />}

      {/* Team Summary Cards */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 mb-8">
          <KpiCard label="Dials" value={data.teamTotals.calls_made} small />
          <KpiCard label="Contacts" value={data.teamTotals.contacts_made} small />
          <KpiCard label="SMS Sent" value={data.teamTotals.sms_sent} small />
          <KpiCard label="Follow-Ups" value={data.teamTotals.follow_ups_set} small />
          <KpiCard label="Qual. Calls" value={data.teamTotals.qualification_calls} small />
          <KpiCard label="Offers" value={data.teamTotals.offers_made} small />
          <KpiCard label="Contracts" value={data.teamTotals.contracts_signed} small />
          <KpiCard label="Rev. Closed" value={data.teamTotals.revenue_closed} isCurrency small />
        </div>
      )}

      {/* KPI Tier Tabs */}
      <div className="flex gap-2 mb-6">
        {(["process", "performance", "profit"] as KpiTier[]).map((tier) => (
          <button
            key={tier}
            onClick={() => setActiveTier(tier)}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
              activeTier === tier
                ? `bg-gradient-to-r ${TIER_COLORS[tier]} text-white shadow-lg`
                : "bg-gray-800/50 text-gray-400 hover:text-white hover:bg-gray-800"
            }`}
          >
            <div className="font-bold text-xs uppercase tracking-wider">
              {tier === "process" ? "#1 Process" : tier === "performance" ? "#2 Performance" : "#3 Profit"}
            </div>
            <div className="text-[10px] mt-0.5 opacity-75">
              {tier === "process" ? "Daily Activity" : tier === "performance" ? "Weekly Results" : "The Promised Land"}
            </div>
          </button>
        ))}
      </div>

      {/* Tier Description */}
      <div className="mb-4">
        <h2 className="text-xl font-bold text-white">{tierInfo.title}</h2>
        <p className="text-sm text-gray-500">{tierInfo.subtitle}</p>
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
        </div>
      ) : data ? (
        <>
          {/* Podium */}
          <TopThreePodium
            entries={getPodiumEntries()}
            scoreLabel={activeTier === "profit" ? "profit pts" : "pts"}
          />

          {/* Table based on active tier */}
          <div className="bg-gray-900/30 border border-gray-800/50 rounded-xl overflow-hidden">
            {activeTier === "process" && <ProcessTable entries={data.process} />}
            {activeTier === "performance" && <PerformanceTable entries={data.performance} />}
            {activeTier === "profit" && <ProfitTable entries={data.profit} />}
          </div>
        </>
      ) : null}
    </div>
  );
}
