import { unstable_cache } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { COLLECTIONS } from "@/lib/firestore";
import { distanceKm } from "@/lib/location";
import { serializeFirestoreData } from "@/lib/firestore-serialization";
import { getWorkerRating } from "@/lib/reviews";

type SearchParams = {
  q?: string | null;
  category?: string | null;
  limit?: string | null;
  sort?: string | null;
  lat?: string | null;
  lng?: string | null;
};

function flattenStringArray(values: string[] | null | undefined): string[] {
  if (!values) return [];
  const out: string[] = [];
  for (const raw of values) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          for (const p of parsed) {
            if (typeof p === "string" && p.trim())
              out.push(p.toLowerCase().trim());
          }
          continue;
        }
      } catch {
        // fall through to push trimmed below
      }
    }
    out.push(trimmed.toLowerCase());
  }
  return Array.from(new Set(out));
}

interface WorkerForSearch {
  name?: string | null;
  workerProfile?: {
    skilledIn?: string[] | null;
    availableAreas?: string[] | null;
    qualification?: string | null;
    city?: string | null;
    bio?: string | null;
  } | null;
}

function matchesKeyword(q: string, worker: WorkerForSearch): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  const skills = flattenStringArray(worker.workerProfile?.skilledIn);
  const areas = flattenStringArray(worker.workerProfile?.availableAreas);
  return (
    (worker.name ?? "").toLowerCase().includes(needle) ||
    (worker.workerProfile?.qualification ?? "")
      .toLowerCase()
      .includes(needle) ||
    (worker.workerProfile?.city ?? "").toLowerCase().includes(needle) ||
    (worker.workerProfile?.bio ?? "").toLowerCase().includes(needle) ||
    skills.some((s) => s.includes(needle)) ||
    areas.some((a) => a.includes(needle))
  );
}

const cachedRating = unstable_cache(getWorkerRating, ["worker-search-rating-v1"], { revalidate: 60 });

const directory = unstable_cache(async () => {
    // Fetch all workers with role = WORKER
    const usersRef = adminDb.collection(COLLECTIONS.USERS);
    const workersQuery = await usersRef.where('role', '==', 'WORKER').limit(200).select('role', 'name').get();
    
    if (workersQuery.empty) {
      return [];
    }

    // Fetch worker profiles for all workers
    const workerProfilesRef = adminDb.collection(COLLECTIONS.WORKER_PROFILES);
    const userIds = workersQuery.docs.map(doc => doc.id);
    
    const workerProfilesMap = new Map();
    const batches = Array.from({ length: Math.ceil(userIds.length / 30) }, (_, i) => userIds.slice(i * 30, (i + 1) * 30));
    const snapshots = await Promise.all(batches.map(ids => workerProfilesRef.where('userId', 'in', ids)
      .select("userId", "skilledIn", "qualification", "yearsExperience", "hourlyRate", "minimumFee", "profilePic", "bio", "city", "state", "country", "availableAreas", "latitude", "longitude").get()));
    for (const profilesQuery of snapshots) {
      profilesQuery.docs.forEach(doc => {
        const profile = doc.data();
        const publicProfile = Object.fromEntries(
          ["userId", "skilledIn", "qualification", "yearsExperience", "hourlyRate", "minimumFee", "profilePic", "bio", "city", "state", "country", "availableAreas", "latitude", "longitude"]
            .filter(key => profile[key] !== undefined)
            .map(key => [key, profile[key]])
        );
        workerProfilesMap.set(profile.userId, { id: doc.id, ...publicProfile });
      });
    }

    // Build workers array with profiles
    return workersQuery.docs.map(doc => {
      const userData = doc.data();
      const workerProfile = workerProfilesMap.get(doc.id) || null;
      return {
        id: doc.id,
        name: userData.name || null,
        role: userData.role,
        workerProfile,
      };
    });

}, ["worker-search-directory-v1"], { revalidate: 60 });

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const sp: SearchParams = {
      q: url.searchParams.get("q"),
      category: url.searchParams.get("category"),
      limit: url.searchParams.get("limit"),
      sort: url.searchParams.get("sort"),
      lat: url.searchParams.get("lat"),
      lng: url.searchParams.get("lng"),
    };

    const q = sp.q?.toLowerCase().trim() ?? "";
    const category = sp.category?.toLowerCase().trim() ?? "";
    const limit = Math.min(
      Math.max(parseInt(sp.limit || "50", 10) || 50, 1),
      200
    );
    const sort = (sp.sort || "relevance").toLowerCase();
    const lat = sp.lat ? parseFloat(sp.lat) : undefined;
    const lng = sp.lng ? parseFloat(sp.lng) : undefined;

    const workersRaw = await directory();
    // Compute distances where possible (JS fallback). This lets the frontend show distances
    // even before DB-side Haversine ordering is used.
    const withDistances = workersRaw.map((w) => {
      const wp = w.workerProfile || {};
      const latVal = wp.latitude;
      const lngVal = wp.longitude;
      let d: number | null = null;
      if (
        typeof lat === "number" &&
        typeof lng === "number" &&
        typeof latVal === "number" &&
        typeof lngVal === "number"
      ) {
        try {
          d = distanceKm({ lat, lng }, { lat: latVal, lng: lngVal });
        } catch {
          d = null;
        }
      }
      return { ...w, distanceKm: d };
    });

    // Apply category/keyword filters
    const filtered = withDistances.filter((w) => {
      const categoryOk = category
        ? flattenStringArray(w.workerProfile?.skilledIn).includes(category)
        : true;
      const keywordOk = matchesKeyword(q, w);
      return categoryOk && keywordOk;
    });

    if (sort === "nearest" && lat !== undefined && lng !== undefined) {
      filtered.sort((a,b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    } else if (sort === "experience") {
      filtered.sort((a,b) => (b.workerProfile?.yearsExperience ?? 0) - (a.workerProfile?.yearsExperience ?? 0));
    }
    const candidates = sort === "rating" ? filtered : filtered.slice(0, limit);
    const rated = await Promise.all(candidates.map(async worker => ({
      ...worker, rating: await cachedRating(worker.id),
    })));
    if (sort === "rating") {
      rated.sort((a,b) => b.rating.avgRating - a.rating.avgRating || b.rating.totalReviews - a.rating.totalReviews);
    }
    const result = rated.slice(0, limit);
    const publicWorkers = result.map(worker => {
      if (!worker.workerProfile) return worker;
      const { latitude: _latitude, longitude: _longitude, ...profile } = worker.workerProfile;
      const location = Number.isFinite(_latitude) && Number.isFinite(_longitude)
        ? { lat: Math.round(_latitude * 10) / 10, lng: Math.round(_longitude * 10) / 10 } : null;
      return { ...worker, location, workerProfile: profile };
    });
    return NextResponse.json({ count: publicWorkers.length, workers: serializeFirestoreData(publicWorkers) });
  } catch (err) {
    console.error("/api/workers error", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
