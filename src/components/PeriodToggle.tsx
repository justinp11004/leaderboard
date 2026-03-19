"use client";

import type { PeriodType } from "@/lib/types";

interface PeriodToggleProps {
  periodType: PeriodType;
  periodStart: string;
  periodLabel: string;
  onChangePeriod: (type: PeriodType) => void;
  onNavigate: (direction: "prev" | "next") => void;
}

export default function PeriodToggle({
  periodType,
  periodLabel,
  onChangePeriod,
  onNavigate,
}: PeriodToggleProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      {/* Period type toggle */}
      <div className="flex rounded-lg bg-gray-800 p-1">
        <button
          onClick={() => onChangePeriod("weekly")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            periodType === "weekly"
              ? "bg-blue-600 text-white"
              : "text-gray-400 hover:text-white"
          }`}
        >
          Weekly
        </button>
        <button
          onClick={() => onChangePeriod("monthly")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            periodType === "monthly"
              ? "bg-blue-600 text-white"
              : "text-gray-400 hover:text-white"
          }`}
        >
          Monthly
        </button>
      </div>

      {/* Period navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate("prev")}
          className="p-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors"
          aria-label="Previous period"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-lg font-semibold min-w-[200px] text-center">
          {periodLabel}
        </span>
        <button
          onClick={() => onNavigate("next")}
          className="p-2 rounded-md bg-gray-800 hover:bg-gray-700 transition-colors"
          aria-label="Next period"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}
