"use client";

import { formatHongKongTime, REFRESH_INTERVAL_MS } from "@/lib/time";

export function RefreshStatus({
  updatedAt,
  onRefresh,
  isRefreshing,
}: {
  updatedAt: Date | null;
  onRefresh: () => void;
  isRefreshing: boolean;
}) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted"
      data-refresh-ms={REFRESH_INTERVAL_MS}
    >
      <p data-testid="last-updated">
        {updatedAt
          ? `Last updated ${formatHongKongTime(updatedAt)} HKT · refreshes every minute`
          : "Refreshes every minute"}
      </p>
      <button
        type="button"
        data-testid="refresh"
        onClick={onRefresh}
        disabled={isRefreshing}
        className="rounded-full border border-line bg-card px-4 py-2 font-semibold text-ink hover:border-teal disabled:opacity-60"
      >
        {isRefreshing ? "Refreshing…" : "Refresh"}
      </button>
    </div>
  );
}
