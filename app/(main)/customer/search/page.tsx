"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useState, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
// OpenStreetMapInput removed; we use a compact location dropdown instead
import { useLocation } from "@/hooks/use-location";
import { toast } from "sonner";
import Link from "next/link";
import BookWorkerButton from "@/components/book-worker-button";

const MapPreview = dynamic(() => import("@/components/ui/map-preview"), {
  ssr: false,
});
import { FiSearch, FiMapPin, FiStar, FiUser, FiList } from "react-icons/fi";
import StaggeredDropDown from "@/components/ui/staggered-dropdown";

type Worker = {
  id: string;
  name: string | null;
  role: string;
  // distance may be provided by the API (DB-side Haversine) as distanceKm or distance_km
  distanceKm?: number | null;
  rating?: {
    avgRating: number;
    totalReviews: number;
  } | null;
  workerProfile: {
    skilledIn: string[] | null;
    city: string | null;
    availableAreas: string[] | null;
    yearsExperience: number | null;
    qualification: string | null;
    profilePic: string | null;
    bio: string | null;
    category?: string | null;
    jobCategory?: string | null;
    minimumFee?: number | null;
  } | null;
};

const CATEGORIES = [
  "All",
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Painting",
  "Cleaning",
  "Gardening",
  "AC Repair",
  "Appliance Repair",
  "Masonry",
  "Welding",
  "Roofing",
  "Flooring",
  "Pest Control",
  "Moving",
  "Handyman",
];

type ViewMode = "list" | "map";

const SORT_OPTIONS = [
  { value: "relevance", label: "Most Relevant" },
  { value: "rating", label: "Highest Rated" },
  { value: "experience", label: "Most Experienced" },
  { value: "nearest", label: "Nearest" },
];

function SearchPageContent() {
  const searchParams = useSearchParams();

  // Helper to validate if a string is a valid URL
  const isValidUrl = (url: string | null | undefined): boolean => {
    if (!url || typeof url !== "string") return false;
    try {
      new URL(url);
      return url.startsWith("http://") || url.startsWith("https://");
    } catch {
      return false;
    }
  };

  const initialCategory = useMemo(() => {
    const raw = searchParams.get("category");
    if (!raw) return "All";
    const norm = raw.replace(/-/g, " ").toLowerCase();
    const found = CATEGORIES.find((c) => c.toLowerCase() === norm);
    return found ?? "All";
  }, [searchParams]);

  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const {
    getCurrentPosition,
    place: locPlace,
    coords: locCoords,
  } = useLocation();
  const category = initialCategory;
  const [sortBy, setSortBy] = useState("relevance");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  // filters panel removed in this simplified UI
  const [locMenuOpen, setLocMenuOpen] = useState(false);
  const locButtonRef = useRef<HTMLButtonElement | null>(null);
  const [menuPos, setMenuPos] = useState<{
    left: number;
    top: number;
    width: number;
  } | null>(null);

  // Close location menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        locMenuOpen &&
        locButtonRef.current &&
        !locButtonRef.current.contains(event.target as Node)
      ) {
        setLocMenuOpen(false);
      }
    };

    if (locMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [locMenuOpen]);
  const [loading, setLoading] = useState(false);
  const [workers, setWorkers] = useState<Worker[]>([]);

  // Compute counts per category from the currently fetched workers (client-side)
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of CATEGORIES) map[c] = 0;
    for (const w of workers) {
      // infer normalized category strings from common worker fields
      const wCatRaw =
        w.workerProfile?.category ?? w.workerProfile?.jobCategory ?? null;
      const skills: string[] = w.workerProfile?.skilledIn ?? [];

      // count 'All'
      map["All"] = (map["All"] || 0) + 1;

      if (wCatRaw && typeof wCatRaw === "string") {
        const norm = wCatRaw.trim().toLowerCase();
        for (const c of CATEGORIES) {
          if (c.toLowerCase() === norm) map[c] = (map[c] || 0) + 1;
        }
      }

      // also try matching against skilledIn entries (some workers list skills instead of category)
      if (Array.isArray(skills) && skills.length > 0) {
        for (const s of skills) {
          const normS = String(s).trim().toLowerCase();
          for (const c of CATEGORIES) {
            if (c.toLowerCase() === normS) map[c] = (map[c] || 0) + 1;
          }
        }
      }
    }
    return map;
  }, [workers]);

  const searchRequest = useRef<AbortController | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fetchWorkers = async (opts?: {
    q?: string;
    category?: string;
    location?: string;
    sortBy?: string;
    lat?: number;
    lng?: number;
  }) => {
    const qs = new URLSearchParams();
    if (opts?.q) qs.set("q", opts.q);
    if (opts?.location) qs.set("location", opts.location);
    if (opts?.lat != null) qs.set("lat", String(opts.lat));
    if (opts?.lng != null) qs.set("lng", String(opts.lng));
    if (opts?.category && opts.category !== "All")
      qs.set("category", opts.category.toLowerCase());
    if (opts?.sortBy && opts.sortBy !== "relevance")
      qs.set("sort", opts.sortBy);
    qs.set("limit", "30");

    const url = `/api/workers?${qs.toString()}`;
    clearTimeout(searchTimer.current);
    searchRequest.current?.abort();
    const controller = new AbortController();
    searchRequest.current = controller;
    setLoading(true);
    try {
      const res = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!res.ok) throw new Error("Failed to fetch workers");
      const data = await res.json();
      // Normalize possible distance fields from the API to `distanceKm`
      const normalize = (
        w: Worker & {
          distance_km?: number;
          distance?: number;
          distanceInKm?: number;
          distance_in_km?: number;
        },
      ): Worker => ({
        ...w,
        distanceKm:
          w.distanceKm ??
          w.distance_km ??
          w.distance ??
          w.distanceInKm ??
          w.distance_in_km ??
          null,
      });
      if (controller.signal.aborted) return;
      setWorkers((data.workers || []).map(normalize));
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error(e);
      setWorkers([]);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  // Refetch when category, sort or coords change (coords will be populated after geolocation completes)
  useEffect(() => {
    searchTimer.current = setTimeout(() => void fetchWorkers({
      q,
      category,
      location,
      sortBy,
      lat: coords?.lat,
      lng: coords?.lng,
    }), q ? 220 : 0);
    return () => { clearTimeout(searchTimer.current); searchRequest.current?.abort(); };
  }, [q, category, location, sortBy, coords]);

  // Reflect browser geolocation into input once fetched
  useEffect(() => {
    if (locCoords && !coords) {
      setCoords({ lat: locCoords.lat, lng: locCoords.lng });
    }
    if (locPlace && !location) {
      setLocation(locPlace.displayName);
    }
  }, [locCoords, locPlace, coords, location]);

  // Automatically prompt for location on page load so nearest results are possible
  useEffect(() => {
    // only ask if we don't already have coords
    if (!coords) {
      // best-effort: ask for current position once
      try {
        getCurrentPosition();
      } catch {
        /* ignore */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sortBy === "nearest" && !coords) {
      toast.info(
        "Tip: Set a location or use 'Use my location' to get nearest results.",
      );
    }
    fetchWorkers({
      q,
      category,
      location,
      sortBy,
      lat: coords?.lat,
      lng: coords?.lng,
    });
  };

  const onCategoryClick = (cat: string) => {
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search);
      if (cat === "All") qs.delete("category");
      else qs.set("category", cat.toLowerCase().replace(/\s+/g, "-"));
      window.history.pushState(null, "", `/customer/search?${qs.toString()}`);
    }
  };

  // Mobile-Responsive Skeleton Loader Component (updated to match new card layout)
  const SkeletonCard = () => (
    <Card className="relative border border-border bg-card p-4 sm:p-6 animate-pulse">
      {/* desktop distance pill placeholder */}
      <div className="hidden sm:inline-flex absolute top-4 right-4 h-4 w-14 rounded-full bg-green-200 dark:bg-green-900/20" />

      <div className="flex items-start gap-4 mb-3">
        <div className="h-14 w-14 rounded-full bg-muted flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="h-5 bg-muted rounded w-3/4 mb-2" />
          <div className="h-4 bg-muted rounded w-1/2 mb-3" />
          <div className="flex flex-wrap gap-2">
            <div className="h-6 rounded-lg bg-muted w-20" />
            <div className="h-6 rounded-lg bg-muted w-16" />
            <div className="h-6 rounded-lg bg-muted w-12" />
          </div>
        </div>
      </div>

      <div className="border-t border-border my-3" />

      <div className="flex flex-col sm:flex-row items-center gap-2">
        <div className="w-full sm:w-auto">
          <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
            <div className="w-full sm:w-auto h-10 rounded-lg border border-border bg-transparent" />
            <div className="w-full sm:w-auto h-10 rounded-md bg-muted sm:ml-2" />
          </div>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="min-h-screen">
      {/* Header Section */}
      <div className="bg-transparent border-b border-border">
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-6">
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              Find Skilled Workers
            </h1>
            <p className="text-base text-muted-foreground">
              Search by trade or location to compare local workers
            </p>
          </div>

          {/* Enhanced Search + Controls Container */}
          <div className="worker-search-controls">
            {/* Enhanced Search Form */}
            <form onSubmit={onSubmit} className="w-full">
              <div className="flex flex-col gap-3 mb-4">
                {/* Single Search Input */}
                <div className="relative w-full">
                  <FiSearch className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 sm:h-5 sm:w-5" />
                  <Input
                    aria-label="Search for services and skills"
                    placeholder="Search by service or skill"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="pl-10 sm:pl-12 pr-3 sm:pr-4 h-10 sm:h-12 text-sm sm:text-base bg-card border border-border rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full"
                  />
                </div>

                {/* Location and Search Button Row */}
                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Location dropdown trigger */}
                  <div className="relative flex-1">
                    <button
                      type="button"
                      ref={locButtonRef}
                      onClick={() => {
                        if (!locMenuOpen) {
                          const rect =
                            locButtonRef.current?.getBoundingClientRect();
                          if (rect && typeof window !== "undefined")
                            setMenuPos({
                              left: rect.left + window.scrollX,
                              top: rect.bottom + window.scrollY,
                              width: rect.width,
                            });
                        }
                        setLocMenuOpen(!locMenuOpen);
                      }}
                      className="w-full sm:w-auto h-10 sm:h-10 px-3 sm:px-4 rounded-full bg-warning-surface text-warning text-xs sm:text-sm inline-flex items-center justify-center sm:justify-start gap-2"
                      aria-expanded={locMenuOpen}
                    >
                      <FiMapPin className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500 flex-shrink-0" />
                      <span className="truncate max-w-[8rem] sm:max-w-[12rem] text-xs sm:text-sm">
                        {location ||
                          (locPlace?.displayName ?? "Select location")}
                      </span>
                    </button>
                    {locMenuOpen &&
                      menuPos &&
                      typeof document !== "undefined" &&
                      createPortal(
                        <div
                          style={{
                            position: "fixed",
                            left: menuPos.left,
                            top: menuPos.top,
                            width: Math.max(240, menuPos.width),
                          }}
                          className="bg-card border border-border rounded-lg shadow-lg z-[99999]"
                        >
                          <div className="p-3">
                            <button
                              className="w-full text-left px-3 py-2 rounded-md hover:bg-muted"
                              onClick={() => {
                                setLocMenuOpen(false);
                                if (locCoords) {
                                  setCoords({
                                    lat: locCoords.lat,
                                    lng: locCoords.lng,
                                  });
                                  setLocation(
                                    locPlace?.displayName ?? `Current location`,
                                  );
                                } else {
                                  // request location
                                  getCurrentPosition();
                                }
                              }}
                            >
                              Use my current location
                            </button>
                            <div className="border-t border-border my-2" />
                            <div className="text-sm text-gray-500 mb-2">
                              Popular cities
                            </div>
                            {[
                              "Mumbai",
                              "Pune",
                              "Chennai",
                              "Bengaluru",
                              "Delhi",
                            ].map((city) => (
                              <button
                                key={city}
                                className="w-full text-left px-3 py-2 rounded-md hover:bg-muted"
                                onClick={() => {
                                  setLocation(city);
                                  setCoords(null);
                                  setLocMenuOpen(false);
                                }}
                              >
                                {city}
                              </button>
                            ))}
                          </div>
                        </div>,
                        document.body,
                      )}
                  </div>

                  {/* Search Button */}
                  <Button
                    type="submit"
                    className="w-full sm:w-auto min-h-11 px-4 text-sm sm:text-base"
                  >
                    <FiSearch className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                    Search
                  </Button>
                </div>
              </div>

              {/* Mobile-Responsive Category Pills */}
              <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 overflow-x-auto pb-2">
                {CATEGORIES.map((cat) => {
                  const active = cat === category;
                  // use client-side computed counts from fetched workers
                  const count = categoryCounts[cat] ?? 0;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onCategoryClick(cat)}
                      className={`inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 text-xs font-medium whitespace-nowrap border-b-2 ${
                        active
                          ? "border-primary text-primary"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="truncate max-w-[6rem] sm:max-w-[8rem]">
                        {cat}
                      </span>
                      <span
                        className="font-semibold tabular-nums"
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </form>

            {/* Mobile-Responsive Controls Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-2">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <StaggeredDropDown
                  items={SORT_OPTIONS}
                  selected={sortBy}
                  onSelectAction={(v) => setSortBy(v)}
                />
                <span className="text-xs text-gray-500 ml-auto sm:ml-0">
                  {workers.length} workers found
                </span>
              </div>

              <div className="flex items-center gap-1 w-full sm:w-auto justify-center sm:justify-start">
                <button
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 sm:p-2 rounded-md flex items-center gap-1 ${
                    viewMode === "list"
                      ? "text-primary border-b-2 border-primary"
                      : "hover:bg-muted"
                  }`}
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                >
                  <FiList className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="text-xs sm:hidden">List</span>
                </button>
                <button
                  onClick={() => setViewMode("map")}
                  className={`p-1.5 sm:p-2 rounded-md flex items-center gap-1 ${
                    viewMode === "map"
                      ? "text-primary border-b-2 border-primary"
                      : "hover:bg-muted"
                  }`}
                  aria-label="Map view"
                  aria-pressed={viewMode === "map"}
                >
                  <FiMapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="text-xs sm:hidden">Map</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
        <div className="flex flex-col gap-4 sm:gap-6">
          {/* If user chose Map view, show a full-width map */}
          {viewMode === "map" ? (
            <div className="motion-state-enter w-full">
              <MapPreview
                workers={workers}
                center={coords ?? undefined}
                height={720}
              />
            </div>
          ) : (
            <>
              {/* Left: results */}
              <div className="motion-state-enter">
                {/* Results */}
                <>
                  {loading ? (
                    <div
                      className="grid gap-5 grid-cols-1 max-w-4xl mx-auto"
                    >
                      {Array.from({ length: 6 }).map((_, i) => (
                        <SkeletonCard key={i} />
                      ))}
                    </div>
                  ) : workers.length === 0 ? (
                    <div
                      className="text-center py-8 sm:py-12 lg:py-16 px-4"
                    >
                      <div className="h-20 w-20 sm:h-24 sm:w-24 lg:h-32 lg:w-32 mx-auto bg-muted rounded-full flex items-center justify-center mb-4 sm:mb-6">
                        <FiUser className="h-10 w-10 sm:h-12 sm:w-12 lg:h-16 lg:w-16 text-gray-400" />
                      </div>
                      <h3 className="text-lg sm:text-xl font-medium text-foreground mb-2">
                        No workers found
                      </h3>
                      <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6 max-w-md mx-auto">
                        Try adjusting your search criteria or explore different
                        categories
                      </p>
                      <Button
                        onClick={() => {
                          setQ("");
                          setLocation("");
                          onCategoryClick("All");
                        }}
                        className="w-full sm:w-auto"
                      >
                        Clear Filters
                      </Button>
                    </div>
                  ) : (
                    <div
                    >
                      <div className="grid gap-5 grid-cols-1 max-w-4xl mx-auto">
                        {workers.map((worker: Worker, index: number) => {
                          const name = worker.name ?? "Professional";
                          const initial = name.charAt(0);
                          const skills =
                            worker.workerProfile?.skilledIn &&
                            worker.workerProfile!.skilledIn!.length > 0
                              ? worker.workerProfile!.skilledIn!.slice(0, 3)
                              : [];
                          const distance =
                            typeof worker.distanceKm === "number"
                              ? worker.distanceKm < 1
                                ? `${Math.round(worker.distanceKm * 1000)} m`
                                : `${worker.distanceKm.toFixed(1)} km`
                              : "—";
                          return (
                            <div
                              key={worker.id}
                            >
                              <div className="relative border-b border-border p-4 sm:p-5">
                                {/* Desktop distance badge */}
                                <div className="hidden sm:absolute sm:top-4 sm:right-4 sm:inline-flex text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300">
                                  {distance}
                                </div>

                                <div className="flex items-start gap-4 mb-3">
                                  <div className="relative h-14 w-14 rounded-full overflow-hidden bg-primary flex items-center justify-center text-xl font-bold text-primary-foreground border-4 border-white border-border shadow flex-shrink-0">
                                    {isValidUrl(
                                      worker.workerProfile?.profilePic,
                                    ) && worker.workerProfile?.profilePic ? (
                                      <Image
                                        src={worker.workerProfile.profilePic}
                                        alt={name}
                                        width={56}
                                        height={56}
                                        className="object-cover w-full h-full"
                                        onError={(e) => {
                                          const target =
                                            e.target as HTMLImageElement;
                                          target.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      initial
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="min-w-0">
                                        <h3 className="text-lg font-semibold text-foreground truncate">
                                          {name}
                                        </h3>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                          <span>
                                            {worker.workerProfile
                                              ?.yearsExperience ?? 0}{" "}
                                            years experience
                                          </span>
                                          {worker.rating &&
                                            worker.rating.totalReviews > 0 && (
                                              <>
                                                <span>•</span>
                                                <div className="flex items-center gap-1">
                                                  <FiStar className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                                                  <span className="font-medium text-foreground">
                                                    {worker.rating.avgRating.toFixed(
                                                      1,
                                                    )}
                                                  </span>
                                                  <span className="text-muted-foreground">
                                                    (
                                                    {worker.rating.totalReviews}
                                                    )
                                                  </span>
                                                </div>
                                              </>
                                            )}
                                        </div>
                                      </div>

                                      {/* Mobile distance badge */}
                                      <div className="sm:hidden text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300">
                                        {distance}
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mt-3">
                                      {skills.length > 0 ? (
                                        skills.map((s: string) => (
                                          <span
                                            key={s}
                                            className="px-2 py-1 rounded-lg text-xs font-medium bg-muted text-foreground border border-border"
                                          >
                                            {s}
                                          </span>
                                        ))
                                      ) : (
                                        <span className="text-xs text-muted-foreground">
                                          No skills listed
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="border-t border-border my-3" />

                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                                  <div className="w-full sm:w-auto">
                                    <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                                      {/* View (outline) */}
                                      <Link
                                        href={`/workers/${worker.id}`}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-xs sm:text-sm px-4 py-2 rounded-lg border border-border bg-transparent text-foreground hover:bg-muted transition-colors font-medium"
                                        aria-label={`View profile of ${name}`}
                                      >
                                        <FiUser className="h-4 w-4 text-muted-foreground" />
                                        <span>View</span>
                                      </Link>

                                      {worker.role === "WORKER" ? (
                                        <BookWorkerButton
                                          workerId={worker.id}
                                          className="w-full sm:w-auto px-4 py-2 text-xs sm:text-sm rounded-lg font-medium bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm sm:ml-2 inline-flex items-center justify-center gap-2"
                                          minimumFee={
                                            worker.workerProfile?.minimumFee
                                          }
                                          workerName={worker.name}
                                        />
                                      ) : (
                                        <span className="text-xs text-red-500 px-2 py-1">
                                          Invalid role: {worker.role}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              </div>

              {/* Map preview (stacked below results) */}
              <div className="w-full mt-4 sm:mt-6">
                <div className="mb-3">
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    Workers on Map
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Worker locations are approximate
                  </p>
                </div>
                <MapPreview
                  workers={workers}
                  center={coords ?? undefined}
                  height={560}
                />
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default function CustomerSearchPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchPageContent />
    </Suspense>
  );
}
