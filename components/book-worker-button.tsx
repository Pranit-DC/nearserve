"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FiCalendar, FiMapPin, FiFileText } from "react-icons/fi";
import { BookingWizard } from "@/components/booking-wizard";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FaRupeeSign } from "react-icons/fa";
import dynamic from "next/dynamic";
const SmartDateTimePicker = dynamic(() => import("@/components/ui/smart-date-time-picker"));
import OpenStreetMapInput from "@/components/ui/openstreetmap-input";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type Props = {
  workerId: string;
  className?: string;
  minimumFee?: number | null;
  workerName?: string | null;
};

export default function BookWorkerButton({
  workerId,
  className,
  minimumFee,
  workerName,
}: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState<string>("job-details");

  // Single source of truth for all form data
  const [booking, setBooking] = useState({
    description: "",
    details: "",
    datetime: "",
    location: "",
    locationLat: "",
    locationLng: "",
    charge: "",
  });

  // Track which steps are completed
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());

  // Geolocation badge component
  function GeoBadge() {
    const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
      "idle",
    );
    const [label, setLabel] = useState("Use current location");

    const handleGeolocate = async () => {
      if (!navigator.geolocation) {
        setStatus("error");
        setLabel("Geolocation unavailable");
        return;
      }

      setStatus("loading");
      setLabel("Locating…");

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          let locationText = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

          try {
            const resp = await fetch(
              `/api/reverse-geocode?lat=${lat}&lng=${lng}`,
            );
            if (resp.ok) {
              const data = await resp.json();
              if (data.result?.displayName) {
                locationText = data.result?.displayName;
                setLabel(data.result?.displayName.split(",").slice(0, 2).join(", "));
              }
            }
          } catch (e) {
            console.warn("Reverse geocoding failed", e);
          }

          setBooking((prev) => ({
            ...prev,
            location: locationText,
            locationLat: String(lat),
            locationLng: String(lng),
          }));
          setStatus("done");
        },
        (err) => {
          setStatus("error");
          setLabel("Permission denied");
          console.error("Geolocation error", err);
        },
        { enableHighAccuracy: false, timeout: 10000 },
      );
    };

    return (
      <button
        type="button"
        onClick={handleGeolocate}
        disabled={status === "loading"}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border  ${
          status === "done"
            ? "bg-success-surface border-green-300 dark:border-green-700 text-success"
            : "bg-card border-border text-foreground hover:border-blue-400 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
        } ${status === "loading" ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <FiMapPin className="w-4 h-4" />
        <span className="text-sm font-medium">{label}</span>
      </button>
    );
  }

  // Validation for current step
  const validateCurrentStep = (): boolean => {
    switch (currentStep) {
      case "job-details":
        if (!booking.description || booking.description.trim().length < 3) {
          setError("Please enter a job title (at least 3 characters)");
          return false;
        }
        break;
      case "schedule":
        if (!booking.datetime) {
          setError("Please select date and time");
          return false;
        }
        const dt = new Date(booking.datetime);
        if (isNaN(dt.getTime())) {
          setError("Invalid date/time selected");
          return false;
        }
        if (dt.getTime() <= Date.now()) {
          setError("Please choose a future date and time");
          return false;
        }
        break;
      case "location":
        if (!booking.location || booking.location.trim().length === 0) {
          setError("Please enter or select a location");
          return false;
        }
        break;
      case "pricing":
        const charge = Number(booking.charge);
        if (!booking.charge || charge <= 0) {
          setError("Please enter a valid price greater than 0");
          return false;
        }
        // Check if charge is less than worker's minimum fee
        if (minimumFee && charge < minimumFee) {
          const workerDisplayName = workerName || "This worker";
          toast.error(`Budget too low!`, {
            description: `${workerDisplayName} has a minimum job fee of ₹${minimumFee}. Please enter at least ₹${minimumFee}.`,
            duration: 5000,
          });
          setError(`Minimum job fee: ₹${minimumFee}`);
          return false;
        }
        break;
    }
    setError(null);
    return true;
  };

  // Validate all required fields are complete
  const validateAllFields = (): boolean => {
    if (!booking.description || booking.description.trim().length < 3) {
      setError("Please enter a job title");
      setCurrentStep("job-details");
      return false;
    }
    if (!booking.datetime) {
      setError("Please select date and time");
      setCurrentStep("schedule");
      return false;
    }
    if (!booking.location || booking.location.trim().length === 0) {
      setError("Please select a location");
      setCurrentStep("location");
      return false;
    }
    const charge = Number(booking.charge);
    if (!booking.charge || charge <= 0) {
      setError("Please enter a valid price");
      setCurrentStep("pricing");
      return false;
    }
    return true;
  };

  // Check if user can navigate to a step (must complete previous steps)
  const canNavigateToStep = (targetStepId: string): boolean => {
    const stepOrder = ["job-details", "schedule", "location", "pricing"];
    const targetIndex = stepOrder.indexOf(targetStepId);

    // Can always go to first step
    if (targetIndex === 0) return true;

    // Check all previous steps are completed
    for (let i = 0; i < targetIndex; i++) {
      if (!completedSteps.has(stepOrder[i])) {
        setError(`Please complete ${stepOrder[i].replace("-", " ")} first`);
        return false;
      }
    }
    return true;
  };

  // Navigate to next step
  const handleNext = () => {
    if (!validateCurrentStep()) return;

    // Mark current step as completed
    setCompletedSteps((prev) => new Set([...prev, currentStep]));

    const stepOrder = ["job-details", "schedule", "location", "pricing"];
    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex < stepOrder.length - 1) {
      setCurrentStep(stepOrder[currentIndex + 1]);
      setError(null);
    }
  };

  // Navigate to previous step
  const handlePrevious = () => {
    const stepOrder = ["job-details", "schedule", "location", "pricing"];
    const currentIndex = stepOrder.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(stepOrder[currentIndex - 1]);
      setError(null);
    }
  };

  // Submit booking
  const handleSubmit = async () => {
    // Validate current step first
    if (!validateCurrentStep()) return;

    // Then validate ALL fields are complete
    if (!validateAllFields()) return;

    setLoading(true);
    setError(null);

    try {
      console.log("Creating booking:", { workerId, ...booking });

      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerId,
          description: booking.description,
          details: booking.details,
          datetime: booking.datetime,
          location: booking.location,
          charge: Number(booking.charge),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Handle usage limit exceeded (403)
        if (res.status === 403) {
          const isLimitError =
            data.error?.toLowerCase().includes("limit") ||
            data.error?.toLowerCase().includes("exceeded") ||
            data.details?.toLowerCase().includes("limit") ||
            data.details?.toLowerCase().includes("exceeded");

          if (isLimitError) {
            // Close dialog first
            closeDialog();
            resetForm();

            // Show toast notification
            toast.error("Monthly booking limit reached!", {
              description:
                "Upgrade to continue booking workers. Redirecting to pricing...",
              duration: 4000,
            });

            // Redirect to pricing page after a brief delay
            setTimeout(() => {
              router.push("/pricing");
            }, 2000);

            return; // Exit early to avoid further error handling
          }
        }

        const errorMsg = data.details
          ? `${data.error}: ${data.details}`
          : data.error || `Failed to create booking (status ${res.status})`;
        throw new Error(errorMsg);
      }

      console.log("Booking created successfully:", data);

      // Success! Show success toast and navigate to bookings page
      toast.success("Booking request sent!", {
        description: "The worker will confirm your booking soon.",
      });

      closeDialog();
      resetForm();
      router.push("/customer/bookings");
    } catch (err: unknown) {
      console.error("Booking error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setBooking({
      description: "",
      details: "",
      datetime: "",
      location: "",
      locationLat: "",
      locationLng: "",
      charge: "",
    });
    setCurrentStep("job-details");
    setCompletedSteps(new Set());
    setError(null);
  };

  function openDialog() {
    if (!user) {
      router.push("/sign-in");
      return;
    }
    resetForm();
    setBooking((prev) => ({ ...prev, charge: minimumFee ? String(minimumFee) : "" }));
    setOpen(true);
  }

  function closeDialog() {
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next) openDialog();
      else if (!loading) closeDialog();
    }}>
      <DialogTrigger asChild><Button className={className}>Book</Button></DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-3xl" showCloseButton={!loading}>
        <DialogHeader className="border-b px-4 py-4 pr-10 text-left sm:px-6">
          <DialogTitle>Book a service</DialogTitle>
          <DialogDescription>{workerName ? `Request a booking with ${workerName}.` : "Tell the worker what you need and choose a time."}</DialogDescription>
        </DialogHeader>
        <BookingWizard
          completed={completedSteps}
          error={error}
          steps={[
            {
              id: "job-details",
              title: "Job Details",
              description: "What work needs to be done",
              icon: FiFileText,
              content: (
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <label
                      htmlFor="description"
                      className="block text-xs sm:text-sm font-semibold text-foreground mb-1.5 sm:mb-2"
                    >
                      Job Title <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="description"
                      value={booking.description}
                      onChange={(e) =>
                        setBooking({
                          ...booking,
                          description: e.target.value,
                        })
                      }
                      placeholder="e.g., Fix leaking kitchen sink"
                      className="text-sm sm:text-base py-3 sm:py-4 md:py-6"
                      autoFocus={currentStep === "job-details"}
                    />
                    <p className="text-xs text-muted-foreground mt-1 sm:mt-1.5">
                      Briefly describe the work you need done
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="details"
                      className="block text-xs sm:text-sm font-semibold text-foreground mb-1.5 sm:mb-2"
                    >
                      Additional Details (Optional)
                    </label>
                    <Textarea
                      id="details"
                      value={booking.details}
                      onChange={(e) =>
                        setBooking({
                          ...booking,
                          details: e.target.value,
                        })
                      }
                      placeholder="Add any specific requirements, materials needed, or other context..."
                      rows={4}
                      className="resize-none text-sm"
                    />
                    <p className="text-xs text-muted-foreground mt-1 sm:mt-1.5">
                      Provide more context to help the worker prepare
                    </p>
                  </div>

                  {/* Step Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <Button
                      type="button"
                      onClick={closeDialog}
                      variant="ghost"
                      size="sm"
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNext}
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      Next: Schedule
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              id: "schedule",
              title: "Schedule",
              description: "When you need it",
              icon: FiCalendar,
              content: (
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-foreground mb-1.5 sm:mb-2">
                      When do you need this done?{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <SmartDateTimePicker
                      value={
                        booking.datetime
                          ? new Date(booking.datetime)
                          : undefined
                      }
                      onChange={(date: Date) =>
                        setBooking({
                          ...booking,
                          datetime: date.toISOString(),
                        })
                      }
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Type naturally (e.g., &ldquo;tomorrow at
                      2pm&rdquo;) or use the calendar picker
                    </p>
                  </div>

                  <div className="p-3 sm:p-4 bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-800/50 rounded-lg">
                    <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-200">
                      <strong>💡 Tip:</strong> The worker will confirm
                      availability. Flexible timing increases chances of
                      acceptance.
                    </p>
                  </div>

                  {/* Step Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handlePrevious}
                        variant="outline"
                        size="sm"
                        disabled={loading}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        onClick={closeDialog}
                        variant="ghost"
                        size="sm"
                        disabled={loading}
                      >
                        Cancel
                      </Button>
                    </div>
                    <Button
                      type="button"
                      onClick={handleNext}
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      Next: Location
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              id: "location",
              title: "Location",
              description: "Where the work is",
              icon: FiMapPin,
              content: (
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <label htmlFor="booking-location" className="block text-xs sm:text-sm font-semibold text-foreground mb-1.5 sm:mb-2">
                      Work location{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <OpenStreetMapInput
                      id="booking-location"
                      value={booking.location}
                      onChange={(location) => setBooking((previous) => ({ ...previous, location, locationLat: "", locationLng: "" }))}
                      onSelect={(sel) => {
                        const display = sel?.displayName || "";
                        const lat = sel?.coords?.lat || "";
                        const lng = sel?.coords?.lng || "";
                        setBooking({
                          ...booking,
                          location: display,
                          locationLat: String(lat),
                          locationLng: String(lng),
                        });
                      }}
                      inputClassName="text-base py-6"
                    />
                  </div>

                  <div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Or use your current location:
                    </p>
                    <GeoBadge />
                  </div>

                  {/* Step Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handlePrevious}
                        variant="outline"
                        size="sm"
                        disabled={loading}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        onClick={closeDialog}
                        variant="ghost"
                        size="sm"
                        disabled={loading}
                      >
                        Cancel
                      </Button>
                    </div>
                    <Button
                      type="button"
                      onClick={handleNext}
                      size="sm"
                      className="bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      Next: Pricing
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              id: "pricing",
              title: "Pricing",
              description: "Your proposed budget",
              icon: FaRupeeSign,
              content: (
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <label
                      htmlFor="charge"
                      className="block text-xs sm:text-sm font-semibold text-foreground mb-1.5 sm:mb-2"
                    >
                      Your Proposed Budget (₹){" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">
                        ₹
                      </span>
                      <Input
                        id="charge"
                        type="number"
                        step="0.01"
                        min="0"
                        value={booking.charge}
                        onChange={(e) =>
                          setBooking({
                            ...booking,
                            charge: e.target.value,
                          })
                        }
                        placeholder="500"
                        className="pl-10 py-6 text-lg"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      You can negotiate the final price with the worker
                    </p>

                    {minimumFee ? (
                      <div className="mt-3 text-xs text-foreground">
                        <span className="font-medium">
                          Minimum fee:
                        </span>
                        <span className="ml-2 text-primary font-semibold">
                          ₹{minimumFee}
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* Review Summary */}
                  <div className="mt-4 sm:mt-6 md:mt-8 p-4 sm:p-6 bg-background border border-border rounded-lg">
                    <h4 className="text-xs sm:text-sm font-bold text-foreground mb-3 sm:mb-4">
                      Booking Summary
                    </h4>
                    <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Job:
                        </span>
                        <span className="font-medium text-foreground">
                          {booking.description || "Not set"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          When:
                        </span>
                        <span className="font-medium text-foreground">
                          {booking.datetime
                            ? new Date(
                                booking.datetime,
                              ).toLocaleString()
                            : "Not set"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Location:
                        </span>
                        <span className="font-medium text-foreground text-right max-w-xs truncate">
                          {booking.location || "Not set"}
                        </span>
                      </div>

                      {minimumFee ? (
                        <div className="flex justify-between mt-2">
                          <span className="text-muted-foreground font-semibold text-xs sm:text-sm">
                            Minimum Fee:
                          </span>
                          <span className="font-semibold text-foreground text-base sm:text-lg">
                            ₹{minimumFee}
                          </span>
                        </div>
                      ) : null}

                      <div className="flex justify-between pt-2 sm:pt-3 border-t border-border">
                        <span className="text-muted-foreground font-semibold text-xs sm:text-sm">
                          Proposed Price:
                        </span>
                        <span className="font-bold text-primary text-base sm:text-lg">
                          ₹{booking.charge || "0"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Step Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handlePrevious}
                        variant="outline"
                        size="sm"
                        disabled={loading}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        onClick={closeDialog}
                        variant="ghost"
                        size="sm"
                        disabled={loading}
                      >
                        Cancel
                      </Button>
                    </div>
                      <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        size="sm"

                      >
                        {loading ? "Creating..." : "Confirm & Book"}
                      </Button>
                  </div>
                </div>
              ),
            },
          ]}
          activeStep={currentStep}
          onStepChange={(stepId) => {
            if (canNavigateToStep(stepId)) {
              setCurrentStep(stepId);
              setError(null);
            }
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
