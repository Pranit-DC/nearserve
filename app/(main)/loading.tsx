import { DashboardSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return <div className="site-width" role="status"><span className="sr-only">Loading workspace</span><DashboardSkeleton /></div>;
}
