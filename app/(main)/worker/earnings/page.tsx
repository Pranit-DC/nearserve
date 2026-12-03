"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DashboardMetrics } from "@/components/dashboard-metrics";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardStats } from "@/hooks/use-dashboard-stats";
import { completionEarnings } from "@/lib/earnings-series";

type EarningsJob = {
  id: string;
  description: string;
  charge: number;
  date: string;
  completedAt: string | null;
  customer: string;
};

type EarningsData = {
  total: number;
  thisMonth: number;
  lastMonth: number;
  monthlyChange: number;
  jobs: EarningsJob[];
};

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const shortRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

function displayDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "Date unavailable";
}

// Adapted from Blocks.so stats-10 (MIT). The visible data table also serves as an alternative to the chart.
function EarningsChart({ jobs }: { jobs: EarningsJob[] }) {
  const { rows, undated } = completionEarnings(jobs);
  const hasData = rows.some((row) => row.jobs > 0);

  return (
    <section aria-labelledby="completion-earnings-title" className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <header className="border-b px-4 py-4 sm:px-6">
        <h2 id="completion-earnings-title" className="text-lg">Completed job value by completion month</h2>
        <p className="mt-1 text-sm text-muted-foreground">Last six calendar months in India Standard Time.</p>
      </header>
      {hasData ? (
        <div className="h-56 min-w-0 px-2 pt-4 sm:px-4" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 4 }} accessibilityLayer={false}>
              <XAxis dataKey="label" tickFormatter={(label: string) => label.split(" ")[0]} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis width={58} tickFormatter={(value: number) => shortRupees.format(value)} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip formatter={(value) => [rupees.format(Number(value ?? 0)), "Completed job value"]} contentStyle={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)", borderRadius: 8 }} />
              <Area dataKey="amount" type="monotone" stroke="var(--primary)" strokeWidth={2} fill="var(--primary)" fillOpacity={0.14} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="px-4 py-6 text-sm text-muted-foreground sm:px-6">No dated completed jobs in this period.</p>
      )}
      {undated > 0 && (
        <p className="px-4 pb-4 text-sm text-muted-foreground sm:px-6">
          {undated} {undated === 1 ? "job has" : "jobs have"} no completion date. Their amounts are included in total earnings.
        </p>
      )}
      <details className="border-t px-4 py-3 sm:px-6">
        <summary className="cursor-pointer text-sm font-medium">Monthly breakdown</summary>
        <dl className="mt-2 divide-y">
          {rows.map(({ key, label, amount }) => (
            <div key={key} className="flex items-center justify-between gap-3 py-2 text-sm">
              <dt>{label}</dt>
              <dd className="tabular-nums">{rupees.format(amount)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}

export default function WorkerEarningsPage() {
  const { stats: data, loading, error, retry } = useDashboardStats<EarningsData>("/api/worker/earnings");
  const jobCount = data?.jobs.length ?? 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl">Earnings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Track completed jobs and the amounts recorded for them.</p>
      </header>

      <DashboardMetrics
        loading={loading}
        error={error ? "Earnings could not be loaded." : undefined}
        onRetry={retry}
        metrics={[
          { label: "Total earnings", value: data && rupees.format(data.total), note: "All completed jobs" },
          { label: "This month", value: data && rupees.format(data.thisMonth), note: "By booking month" },
          { label: "Monthly change", value: data && `${data.monthlyChange > 0 ? "+" : ""}${data.monthlyChange.toFixed(1)}%`, note: data ? `Versus ${rupees.format(data.lastMonth)} last booking month` : undefined },
        ]}
      />

      {loading && <Skeleton className="h-56 w-full" />}
      {!loading && !error && data && (
        <>
          <EarningsChart jobs={data.jobs} />
          <section aria-labelledby="earnings-jobs-title" className="overflow-hidden rounded-lg border bg-card">
            <header className="border-b px-4 py-4 sm:px-6">
              <h2 id="earnings-jobs-title" className="text-lg">Completed jobs</h2>
              {jobCount > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {jobCount} {jobCount === 1 ? "job" : "jobs"} · {rupees.format(data.total / jobCount)} average per job
                </p>
              )}
            </header>
            {jobCount === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">Completed jobs will appear here.</p>
            ) : (
              <ul className="divide-y">
                {data.jobs.map((job) => (
                  <li key={job.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-6">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium">{job.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{job.customer} · Booked {displayDate(job.date)}</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">{rupees.format(job.charge)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
