"use client";

import { usePathname } from "next/navigation";
import { JobListLoading } from "@/components/job-table";
import { DashboardSkeleton, ProfileSkeleton, Skeleton, WorkerGridSkeleton } from "@/components/ui/skeleton";

export default function WorkspaceLoading() {
  const pathname = usePathname();
  const isJobList = pathname === "/customer/bookings" || pathname === "/worker/job";

  if (isJobList) {
    return (
      <>
        <div className="mb-8 space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-5 w-72 max-w-full" />
        </div>
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:justify-between">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-10 w-full sm:w-80" />
        </div>
        <JobListLoading label="Loading requests" />
      </>
    );
  }

  return (
    <div role="status">
      <span className="sr-only">Loading workspace</span>
      {pathname === "/customer/search" ? <WorkerGridSkeleton /> :
        pathname.endsWith("/profile") || pathname.startsWith("/workers/") ? <ProfileSkeleton /> :
        <DashboardSkeleton />}
    </div>
  );
}
