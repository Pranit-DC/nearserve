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
    const [active, completed, rating] = await Promise.all([
      jobs.where("status", "in", ["PENDING", "ACCEPTED", "IN_PROGRESS"]).count().get(),
      jobs.where("status", "==", "COMPLETED").count().get(),
      reviews.aggregate({ count: AggregateField.count(), total: AggregateField.sum("rating") }).get(),
    ]);
    const activeBookings = active.data().count;
    const completedJobs = completed.data().count;
    const { count, total } = rating.data();
    const avgRating = count ? total / count : 0;
    return NextResponse.json({
      activeBookings,
      completedJobs,
      avgRating,
    });
  } catch (error) {
    console.error("Error fetching customer dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
