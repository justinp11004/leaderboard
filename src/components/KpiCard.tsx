"use client";

interface KpiCardProps {
  label: string;
  value: number;
  isCurrency?: boolean;
  isPercent?: boolean;
  goal?: number;
  small?: boolean;
}

export default function KpiCard({ label, value, isCurrency, isPercent, goal, small }: KpiCardProps) {
  const formatted = isCurrency
    ? `$${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
    : isPercent
    ? `${(value * 100).toFixed(1)}%`
    : value.toLocaleString();

  const pct = goal && goal > 0 ? Math.min((value / goal) * 100, 100) : null;

  return (
    <div className={`bg-gray-800/50 border border-gray-700/50 rounded-xl ${small ? "p-3" : "p-4"}`}>
      <div className={`${small ? "text-xs" : "text-sm"} text-gray-400 mb-1`}>{label}</div>
      <div className={`${small ? "text-lg" : "text-2xl"} font-bold text-white animate-count-up`}>
        {formatted}
      </div>
      {pct !== null && (
        <div className="mt-2">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{pct.toFixed(0)}% of goal</span>
            <span>
              {isCurrency ? "$" : ""}
              {goal!.toLocaleString()}
            </span>
          </div>
          <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                pct >= 100 ? "bg-green-500" : pct >= 70 ? "bg-blue-500" : pct >= 40 ? "bg-yellow-500" : "bg-red-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
