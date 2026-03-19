"use client";

import type { LeaderboardEntry, KpiMetrics } from "@/lib/types";

interface Props {
  entry: LeaderboardEntry;
  maxMetrics: KpiMetrics;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function RankBadge({ rank }: { rank: number }) {
  const colors: Record<number, string> = {
    1: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    2: "bg-gray-400/20 text-gray-300 border-gray-400/30",
    3: "bg-amber-700/20 text-amber-500 border-amber-700/30",
  };
  const style = colors[rank] ?? "bg-gray-800 text-gray-400 border-gray-700";

  return (
    <span
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border text-sm font-bold ${style}`}
    >
      {rank}
    </span>
  );
}

function ChangeIndicator({ change }: { change: number | null }) {
  if (change === null) {
    return <span className="text-gray-600 text-xs">NEW</span>;
  }
  if (change > 0) {
    return (
      <span className="text-green-400 text-xs flex items-center gap-0.5">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z"
            clipRule="evenodd"
          />
        </svg>
        {change}
      </span>
    );
  }
  if (change < 0) {
    return (
      <span className="text-red-400 text-xs flex items-center gap-0.5">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
        {Math.abs(change)}
      </span>
    );
  }
  return <span className="text-gray-600 text-xs">—</span>;
}

function MetricBar({
  value,
  max,
  isCurrency,
}: {
  value: number;
  max: number;
  isCurrency?: boolean;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  const display = isCurrency
    ? `$${value.toLocaleString()}`
    : value.toLocaleString();

  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <span className="text-sm font-medium w-16 text-right">{display}</span>
      <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function LeaderboardRow({ entry, maxMetrics }: Props) {
  return (
    <div className="flex items-center gap-4 py-3 px-4 rounded-xl bg-gray-900/50 hover:bg-gray-800/50 transition-colors animate-slide-in border border-gray-800/50">
      {/* Rank */}
      <div className="flex items-center gap-2 w-20">
        <RankBadge rank={entry.rank} />
        <ChangeIndicator change={entry.change} />
      </div>

      {/* Rep info */}
      <div className="flex items-center gap-3 w-48">
        <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold shrink-0">
          {entry.rep.avatar_url ? (
            <img
              src={entry.rep.avatar_url}
              alt={entry.rep.name}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            getInitials(entry.rep.name)
          )}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-sm truncate">{entry.rep.name}</div>
          {entry.rep.team && (
            <div className="text-xs text-gray-500 truncate">{entry.rep.team}</div>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="flex-1 grid grid-cols-6 gap-3">
        <MetricBar value={entry.metrics.calls_made} max={maxMetrics.calls_made} />
        <MetricBar value={entry.metrics.appointments_set} max={maxMetrics.appointments_set} />
        <MetricBar value={entry.metrics.deals_closed} max={maxMetrics.deals_closed} />
        <MetricBar value={entry.metrics.revenue} max={maxMetrics.revenue} isCurrency />
        <MetricBar value={entry.metrics.follow_ups} max={maxMetrics.follow_ups} />
        <MetricBar value={entry.metrics.proposals_sent} max={maxMetrics.proposals_sent} />
      </div>

      {/* Score */}
      <div className="w-24 text-right">
        <span className="text-lg font-bold text-blue-400">
          {entry.total_score.toLocaleString()}
        </span>
        <div className="text-xs text-gray-500">points</div>
      </div>
    </div>
  );
}
