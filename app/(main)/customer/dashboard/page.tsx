import Link from "next/link";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import BookWorkerButton from "@/components/book-worker-button";
import { adminDb, COLLECTIONS } from "@/lib/firebase-admin";
import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import { CustomerDashboardStats } from "@/components/customer-dashboard-stats";
import { getWorkerRating } from "@/lib/reviews";
import {
  Wrench,
  Plug,
  Settings,
  Hammer,
  Paintbrush,
  Sparkles,
  Leaf,
  Car,
  MapPin,
} from "lucide-react";
import { FiStar } from "react-icons/fi";

const categories = [
  {
    key: "plumber",
    label: "Plumber",
    icon: Wrench,
  },
  {
    key: "electrician",
    label: "Electrician",
    icon: Plug,
  },
  {
    key: "mechanic",
    label: "Mechanic",
    icon: Settings,
  },
  {
    key: "carpenter",
    label: "Carpenter",
    icon: Hammer,
  },
  {
    key: "painter",
    label: "Painter",
    icon: Paintbrush,
  },
  {
    key: "cleaner",
    label: "Cleaner",
    icon: Sparkles,
  },
  {
    key: "gardener",
    label: "Gardener",
    icon: Leaf,
  },
  {
    key: "driver",
    label: "Driver",
    icon: Car,
  },
];


// Helper to validate if a string is a valid URL
function isValidUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    new URL(url);
    return url.startsWith("http://") || url.startsWith("https://");
  } catch {
    return false;
  }
}

const recentWorkers = unstable_cache(async () => {
  const users = await adminDb.collection(COLLECTIONS.USERS)
    .where("role", "==", "WORKER").orderBy("createdAt", "desc")
    .limit(6).select("name").get();
  if (users.empty) return [];
  const ids = users.docs.map((doc) => doc.id);
  const [profiles, ratings] = await Promise.all([
    adminDb.collection(COLLECTIONS.WORKER_PROFILES).where("userId", "in", ids)
      .select("userId", "profilePic", "qualification", "city", "yearsExperience", "minimumFee").get(),
    Promise.all(ids.map(getWorkerRating)),
  ]);
  const byUser = new Map(profiles.docs.map((doc) => [doc.get("userId"), doc.data()]));
  return users.docs.map((doc, index) => ({
    id: doc.id, name: doc.get("name") ?? null, workerProfile: byUser.get(doc.id) ?? null, rating: ratings[index],
  }));
}, ["recent-public-worker-cards-v1"], { revalidate: 60 });

async function RecentWorkers() {
  const workers = await recentWorkers();
  return <>        {workers.length === 0 ? (
          <Card className="p-8 text-center border border-border bg-card">
            <div className="text-muted-foreground">
              <p className="text-lg font-medium">No workers available</p>
              <p className="text-sm mt-1">
                Check back later for new professionals
              </p>
            </div>
          </Card>
        ) : (
          <div className="dashboard-worker-list">
            {workers.map((worker: any) => (
              <article key={worker.id} className="dashboard-worker-row">
                <div className="flex min-w-0 items-start gap-4">
                  {/* Profile Image */}
                  <div className="relative w-16 h-16 rounded-full overflow-hidden bg-primary flex-shrink-0">
                    {isValidUrl(worker.workerProfile?.profilePic) ? (
                      <Image
                        src={worker.workerProfile.profilePic}
                        alt={worker.name ?? "Worker"}
                        width={64}
                        height={64}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-xl font-bold">
                        {worker.name?.charAt(0)?.toUpperCase() ?? "W"}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-foreground truncate">
                      {worker.name ?? "Professional"}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {worker.workerProfile?.qualification ||
                        "Skilled Professional"}
                    </p>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-sm text-muted-foreground mt-2">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span className="truncate">
                          {worker.workerProfile?.city ||
                            "Location not specified"}
                        </span>
                      </div>
                      <span>
                        {worker.workerProfile?.yearsExperience ?? 0}+ years
                      </span>
                      {worker.rating && worker.rating.totalReviews > 0 && (
                        <>
                              <div className="flex items-center gap-1">
                            <FiStar className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                            <span className="font-medium text-foreground">
                              {worker.rating.avgRating.toFixed(1)}
                            </span>
                            <span className="text-muted-foreground">
                              ({worker.rating.totalReviews})
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild><Link href={`/workers/${worker.id}`}>View profile</Link></Button>
                  <BookWorkerButton
                    workerId={worker.id}
                    minimumFee={worker.workerProfile?.minimumFee}
                    workerName={worker.name}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
</>;
}

export default function CustomerDashboardPage() {
  return (
    <div className="workspace-dashboard">
      <header className="workspace-page-heading">
        <div>
          <h1>Customer dashboard</h1>
          <p>Find a worker or check your bookings.</p>
        </div>
        <Link className="site-button" href="/customer/search">Browse workers</Link>
      </header>
      <CustomerDashboardStats />

      <section aria-labelledby="dashboard-trades">
        <h2 className="workspace-section-title" id="dashboard-trades">Browse by trade</h2>
        <ul className="dashboard-trades">
          {categories.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <Link href={`/customer/search?category=${encodeURIComponent(key)}`}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dashboard-workers">
        <div className="workspace-section-heading">
          <h2 className="workspace-section-title" id="dashboard-workers">Recently joined workers</h2>
          <Link
            href="/customer/search"
            className="text-link text-sm"
          >
            View all
          </Link>
        </div>

        <Suspense fallback={<p role="status">Loading workers…</p>}><RecentWorkers /></Suspense>
      </section>
    </div>
  );
}
