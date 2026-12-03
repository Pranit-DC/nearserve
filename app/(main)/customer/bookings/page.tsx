"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobListError, JobListLoading, JobTable, formatJobAmount, formatJobSchedule } from "@/components/job-table";
import { ReviewDialog } from "@/components/review-dialog";
import Link from "next/link";
import {
  FiSearch,
  FiAlertCircle,
  FiCreditCard,
} from "react-icons/fi";
import { toast } from "sonner";
import Script from "next/script";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useRealtimeJobs } from "@/hooks/use-realtime-jobs";

// Extend Window interface for Razorpay
declare global {
  interface Window {
    Razorpay: any;
  }
}

type Job = {
  id: string;
  description: string;
  details: string | null;
  date: string;
  time: string;
  location: string;
  charge: number;
  platformFee?: number | null;
  workerEarnings?: number | null;
  status: "PENDING" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  worker: { name: string | null };
  review?: { id: string; rating: number; comment: string | null } | null;
};

type Tab = "ONGOING" | "PREVIOUS";

type RazorpayOrder = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
};

export default function CustomerBookingsPage() {
  const { userProfile } = useUserProfile();
  const [tab, setTab] = useState<Tab>("ONGOING");
  const [acting, setActing] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const reviewTrigger = useRef<HTMLButtonElement>(null);
  const [reviewJobId, setReviewJobId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentJobId, setPaymentJobId] = useState<string | null>(null);
  const [razorpayOrder, setRazorpayOrder] = useState<RazorpayOrder | null>(
    null,
  );
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [reviewedJobs, setReviewedJobs] = useState<Map<string, NonNullable<Job["review"]>>>(new Map());

  // Real-time Firestore listener - instant updates when bookings change!
  const { jobs, loading, error } = useRealtimeJobs({
    userId: userProfile?.id || null,
    role: "customer",
    enabled: !!userProfile?.id,
  });

  // Show a brief initial skeleton immediately on page load to avoid flash
  const [isPageLoading, setIsPageLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setIsPageLoading(false), 350);
    return () => clearTimeout(t);
  }, []);

  // Fallback to API if Firestore fails
  const [apiJobs, setApiJobs] = useState<Job[]>([]);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);

  const openReview = (jobId: string) => {
    setReviewJobId(jobId);
    setReviewOpen(true);
  };

  const loadFromAPI = async () => {
    setFallbackLoading(true);
    setFallbackError(false);
    try {
      const res = await fetch("/api/customer/jobs", {
        cache: "no-store",
        credentials: "include",
      });

      if (!res.ok) throw new Error(`Failed to load jobs: ${res.status}`);

      const data = await res.json();
      setApiJobs(data.jobs || []);
      console.log(`[Bookings API] Loaded ${data.jobs?.length || 0} jobs`);
    } catch (e) {
      console.error("[Bookings API] Load error:", e);
      setFallbackError(true);
    } finally {
      setFallbackLoading(false);
    }
  };

  // If Firestore has an error, activate API fallback
  useEffect(() => {
    if (error && !fallbackActive) {
      console.warn("[Bookings] Firestore error, falling back to API polling");
      setFallbackActive(true);
      loadFromAPI();
    }
  }, [error, fallbackActive]);

  // Use API polling as fallback only if Firestore fails
  useAutoRefresh(loadFromAPI, { interval: 30000, enabled: fallbackActive });

  // Use either realtime jobs or API jobs, mark reviewed jobs
  const displayJobs = (fallbackActive ? apiJobs : jobs).map((job) => {
    const pendingReview = reviewedJobs.get(job.id);
    return pendingReview && !job.review ? { ...job, review: pendingReview } : job;
  });

  // Filter and search logic
  const ongoing = displayJobs.filter(
    (j) =>
      j.status === "PENDING" ||
      j.status === "ACCEPTED" ||
      j.status === "IN_PROGRESS",
  );
  const previous = displayJobs.filter(
    (j) => j.status === "COMPLETED" || j.status === "CANCELLED",
  );

  const currentList = tab === "ONGOING" ? ongoing : previous;
  const filteredList = currentList.filter(
    (job) =>
      job.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.worker?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.location.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const completeJob = async (id: string) => {
    setActing(id);
    setPaymentJobId(id);
    setRazorpayOrder(null);
    try {
      // Step 1: Create Razorpay order
      const res = await fetch(`/api/jobs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "COMPLETE" }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to initiate payment");
        return;
      }

      const data = await res.json();

      if (data.requiresPayment && data.razorpayOrder) {
        setRazorpayOrder(data.razorpayOrder);
        toast.info("Opening payment gateway...");
      } else {
        toast.success("Job completed successfully!");
        if (fallbackActive) void loadFromAPI();
      }
    } catch (error) {
      console.error("Complete job error:", error);
      toast.error("Failed to initiate payment");
    } finally {
      setActing(null);
    }
  };

  // Handle test mode payment (dummy payment)
  const handleTestPayment = async (job: Job) => {
    setPaymentProcessing(true);

    toast.info("TEST MODE: Simulating payment...");

    // Simulate payment delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    try {
      // Generate dummy payment credentials
      const dummyPaymentId = `test_pay_${Date.now()}`;
      const dummySignature = `test_sig_${Date.now()}`;

      const verifyRes = await fetch(`/api/jobs/${job.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpayPaymentId: dummyPaymentId,
          razorpaySignature: dummySignature,
        }),
      });

      if (verifyRes.ok) {
        toast.success("Test payment succeeded. Job completed.");
        setPaymentJobId(null);
        setRazorpayOrder(null);
        if (fallbackActive) void loadFromAPI();
      } else {
        const data = await verifyRes.json();
        toast.error(data.error || "Payment verification failed");
      }
    } catch (error) {
      console.error("Test payment error:", error);
      toast.error("Failed to process test payment");
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Process payment with Razorpay
  const processPayment = (job: Job) => {
    if (!razorpayOrder) {
      toast.error("Payment system not ready. Please try again.");
      return;
    }

    // Check if this is a test mode payment
    if (razorpayOrder.orderId.startsWith("test_order_")) {
      handleTestPayment(job);
      return;
    }

    if (!razorpayLoaded) {
      toast.error("Payment gateway not loaded. Please refresh the page.");
      return;
    }

    setPaymentProcessing(true);

    const options = {
      key: razorpayOrder.keyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      name: "RozgaarSetu",
      description: `Payment for ${job.description}`,
      order_id: razorpayOrder.orderId,
      handler: async function (response: any) {
        // Payment successful - verify on backend
        try {
          const verifyRes = await fetch(`/api/jobs/${job.id}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });

          if (verifyRes.ok) {
            toast.success("Payment successful! Job completed.");
            setPaymentJobId(null);
            setRazorpayOrder(null);
            if (fallbackActive) void loadFromAPI();
          } else {
            const data = await verifyRes.json();
            toast.error(data.error || "Payment verification failed");
          }
        } catch (error) {
          console.error("Payment verification error:", error);
          toast.error("Failed to verify payment. Please contact support.");
        } finally {
          setPaymentProcessing(false);
        }
      },
      modal: {
        ondismiss: function () {
          toast.info(
            "Payment cancelled. You can retry by clicking the button again.",
          );
          setPaymentProcessing(false);
          // Don't clear razorpayOrder or paymentJobId - allow retry
        },
      },
      prefill: {
        name: job.worker?.name || "Customer",
      },
      theme: {
        color: "#7c3aed",
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  // Simulated orders can run without the external checkout script.
  const paymentJob = (fallbackActive ? apiJobs : jobs).find((job) => job.id === paymentJobId);
  const paymentJobReady = Boolean(paymentJob);
  const checkoutReady = Boolean(razorpayLoaded || razorpayOrder?.orderId.startsWith("test_order_"));
  useEffect(() => {
    if (razorpayOrder && paymentJob && checkoutReady) {
      processPayment(paymentJob as Job);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [razorpayOrder, checkoutReady, paymentJobId, paymentJobReady]);

  // Empty state component
  const EmptyState = ({ type }: { type: "ongoing" | "previous" }) => (
    <div
      className="rounded-lg border bg-card px-4 py-9 text-center"
    >
      <h3 className="text-xl font-medium text-foreground mb-2">
        No {type} bookings
      </h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        {type === "ongoing"
          ? "You don't have any active bookings at the moment. Find skilled workers to get started."
          : "Your completed and cancelled bookings will appear here."}
      </p>
      {type === "ongoing" && (
          <Button asChild variant="outline"><Link href="/customer/search">Find workers</Link></Button>
      )}
    </div>
  );

  const list = filteredList;

  if (isPageLoading || (loading && currentList.length === 0)) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Header skeleton */}
          <div className="mb-8">
            <div className="h-8 bg-muted rounded w-48 animate-pulse mb-2"></div>
            <div className="h-4 bg-muted rounded w-80 animate-pulse"></div>
          </div>

          {/* Controls skeleton */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div className="h-10 bg-muted rounded w-56 animate-pulse"></div>
            <div className="h-10 bg-muted rounded w-80 animate-pulse"></div>
          </div>

          <JobListLoading label="Loading bookings" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Razorpay Script */}
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setRazorpayLoaded(true)}
        onError={() => toast.error("Failed to load payment system")}
      />

      <div className="min-h-screen bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {/* Test Mode Banner */}
          {razorpayOrder?.orderId?.startsWith("test_order_") && (
            <div
              className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-center gap-3"
            >
              <FiAlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                  Test Payment Mode Active
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  Checkout is simulated in this development session.
                </p>
              </div>
            </div>
          )}

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              My Bookings
            </h1>
            <p className="text-muted-foreground">
              Manage and track your service bookings
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            {/* Segmented Control Tabs */}
            <div className="workspace-tabs">
              {(["ONGOING", "PREVIOUS"] as Tab[]).map((tabOption) => (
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
                  {tabOption === "ONGOING" ? "Ongoing" : "Previous"}
                  <span className="ml-2 text-xs bg-muted px-2 py-1 rounded-full">
                    {tabOption === "ONGOING" ? ongoing.length : previous.length}
                  </span>
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-80">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search bookings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-card border-border"
              />
            </div>
          </div>

          {/* View mode removed (only list supported) */}
          {/* Content */}
          <>
            {(loading || (fallbackLoading && !list.length)) ? (
                <JobListLoading label="Loading bookings" />
              ) : fallbackError ? (
                <JobListError label="Bookings could not be loaded." onRetry={loadFromAPI} />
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
                  <EmptyState
                    type={tab === "ONGOING" ? "ongoing" : "previous"}
                  />
                )}
              </div>
            ) : (
              <JobTable label={tab === "ONGOING" ? "Ongoing bookings" : "Previous bookings"} rows={list.map((job) => ({
                id: job.id,
                title: job.description,
                counterpart: `Worker: ${job.worker?.name || "Worker"}`,
                when: formatJobSchedule(job.time),
                status: job.status,
                charge: job.charge,
                actions: (
                  <>
                    {tab === "ONGOING" && job.status === "IN_PROGRESS" && (
                      <Button size="sm" disabled={Boolean(acting) || paymentProcessing} onClick={() => completeJob(job.id)}>
                        <FiCreditCard aria-hidden="true" />
                        {acting === job.id ? "Starting checkout…" : "Complete & pay"}
                      </Button>
                    )}
                    {tab === "PREVIOUS" && job.status === "COMPLETED" && !job.review && (
                      <Button size="sm" variant="outline" onClick={(event) => { reviewTrigger.current = event.currentTarget; openReview(job.id); }}>Review</Button>
                    )}
                    {job.review && <span className="text-xs text-muted-foreground">Rated {job.review.rating}/5</span>}
                  </>
                ),
                details: (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <div><dt className="text-xs font-medium text-muted-foreground">Location</dt><dd className="break-words">{job.location || "Not provided"}</dd></div>
                    {job.details && <div><dt className="text-xs font-medium text-muted-foreground">Job details</dt><dd className="whitespace-pre-wrap break-words">{job.details}</dd></div>}
                    {job.status === "PENDING" && <div><dt className="text-xs font-medium text-muted-foreground">Next step</dt><dd>Waiting for the worker to accept.</dd></div>}
                    {job.status === "ACCEPTED" && <div><dt className="text-xs font-medium text-muted-foreground">Next step</dt><dd>The worker has accepted the job and will start work.</dd></div>}
                    {job.platformFee != null && job.workerEarnings != null && (
                      <div><dt className="text-xs font-medium text-muted-foreground">Price breakdown</dt><dd>{formatJobAmount(job.workerEarnings)} worker earnings · {formatJobAmount(job.platformFee)} platform fee</dd></div>
                    )}
                    {job.review?.comment && <div><dt className="text-xs font-medium text-muted-foreground">Your review</dt><dd className="whitespace-pre-wrap break-words">{job.review.comment}</dd></div>}
                  </dl>
                ),
              }))} />
            )}
          </>
        </div>

        <ReviewDialog
          open={reviewOpen}
          returnFocusRef={reviewTrigger}
          onOpenChange={setReviewOpen}
          jobId={reviewJobId}
          onSubmitted={({ rating, comment }) => {
            // Immediately mark job as reviewed in local state
            if (reviewJobId) {
              setReviewedJobs((prev) => new Map(prev).set(reviewJobId, { id: "pending", rating, comment }));
            }
            toast.success("Review submitted successfully!");
            setReviewOpen(false);
            setReviewJobId(null);
          }}
        />
      </div>
    </>
  );
}
