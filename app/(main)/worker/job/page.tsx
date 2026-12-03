"use client";

import { useEffect, useState, useRef } from "react";
import { JobListError, JobListLoading, JobTable, formatJobSchedule } from "@/components/job-table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FiSearch,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiPlay,
  FiCamera,
  FiNavigation,
  FiUpload,
} from "react-icons/fi";
import { toast } from "sonner";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useRealtimeJobs } from "@/hooks/use-realtime-jobs";

type Job = {
  id: string;
  description: string;
  details: string | null;
  date: string;
  time: string;
  location: string;
  charge: number;
  status: "PENDING" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  customer: { name: string | null };
  review?: { rating: number; comment: string | null } | null;
  workerMarkedComplete?: boolean;
};

type Tab = "NEW" | "PREVIOUS";

export default function WorkerJobsPage() {
  const { userProfile } = useUserProfile();
  const [tab, setTab] = useState<Tab>("NEW");
  const [acting, setActing] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [startWorkJobId, setStartWorkJobId] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const startWorkTrigger = useRef<HTMLButtonElement>(null);

  // Real-time Firestore listener - instant updates when jobs change!
  const { jobs, loading, error } = useRealtimeJobs({
    userId: userProfile?.id || null,
    role: "worker",
    enabled: !!userProfile?.id,
  });

  // Fallback to API if Firestore fails
  const [apiJobs, setApiJobs] = useState<Job[]>([]);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);

  const loadFromAPI = async () => {
    setFallbackLoading(true);
    setFallbackError(false);
    try {
      const res = await fetch("/api/worker/jobs", {
        cache: "no-store",
        credentials: "include",
      });

      if (!res.ok) throw new Error(`Failed to load jobs: ${res.status}`);

      const data = await res.json();
      setApiJobs(data.jobs || []);
      console.log(`[Jobs API] Loaded ${data.jobs?.length || 0} jobs`);
    } catch (e) {
      console.error("[Jobs API] Load error:", e);
      setFallbackError(true);
    } finally {
      setFallbackLoading(false);
    }
  };

  // If Firestore has an error, activate API fallback
  useEffect(() => {
    if (error && !fallbackActive) {
      console.warn("[Jobs] Firestore error, falling back to API polling");
      setFallbackActive(true);
      loadFromAPI();
    }
  }, [error, fallbackActive]);

  // Use API polling as fallback only if Firestore fails
  useAutoRefresh(loadFromAPI, { interval: 30000, enabled: fallbackActive });

  // Use either realtime jobs or API jobs
  const displayJobs = fallbackActive ? apiJobs : jobs;

  const act = async (id: string, action: "ACCEPT" | "CANCEL") => {
    setActing(`${id}:${action}`);
    try {
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        toast.success(
          action === "ACCEPT" ? "Job accepted successfully!" : "Job cancelled",
        );
        if (fallbackActive) void loadFromAPI();
      } else {
        const data = await res.json();
        toast.error(data.error || "Action failed");
      }
    } catch {
      toast.error("The job could not be updated. Try again.");
    } finally {
      setActing(null);
    }
  };

  // Handle photo selection
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Photo size must be less than 5MB");
        return;
      }
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Capture GPS location
  const captureGPS = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGpsLoading(false);
        toast.success("Location captured successfully!");
      },
      (error) => {
        setGpsLoading(false);
        toast.error(`Failed to get location: ${error.message}`);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  // Upload photo to server
  const uploadPhoto = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    console.log("Uploading file:", {
      name: file.name,
      type: file.type,
      size: file.size,
    });

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
        credentials: "include", // Include cookies for authentication
      });

      if (!res.ok) {
        const responseText = await res.text();
        console.error("Upload failed - Status:", res.status);
        console.error("Upload failed - Status Text:", res.statusText);
        console.error("Upload failed - Response:", responseText);

        let errorMessage = `Failed to upload photo: ${res.status}`;
        try {
          const errorData = JSON.parse(responseText);
          console.error("Upload failed - Parsed error:", errorData);
          errorMessage = errorData.error || errorData.details || errorMessage;
        } catch (e) {
          console.error("Upload failed - Could not parse response as JSON");
          errorMessage = responseText || errorMessage;
        }

        toast.error(errorMessage);
        throw new Error(errorMessage);
      }

      const data = await res.json();
      return data.url;
    } catch (error) {
      // Handle network errors
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        const errorMessage =
          "Network error: Unable to upload photo. Please check your connection and try again.";
        console.error("Network error during upload:", error);
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
      // Re-throw other errors
      throw error;
    }
  };

  // Start work with proof
  const startWork = async (jobId: string) => {
    if (!photoFile) {
      toast.error("Please upload a photo to start work");
      return;
    }

    if (!gpsCoords) {
      toast.error("Please capture your GPS location");
      return;
    }

    setActing(`${jobId}:START`);
    try {
      // Upload photo first
      toast.info("Uploading photo...");
      const photoUrl = await uploadPhoto(photoFile);

      // Send START action with proof
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "START",
          startProofPhoto: photoUrl,
          startProofGpsLat: gpsCoords.lat,
          startProofGpsLng: gpsCoords.lng,
        }),
      });

      if (res.ok) {
        toast.success("Work started successfully!");
        closeStartWork();
        if (fallbackActive) void loadFromAPI();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to start work");
      }
    } catch (error) {
      console.error("Start work error:", error);
      toast.error("Failed to start work. Please try again.");
    } finally {
      setActing(null);
    }
  };

  // Mark work as complete (notifies customer)
  const markWorkComplete = async (jobId: string) => {
    setActing(jobId);
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "WORKER_COMPLETE" }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(
          "Work marked as complete! Customer has been notified to pay.",
        );
        if (fallbackActive) void loadFromAPI();
      } else {
        toast.error(data.error || "Failed to mark work as complete");
      }
    } catch (error) {
      console.error("Mark complete error:", error);
      toast.error("Failed to mark work as complete");
    } finally {
      setActing(null);
    }
  };

  // Filter and search logic
  const newJobs = displayJobs.filter(
    (j) =>
      j.status === "PENDING" ||
      j.status === "ACCEPTED" ||
      j.status === "IN_PROGRESS",
  );
  const previousJobs = displayJobs.filter(
    (j) => j.status === "COMPLETED" || j.status === "CANCELLED",
  );

  const currentList = tab === "NEW" ? newJobs : previousJobs;
  const filteredList = currentList.filter(
    (job) =>
      job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.location.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Empty state component
  const EmptyState = ({ type }: { type: "new" | "previous" }) => (
    <div
      className="rounded-lg border bg-card px-4 py-9 text-center"
    >
      <h3 className="text-xl font-medium text-foreground mb-2">
        No {type} jobs
      </h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        {type === "new"
          ? "You don't have any active job requests at the moment. New opportunities will appear here."
          : "Your completed and cancelled jobs will appear here."}
      </p>
    </div>
  );

  const list = filteredList;

  function closeStartWork() {
    setStartWorkJobId(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setGpsCoords(null);
  }

  function startWorkDialog(jobId: string) {
    const busy = acting === `${jobId}:START`;
    return (
      <Dialog open onOpenChange={(open) => { if (!open && !busy) closeStartWork(); }}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto" showCloseButton={!busy} onCloseAutoFocus={(event) => {
          event.preventDefault();
          startWorkTrigger.current?.focus();
        }}>
          <DialogHeader>
            <DialogTitle>Start work</DialogTitle>
            <DialogDescription>Attach a photo and record your current location to start this job.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Photo Upload Section */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Upload Work Start Photo *
              </label>
              <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:border-gray-400 hover:border-input transition-colors">
                {photoPreview ? (
                  <div className="space-y-2">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="max-h-32 mx-auto rounded-lg"
                    />
                    <Button
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                      variant="outline"
                      size="sm"
                      className="mx-auto"
                    >
                      <FiX className="h-4 w-4 mr-2" />
                      Remove Photo
                    </Button>
                  </div>
                ) : (
                  <>
                    <FiCamera className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground mb-2">
                      Take a photo at the work location
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      variant="outline"
                    >
                      <FiUpload className="h-4 w-4 mr-2" />
                      Choose Photo
                    </Button>
                  </>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Max size: 5MB. This proves you are at the work location.
              </p>
            </div>

            {/* GPS Location Section */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                GPS Location *
              </label>
              <div className="bg-background rounded-lg p-4 border border-transparent border-border">
                {gpsCoords ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-success">
                      <FiCheck className="h-5 w-5" />
                      <span className="text-sm font-medium">
                        Location Captured
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Lat: {gpsCoords.lat.toFixed(6)}, Lng:{" "}
                      {gpsCoords.lng.toFixed(6)}
                    </p>
                  </div>
                ) : (
                  <Button
                    onClick={captureGPS}
                    disabled={gpsLoading}
                    variant="outline"
                    className="w-full"
                  >
                    <FiNavigation
                      className={`h-4 w-4 mr-2 ${
                        gpsLoading ? "animate-spin" : ""
                      }`}
                    />
                    {gpsLoading
                      ? "Getting Location..."
                      : "Capture GPS Location"}
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Your exact location will be recorded for verification.
              </p>
            </div>

            {/* Warning Notice */}
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
              <div className="flex gap-3">
                <FiAlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200 mb-1">
                    Important Notice
                  </p>
                  <p className="text-xs text-yellow-700 dark:text-yellow-300">
                    Once you start work, the job cannot be cancelled. You must
                    complete it for the customer to make payment.
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-3 border-t border-border">
              <Button
                onClick={closeStartWork}
                variant="outline"
                className="flex-1"
                disabled={acting === `${jobId}:START`}
              >
                Cancel
              </Button>
              <Button
                onClick={() => startWork(jobId)}
                disabled={
                  !photoFile || !gpsCoords || acting === `${jobId}:START`
                }
                className="flex-1"
              >
                {acting === `${jobId}:START` ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Starting...
                  </>
                ) : (
                  <>
                    <FiPlay className="h-4 w-4 mr-2" />
                    Start Work
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-foreground mb-2">
            My Jobs
          </h1>
          <p className="text-muted-foreground">
            Manage and track your job requests
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          {/* Segmented Control Tabs */}
          <div className="workspace-tabs">
            {(["NEW", "PREVIOUS"] as Tab[]).map((tabOption) => (
              <button
                key={tabOption}
                type="button"
                  aria-pressed={tab === tabOption}
                  onClick={() => setTab(tabOption)}
                className={`px-3 sm:px-5 py-2 border-b-2 text-sm font-medium ${
                  tab === tabOption
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tabOption === "NEW" ? "New" : "Previous"}
                <span className="ml-2 text-xs bg-muted px-2 py-1 rounded-full">
                  {tabOption === "NEW" ? newJobs.length : previousJobs.length}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-80">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search jobs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-card border-border"
            />
          </div>
        </div>

        {/* View mode removed — list-only */}

        {/* Content */}
        <>
          {(loading || (fallbackLoading && !list.length)) ? (
              <JobListLoading label="Loading jobs" />
            ) : fallbackError ? (
              <JobListError label="Jobs could not be loaded." onRetry={loadFromAPI} />
            ) : list.length === 0 ? (
            <div
              key="empty"
            >
              {searchQuery ? (
                <div className="text-center py-16">
                  <FiSearch className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    No results found
                  </h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search terms
                  </p>
                </div>
              ) : (
                <EmptyState type={tab === "NEW" ? "new" : "previous"} />
              )}
            </div>
          ) : (
            <JobTable label={tab === "NEW" ? "Current jobs" : "Previous jobs"} rows={list.map((job) => ({
              id: job.id,
              title: job.description,
              counterpart: `Customer: ${job.customer?.name || "Customer"}`,
              when: formatJobSchedule(job.time),
              status: job.status,
              charge: job.charge,
              actions: (
                <>
                  {tab === "NEW" && job.status === "PENDING" && (
                    <>
                      <Button size="sm" disabled={acting === `${job.id}:ACCEPT` || acting === `${job.id}:CANCEL`} onClick={() => act(job.id, "ACCEPT")}>
                        {acting === `${job.id}:ACCEPT` ? "Accepting…" : "Accept"}
                      </Button>
                      <Button size="sm" variant="outline" disabled={acting === `${job.id}:ACCEPT` || acting === `${job.id}:CANCEL`} onClick={() => act(job.id, "CANCEL")}>
                        {acting === `${job.id}:CANCEL` ? "Cancelling…" : "Cancel"}
                      </Button>
                    </>
                  )}
                  {tab === "NEW" && job.status === "ACCEPTED" && (
                    <Button size="sm" onClick={(event) => { startWorkTrigger.current = event.currentTarget; setStartWorkJobId(job.id); }}>Start work</Button>
                  )}
                  {tab === "NEW" && job.status === "IN_PROGRESS" && (
                    job.workerMarkedComplete
                      ? <span className="text-xs text-muted-foreground">Awaiting checkout</span>
                      : <Button size="sm" onClick={() => markWorkComplete(job.id)} disabled={acting === job.id}>{acting === job.id ? "Saving…" : "Mark complete"}</Button>
                  )}
                </>
              ),
              details: (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div><dt className="text-xs font-medium text-muted-foreground">Location</dt><dd className="break-words">{job.location || "Not provided"}</dd></div>
                  {job.details && <div><dt className="text-xs font-medium text-muted-foreground">Job details</dt><dd className="whitespace-pre-wrap break-words">{job.details}</dd></div>}
                  {job.workerMarkedComplete && job.status === "IN_PROGRESS" && <div><dt className="text-xs font-medium text-muted-foreground">Next step</dt><dd>Waiting for the customer to confirm and pay.</dd></div>}
                  {job.review && <div><dt className="text-xs font-medium text-muted-foreground">Customer review · {job.review.rating}/5</dt><dd className="whitespace-pre-wrap break-words">{job.review.comment || "No written comment"}</dd></div>}
                </dl>
              ),
            }))} />
          )}
        </>

        {/* Start Work Modal */}
        {startWorkJobId && startWorkDialog(startWorkJobId)}
      </div>
    </div>
  );
}
