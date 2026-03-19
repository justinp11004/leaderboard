"use client";

export default function LiveIndicator({ connected }: { connected: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          connected
            ? "bg-green-500 animate-pulse-live"
            : "bg-red-500"
        }`}
      />
      <span className={connected ? "text-green-400" : "text-red-400"}>
        {connected ? "LIVE" : "Disconnected"}
      </span>
    </div>
  );
}
