"use client";

import type { PerformanceKpiEntry } from "@/lib/types";

function RankBadge({ rank }: { rank: number }) {
  const colors: Record<number, string> = {
    1: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    2: "bg-gray-400/20 text-gray-300 border-gray-400/30",
    3: "bg-amber-700/20 text-amber-500 border-amber-700/30",
  };
  return (
    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold ${colors[rank] ?? "bg-gray-800 text-gray-400 border-gray-700"}`}>
      {rank}
    </span>
  );
}

function Change({ change }: { change: number | null }) {
  if (change === null) return <span className="text-gray-600 text-xs">NEW</span>;
  if (change > 0) return <span className="text-green-400 text-xs">+{change}</span>;
  if (change < 0) return <span className="text-red-400 text-xs">{change}</span>;
  return <span className="text-gray-600 text-xs">-</span>;
}

function GoalBar({ value, goal, label }: { value: number; goal: number; label: string }) {
  const pct = goal > 0 ? Math.min((value / goal) * 100, 120) : 0;
  const color = pct >= 100 ? "bg-green-500" : pct >= 70 ? "bg-blue-500" : pct >= 40 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="min-w-[100px]">
      <div className="flex justify-between text-xs mb-0.5">
        <span className="font-medium">{value}</span>
        <span className="text-gray-500">{goal > 0 ? `/ ${goal.toFixed(0)}` : ""}</span>
      </div>
      <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
    </div>
  );
}

export default function PerformanceTable({ entries }: { entries: PerformanceKpiEntry[] }) {
  if (entries.length === 0) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
            <th className="text-left px-3 py-3 w-16">Rank</th>
            <th className="text-left px-3 py-3">Rep</th>
            <th className="text-center px-3 py-3">Qual. Calls</th>
            <th className="text-center px-3 py-3">Offers Made</th>
            <th className="text-center px-3 py-3">Contracts</th>
            <th className="text-center px-3 py-3">Rev. Contracted</th>
            <th className="text-center px-3 py-3">Follow-Ups</th>
            <th className="text-right px-3 py-3">Score</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.rep.id} className="border-b border-gray-800/30 hover:bg-gray-800/30 animate-slide-in">
              <td className="px-3 py-3">
                <div className="flex items-center gap-1">
                  <RankBadge rank={e.rank} />
                  <Change change={e.change} />
                </div>
              </td>
              <td className="px-3 py-3">
                <div className="font-semibold">{e.rep.name}</div>
                {e.rep.role && <div className="text-xs text-gray-500 capitalize">{e.rep.role}</div>}
              </td>
              <td className="px-3 py-3 text-center font-medium">{e.qualification_calls}</td>
              <td className="px-3 py-3">
                <GoalBar value={e.offers_made} goal={e.offers_goal} label="offers" />
              </td>
              <td className="px-3 py-3">
                <GoalBar value={e.contracts_signed} goal={e.contracts_goal} label="contracts" />
              </td>
              <td className="px-3 py-3 text-center text-green-400 font-medium">
                ${e.revenue_contracted.toLocaleString()}
              </td>
              <td className="px-3 py-3 text-center">{e.follow_ups_set}</td>
              <td className="px-3 py-3 text-right">
                <span className="text-lg font-bold text-purple-400">{e.total_score.toLocaleString()}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 text-gray-500">
      <p className="text-lg mb-1">No performance data yet</p>
      <p className="text-sm">Offers, contracts, and qualification calls will appear here.</p>
    </div>
  );
}
