import { adminDb, COLLECTIONS } from "@/lib/firebase-admin";
import { checkUser } from "@/lib/checkUser";
import { serializeFirestoreData } from "@/lib/firestore-serialization";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import BookWorkerButton from "@/components/book-worker-button";
import OpenBookFromQuery from "@/components/open-book-from-query";
import {
  FiUser,
  FiBriefcase,
  FiMapPin,
  FiMail,
  FiPhone,
  FiAward,
  FiStar,
} from "react-icons/fi";
import { getWorkerRating } from "@/lib/reviews";

export const dynamic = "force-dynamic";

type Params = { slug: string };

function isWorkerId(val: string): boolean {
  // Match standard UUIDs (with hyphens)
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      val
    );

  // Match Firestore document IDs (typically 20 alphanumeric characters without hyphens)
  const isFirestoreId =
    /^[a-zA-Z0-9]{16,28}$/.test(val) && !/^[0-9]+$/.test(val);

  return isUuid || isFirestoreId;
}

function flattenStrings(values: string[] | null | undefined): string[] {
  if (!values) return [];
  const out: string[] = [];
  for (const raw of values) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          for (const p of parsed)
            if (typeof p === "string" && p.trim())
              out.push(p.toLowerCase().trim());
          continue;
        }
      } catch {}
    }
    out.push(trimmed.toLowerCase());
  }
  return Array.from(new Set(out));
}

export default async function WorkerOrSpecialityPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const current = await checkUser().catch(() => null);

  if (isWorkerId(slug)) {
    const workerDoc = await adminDb
      .collection(COLLECTIONS.USERS)
      .doc(slug)
      .get();

    if (!workerDoc.exists) {
      return (
        <div className="min-h-screen bg-background">
          <div className="flex items-center justify-center min-h-screen p-4">
            <Card className="bg-card border border-gray-200/20 p-8 text-center max-w-md w-full">
              <FiUser className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
                Worker Not Found
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                The worker profile you&apos;re looking for doesn&apos;t exist or
                has been removed.
              </p>
            </Card>
          </div>
        </div>
      );
    }

    const workerData = workerDoc.data();

    // Fetch worker profile from separate collection
    let workerProfile = null;
    const workerProfileQuery = await adminDb
      .collection(COLLECTIONS.WORKER_PROFILES)
      .where("userId", "==", slug)
      .limit(1)
      .get();

    if (!workerProfileQuery.empty) {
      workerProfile = workerProfileQuery.docs[0].data();
    }

    // Fetch worker rating
    const rating = await getWorkerRating(slug);

    const worker = serializeFirestoreData({
      id: workerDoc.id,
      name: workerData?.name || "Unknown",
      email: workerData?.email || "",
      phone: workerData?.phone || "",
      workerProfile,
      rating,
    });

    if (!worker.workerProfile) {
      return (
        <div className="min-h-screen bg-background">
          <div className="flex items-center justify-center min-h-screen p-4">
            <Card className="bg-card border border-gray-200/20 p-8 text-center max-w-md w-full">
              <FiUser className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
                Profile Incomplete
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground mb-4">
                This worker ({worker.name}) hasn&apos;t completed their profile
                setup yet.
              </p>
              <p className="text-xs text-muted-foreground">
                Worker ID: {worker.id}
              </p>
            </Card>
          </div>
        </div>
      );
    }
    const wp = worker.workerProfile;
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
          {current?.role === "CUSTOMER" && (
            <nav aria-label="Breadcrumb" className="motion-state-enter mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Link href="/customer/search" className="underline underline-offset-4">Find workers</Link>
              <span aria-hidden="true">/</span><span aria-current="page">{worker.name}</span>
            </nav>
          )}
          <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mb-2">
                {worker.name}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                {wp.city || "Worker profile"}{wp.state ? `, ${wp.state}` : ""}
              </p>
            </div>
            {current?.role === "CUSTOMER" && (
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <BookWorkerButton
                  skills={worker.workerProfile?.skilledIn} workerId={worker.id}
                  minimumFee={wp.minimumFee}
                  workerName={worker.name}
                />
                <OpenBookFromQuery workerId={worker.id} />
              </div>
            )}
          </div>

          {/* Main Content Grid */}
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
            {/* Left Sidebar - Worker Profile Card */}
            <div className="lg:col-span-1">
              <Card className="p-4 sm:p-6 bg-card border border-border rounded-lg lg:sticky lg:top-6">
                <div className="text-center">
                  {/* Profile Picture */}
                  <div className="relative inline-block mb-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 rounded-full overflow-hidden flex items-center justify-center border border-border bg-accent">
                      {wp.profilePic && wp.profilePic.startsWith("http") ? (
                        <Image
                          src={wp.profilePic}
                          alt={worker.name}
                          width={128}
                          height={128}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="text-primary text-lg sm:text-2xl lg:text-4xl font-bold">
                          {worker.name
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2 sm:space-y-3 mt-4 sm:mt-6 text-left">
                    <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                        <FiMail className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                      </div>
                      <span className="text-foreground truncate min-w-0">
                        {worker.email}
                      </span>
                    </div>

                    {worker.phone &&
                      !String(worker.phone).startsWith("no-phone-") && (
                        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                            <FiPhone className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                          </div>
                          <span className="text-foreground">
                            {worker.phone}
                          </span>
                        </div>
                      )}

                    <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                        <FiMapPin className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                      </div>
                      <span className="text-foreground">
                        {wp.city}, {wp.state}
                      </span>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="empty:hidden mt-4 border-t pt-4">
                    {worker.rating && worker.rating.totalReviews > 0 && (
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-2 pb-2 border-b border-border">
                        <span className="text-muted-foreground">
                          Rating
                        </span>
                        <div className="flex items-center gap-1">
                          <FiStar className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-foreground font-semibold">
                            {worker.rating.avgRating.toFixed(1)}
                          </span>
                          <span className="text-muted-foreground text-xs">
                            ({worker.rating.totalReviews} review
                            {worker.rating.totalReviews !== 1 ? "s" : ""})
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>

            {/* Right Content - Details */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {/* Professional Information */}
              <Card className="p-4 sm:p-6 bg-card border border-border rounded-lg">
                <div className="flex items-center gap-2 mb-4">
                  <FiBriefcase className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  <h3 className="text-base sm:text-lg font-semibold text-foreground">
                    Professional Information
                  </h3>
                </div>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                        Qualification
                      </label>
                      <p className="text-sm sm:text-base text-foreground font-medium">
                        {wp.qualification || "—"}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                        Experience
                      </label>
                      <p className="text-sm sm:text-base text-foreground font-medium">
                        {wp.yearsExperience ?? 0} years
                      </p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                      Bio
                    </label>
                    <p className="text-sm sm:text-base text-foreground">
                      {wp.bio || "No bio provided"}
                    </p>
                  </div>

                </div>
              </Card>
              {/* Skills & Services */}
              <Card className="p-4 sm:p-6 bg-card border border-border rounded-lg">
                <div className="flex items-center gap-2 mb-4">
                  <FiAward className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  <h3 className="text-base sm:text-lg font-semibold text-foreground">
                    Skills & Expertise
                  </h3>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                      Professional Skills
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(wp.skilledIn || []).map((skill: string, i: number) => (
                        <Badge
                          key={i}
                          className="bg-muted text-foreground text-xs"
                        >
                          {skill}
                        </Badge>
                      ))}
                      {(wp.skilledIn || []).length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No skills listed
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                      Service Areas
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(wp.availableAreas || []).map((area: string, i: number) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="text-xs border-border"
                        >
                          {area}
                        </Badge>
                      ))}
                      {(wp.availableAreas || []).length === 0 && (
                        <span className="text-sm text-muted-foreground">
                          No service areas listed
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Card>

              {/* Location & Contact */}
              <Card className="p-4 sm:p-6 bg-card border border-border rounded-lg">
                <div className="flex items-center gap-2 mb-4">
                  <FiMapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                  <h3 className="text-base sm:text-lg font-semibold text-foreground">
                    Location & Address
                  </h3>
                </div>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                        Street Address
                      </label>
                      <p className="text-sm sm:text-base text-foreground">
                        {wp.address || "Not provided"}
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                        Complete Location
                      </label>
                      <p className="text-sm sm:text-base text-foreground">
                        {wp.city}, {wp.state}, {wp.country} - {wp.postalCode}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const normalized = slug.replace(/-/g, " ").toLowerCase().trim();

  // Fetch workers from Firestore
  const workersSnapshot = await adminDb
    .collection(COLLECTIONS.USERS)
    .where("role", "==", "WORKER")
    .limit(200)
    .get();

  const workerIds = workersSnapshot.docs.map((doc) => doc.id);

  // Fetch all worker profiles
  const workerProfilesMap = new Map();
  if (workerIds.length > 0) {
    // Firestore 'in' queries support max 10 items, so batch them
    const batches = [];
    for (let i = 0; i < workerIds.length; i += 10) {
      batches.push(workerIds.slice(i, i + 10));
    }

    for (const batch of batches) {
      const profilesQuery = await adminDb
        .collection(COLLECTIONS.WORKER_PROFILES)
        .where("userId", "in", batch)
        .get();

      profilesQuery.docs.forEach((doc) => {
        const data = doc.data();
        workerProfilesMap.set(data.userId, data);
      });
    }
  }

  const workersRaw = workersSnapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      name: data.name || "",
      workerProfile: workerProfilesMap.get(doc.id) || null,
    };
  });

  const filteredWorkers = workersRaw.filter((w) =>
    flattenStrings(w.workerProfile?.skilledIn).includes(normalized)
  );

  // Fetch ratings for all workers
  const workersWithRatings = await Promise.all(
    filteredWorkers.map(async (w) => {
      const rating = await getWorkerRating(w.id);
      return { ...w, rating };
    })
  );

  const workers = serializeFirestoreData(workersWithRatings);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mb-2">
            {slug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}{" "}
            Professionals
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Browse skilled professionals specializing in{" "}
            {slug.replace(/-/g, " ")}
          </p>
        </div>

        {workers.length === 0 ? (
          <Card className="p-8 sm:p-12 bg-card border border-border rounded-lg text-center">
            <FiUser className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
              No Workers Found
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground">
              No professionals found in this speciality. Try browsing other
              categories.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {workers.map((w: any) => (
              <Card
                key={w.id}
                className="p-4 sm:p-6 bg-card border border-border rounded-lg"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                    <div className="text-primary text-lg sm:text-xl font-bold">
                      {(w.name ?? "U")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col gap-2">
                      <h3 className="text-sm sm:text-base font-semibold text-foreground truncate">
                        {w.name ?? "Unnamed Worker"}
                      </h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="bg-muted text-foreground text-xs">
                          {w.workerProfile?.qualification || "Professional"}
                        </Badge>
                        <Badge className="bg-success-surface text-success text-xs">
                          {w.workerProfile?.yearsExperience ?? 0} yrs
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground">
                        <FiMapPin className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">
                          {w.workerProfile?.city || "City"}
                        </span>
                      </div>
                      {w.rating && w.rating.totalReviews > 0 && (
                        <div className="flex items-center gap-1 text-xs">
                          <FiStar className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="font-medium text-foreground">
                            {w.rating.avgRating.toFixed(1)}
                          </span>
                          <span className="text-muted-foreground">
                            ({w.rating.totalReviews})
                          </span>
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground truncate">
                        {(w.workerProfile?.skilledIn || [])
                          .slice(0, 3)
                          .join(" • ")}
                      </div>
                    </div>
                    {current?.role === "CUSTOMER" && (
                      <div className="mt-4 flex gap-2">
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs sm:text-sm"
                        >
                          <Link href={`/workers/${w.id}`}>View Profile</Link>
                        </Button>
                        <BookWorkerButton
                          skills={w.workerProfile?.skilledIn} workerId={w.id}
                          minimumFee={w.workerProfile?.minimumFee}
                          workerName={w.name}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
