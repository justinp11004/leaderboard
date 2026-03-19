"use client";

import type { ProfitKpiEntry } from "@/lib/types";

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

function CloseRateBadge({ rate }: { rate: number }) {
  const pct = (rate * 100).toFixed(0);
  let color = "text-red-400 bg-red-500/10";
  if (rate >= 0.7 && rate <= 0.85) color = "text-green-400 bg-green-500/10";
  else if (rate >= 0.6) color = "text-yellow-400 bg-yellow-500/10";
  else if (rate > 0.85) color = "text-orange-400 bg-orange-500/10"; // Too high can be bad too

  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
      {pct}%
    </span>
  );
}

export default function ProfitTable({ entries }: { entries: ProfitKpiEntry[] }) {
  if (entries.length === 0) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
            <th className="text-left px-3 py-3 w-16">Rank</th>
            <th className="text-left px-3 py-3">Rep</th>
            <th className="text-center px-3 py-3">Rev. Contracted</th>
            <th className="text-center px-3 py-3">Rev. Closed</th>
            <th className="text-center px-3 py-3">Deals Closed</th>
            <th className="text-center px-3 py-3">Deals Lost</th>
            <th className="text-center px-3 py-3">Close Rate</th>
            <th className="text-center px-3 py-3">Avg Profit/Deal</th>
            <th className="text-center px-3 py-3">Total Profit</th>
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
                {e.rep.team && <div className="text-xs text-gray-500">{e.rep.team}</div>}
              </td>
              <td className="px-3 py-3 text-center text-yellow-400">
                ${e.revenue_contracted.toLocaleString()}
              </td>
              <td className="px-3 py-3 text-center text-green-400 font-medium">
                ${e.revenue_closed.toLocaleString()}
              </td>
              <td className="px-3 py-3 text-center font-medium">{e.deals_closed}</td>
              <td className="px-3 py-3 text-center text-red-400">{e.deals_lost}</td>
              <td className="px-3 py-3 text-center">
                <CloseRateBadge rate={e.close_rate} />
              </td>
              <td className="px-3 py-3 text-center">${e.avg_profit_per_deal.toLocaleString()}</td>
              <td className="px-3 py-3 text-center text-green-400 font-bold">
                ${e.total_profit.toLocaleString()}
              </td>
              <td className="px-3 py-3 text-right">
                <span className="text-lg font-bold text-emerald-400">{e.total_score.toLocaleString()}</span>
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
      <p className="text-lg mb-1">No profit data yet</p>
      <p className="text-sm">Closed deals and realized revenue will appear here.</p>
    </div>
  );
}
