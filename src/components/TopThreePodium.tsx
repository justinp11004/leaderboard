"use client";

interface PodiumEntry {
  rank: number;
  name: string;
  avatar_url: string | null;
  total_score: number;
  change: number | null;
}

interface Props {
  entries: PodiumEntry[];
  scoreLabel?: string;
}

const podiumColors = [
  "from-yellow-500/20 to-yellow-600/5 border-yellow-500/30",
  "from-gray-400/20 to-gray-500/5 border-gray-400/30",
  "from-amber-700/20 to-amber-800/5 border-amber-700/30",
];

const rankEmojis = ["\u{1F947}", "\u{1F948}", "\u{1F949}"];
const podiumHeights = ["h-32", "h-24", "h-20"];
const podiumOrder = [1, 0, 2];

function getInitials(name: string): string {
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

export default function TopThreePodium({ entries, scoreLabel = "pts" }: Props) {
  if (entries.length === 0) return null;

  const top3 = podiumOrder
    .map((i) => (i < entries.length ? { entry: entries[i], index: i } : null))
    .filter(Boolean) as Array<{ entry: PodiumEntry; index: number }>;

  return (
    <div className="flex items-end justify-center gap-4 mb-8">
      {top3.map(({ entry, index }) => (
        <div key={`podium-${index}`} className="flex flex-col items-center animate-slide-in"
          style={{ animationDelay: `${index * 100}ms` }}>
          <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${podiumColors[index]} border-2 flex items-center justify-center text-xl font-bold mb-2`}>
            {entry.avatar_url ? (
              <img src={entry.avatar_url} alt={entry.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              getInitials(entry.name)
            )}
          </div>
          <div className="text-center mb-2">
            <div className="font-semibold text-sm">{entry.name}</div>
            <div className="text-xs text-gray-400">{entry.total_score.toLocaleString()} {scoreLabel}</div>
          </div>
          <div className={`w-24 ${podiumHeights[index]} rounded-t-lg bg-gradient-to-t ${podiumColors[index]} border border-b-0 flex flex-col items-center justify-center`}>
            <span className="text-2xl">{rankEmojis[index]}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
