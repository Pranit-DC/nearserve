import { withIndexFallback } from "@/lib/dashboard-aggregate";
import { AggregateField } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { adminDb, COLLECTIONS } from "@/lib/firebase-admin";
import { protectCustomerApi } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { user, response } = await protectCustomerApi(request);
    if (response) return response;

    const jobs = adminDb.collection(COLLECTIONS.JOBS).where("customerId", "==", user.id);
    const reviews = adminDb.collection(COLLECTIONS.REVIEWS).where("customerId", "==", user.id);
    const stats = await withIndexFallback(async () => {
      const [active, completed, rating] = await Promise.all([
        jobs.where("status", "in", ["PENDING", "ACCEPTED", "IN_PROGRESS"]).count().get(),
        jobs.where("status", "==", "COMPLETED").count().get(),
        reviews.aggregate({ count: AggregateField.count(), total: AggregateField.sum("rating") }).get(),
      ]);
      const activeBookings = active.data().count;
      const completedJobs = completed.data().count;
      const { count, total } = rating.data();
      const avgRating = count ? total / count : 0;
      return {
        activeBookings,
        completedJobs,
        avgRating,
      };
    }, async () => {
      const [history, feedback] = await Promise.all([jobs.select("status").get(), reviews.select("rating").get()]);
      const statuses = history.docs.map(doc => doc.get("status"));
      return {
        activeBookings: statuses.filter(s => ["PENDING", "ACCEPTED", "IN_PROGRESS"].includes(s)).length,
        completedJobs: statuses.filter(s => s === "COMPLETED").length,
        avgRating: feedback.size ? feedback.docs.reduce((sum, doc) => sum + (Number(doc.get("rating")) || 0), 0) / feedback.size : 0,
      };
    });
    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching customer dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
