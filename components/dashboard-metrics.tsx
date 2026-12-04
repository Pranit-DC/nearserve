import { DigitSwap } from "@/components/ui/digit-swap";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export type DashboardMetric = { label: string; value: ReactNode; note?: string };

// Adapted from Blocks.so stats-02 (MIT).
export function DashboardMetrics({
  metrics,
  loading = false,
  error,
  onRetry,
}: {
  metrics: DashboardMetric[];
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <p role="alert" className="text-sm text-muted-foreground">{error}</p>
        {onRetry && <Button type="button" variant="outline" onClick={onRetry}>Retry</Button>}
      </div>
    );
  }

  return (
    <dl aria-busy={loading} className="grid grid-cols-1 divide-y overflow-hidden rounded-lg border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
      {metrics.map(({ label, value, note }) => (
        <div key={label} className="min-w-0 px-4 py-3.5 sm:px-6 md:py-5">
          <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
          <dd className="mt-1.5 break-words text-2xl font-semibold tabular-nums">
            {loading ? <Skeleton className="h-8 w-20" /> : typeof value === "number" || typeof value === "string" ? (
              <DigitSwap value={value} />
            ) : value}
            {!loading && note && <p className="mt-1 text-xs font-normal text-muted-foreground">{note}</p>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
