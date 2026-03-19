"use client";

import type { ProcessKpiEntry } from "@/lib/types";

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

function Pct({ value }: { value: number }) {
  const color = value >= 0.5 ? "text-green-400" : value >= 0.2 ? "text-yellow-400" : "text-red-400";
  return <span className={`${color} font-medium`}>{(value * 100).toFixed(1)}%</span>;
}

export default function ProcessTable({ entries }: { entries: ProcessKpiEntry[] }) {
  if (entries.length === 0) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-gray-500 uppercase tracking-wider border-b border-gray-800">
            <th className="text-left px-3 py-3 w-16">Rank</th>
            <th className="text-left px-3 py-3">Rep</th>
            <th className="text-center px-2 py-3" colSpan={4}>Cold Call</th>
            <th className="text-center px-2 py-3" colSpan={3}>SMS</th>
            <th className="text-center px-2 py-3" colSpan={2}>Direct Mail</th>
            <th className="text-right px-3 py-3">Score</th>
          </tr>
          <tr className="text-[10px] text-gray-600 border-b border-gray-800/50">
            <th></th>
            <th></th>
            <th className="px-2 py-1 text-center">Dials</th>
            <th className="px-2 py-1 text-center">Contacts</th>
            <th className="px-2 py-1 text-center">Connect%</th>
            <th className="px-2 py-1 text-center">Follow-Ups</th>
            <th className="px-2 py-1 text-center">Sent</th>
            <th className="px-2 py-1 text-center">Pos.Resp%</th>
            <th className="px-2 py-1 text-center">Opt-Out%</th>
            <th className="px-2 py-1 text-center">Sent</th>
            <th className="px-2 py-1 text-center">Resp%</th>
            <th></th>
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
              <td className="px-2 py-3 text-center font-medium">{e.cold_call.calls_made.toLocaleString()}</td>
              <td className="px-2 py-3 text-center">{e.cold_call.contacts_made.toLocaleString()}</td>
              <td className="px-2 py-3 text-center"><Pct value={e.cold_call.connect_rate} /></td>
              <td className="px-2 py-3 text-center text-blue-400 font-medium">{e.cold_call.follow_ups_set}</td>
              <td className="px-2 py-3 text-center">{e.sms.outbound_sent.toLocaleString()}</td>
              <td className="px-2 py-3 text-center"><Pct value={e.sms.positive_response_rate} /></td>
              <td className="px-2 py-3 text-center">
                <span className={e.sms.opt_out_rate > 0.2 ? "text-red-400" : "text-gray-400"}>
                  {(e.sms.opt_out_rate * 100).toFixed(1)}%
                </span>
              </td>
              <td className="px-2 py-3 text-center">{e.direct_mail.letters_sent.toLocaleString()}</td>
              <td className="px-2 py-3 text-center"><Pct value={e.direct_mail.response_rate} /></td>
              <td className="px-3 py-3 text-right">
                <span className="text-lg font-bold text-blue-400">{e.total_score.toLocaleString()}</span>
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
      <p className="text-lg mb-1">No process data yet</p>
      <p className="text-sm">Daily KPI submissions from your reps will appear here.</p>
    </div>
  );
}
