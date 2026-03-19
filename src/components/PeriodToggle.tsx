"use client";

import type { PeriodType } from "@/lib/types";

interface PeriodToggleProps {
  periodType: PeriodType;
  periodLabel: string;
  onChangePeriod: (type: PeriodType) => void;
  onNavigate: (direction: "prev" | "next") => void;
}

const PERIODS: { value: PeriodType; label: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
];

export default function PeriodToggle({
  periodType,
  periodLabel,
  onChangePeriod,
  onNavigate,
}: PeriodToggleProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="flex rounded-lg bg-gray-800 p-1">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => onChangePeriod(p.value)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              periodType === p.value
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-white"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate("prev")}
          className="p-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-lg font-semibold min-w-[220px] text-center">
          {periodLabel}
        </span>
        <button
          onClick={() => onNavigate("next")}
          className="p-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
