"use client";

import { DashboardMetrics } from "@/components/dashboard-metrics";
import { useDashboardStats } from "@/hooks/use-dashboard-stats";

type Stats = { activeJobs: number; completedJobs: number; totalEarnings: number };

export function WorkerDashboardStats() {
  const { stats, loading, error, retry } = useDashboardStats<Stats>("/api/worker/dashboard-stats");

  return <DashboardMetrics loading={loading} error={error} onRetry={retry} metrics={[
    { label: "Active jobs", value: stats?.activeJobs },
    { label: "Completed jobs", value: stats?.completedJobs },
    { label: "Total earnings", value: stats && `₹${stats.totalEarnings.toFixed(0)}` },
  ]} />;
}
