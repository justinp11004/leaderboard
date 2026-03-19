"use client";

interface KpiCardProps {
  label: string;
  value: number;
  isCurrency?: boolean;
}

export default function KpiCard({ label, value, isCurrency }: KpiCardProps) {
  const formatted = isCurrency
    ? `$${value.toLocaleString("en-US", { minimumFractionDigits: 0 })}`
    : value.toLocaleString();

  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
      <div className="text-sm text-gray-400 mb-1">{label}</div>
      <div className="text-2xl font-bold text-white">{formatted}</div>
    </div>
  );
}
