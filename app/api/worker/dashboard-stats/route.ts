import { withIndexFallback } from "@/lib/dashboard-aggregate";
import { AggregateField } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { adminDb, COLLECTIONS } from "@/lib/firebase-admin";
import { protectWorkerApi } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { user, response } = await protectWorkerApi(request);
    if (response) return response;

    const jobs = adminDb.collection(COLLECTIONS.JOBS).where("workerId", "==", user.id);
    const stats = await withIndexFallback(async () => {
      const [active, completed, pending, earnings] = await Promise.all([
        jobs.where("status", "in", ["ACCEPTED", "IN_PROGRESS"]).count().get(),
        jobs.where("status", "==", "COMPLETED").count().get(),
        jobs.where("status", "==", "PENDING").count().get(),
        jobs.where("status", "==", "COMPLETED").aggregate({ amount: AggregateField.sum("charge") }).get(),
      ]);
      const activeJobs = active.data().count;
      const completedJobs = completed.data().count;
      const pendingJobs = pending.data().count;
      const totalEarnings = earnings.data().amount;
      return {
        activeJobs,
        completedJobs,
        totalEarnings,
        pendingJobs,
      };
    }, async () => {
      const history = await jobs.select("status", "charge").get();
      const completed = history.docs.filter(doc => doc.get("status") === "COMPLETED");
      return {
        activeJobs: history.docs.filter(doc => ["ACCEPTED", "IN_PROGRESS"].includes(doc.get("status"))).length,
        completedJobs: completed.length,
        totalEarnings: completed.reduce((sum, doc) => sum + (Number(doc.get("charge")) || 0), 0),
        pendingJobs: history.docs.filter(doc => doc.get("status") === "PENDING").length,
      };
    });
    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching worker dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
