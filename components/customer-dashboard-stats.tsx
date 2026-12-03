"use client";

import { DashboardMetrics } from "@/components/dashboard-metrics";
import { useDashboardStats } from "@/hooks/use-dashboard-stats";

type Stats = { activeBookings: number; completedJobs: number; avgRating: number };

export function CustomerDashboardStats() {
  const { stats, loading, error, retry } = useDashboardStats<Stats>("/api/customer/dashboard-stats");

  return <DashboardMetrics loading={loading} error={error} onRetry={retry} metrics={[
    { label: "Active bookings", value: stats?.activeBookings },
    { label: "Completed jobs", value: stats?.completedJobs },
    { label: "Average rating given", value: stats && stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "N/A" },
  ]} />;
}
