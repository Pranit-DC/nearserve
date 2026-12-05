import { Button } from "@/components/ui/button";
import { JobListLoading } from "@/components/job-table";
import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { adminDb, COLLECTIONS } from "@/lib/firebase-admin";
import { checkUser } from "@/lib/checkUser";
import { serializeFirestoreData } from "@/lib/firestore-serialization";
import { WorkerDashboardStats } from "@/components/worker-dashboard-stats";
import { Clock, MapPin } from "lucide-react";


export const dynamic = "force-dynamic";

export default async function WorkerDashboardPage() {
  const worker = await checkUser(false);
  if (!worker || worker.role !== "WORKER") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">
          Worker access required.
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-dashboard">
      <header className="workspace-page-heading">
        <div>
          <h1>Worker dashboard</h1>
          <p>Manage your job requests and track earnings.</p>
        </div>
        <Button asChild><Link href="/worker/job">View job requests</Link></Button>
      </header>
      <WorkerDashboardStats />

      <Suspense fallback={<JobListLoading label="Loading recent jobs…" />}>
        <WorkerActivity workerId={worker.id} />
      </Suspense>
    </div>
  );
}

async function WorkerActivity({ workerId }: { workerId: string }) {
  // Fetch recent jobs for this worker from Firestore
  const jobs = adminDb.collection(COLLECTIONS.JOBS).where("workerId", "==", workerId);
  const [jobsSnapshot, pendingSnapshot] = await Promise.all([
    jobs.orderBy("createdAt", "desc").limit(5).get(),
    jobs.where("status", "==", "PENDING").count().get(),
  ]);
  const recentJobs = serializeFirestoreData(
    jobsSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }))
  );

  // Get pending jobs count for quick actions
  const pendingJobs = pendingSnapshot.data().count;

  // Fetch customer names for recent jobs
  const recentJobsWithCustomers = serializeFirestoreData(
    await Promise.all(
      recentJobs.map(async (job: import("@/lib/firestore").Job) => {
        const customerDoc = await adminDb
          .collection(COLLECTIONS.USERS)
          .doc(job.customerId)
          .get();
        const customerData = customerDoc.data();
        return {
          ...job,
          customer: { name: customerData?.name || "Unknown Customer" },
        };
      })
    )
  );

  return (
      <div className="dashboard-workflow">
        <section aria-labelledby="dashboard-jobs">
          <div className="workspace-section-heading">
            <h2 className="workspace-section-title" id="dashboard-jobs">Recent jobs</h2>
            <Link
              href="/worker/job"
              className="text-link text-sm"
            >
              View all
            </Link>
          </div>

          {recentJobsWithCustomers.length === 0 ? (
            <Card className="p-8 text-center border border-border bg-card">
              <div className="text-muted-foreground">
                <p className="text-lg font-medium">No jobs yet</p>
                <p className="text-sm mt-1">Job requests will appear here</p>
              </div>
            </Card>
          ) : (
            <ul className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] divide-y border-y">
              {recentJobsWithCustomers.map(
                (
                  job: import("@/lib/firestore").Job & {
                    customer?: { name: string };
                  }
                ) => (
                  <li key={job.id} className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-semibold text-foreground break-words">
                          {job.description || "Job Request"}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Customer: {job.customer?.name ?? "Unknown"}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                          job.status === "PENDING"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800"
                            : job.status === "ACCEPTED"
                            ? "bg-accent text-accent-foreground border border-border"
                            : job.status === "COMPLETED"
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border border-green-200 dark:border-green-800"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {job.status.toLowerCase().replaceAll("_", " ")}
                      </span>
                    </div>

                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-2 flex-shrink-0 text-primary" />
                        <span className="truncate">{job.location}</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="h-4 w-4 mr-2 flex-shrink-0 text-primary" />
                        <span>
                          {(() => {
                            let dateObj: Date;
                            if (
                              typeof job.time === "string" ||
                              job.time instanceof Date
                            ) {
                              dateObj = new Date(job.time);
                            } else if (
                              job.time &&
                              typeof job.time.toDate === "function"
                            ) {
                              dateObj = job.time.toDate();
                            } else if (
                              job.time &&
                              job.time.seconds !== undefined &&
                              job.time.nanoseconds !== undefined
                            ) {
                              dateObj = new Date(
                                job.time.seconds * 1000 +
                                  job.time.nanoseconds / 1e6
                              );
                            } else {
                              dateObj = new Date(0);
                            }
                            return `${dateObj.toLocaleDateString()} at ${dateObj.toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" }
                            )}`;
                          })()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-muted-foreground">
                          Job Charge
                        </span>
                        <span className="text-xl font-bold text-foreground">
                          ₹{job.charge.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              )}
            </ul>
          )}
        </section>
        <section aria-labelledby="dashboard-actions">
          <h2 className="workspace-section-title" id="dashboard-actions">Quick links</h2>
          <ul className="dashboard-links">
            <li><Link href="/worker/job">Job requests <span>{pendingJobs} pending</span></Link></li>
            <li><Link href={`/workers/${workerId}`}>View public profile</Link></li>
            <li><Link href="/worker/profile">Edit profile</Link></li>
            <li><Link href="/worker/earnings">View earnings</Link></li>
          </ul>
        </section>
      </div>
  );
}
