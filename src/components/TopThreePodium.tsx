"use client";

import type { LeaderboardEntry } from "@/lib/types";

interface Props {
  entries: LeaderboardEntry[];
}

const podiumColors = [
  "from-yellow-500/20 to-yellow-600/5 border-yellow-500/30",
  "from-gray-400/20 to-gray-500/5 border-gray-400/30",
  "from-amber-700/20 to-amber-800/5 border-amber-700/30",
];

const rankLabels = ["1st", "2nd", "3rd"];
const rankEmojis = ["\u{1F947}", "\u{1F948}", "\u{1F949}"];
const podiumHeights = ["h-32", "h-24", "h-20"];
const podiumOrder = [1, 0, 2]; // Display: 2nd, 1st, 3rd

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function TopThreePodium({ entries }: Props) {
  if (entries.length === 0) return null;

  // Pad to 3 entries
  const top3 = podiumOrder
    .map((i) => (i < entries.length ? { entry: entries[i], index: i } : null))
    .filter(Boolean) as Array<{ entry: LeaderboardEntry; index: number }>;

  return (
    <div className="flex items-end justify-center gap-4 mb-8">
      {top3.map(({ entry, index }) => (
        <div
          key={entry.rep.id}
          className={`flex flex-col items-center animate-slide-in`}
          style={{ animationDelay: `${index * 100}ms` }}
        >
          {/* Avatar */}
          <div
            className={`w-16 h-16 rounded-full bg-gradient-to-br ${podiumColors[index]} border-2 flex items-center justify-center text-xl font-bold mb-2`}
          >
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

          {/* Name and score */}
          <div className="text-center mb-2">
            <div className="font-semibold text-sm">{entry.rep.name}</div>
            <div className="text-xs text-gray-400">
              {entry.total_score.toLocaleString()} pts
            </div>
          </div>

          {/* Podium block */}
          <div
            className={`w-24 ${podiumHeights[index]} rounded-t-lg bg-gradient-to-t ${podiumColors[index]} border border-b-0 flex flex-col items-center justify-center`}
          >
            <span className="text-2xl">{rankEmojis[index]}</span>
            <span className="text-xs font-medium text-gray-300">
              {rankLabels[index]}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
