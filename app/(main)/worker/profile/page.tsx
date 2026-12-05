"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FileDropzone } from "@/components/ui/file-dropzone";
import StaggeredDropDown from "@/components/ui/staggered-dropdown";
import { toast } from "sonner";
import {
  FiUser,
  FiMapPin,
  FiBriefcase,
  FiStar,
  FiEdit2,
  FiSave,
  FiX,
  FiMail,
  FiPhone,
  FiAward,
  FiClock,
  FiFileText,
  FiImage,
  FiCamera,
  FiCheckCircle,
  FiAlertCircle,
  FiPlus,
  FiNavigation,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { getCurrentUser } from "@/app/api/actions/onboarding";

// Qualification options from onboarding
const qualificationOptions = [
  { value: "no_formal", label: "No Formal Education" },
  { value: "primary", label: "Primary School (1-5th)" },
  { value: "middle", label: "Middle School (6-8th)" },
  { value: "high_school", label: "High School (9-10th)" },
  { value: "senior_secondary", label: "Senior Secondary (11-12th)" },
  { value: "iti", label: "ITI (Industrial Training)" },
  { value: "diploma", label: "Diploma" },
  { value: "graduate", label: "Graduate (Bachelor's)" },
  { value: "postgraduate", label: "Post Graduate (Master's)" },
  { value: "other", label: "Other (Enter Manually)" },
];

// Popular skills from onboarding
const popularSkills = [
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

type WorkerProfile = {
  id: string;
  userId: string;
  skilledIn: string[];
  qualification: string | null;
  certificates: string[];
  aadharNumber: string;
  yearsExperience: number | null;
  profilePic: string | null;
  bio: string | null;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  availableAreas: string[];
  latitude: number | null;
  longitude: number | null;
  hourlyRate: number | null;
  minimumFee: number | null;
  previousWorks: PreviousWork[];
};

type PreviousWork = {
  id: string;
  title: string | null;
  description: string | null;
  images: string[];
  location: string | null;
};

type UserData = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  workerProfile: WorkerProfile | null;
};

export default function WorkerProfilePage() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedProfile, setEditedProfile] = useState<Partial<WorkerProfile>>(
    {},
  );
  const [activeTab, setActiveTab] = useState<
    "overview" | "portfolio" | "reviews"
  >("overview");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWork, setNewWork] = useState({
    title: "",
    description: "",
    images: [] as File[],
    location: "",
  });
  const [uploadingProject, setUploadingProject] = useState(false);
  const [customSkill, setCustomSkill] = useState("");
  const [customQualification, setCustomQualification] = useState("");
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [uploadingProfilePic, setUploadingProfilePic] = useState(false);
  const [profilePicFile, setProfilePicFile] = useState<File | null>(null);
  const profilePicInputRef = useRef<HTMLInputElement>(null);
  const [reviews, setReviews] = useState<
    {
      id: string;
      rating: number;
      comment: string;
      createdAt: string;
      customerName: string;
      jobDescription: string | null;
    }[]
  >([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [avgRating, setAvgRating] = useState(0);

  // Helper function to safely get image URL from potentially stringified JSON
  const parseImageUrl = (
    imageField: string | null | undefined,
  ): string | null => {
    if (!imageField) return null;

    try {
      // Check if it's a JSON string
      if (imageField.startsWith("[") || imageField.startsWith("{")) {
        const parsed = JSON.parse(imageField);
        // Handle array format: [{"preview": "blob:..."}]
        if (Array.isArray(parsed) && parsed.length > 0) {
          const firstItem = parsed[0];
          const url = firstItem?.preview || firstItem?.url || firstItem;
          // Ensure we return a string
          if (typeof url === "string") {
            const trimmed = url.trim();
            return trimmed || null;
          }
          return null;
        }
        // Handle object format: {"preview": "blob:..."}
        if (parsed && typeof parsed === "object") {
          const url = parsed.preview || parsed.url;
          if (typeof url === "string") {
            const trimmed = url.trim();
            return trimmed || null;
          }
        }
        // If parsed is already a string
        if (typeof parsed === "string") {
          const trimmed = parsed.trim();
          return trimmed || null;
        }
        return null;
      }
      // It's already a plain URL string
      return imageField.trim() || null;
    } catch {
      // If parsing fails, return the original string if it looks like a URL
      const trimmed = imageField.trim();
      if (
        trimmed &&
        (trimmed.startsWith("http://") ||
          trimmed.startsWith("https://") ||
          trimmed.startsWith("/"))
      ) {
        return trimmed;
      }
      return null;
    }
  };

  const getImageUrl = (file: File) => {
    return URL.createObjectURL(file);
  };

  const addSkill = (skill: string) => {
    const currentSkills = editedProfile.skilledIn || [];
    if (!currentSkills.includes(skill)) {
      setEditedProfile({
        ...editedProfile,
        skilledIn: [...currentSkills, skill],
      });
    }
  };

  const removeSkill = (skill: string) => {
    const currentSkills = editedProfile.skilledIn || [];
    setEditedProfile({
      ...editedProfile,
      skilledIn: currentSkills.filter((s) => s !== skill),
    });
  };

  const addCustomSkill = () => {
    if (customSkill.trim()) {
      addSkill(customSkill.trim());
      setCustomSkill("");
    }
  };

  const handleQualificationChange = (value: string) => {
    if (value === "other") {
      // User will enter custom qualification
    } else {
      const option = qualificationOptions.find((opt) => opt.value === value);
      setEditedProfile({
        ...editedProfile,
        qualification: option?.label || value,
      });
    }
  };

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
        },
      );

      const { latitude, longitude } = position.coords;

      // Reverse geocode to get address
      const response = await fetch(
        `/api/reverse-geocode?lat=${latitude}&lng=${longitude}`,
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
        latitude,
        longitude,
      });
    } catch (error) {
      console.error("Error getting location:", error);
      if (error instanceof GeolocationPositionError) {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            alert(
              "Location permission denied. Please enable location access in your browser settings.",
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

  const loadReviews = async () => {
    setReviewsLoading(true);
    try {
      const res = await fetch("/api/worker/reviews", { cache: "no-store" });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("API Error:", res.status, errorData);
        throw new Error(
          `Failed to load reviews: ${res.status} - ${
            errorData.error || res.statusText
          }`,
        );
      }
      const data = await res.json();
      setReviews(data.reviews || []);
      setAvgRating(data.avgRating || 0);
    } catch (e) {
      console.error("Error loading reviews:", e);
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const loadProfile = async () => {
    setLoading(true);
    try {
      const user = await getCurrentUser();
      if (!user) {
        throw new Error("User not found");
      }
      setData(user);
      if (user.workerProfile) {
        setEditedProfile(user.workerProfile);
      }
    } catch (e) {
      console.error("Error loading profile:", e);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/worker/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bio: editedProfile.bio,
          skilledIn: editedProfile.skilledIn,
          qualification: editedProfile.qualification,
          yearsExperience: editedProfile.yearsExperience,
          hourlyRate: editedProfile.hourlyRate,
          minimumFee: editedProfile.minimumFee,
          address: editedProfile.address,
          city: editedProfile.city,
          state: editedProfile.state,
          postalCode: editedProfile.postalCode,
          country: editedProfile.country,
          profilePic: editedProfile.profilePic,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save profile");
      }

      const result = await response.json();

      // Update the profile data with the saved data
      if (data) {
        data.workerProfile = result.profile;
      }

      setIsEditing(false);
      await loadProfile();
    } catch (e) {
      console.error("Failed to save profile:", e);
      alert(
        e instanceof Error
          ? e.message
          : "Failed to save profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (data?.workerProfile) {
      setEditedProfile(data.workerProfile);
    }
    setIsEditing(false);
    setProfilePicFile(null);
  };

  const handleProfilePicChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    setUploadingProfilePic(true);
    try {
      // Upload to Cloudinary
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "profile");

      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload image");
      }

      const uploadData = await uploadResponse.json();

      // Update profile with new image URL
      setEditedProfile({
        ...editedProfile,
        profilePic: uploadData.url,
      });

      toast.success("Profile picture uploaded successfully!");
    } catch (error) {
      console.error("Error uploading profile picture:", error);
      toast.error("Failed to upload profile picture");
    } finally {
      setUploadingProfilePic(false);
    }
  };

  const handleAddProject = async () => {
    if (!newWork.title.trim() || newWork.images.length === 0) {
      toast.error("Please enter a project title and select an image");
      return;
    }

    setUploadingProject(true);
    try {
      // Upload images first
      const uploadedImageUrls: string[] = [];

      for (const imageFile of newWork.images) {
        const formData = new FormData();
        formData.append("file", imageFile);
        formData.append("type", "work");

        const uploadResponse = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadResponse.ok) {
          throw new Error("Failed to upload image");
        }

        const uploadData = await uploadResponse.json();
        uploadedImageUrls.push(uploadData.url);
      }

      // Create portfolio item with uploaded image URLs
      const response = await fetch("/api/worker/portfolio", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newWork.title,
          description: newWork.description,
          images: uploadedImageUrls,
          location: newWork.location,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to add portfolio item");
      }

      // Reset form
      setNewWork({
        title: "",
        description: "",
        images: [],
        location: "",
      });
      setShowAddForm(false);

      // Reload profile to show new project
      await loadProfile();

      toast.success("Portfolio item added successfully!");
    } catch (error) {
      console.error("Error adding project:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to add portfolio item",
      );
    } finally {
      setUploadingProject(false);
    }
  };

  const handleDeleteProject = async (workId: string) => {
    if (!confirm("Are you sure you want to delete this portfolio item?")) {
      return;
    }

    try {
      const response = await fetch(`/api/worker/portfolio?id=${workId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to delete portfolio item");
      }

      // Reload profile to reflect deletion
      await loadProfile();

      toast.success("Portfolio item deleted successfully!");
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to delete portfolio item",
      );
    }
  };

  // Skeleton loader
  const SkeletonCard = () => (
    <Card className="p-6 animate-pulse">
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

  if (!data || !data.workerProfile) {
    return (
      <div className="min-h-screen bg-card">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-16">
            <FiAlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Profile Not Found
            </h2>
            <p className="text-muted-foreground mb-6">
              Please complete your onboarding to view your profile.
            </p>
            <Button
              onClick={() => router.push("/onboarding")}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Complete Onboarding
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const profile = data.workerProfile;

  return (
    <div className="min-h-screen bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-foreground mb-2">
              My Profile
            </h1>
            <p className="text-muted-foreground">
              Manage your professional information and portfolio
            </p>
          </div>
          {!isEditing ? (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <FiEdit2 className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <FiSave className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save"}
                </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                className="border-border"
              >
                <FiX className="mr-2 h-4 w-4" />
                Cancel
              </Button>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left Sidebar - Profile Card */}
          <div className="lg:col-span-1">
            <Card className="p-6 bg-card border border-border sticky top-6">
              <div
                className="text-center"
              >
                {/* Profile Picture */}
                <div className="relative inline-block mb-4">
                  <div className="w-32 h-32 rounded-full overflow-hidden flex items-center justify-center border border-border bg-accent">
                    {parseImageUrl(profile.profilePic) ? (
                      <Image
                        src={parseImageUrl(profile.profilePic)!}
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
                              "initials-avatar text-primary text-4xl font-bold flex items-center justify-center w-full h-full";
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
                    ) : (
                      <div className="text-primary text-4xl font-bold">
                        {data.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()
                          .slice(0, 2)}
                      </div>
                    )}
                  </div>
                  {isEditing && (
                    <>
                      <input
                        ref={profilePicInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleProfilePicChange}
                        className="hidden"
                      />
                      <Button variant="ghost"
                        type="button"
                        onClick={() => profilePicInputRef.current?.click()}
                        disabled={uploadingProfilePic}
                        className="absolute bottom-0 right-0 w-10 h-10 bg-primary hover:bg-primary/90 disabled:opacity-50 rounded-full flex items-center justify-center text-primary-foreground shadow-lg transition-colors"
                        title="Change profile picture"
                      >
                        {uploadingProfilePic ? (
                          <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                        ) : (
                          <FiCamera className="h-5 w-5" />
                        )}
                      </Button>
                    </>
                  )}
                </div>

                {/* Name */}
                <h2 className="text-2xl font-bold text-foreground mb-1">
                  {data.name}
                </h2>

                {/* Primary Skill Badge */}
                {profile.skilledIn && profile.skilledIn.length > 0 && (
                  <Badge className="mb-4 bg-muted text-foreground border-0">
                    {profile.skilledIn[0]}
                  </Badge>
                )}

                {/* Contact Info */}
                <div className="space-y-3 mt-6 text-left">
                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <FiMail className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="text-foreground truncate">
                      {data.email}
                    </span>
                  </div>

                  {data.phone &&
                    !String(data.phone).startsWith("no-phone-") && (
                      <div className="flex items-center gap-3 text-sm">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                          <FiPhone className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <span className="text-foreground">
                          {data.phone}
                        </span>
                      </div>
                    )}

                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <FiMapPin className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="text-foreground">
                      {profile.city}, {profile.state}
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-border">
                  <div>
                    <div className="text-2xl font-bold text-primary">
                      {profile.yearsExperience || 0}+
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Years Exp.
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {profile.previousWorks?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Projects
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Content - Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs */}
            <div className="workspace-tabs">
              {(["overview", "portfolio", "reviews"] as const).map((tab) => (
                <Button variant="ghost"
                  key={tab}
                  type="button"
                  aria-pressed={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 px-3 sm:px-5 py-2 border-b-2 text-sm font-medium capitalize ${
                    activeTab === tab
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab}
                </Button>
              ))}
            </div>

            <>
              {activeTab === "overview" && (
                <div
                  key="overview"
                  className="motion-state-enter space-y-6"
                >
                  {/* Bio Section */}
                  <Card className="p-6 bg-card border border-border">
                    <div className="flex items-center gap-2 mb-4">
                      <FiFileText className="h-5 w-5 text-primary" />
                      <h3 className="text-lg font-semibold text-foreground">
                        About Me
                      </h3>
                    </div>
                    {isEditing ? (
                      <Textarea
                        value={editedProfile.bio || ""}
                        onChange={(e) =>
                          setEditedProfile({
                            ...editedProfile,
                            bio: e.target.value,
                          })
                        }
                        placeholder="Tell customers about yourself and your work..."
                        className="min-h-32 bg-muted"
                        rows={4}
                      />
                    ) : (
                      <p className="text-foreground leading-relaxed">
                        {profile.bio ||
                          "No bio added yet. Click 'Edit Profile' to add one."}
                      </p>
                    )}
                  </Card>

                  {/* Skills */}
                  <Card className="p-6 bg-card border border-border">
                    <div className="flex items-center gap-2 mb-4">
                      <FiBriefcase className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <h3 className="text-lg font-semibold text-foreground">
                        Skills & Services
                      </h3>
                    </div>
                    {isEditing ? (
                      <div className="space-y-4">
                        {/* Popular Skills Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {popularSkills.map((skill) => (
                            <Badge
                              key={skill}
                              variant={
                                (editedProfile.skilledIn || []).includes(skill)
                                  ? "default"
                                  : "outline"
                              }
                              className={`cursor-pointer w-full justify-center py-2 px-3  duration-200 ${
                                (editedProfile.skilledIn || []).includes(skill)
                                  ? "bg-purple-600 hover:bg-purple-700 text-white border-purple-600"
                                  : "hover:bg-muted hover:border-gray-300 dark:hover:border-gray-600"
                              }`}
                              onClick={() =>
                                (editedProfile.skilledIn || []).includes(skill)
                                  ? removeSkill(skill)
                                  : addSkill(skill)
                              }
                            >
                              {skill}
                              {(editedProfile.skilledIn || []).includes(
                                skill,
                              ) && <FiX className="h-3 w-3 ml-1" />}
                            </Badge>
                          ))}
                        </div>

                        {/* Custom Skill Input */}
                        <div className="flex gap-2">
                          <Input
                            placeholder="Add custom skill"
                            value={customSkill}
                            onChange={(e) => setCustomSkill(e.target.value)}
                            onKeyPress={(e) =>
                              e.key === "Enter" && addCustomSkill()
                            }
                            className="bg-card"
                          />
                          <Button
                            type="button"
                            onClick={addCustomSkill}
                            disabled={!customSkill.trim()}
                            className="bg-purple-600 hover:bg-purple-700"
                          >
                            <FiPlus className="h-4 w-4" />
                          </Button>
                        </div>

                        {/* Selected Skills */}
                        {(editedProfile.skilledIn || []).length > 0 && (
                          <div className="mt-4 p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/50 dark:border-purple-400/20">
                            <p className="text-sm font-semibold text-foreground mb-2">
                              Selected skills (
                              {(editedProfile.skilledIn || []).length}):
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {(editedProfile.skilledIn || []).map((skill) => (
                                <Badge
                                  key={skill}
                                  variant="default"
                                  className="bg-purple-600 text-white hover:bg-purple-700"
                                >
                                  {skill}
                                  <FiX
                                    className="h-3 w-3 ml-1 cursor-pointer"
                                    onClick={() => removeSkill(skill)}
                                  />
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {profile.skilledIn?.map((skill, index) => (
                          <Badge
                            key={index}
                            className="bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300 border-0 px-4 py-2"
                          >
                            <FiCheckCircle className="mr-2 h-3 w-3" />
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </Card>

                  {/* Rates */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <Card className="p-6 bg-card border border-border">
                      <div className="flex items-center gap-2 mb-4">
                        <FaRupeeSign className="h-5 w-5 text-success" />
                        <h3 className="text-lg font-semibold text-foreground">
                          Hourly Rate
                        </h3>
                      </div>
                      {isEditing ? (
                        <Input
                          type="number"
                          value={editedProfile.hourlyRate || ""}
                          onChange={(e) =>
                            setEditedProfile({
                              ...editedProfile,
                              hourlyRate: parseFloat(e.target.value),
                            })
                          }
                          placeholder="Enter hourly rate"
                          className="bg-card"
                        />
                      ) : (
                        <div className="text-3xl font-bold text-success">
                          ₹{profile.hourlyRate?.toFixed(2) || "Not set"}
                          {profile.hourlyRate && (
                            <span className="text-sm text-muted-foreground ml-2">
                              /hour
                            </span>
                          )}
                        </div>
                      )}
                    </Card>

                    <Card className="p-6 bg-card border border-border">
                      <div className="flex items-center gap-2 mb-4">
                        <FaRupeeSign className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-semibold text-foreground">
                          Minimum Fee
                        </h3>
                      </div>
                      {isEditing ? (
                        <Input
                          type="number"
                          value={editedProfile.minimumFee || ""}
                          onChange={(e) =>
                            setEditedProfile({
                              ...editedProfile,
                              minimumFee: parseFloat(e.target.value),
                            })
                          }
                          placeholder="Enter minimum fee"
                          className="bg-card"
                        />
                      ) : (
                        <div className="text-3xl font-bold text-primary">
                          ₹{profile.minimumFee?.toFixed(2) || "Not set"}
                        </div>
                      )}
                    </Card>
                  </div>

                  {/* Qualification & Experience */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <Card className="p-6 bg-card border border-border">
                      <div className="flex items-center gap-2 mb-4">
                        <FiAward className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-semibold text-foreground">
                          Qualification
                        </h3>
                      </div>
                      {isEditing ? (
                        <div className="space-y-3">
                          <StaggeredDropDown
                            items={qualificationOptions}
                            selected={editedProfile.qualification || ""}
                            onSelectAction={handleQualificationChange}
                            label={
                              editedProfile.qualification ||
                              "Select qualification"
                            }
                          />

                          {editedProfile.qualification ===
                            "Other (Enter Manually)" && (
                            <Input
                              value={customQualification}
                              onChange={(e) => {
                                setCustomQualification(e.target.value);
                                setEditedProfile({
                                  ...editedProfile,
                                  qualification: e.target.value,
                                });
                              }}
                              placeholder="Enter your qualification"
                              className="bg-card"
                            />
                          )}
                        </div>
                      ) : (
                        <p className="text-foreground">
                          {profile.qualification || "Not specified"}
                        </p>
                      )}
                    </Card>

                    <Card className="p-6 bg-card border border-border">
                      <div className="flex items-center gap-2 mb-4">
                        <FiClock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        <h3 className="text-lg font-semibold text-foreground">
                          Experience
                        </h3>
                      </div>
                      {isEditing ? (
                        <Input
                          type="number"
                          value={editedProfile.yearsExperience || ""}
                          onChange={(e) =>
                            setEditedProfile({
                              ...editedProfile,
                              yearsExperience: parseInt(e.target.value),
                            })
                          }
                          placeholder="Years of experience"
                          className="bg-card"
                        />
                      ) : (
                        <p className="text-foreground">
                          {profile.yearsExperience
                            ? `${profile.yearsExperience} years`
                            : "Not specified"}
                        </p>
                      )}
                    </Card>
                  </div>

                  {/* Address */}
                  <Card className="p-6 bg-card border border-border">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <FiMapPin className="h-5 w-5 text-primary" />
                        <h3 className="text-lg font-semibold text-foreground">
                          Address
                        </h3>
                      </div>
                      {isEditing && (
                        <Button
                          onClick={handleGetCurrentLocation}
                          disabled={fetchingLocation}
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-2"
                        >
                          <FiNavigation
                            className={`h-4 w-4 ${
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
                          <label className="block text-sm font-medium text-foreground mb-2">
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
                            className="bg-card"
                            rows={2}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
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
                              className="bg-card"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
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
                              className="bg-card"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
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
                              className="bg-card"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">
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
                              className="bg-card"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-foreground">
                        {profile.address}
                        <br />
                        {profile.city}, {profile.state} - {profile.postalCode}
                        <br />
                        {profile.country}
                      </p>
                    )}
                  </Card>
                </div>
              )}

              {activeTab === "portfolio" && (
                <div
                  key="portfolio"
                  className="motion-state-enter space-y-6"
                >
                  {/* Add Project Button */}
                  {!showAddForm && (
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">
                          Previous Work
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {profile.previousWorks?.length || 0} projects
                          completed
                        </p>
                      </div>
                        <Button
                          onClick={() => setShowAddForm(true)}
                          className="bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <FiPlus className="mr-2 h-4 w-4" />
                          Add Project
                        </Button>
                    </div>
                  )}

                  {/* Add Project Form */}
                  <>
                    {showAddForm && (
                      <div
                      >
                        <Card className="p-6 bg-card border border-border">
                          <div className="space-y-6">
                            <div className="flex justify-between items-center">
                              <h3 className="text-lg font-semibold text-foreground">
                                Add New Project
                              </h3>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setShowAddForm(false);
                                  setNewWork({
                                    title: "",
                                    description: "",
                                    images: [],
                                    location: "",
                                  });
                                }}
                              >
                                <FiX className="h-5 w-5" />
                              </Button>
                            </div>

                            <div className="grid gap-6">
                              {/* Title */}
                              <div className="space-y-2">
                                <label className="block text-sm font-medium text-foreground">
                                  Project Title *
                                </label>
                                <Input
                                  placeholder="e.g., Kitchen Renovation"
                                  value={newWork.title}
                                  onChange={(e) =>
                                    setNewWork({
                                      ...newWork,
                                      title: e.target.value,
                                    })
                                  }
                                  className="bg-card border border-border"
                                />
                              </div>

                              {/* Location */}
                              <div className="space-y-2">
                                <label className="block text-sm font-medium text-foreground">
                                  Location
                                </label>
                                <Input
                                  placeholder="e.g., Andheri, Mumbai"
                                  value={newWork.location}
                                  onChange={(e) =>
                                    setNewWork({
                                      ...newWork,
                                      location: e.target.value,
                                    })
                                  }
                                  className="bg-card border border-border"
                                />
                              </div>

                              {/* Project Image */}
                              <div className="space-y-2">
                                <label className="block text-sm font-medium text-foreground">
                                  Project Image *
                                </label>
                                <FileDropzone
                                  accept="image/*"
                                  maxSize={5 * 1024 * 1024}
                                  onChange={(file) =>
                                    setNewWork({
                                      ...newWork,
                                      images: file ? [file] : [],
                                    })
                                  }
                                />
                                <p className="text-xs text-muted-foreground">
                                  Upload an image to showcase your work (max
                                  5MB)
                                </p>
                              </div>

                              {/* Description */}
                              <div className="space-y-2">
                                <label className="block text-sm font-medium text-foreground">
                                  Description
                                </label>
                                <Textarea
                                  placeholder="Describe the work you did, challenges faced, materials used..."
                                  value={newWork.description}
                                  onChange={(e) =>
                                    setNewWork({
                                      ...newWork,
                                      description: e.target.value,
                                    })
                                  }
                                  className="bg-card border border-border min-h-24"
                                  rows={4}
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-border">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setShowAddForm(false);
                                  setNewWork({
                                    title: "",
                                    description: "",
                                    images: [],
                                    location: "",
                                  });
                                }}
                                disabled={uploadingProject}
                              >
                                Cancel
                              </Button>
                                <Button
                                  onClick={handleAddProject}
                                  disabled={
                                    uploadingProject ||
                                    !newWork.title.trim() ||
                                    newWork.images.length === 0
                                  }
                                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                                >
                                  {uploadingProject ? (
                                    <>
                                      <FiImage className="mr-2 h-4 w-4 animate-spin" />
                                      Adding...
                                    </>
                                  ) : (
                                    <>
                                      <FiCheckCircle className="mr-2 h-4 w-4" />
                                      Add Project
                                    </>
                                  )}
                                </Button>
                            </div>
                          </div>
                        </Card>
                      </div>
                    )}
                  </>

                  {/* Portfolio Grid */}
                  <Card className="p-6 bg-card border border-border">
                    {profile.previousWorks &&
                    profile.previousWorks.length > 0 ? (
                      <div className="grid md:grid-cols-2 gap-4">
                        {profile.previousWorks.map((work, index) => {
                          // Debug: log the raw image data
                          console.log("Work:", work.title);
                          console.log("Raw images array:", work.images);
                          console.log("First image:", work.images?.[0]);

                          const imageUrl =
                            work.images && work.images.length > 0
                              ? parseImageUrl(work.images[0])
                              : null;
                          console.log("Parsed image URL:", imageUrl);

                          return (
                            <div
                              key={work.id}
                              className="group relative rounded-lg overflow-hidden border border-border hover:shadow-lg"
                            >
                              {/* Delete button (visible on hover) */}
                              <Button variant="ghost"
                                onClick={() => handleDeleteProject(work.id)}
                                className="absolute top-2 right-2 z-10 p-2 bg-red-500 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Delete project"
                              >
                                <FiX className="h-4 w-4" />
                              </Button>

                              {imageUrl ? (
                                <div className="aspect-video relative bg-muted">
                                  <Image
                                    src={imageUrl}
                                    alt={work.title || "Project"}
                                    fill
                                    className="object-cover"
                                    onError={(e) => {
                                      // Show fallback icon on error
                                      e.currentTarget.style.display = "none";
                                      const parent =
                                        e.currentTarget.parentElement;
                                      if (parent) {
                                        parent.innerHTML =
                                          '<div class="flex flex-col items-center justify-center h-full"><svg class="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg><p class="text-xs text-gray-500 mt-2">Image unavailable</p></div>';
                                      }
                                    }}
                                  />
                                </div>
                              ) : (
                                <div className="aspect-video bg-muted flex flex-col items-center justify-center gap-2">
                                  <FiImage className="h-12 w-12 text-gray-400" />
                                  <p className="text-xs text-muted-foreground">
                                    No image stored
                                  </p>
                                </div>
                              )}
                              <div className="p-4">
                                <h4 className="font-medium text-foreground mb-1">
                                  {work.title || "Untitled Project"}
                                </h4>
                                {work.description && (
                                  <p className="text-sm text-muted-foreground line-clamp-2">
                                    {work.description}
                                  </p>
                                )}
                                {work.location && (
                                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                                    <FiMapPin className="h-3 w-3" />
                                    {work.location}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <FiImage className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          No projects added yet. Add your work to showcase your
                          expertise.
                        </p>
                      </div>
                    )}
                  </Card>
                </div>
              )}

              {activeTab === "reviews" && (
                <div
                  key="reviews"
                  className="motion-state-enter space-y-6"
                >
                  {/* Rating Summary Card */}
                  {reviews.length > 0 && (
                    <Card className="p-6 bg-warning-surface border border-yellow-200 dark:border-yellow-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-foreground mb-2">
                            Overall Rating
                          </h3>
                          <div className="flex items-center gap-3">
                            <div className="text-5xl font-bold text-yellow-600 dark:text-yellow-400">
                              {avgRating.toFixed(1)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1 mb-1">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <FiStar
                                    key={i}
                                    className={`h-5 w-5 ${
                                      i < Math.round(avgRating)
                                        ? "fill-yellow-400 text-yellow-400"
                                        : "text-gray-300 dark:text-gray-600"
                                    }`}
                                  />
                                ))}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Based on {reviews.length} review
                                {reviews.length !== 1 ? "s" : ""}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="hidden">
                          <FiStar className="h-12 w-12 text-yellow-500" />
                        </div>
                      </div>
                    </Card>
                  )}

                  {/* Reviews List */}
                  <Card className="p-6 bg-card border border-border">
                    <div className="flex items-center gap-2 mb-6">
                      <FiStar className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                      <h3 className="text-lg font-semibold text-foreground">
                        Customer Reviews
                      </h3>
                    </div>

                    {reviewsLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <div
                            key={i}
                            className="animate-pulse p-3 border-b border-border"
                          >
                            <div className="flex items-start gap-3 mb-3">
                              <div className="h-10 w-10 bg-muted rounded-full" />
                              <div className="flex-1 space-y-2">
                                <div className="h-4 bg-muted rounded w-32" />
                                <div className="h-3 bg-muted rounded w-24" />
                              </div>
                            </div>
                            <div className="h-4 bg-muted rounded w-full mb-2" />
                            <div className="h-4 bg-muted rounded w-3/4" />
                          </div>
                        ))}
                      </div>
                    ) : reviews.length === 0 ? (
                      <div className="text-center py-12">
                        <FiStar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          No reviews yet. Complete jobs to receive customer
                          feedback.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review, index) => (
                          <div
                            key={review.id}
                            className="p-3 border-b border-border"
                          >
                            <div className="flex items-start gap-3 mb-3">
                              {/* Customer Avatar */}
                              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
                                <FiUser className="h-5 w-5 text-primary" />
                              </div>

                              <div className="flex-1 min-w-0">
                                {/* Customer Name and Date */}
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div>
                                    <h4 className="font-medium text-foreground">
                                      {review.customerName}
                                    </h4>
                                    {review.jobDescription && (
                                      <p className="text-sm text-muted-foreground">
                                        {review.jobDescription}
                                      </p>
                                    )}
                                  </div>
                                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {new Date(
                                      review.createdAt,
                                    ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                </div>

                                {/* Star Rating */}
                                <div className="flex items-center gap-1 mb-2">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <FiStar
                                      key={i}
                                      className={`h-4 w-4 ${
                                        i < review.rating
                                          ? "fill-yellow-400 text-yellow-400"
                                          : "text-gray-300 dark:text-gray-600"
                                      }`}
                                    />
                                  ))}
                                  <span className="text-sm font-medium text-foreground ml-1">
                                    {review.rating}/5
                                  </span>
                                </div>

                                {/* Review Comment */}
                                {review.comment && (
                                  <p className="text-sm text-foreground leading-relaxed italic">
                                    &quot;{review.comment}&quot;
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              )}
            </>
          </div>
        </div>
      </div>
    </div>
  );
}
