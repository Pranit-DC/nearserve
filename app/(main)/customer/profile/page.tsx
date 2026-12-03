"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  FiUser,
  FiMapPin,
  FiEdit2,
  FiSave,
  FiX,
  FiMail,
  FiPhone,
  FiCalendar,
  FiNavigation,
  FiCheckCircle,
  FiAlertCircle,
  FiBriefcase,
  FiStar,
} from "react-icons/fi";
import { getCurrentUser } from "@/app/api/actions/onboarding";
import { ReviewDialog } from "@/components/review-dialog";
import { useAutoRefresh } from "@/hooks/use-auto-refresh";
import { toast } from "sonner";

type CustomerProfile = {
  id: string;
  userId: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
};

type UserData = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  customerProfile: CustomerProfile | null;
};

type Job = {
  id: string;
  description: string;
  details: string | null;
  date: string;
  time: string;
  location: string;
  charge: number;
  charges?: number;
  createdAt: string;
  status: "PENDING" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  worker: {
    name: string | null;
    city?: string;
  };
  review?: { id: string; rating: number; comment: string | null } | null;
};

export default function CustomerProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedProfile, setEditedProfile] = useState<Partial<CustomerProfile>>(
    {}
  );
  const [activeTab, setActiveTab] = useState<"overview" | "bookings">(
    "overview"
  );
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [bookings, setBookings] = useState<Job[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewJobId, setReviewJobId] = useState<string | null>(null);
  const [reviewedJobs, setReviewedJobs] = useState<Set<string>>(new Set());

  const handleGetCurrentLocation = async () => {
    setFetchingLocation(true);
    try {
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser");
        return;
      }

      // Get current position
      const position = await new Promise<GeolocationPosition>(
        (resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        }
      );

      const { latitude, longitude } = position.coords;

      // Reverse geocode to get address
      const response = await fetch(
        `/api/reverse-geocode?lat=${latitude}&lng=${longitude}`
      );

      if (!response.ok) {
        throw new Error("Failed to get address from coordinates");
      }

      const data = await response.json();
      const result = data.result;

      if (!result) {
        throw new Error("No address found for this location");
      }

      // Update address fields from the geocoded result
      setEditedProfile({
        ...editedProfile,
        address: result.address?.line1 || result.displayName || "",
        city: result.address?.city || "",
        state: result.address?.state || "",
        postalCode: result.address?.postalCode || "",
        country: result.address?.country || "India",
      });
    } catch (error) {
      console.error("Error getting location:", error);
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            alert(
              "Location permission denied. Please enable location access in your browser settings."
            );
            break;
          case error.POSITION_UNAVAILABLE:
            alert("Location information unavailable.");
            break;
          case error.TIMEOUT:
            alert("Location request timed out.");
            break;
        }
      } else {
        alert("Failed to get current location. Please try again.");
      }
    } finally {
      setFetchingLocation(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (activeTab === "bookings" && bookings.length === 0 && !bookingsLoading) {
      loadBookings();
    }
  }, [activeTab, bookings.length, bookingsLoading]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error("User not found");
      }
      setData(user);
      if (user.customerProfile) {
        setEditedProfile(user.customerProfile);
      }
    } catch (e) {
      console.error("Error loading profile:", e);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async () => {
    if (bookingsLoading) return; // Prevent concurrent loads
    setBookingsLoading(true);
    try {
      const res = await fetch("/api/customer/jobs", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load bookings");
      const data = await res.json();
      setBookings(data.jobs || []);
    } catch (e) {
      console.error("Error loading bookings:", e);
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  };

  // Auto-refresh bookings every 30 seconds when on bookings tab
  useAutoRefresh(() => loadBookings(), {
    interval: 30000,
    enabled: activeTab === "bookings" && bookings.length > 0,
  });

  const openReview = (jobId: string) => {
    setReviewJobId(jobId);
    setReviewOpen(true);
  };

  // Display bookings with local review state
  const displayBookings = bookings.map((booking) => {
    if (reviewedJobs.has(booking.id)) {
      return {
        ...booking,
        review: { id: "pending", rating: 5, comment: null },
      };
    }
    return booking;
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/customer/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          address: editedProfile.address,
          city: editedProfile.city,
          state: editedProfile.state,
          postalCode: editedProfile.postalCode,
          country: editedProfile.country,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save profile");
      }

      const result = await response.json();

      // Update the profile data with the saved data
      if (data) {
        setData({
          ...data,
          customerProfile: result.profile,
        });
      }

      setIsEditing(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Error saving profile:", error);
      alert(error instanceof Error ? error.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (data?.customerProfile) {
      setEditedProfile(data.customerProfile);
    }
    setIsEditing(false);
  };

  // Skeleton loader component
  const SkeletonCard = () => (
    <Card className="p-6 animate-pulse bg-card border border-border">
      <div className="space-y-4">
        <div className="h-6 bg-muted rounded w-32"></div>
        <div className="h-4 bg-muted rounded w-full"></div>
        <div className="h-4 bg-muted rounded w-3/4"></div>
      </div>
    </Card>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="h-10 bg-muted rounded w-48 mb-2 animate-pulse"></div>
            <div className="h-5 bg-muted rounded w-64 animate-pulse"></div>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <SkeletonCard />
            </div>
            <div className="lg:col-span-2 space-y-6">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data || !data.customerProfile) {
    return (
      <div className="min-h-screen bg-card flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <div className="mb-6">
            <FiAlertCircle className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
              Profile Not Found
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-4">
              Please complete your onboarding to view your profile.
            </p>
            <Button
              onClick={() => router.push("/onboarding")}
              className="bg-primary text-primary-foreground hover:bg-primary/90 w-full sm:w-auto"
            >
              Complete Onboarding
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const profile = data.customerProfile;

  return (
    <div className="min-h-screen bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-foreground mb-2">
              My Profile
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Manage your account information and preferences
            </p>
          </div>
          {!isEditing ? (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-sm sm:text-base w-full sm:w-auto"
            >
              <FiEdit2 className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 text-sm sm:text-base"
                >
                  <FiSave className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                  {saving ? "Saving..." : "Save"}
                </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                className="border-border text-sm sm:text-base"
              >
                <FiX className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                Cancel
              </Button>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Left Sidebar - Profile Card */}
          <div className="lg:col-span-1">
            <Card className="p-4 sm:p-6 bg-card border-border lg:sticky lg:top-6">
              <div
                className="text-center"
              >
                {/* Profile Picture */}
                <div className="relative inline-block mb-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 rounded-full overflow-hidden flex items-center justify-center border border-border bg-accent">
                    {(() => {
                      // Try to get profile picture from available properties
                      const photoURL = (data as any)?.photoURL || (data as any)?.profilePic || null;
                      if (photoURL) {
                        return (
                          <Image
                            src={photoURL}
                            alt={data.name}
                            width={128}
                            height={128}
                            className="object-cover w-full h-full"
                            onError={(e) => {
                              // Show initials avatar on error
                              const target = e.currentTarget;
                              target.style.display = "none";
                              const parent = target.parentElement;
                              if (
                                parent &&
                                !parent.querySelector(".initials-avatar")
                              ) {
                                const initialsDiv = document.createElement("div");
                                initialsDiv.className =
                                  "initials-avatar text-primary text-lg sm:text-2xl lg:text-4xl font-bold flex items-center justify-center w-full h-full";
                                initialsDiv.textContent = data.name
                                  .split(" ")
                                  .map((n: string) => n[0])
                                  .join("")
                                  .toUpperCase()
                                  .slice(0, 2);
                                parent.appendChild(initialsDiv);
                              }
                            }}
                          />
                        );
                      }
                      // Fallback to initials avatar
                      return (
                        <div className="text-primary text-lg sm:text-2xl lg:text-4xl font-bold">
                          {data.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Name */}
                <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground mb-1">
                  {data.name}
                </h2>

                {/* Role Badge */}
                <Badge className="mb-4 bg-success-surface text-success border-0 text-xs sm:text-sm">
                  Customer
                </Badge>

                {/* Contact Info */}
                <div className="space-y-2 sm:space-y-3 mt-4 sm:mt-6 text-left">
                  <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <FiMail className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <span className="text-foreground truncate min-w-0">
                      {data.email}
                    </span>
                  </div>

                  {data.phone &&
                    !String(data.phone).startsWith("no-phone-") && (
                      <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                          <FiPhone className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                        </div>
                        <span className="text-foreground">
                          {data.phone}
                        </span>
                      </div>
                    )}

                  <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <FiMapPin className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                    </div>
                    <span className="text-foreground">
                      {profile.city}, {profile.state}
                    </span>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-border space-y-2">
                    <Button
                      onClick={() => router.push("/customer/search")}
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-sm sm:text-base"
                    >
                      <FiBriefcase className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                      Find Workers
                    </Button>
                  <Button
                    onClick={() => router.push("/customer/bookings")}
                    variant="outline"
                    className="w-full border-border text-sm sm:text-base"
                  >
                    <FiCalendar className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    View Bookings
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Content - Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs */}
            <div className="workspace-tabs">
              {(["overview", "bookings"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 px-3 py-2 border-b-2 text-sm font-medium capitalize ${
                    activeTab === tab
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <>
              {activeTab === "overview" && (
                <div
                  key="overview"
                  className="motion-state-enter space-y-6"
                >
                  {/* Account Information */}
                  <Card className="p-4 sm:p-6 bg-card border-border">
                    <div className="flex items-center gap-2 mb-4">
                      <FiUser className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                      <h3 className="text-base sm:text-lg font-semibold text-foreground">
                        Account Information
                      </h3>
                    </div>
                    <div className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                            Full Name
                          </label>
                          <p className="text-sm sm:text-base text-foreground font-medium">
                            {data.name}
                          </p>
                        </div>
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                            Email Address
                          </label>
                          <p className="text-sm sm:text-base text-foreground font-medium break-all">
                            {data.email}
                          </p>
                        </div>
                      </div>
                      {data.phone &&
                        !String(data.phone).startsWith("no-phone-") && (
                          <div>
                            <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                              Phone Number
                            </label>
                            <p className="text-sm sm:text-base text-foreground font-medium">
                              {data.phone}
                            </p>
                          </div>
                        )}
                    </div>
                  </Card>

                  {/* Address */}
                  <Card className="p-4 sm:p-6 bg-card border-border">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
                      <div className="flex items-center gap-2">
                        <FiMapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                        <h3 className="text-base sm:text-lg font-semibold text-foreground">
                          Address
                        </h3>
                      </div>
                      {isEditing && (
                        <Button
                          onClick={handleGetCurrentLocation}
                          disabled={fetchingLocation}
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-2 text-xs sm:text-sm w-full sm:w-auto"
                        >
                          <FiNavigation
                            className={`h-3 w-3 sm:h-4 sm:w-4 ${
                              fetchingLocation ? "animate-spin" : ""
                            }`}
                          />
                          {fetchingLocation
                            ? "Getting location..."
                            : "Use Current Location"}
                        </Button>
                      )}
                    </div>
                    {isEditing ? (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                            Street Address
                          </label>
                          <Textarea
                            value={editedProfile.address || ""}
                            onChange={(e) =>
                              setEditedProfile({
                                ...editedProfile,
                                address: e.target.value,
                              })
                            }
                            placeholder="Enter street address"
                            className="bg-card text-sm sm:text-base"
                            rows={2}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                              City
                            </label>
                            <Input
                              value={editedProfile.city || ""}
                              onChange={(e) =>
                                setEditedProfile({
                                  ...editedProfile,
                                  city: e.target.value,
                                })
                              }
                              placeholder="City"
                              className="bg-card text-sm sm:text-base"
                            />
                          </div>

                          <div>
                            <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                              State
                            </label>
                            <Input
                              value={editedProfile.state || ""}
                              onChange={(e) =>
                                setEditedProfile({
                                  ...editedProfile,
                                  state: e.target.value,
                                })
                              }
                              placeholder="State"
                              className="bg-card text-sm sm:text-base"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                              Postal Code
                            </label>
                            <Input
                              value={editedProfile.postalCode || ""}
                              onChange={(e) =>
                                setEditedProfile({
                                  ...editedProfile,
                                  postalCode: e.target.value,
                                })
                              }
                              placeholder="Postal Code"
                              className="bg-card text-sm sm:text-base"
                            />
                          </div>

                          <div>
                            <label className="block text-xs sm:text-sm font-medium text-foreground mb-2">
                              Country
                            </label>
                            <Input
                              value={editedProfile.country || ""}
                              onChange={(e) =>
                                setEditedProfile({
                                  ...editedProfile,
                                  country: e.target.value,
                                })
                              }
                              placeholder="Country"
                              className="bg-card text-sm sm:text-base"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm sm:text-base text-foreground">
                        {profile.address}
                        <br />
                        {profile.city}, {profile.state} - {profile.postalCode}
                        <br />
                        {profile.country}
                      </p>
                    )}
                  </Card>

                  {/* Preferences */}
                  <Card className="p-4 sm:p-6 bg-card border-border">
                    <div className="flex items-center gap-2 mb-4">
                      <FiCheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-success" />
                      <h3 className="text-base sm:text-lg font-semibold text-foreground">
                        Account Status
                      </h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-xs sm:text-sm text-foreground">
                          Account Type
                        </span>
                        <Badge className="bg-success-surface text-success text-xs">
                          Customer
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-xs sm:text-sm text-foreground">
                          Profile Status
                        </span>
                        <Badge className="bg-muted text-foreground text-xs">
                          Active
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-xs sm:text-sm text-foreground">
                          Location
                        </span>
                        <span className="text-xs sm:text-sm text-foreground font-medium">
                          {profile.city}, {profile.state}
                        </span>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {activeTab === "bookings" && (
                <div
                  key="bookings"
                  className="motion-state-enter space-y-4 sm:space-y-6"
                >
                  {bookingsLoading ? (
                    // Skeleton Loading
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <Card
                          key={i}
                          className="p-4 sm:p-6 bg-card border-border"
                        >
                          <div className="flex flex-col sm:flex-row gap-4 animate-pulse">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-muted rounded-lg flex-shrink-0"></div>
                            <div className="flex-1 space-y-3">
                              <div className="h-4 bg-muted rounded w-3/4"></div>
                              <div className="h-3 bg-muted rounded w-1/2"></div>
                              <div className="flex gap-2">
                                <div className="h-6 bg-muted rounded w-16"></div>
                                <div className="h-6 bg-muted rounded w-20"></div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : bookings.length === 0 ? (
                    // Empty State
                    <Card className="p-8 sm:p-12 bg-card border-border text-center">
                      <FiCalendar className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                      <h3 className="text-lg sm:text-xl font-semibold text-foreground mb-2">
                        No Bookings Yet
                      </h3>
                      <p className="text-sm sm:text-base text-muted-foreground mb-6">
                        You haven&apos;t made any bookings yet. Start by finding
                        skilled workers.
                      </p>
                        <Button
                          onClick={() => router.push("/customer/search")}
                          className="bg-primary text-primary-foreground hover:bg-primary/90 text-sm sm:text-base w-full sm:w-auto"
                        >
                          <FiBriefcase className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                          Browse Workers
                        </Button>
                    </Card>
                  ) : (
                    // Booking Cards
                    <div className="space-y-4">
                      {displayBookings.map((booking) => (
                        <Card
                          key={booking.id}
                          className="p-4 sm:p-6 bg-card border-border hover:shadow-lg transition-shadow"
                        >
                          <div className="flex flex-col sm:flex-row gap-4">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                              <FiBriefcase className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
                                <div>
                                  <h4 className="text-base sm:text-lg font-semibold text-foreground truncate">
                                    {booking.description}
                                  </h4>
                                  <p className="text-xs sm:text-sm text-muted-foreground">
                                    {booking.worker?.name || "Worker"} •{" "}
                                    {booking.worker?.city}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    className={`text-xs ${
                                      booking.status === "COMPLETED"
                                        ? "bg-success-surface text-success"
                                        : booking.status === "PENDING"
                                        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                                        : "bg-muted text-foreground"
                                    }`}
                                  >
                                    {booking.status}
                                  </Badge>
                                  {booking.charges && (
                                    <span className="text-sm sm:text-base font-semibold text-foreground">
                                      ₹{booking.charges}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Review Display */}
                              {booking.status === "COMPLETED" &&
                                booking.review && (
                                  <div className="mb-3 p-2 sm:p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                                    <div className="flex items-center gap-2 mb-1">
                                      {Array.from({ length: 5 }).map((_, i) => (
                                        <FiStar
                                          key={i}
                                          className={`h-3 w-3 sm:h-4 sm:w-4 ${
                                            i < booking.review!.rating
                                              ? "fill-yellow-400 text-yellow-400"
                                              : "text-gray-300 dark:text-gray-600"
                                          }`}
                                        />
                                      ))}
                                      <span className="text-xs sm:text-sm font-semibold text-foreground">
                                        {booking.review.rating}/5
                                      </span>
                                    </div>
                                    {booking.review.comment && (
                                      <p className="text-xs sm:text-sm text-foreground italic line-clamp-2">
                                        &quot;{booking.review.comment}&quot;
                                      </p>
                                    )}
                                  </div>
                                )}

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="text-xs sm:text-sm text-muted-foreground">
                                  Booked on{" "}
                                  {new Date(
                                    booking.createdAt
                                  ).toLocaleDateString()}
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-xs sm:text-sm"
                                    onClick={() =>
                                      router.push(`/customer/bookings`)
                                    }
                                  >
                                    View Details
                                  </Button>
                                  {booking.status === "COMPLETED" &&
                                    !booking.review && (
                                      <Button
                                        size="sm"
                                        onClick={() => openReview(booking.id)}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-xs sm:text-sm"
                                      >
                                        <FiStar className="mr-1 h-3 w-3 sm:h-4 sm:w-4" />
                                        Leave Review
                                      </Button>
                                    )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          </div>
        </div>
      </div>

      {/* Review Dialog */}
      <ReviewDialog
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        jobId={reviewJobId}
        onSubmitted={() => {
          // Immediately mark job as reviewed in local state
          if (reviewJobId) {
            setReviewedJobs((prev) => new Set(prev).add(reviewJobId));
          }
          toast.success("Review submitted successfully!");
          setReviewOpen(false);
          setReviewJobId(null);
          // Refresh bookings to get updated data from server
          loadBookings();
        }}
      />
    </div>
  );
}
