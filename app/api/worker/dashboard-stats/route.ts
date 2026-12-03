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
    return NextResponse.json({
      activeJobs,
      completedJobs,
      totalEarnings,
      pendingJobs,
    });
  } catch (error) {
    console.error("Error fetching worker dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
